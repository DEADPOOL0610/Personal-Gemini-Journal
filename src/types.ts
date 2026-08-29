export type ReflectionMode = 'reflect' | 'brainstorm' | 'actionable' | 'summary';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface InteractionMessage {
  id: string;
  entryId: string;
  userId: string;
  role: 'user' | 'model';
  content: string;
  mode?: ReflectionMode;
  modelUsed?: string;
  createdAt: number; // unix timestamp in ms
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  category: string;
  initialPrompt?: string;
  summary?: string;
  actionItems?: string[];
  tags?: string[];
  turnsCount: number;
  createdAt: number; // unix timestamp in ms
  updatedAt: number; // unix timestamp in ms
}

export interface ReflectionPreset {
  id: string;
  title: string;
  category: string;
  mode: ReflectionMode;
  starterPrompt: string;
  description: string;
}
