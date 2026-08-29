import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { JournalEntry, InteractionMessage, UserProfile } from '../types';

/**
 * Strict Undefined-Stripping utility to prevent Firestore SDK crash on undefined fields.
 */
export function sanitizePayload<T extends Record<string, any>>(obj: T): T {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) {
      continue;
    }
    if (value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      result[key] = sanitizePayload(value);
    } else {
      result[key] = value;
    }
  }
  return result as T;
}

/**
 * Sync user profile to Firestore `/users/{userId}`
 */
export async function syncUserProfile(user: UserProfile): Promise<void> {
  if (!user.uid) return;
  const userRef = doc(db, 'users', user.uid);
  const data = sanitizePayload({
    uid: user.uid,
    email: user.email || null,
    displayName: user.displayName || null,
    photoURL: user.photoURL || null,
    lastLoginAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
  await setDoc(userRef, data, { merge: true });
}

/**
 * Fetch all entries for a specific user, ordered by updatedAt descending.
 */
export async function fetchUserEntries(userId: string): Promise<JournalEntry[]> {
  if (!userId) return [];
  try {
    const entriesRef = collection(db, 'users', userId, 'entries');
    const q = query(entriesRef, orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);
    
    const entries: JournalEntry[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      entries.push({
        id: docSnap.id,
        userId,
        title: data.title || 'Untitled Entry',
        category: data.category || 'General',
        initialPrompt: data.initialPrompt || '',
        summary: data.summary || '',
        actionItems: data.actionItems || [],
        tags: data.tags || [],
        turnsCount: typeof data.turnsCount === 'number' ? data.turnsCount : 0,
        createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
        updatedAt: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : (data.updatedAt || Date.now()),
      });
    });
    return entries;
  } catch (error) {
    console.error('Error fetching user entries from Firestore:', error);
    throw error;
  }
}

/**
 * Create or save a new Journal Entry under `/users/{userId}/entries/{entryId}`
 */
export async function createJournalEntry(
  userId: string,
  entry: Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<JournalEntry> {
  if (!userId) throw new Error('User ID is required to create an entry.');

  const entryId = entry.id || `entry_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const entryRef = doc(db, 'users', userId, 'entries', entryId);
  const now = Date.now();

  const newEntry: JournalEntry = {
    id: entryId,
    userId,
    title: entry.title.trim() || 'Untitled Reflection',
    category: entry.category || 'Personal Reflection',
    initialPrompt: entry.initialPrompt || '',
    summary: entry.summary || '',
    actionItems: entry.actionItems || [],
    tags: entry.tags || [],
    turnsCount: entry.turnsCount || 0,
    createdAt: now,
    updatedAt: now,
  };

  const payload = sanitizePayload({
    ...newEntry,
    updatedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  });

  await setDoc(entryRef, payload);
  return newEntry;
}

/**
 * Update an existing Journal Entry
 */
export async function updateJournalEntry(
  userId: string,
  entryId: string,
  updates: Partial<JournalEntry>
): Promise<void> {
  if (!userId || !entryId) throw new Error('User ID and Entry ID are required.');
  const entryRef = doc(db, 'users', userId, 'entries', entryId);

  const payload = sanitizePayload({
    ...updates,
    updatedAt: serverTimestamp(),
  });

  await updateDoc(entryRef, payload);
}

/**
 * Delete a Journal Entry and its messages
 */
export async function deleteJournalEntry(userId: string, entryId: string): Promise<void> {
  if (!userId || !entryId) throw new Error('User ID and Entry ID are required.');
  
  // 1. First delete all subcollection messages for this entry
  try {
    const messagesRef = collection(db, 'users', userId, 'entries', entryId, 'messages');
    const msgSnapshot = await getDocs(messagesRef);
    const deletePromises = msgSnapshot.docs.map((msgDoc) => deleteDoc(msgDoc.ref));
    await Promise.all(deletePromises);
  } catch (subErr) {
    console.warn('Note: Error cleaning up subcollection messages:', subErr);
  }

  // 2. Delete the parent entry document
  const entryRef = doc(db, 'users', userId, 'entries', entryId);
  await deleteDoc(entryRef);
}

/**
 * Fetch all interaction messages for a journal entry
 */
export async function fetchEntryMessages(userId: string, entryId: string): Promise<InteractionMessage[]> {
  if (!userId || !entryId) return [];
  try {
    const messagesRef = collection(db, 'users', userId, 'entries', entryId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));
    const snapshot = await getDocs(q);

    const messages: InteractionMessage[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      messages.push({
        id: docSnap.id,
        entryId,
        userId,
        role: data.role === 'model' ? 'model' : 'user',
        content: data.content || '',
        mode: data.mode || 'reflect',
        modelUsed: data.modelUsed || '',
        createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
      });
    });
    return messages;
  } catch (error) {
    console.error('Error fetching entry messages:', error);
    throw error;
  }
}

/**
 * Save an interaction turn to `/users/{userId}/entries/{entryId}/messages/{messageId}`
 */
export async function saveInteractionMessage(
  userId: string,
  entryId: string,
  message: Omit<InteractionMessage, 'id' | 'entryId' | 'userId' | 'createdAt'> & { id?: string }
): Promise<InteractionMessage> {
  if (!userId || !entryId) throw new Error('User ID and Entry ID are required.');

  const messageId = message.id || `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const messageRef = doc(db, 'users', userId, 'entries', entryId, 'messages', messageId);
  const now = Date.now();

  const fullMessage: InteractionMessage = {
    id: messageId,
    entryId,
    userId,
    role: message.role,
    content: message.content,
    mode: message.mode || 'reflect',
    modelUsed: message.modelUsed || '',
    createdAt: now,
  };

  const payload = sanitizePayload({
    ...fullMessage,
    createdAt: serverTimestamp(),
  });

  await setDoc(messageRef, payload);
  return fullMessage;
}
