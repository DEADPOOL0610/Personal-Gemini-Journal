/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, signOut, auth, User } from './lib/firebase';
import {
  syncUserProfile,
  fetchUserEntries,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  fetchEntryMessages,
  saveInteractionMessage,
} from './lib/firestoreService';
import { JournalEntry, InteractionMessage, UserProfile, ReflectionMode } from './types';
import { Header } from './components/Header';
import { AuthLanding } from './components/AuthLanding';
import { EntryHistorySidebar } from './components/EntryHistorySidebar';
import { ReflectionWorkspace } from './components/ReflectionWorkspace';
import { SummaryViewerModal } from './components/SummaryViewerModal';
import { SecurityModal } from './components/SecurityModal';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [activeEntry, setActiveEntry] = useState<JournalEntry | null>(null);
  const [messages, setMessages] = useState<InteractionMessage[]>([]);
  
  // State for AI processing
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPendingPrompt, setLastPendingPrompt] = useState<{
    text: string;
    mode: ReflectionMode;
    title: string;
    category: string;
  } | null>(null);

  // Modals state
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<JournalEntry | null>(null);
  const [isDeletingEntry, setIsDeletingEntry] = useState(false);

  // 1. Listen for Firebase Auth State changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user: User | null) => {
      if (user) {
        const profile: UserProfile = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
        };
        setCurrentUser(profile);
        try {
          await syncUserProfile(profile);
        } catch (err) {
          console.warn('Failed to sync user profile:', err);
        }
      } else {
        setCurrentUser(null);
        setEntries([]);
        setActiveEntry(null);
        setMessages([]);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Load user entries from Firestore when authenticated
  const loadUserEntries = useCallback(async (userId: string) => {
    setEntriesLoading(true);
    setError(null);
    try {
      const userEntries = await fetchUserEntries(userId);
      setEntries(userEntries);
      return userEntries;
    } catch (err: any) {
      console.error('Failed to load user entries:', err);
      setError('Could not load your saved reflections. Check your network connection.');
      return [];
    } finally {
      setEntriesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.uid) {
      loadUserEntries(currentUser.uid);
    }
  }, [currentUser?.uid, loadUserEntries]);

  // 3. Load messages when active entry changes
  const handleSelectEntry = async (entry: JournalEntry) => {
    if (!currentUser?.uid) return;
    setActiveEntry(entry);
    setError(null);
    try {
      const msgs = await fetchEntryMessages(currentUser.uid, entry.id);
      setMessages(msgs);
    } catch (err: any) {
      console.error('Failed to load messages for entry:', err);
      setError('Failed to load messages for this reflection.');
    }
  };

  // 4. Start a new blank entry
  const handleNewEntry = () => {
    setActiveEntry(null);
    setMessages([]);
    setError(null);
  };

  // 5. Delete an entry (with custom confirmation modal)
  const handleRequestDelete = (entry: JournalEntry) => {
    setEntryToDelete(entry);
  };

  const handleConfirmDelete = async () => {
    if (!currentUser?.uid || !entryToDelete) return;
    setIsDeletingEntry(true);
    setError(null);
    try {
      await deleteJournalEntry(currentUser.uid, entryToDelete.id);
      setEntries((prev) => prev.filter((e) => e.id !== entryToDelete.id));
      if (activeEntry?.id === entryToDelete.id) {
        handleNewEntry();
      }
      setEntryToDelete(null);
    } catch (err: any) {
      console.error('Failed to delete entry:', err);
      setError('Failed to delete entry from Firestore database. Please try again.');
    } finally {
      setIsDeletingEntry(false);
    }
  };

  // 6. Update title and category in Firestore
  const handleUpdateTitleAndCategory = async (title: string, category: string) => {
    if (!currentUser?.uid || !activeEntry) return;
    try {
      await updateJournalEntry(currentUser.uid, activeEntry.id, {
        title,
        category,
      });
      const updated = { ...activeEntry, title, category, updatedAt: Date.now() };
      setActiveEntry(updated);
      setEntries((prev) =>
        prev.map((e) => (e.id === activeEntry.id ? updated : e))
      );
    } catch (err: any) {
      console.error('Failed to update entry metadata:', err);
    }
  };

  // 7. Send message to Gemini and persist in Firestore
  const handleSendMessage = async (
    text: string,
    mode: ReflectionMode,
    title: string,
    category: string
  ) => {
    if (!currentUser?.uid || !text.trim()) return;

    setError(null);
    setIsGenerating(true);
    setLastPendingPrompt({ text, mode, title, category });

    try {
      let currentEntry = activeEntry;

      // If this is a new session, create the JournalEntry in Firestore first
      if (!currentEntry) {
        currentEntry = await createJournalEntry(currentUser.uid, {
          title: title || 'Untitled Reflection',
          category: category || 'Personal Reflection',
          initialPrompt: text,
          turnsCount: 0,
        });
        setActiveEntry(currentEntry);
        setEntries((prev) => [currentEntry!, ...prev]);
      }

      // Step A: Save user's interaction message in Firestore
      const userMessage = await saveInteractionMessage(currentUser.uid, currentEntry.id, {
        role: 'user',
        content: text,
        mode,
      });

      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);

      // Step B: Call Gemini server endpoint
      const response = await fetch('/api/gemini/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
          mode,
          title: currentEntry.title,
          category: currentEntry.category,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned error (${response.status})`);
      }

      const data = await response.json();
      const aiText = data.text || '';
      const modelUsed = data.modelUsed || 'gemini-3.6-flash';

      // Step C: Save Gemini's response message in Firestore
      const modelMessage = await saveInteractionMessage(currentUser.uid, currentEntry.id, {
        role: 'model',
        content: aiText,
        mode,
        modelUsed,
      });

      const finalMessages = [...updatedMessages, modelMessage];
      setMessages(finalMessages);

      // Step D: Update parent entry turn count and updatedAt
      const updatedTurns = finalMessages.length;
      await updateJournalEntry(currentUser.uid, currentEntry.id, {
        turnsCount: updatedTurns,
      });

      const updatedEntryObj = {
        ...currentEntry,
        turnsCount: updatedTurns,
        updatedAt: Date.now(),
      };
      setActiveEntry(updatedEntryObj);
      setEntries((prev) =>
        prev.map((e) => (e.id === currentEntry!.id ? updatedEntryObj : e))
      );

      // Clear pending prompt on success
      setLastPendingPrompt(null);
    } catch (err: any) {
      console.error('Failed in reflection flow:', err);
      setError(err.message || 'An error occurred while reflecting with Gemini.');
    } finally {
      setIsGenerating(false);
    }
  };

  // 8. Generate Summary for the current entry
  const handleSummarizeEntry = async () => {
    if (!currentUser?.uid || !activeEntry || messages.length === 0) return;

    setIsSummarizing(true);
    setError(null);
    try {
      const response = await fetch('/api/gemini/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
          title: activeEntry.title,
          category: activeEntry.category,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Summarization failed (${response.status})`);
      }

      const data = await response.json();
      const summaryText = data.summary || '';

      // Persist summary in Firestore
      await updateJournalEntry(currentUser.uid, activeEntry.id, {
        summary: summaryText,
      });

      const updatedEntryObj = {
        ...activeEntry,
        summary: summaryText,
        updatedAt: Date.now(),
      };

      setActiveEntry(updatedEntryObj);
      setEntries((prev) =>
        prev.map((e) => (e.id === activeEntry.id ? updatedEntryObj : e))
      );

      setIsSummaryModalOpen(true);
    } catch (err: any) {
      console.error('Failed to summarize entry:', err);
      setError(err.message || 'Failed to generate summary.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleRetryLastMessage = () => {
    if (lastPendingPrompt) {
      handleSendMessage(
        lastPendingPrompt.text,
        lastPendingPrompt.mode,
        lastPendingPrompt.title,
        lastPendingPrompt.category
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Loading Splash
  if (authLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center text-stone-700">
        <span className="w-8 h-8 border-3 border-stone-300 border-t-stone-800 rounded-full animate-spin mb-3" />
        <span className="text-xs font-medium tracking-wide">Initializing secure session...</span>
      </div>
    );
  }

  // If not authenticated, display the landing page
  if (!currentUser) {
    return (
      <>
        <AuthLanding onOpenSecurity={() => setIsSecurityModalOpen(true)} />
        <SecurityModal
          isOpen={isSecurityModalOpen}
          onClose={() => setIsSecurityModalOpen(false)}
        />
      </>
    );
  }

  // Main Authenticated Dashboard
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col selection:bg-stone-200">
      {/* App Header */}
      <Header
        user={currentUser}
        onSignOut={handleSignOut}
        onOpenSecurity={() => setIsSecurityModalOpen(true)}
        entriesCount={entries.length}
      />

      {/* Main Body: Sidebar + Workspace */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden max-w-7xl w-full mx-auto shadow-xs bg-white border-x border-stone-200">
        <EntryHistorySidebar
          entries={entries}
          activeEntryId={activeEntry?.id || null}
          onSelectEntry={handleSelectEntry}
          onNewEntry={handleNewEntry}
          onDeleteEntry={handleRequestDelete}
          loading={entriesLoading}
        />

        <ReflectionWorkspace
          userId={currentUser.uid}
          activeEntry={activeEntry}
          messages={messages}
          onSendMessage={handleSendMessage}
          onSummarizeEntry={handleSummarizeEntry}
          onUpdateTitleAndCategory={handleUpdateTitleAndCategory}
          onViewSummary={() => setIsSummaryModalOpen(true)}
          onDeleteActiveEntry={handleRequestDelete}
          isGenerating={isGenerating}
          isSummarizing={isSummarizing}
          error={error}
          onClearError={() => setError(null)}
          onRetryLastMessage={lastPendingPrompt ? handleRetryLastMessage : undefined}
        />
      </div>

      {/* Modals */}
      <SummaryViewerModal
        entry={activeEntry}
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        onRegenerateSummary={handleSummarizeEntry}
        isSummarizing={isSummarizing}
      />

      <SecurityModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
      />

      <DeleteConfirmationModal
        isOpen={Boolean(entryToDelete)}
        entry={entryToDelete}
        onClose={() => {
          if (!isDeletingEntry) setEntryToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeletingEntry}
      />
    </div>
  );
}
