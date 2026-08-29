import React, { useState } from 'react';
import { Plus, Search, Trash2, MessageSquare, Sparkles, Filter, Calendar } from 'lucide-react';
import { JournalEntry } from '../types';

interface EntryHistorySidebarProps {
  entries: JournalEntry[];
  activeEntryId: string | null;
  onSelectEntry: (entry: JournalEntry) => void;
  onNewEntry: () => void;
  onDeleteEntry: (entry: JournalEntry) => void;
  loading: boolean;
}

const CATEGORIES = [
  'All',
  'Personal Reflection',
  'Brainstorming',
  'Goal Setting',
  'Problem Solving',
  'Daily Gratitude',
];

export const EntryHistorySidebar: React.FC<EntryHistorySidebarProps> = ({
  entries,
  activeEntryId,
  onSelectEntry,
  onNewEntry,
  onDeleteEntry,
  loading,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredEntries = entries.filter((entry) => {
    const matchesSearch =
      entry.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (entry.summary && entry.summary.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (entry.category && entry.category.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory =
      selectedCategory === 'All' || entry.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="w-full md:w-80 lg:w-88 flex-shrink-0 bg-white border-r border-stone-200 flex flex-col h-[calc(100vh-4rem)]">
      {/* Top Header & New Button */}
      <div className="p-4 border-b border-stone-200">
        <button
          id="btn-sidebar-new-entry"
          onClick={onNewEntry}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white text-xs font-semibold rounded-xl transition-all shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Journal Reflection</span>
        </button>

        {/* Search Bar */}
        <div className="mt-3 relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            id="input-sidebar-search"
            type="text"
            placeholder="Search entries & summaries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 focus:border-stone-400 focus:bg-white rounded-lg text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none transition-colors"
          />
        </div>

        {/* Category Filter Chips */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 divide-y-0">
        {loading ? (
          <div className="p-8 text-center text-xs text-stone-400 flex flex-col items-center gap-2">
            <span className="w-5 h-5 border-2 border-stone-300 border-t-stone-800 rounded-full animate-spin" />
            <span>Loading your private reflections...</span>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-8 text-center text-stone-500 text-xs">
            {searchTerm || selectedCategory !== 'All' ? (
              <p>No entries match your search criteria.</p>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-400">
                  <Calendar className="w-4 h-4" />
                </div>
                <p className="font-medium text-stone-700">No reflections yet</p>
                <p className="text-[11px] text-stone-400 max-w-[180px]">
                  Start a new journal reflection with Gemini to save your first thoughts.
                </p>
              </div>
            )}
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const isActive = entry.id === activeEntryId;
            return (
              <div
                key={entry.id}
                id={`entry-item-${entry.id}`}
                onClick={() => onSelectEntry(entry)}
                className={`group relative p-3 rounded-xl cursor-pointer transition-all border ${
                  isActive
                    ? 'bg-stone-100/90 border-stone-300 shadow-xs'
                    : 'bg-white hover:bg-stone-50/80 border-transparent hover:border-stone-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-xs text-stone-900 truncate">
                        {entry.title || 'Untitled Entry'}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-500">
                      <span className="inline-block max-w-[100px] truncate px-1.5 py-0.2 rounded bg-stone-200/60 text-stone-700 text-[10px]">
                        {entry.category || 'General'}
                      </span>
                      <span>•</span>
                      <span>{formatDate(entry.updatedAt)}</span>
                    </div>
                  </div>

                  {/* Delete Button */}
                  <button
                    id={`btn-delete-entry-${entry.id}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteEntry(entry);
                    }}
                    className="opacity-70 group-hover:opacity-100 p-1 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded transition-all"
                    title={`Delete "${entry.title}"`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Entry Meta Badges */}
                <div className="mt-2 flex items-center justify-between text-[10px] text-stone-400 pt-1.5 border-t border-stone-100/80">
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3 h-3 text-stone-400" />
                    {entry.turnsCount} {entry.turnsCount === 1 ? 'turn' : 'turns'}
                  </span>

                  {entry.summary && (
                    <span className="flex items-center gap-1 text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded text-[9px] font-medium border border-amber-200/50">
                      <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                      Summarized
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
