import React from 'react';
import { Sparkles, ShieldCheck, LogOut, BookOpen, Layers } from 'lucide-react';
import { UserProfile } from '../types';

interface HeaderProps {
  user: UserProfile;
  onSignOut: () => void;
  onOpenSecurity: () => void;
  entriesCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onSignOut,
  onOpenSecurity,
  entriesCount,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-stone-50 flex items-center justify-center shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-stone-900 text-base tracking-tight leading-none">
                Reflections Journal
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-900 border border-amber-200/60">
                <Sparkles className="w-3 h-3 text-amber-600" />
                Gemini AI
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Secure, user-isolated journaling & AI synthesis
            </p>
          </div>
        </div>

        {/* Right Actions & Profile */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Security Architecture Info Button */}
          <button
            id="btn-security-architecture"
            onClick={onOpenSecurity}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors border border-stone-200"
            title="View Security & Architecture details"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Security & Rules</span>
          </button>

          {/* User Profile Pill */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-stone-200">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="w-8 h-8 rounded-full border border-stone-300 object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-stone-800 text-white flex items-center justify-center text-xs font-medium">
                {(user.displayName || user.email || 'U')[0].toUpperCase()}
              </div>
            )}
            <div className="hidden md:block text-left">
              <div className="text-xs font-medium text-stone-900 truncate max-w-[140px]">
                {user.displayName || user.email?.split('@')[0] || 'Authenticated User'}
              </div>
              <div className="text-[10px] text-stone-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                {entriesCount} {entriesCount === 1 ? 'entry' : 'entries'} saved
              </div>
            </div>

            {/* Sign Out Button */}
            <button
              id="btn-header-signout"
              onClick={onSignOut}
              className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors ml-1"
              title="Sign Out of Session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
