import React, { useState } from 'react';
import { Lock, Sparkles, BookOpen, BrainCircuit, ListCheck, ShieldCheck, ArrowRight } from 'lucide-react';
import { signInWithPopup, auth, googleProvider } from '../lib/firebase';

interface AuthLandingProps {
  onAuthSuccess?: () => void;
  onOpenSecurity?: () => void;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({ onOpenSecurity }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Sign in failed:', err);
      if (err.code === 'auth/popup-blocked') {
        setError('Popup was blocked by your browser. Please allow popups or open the app in a new tab.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign in window was closed before completing.');
      } else {
        setError(err.message || 'Failed to sign in with Google. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col justify-between selection:bg-stone-200">
      {/* Top minimal bar */}
      <nav className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-stone-900 text-stone-50 flex items-center justify-center shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="font-semibold text-lg text-stone-900 tracking-tight">Reflections Journal</span>
        </div>

        <button
          id="btn-landing-security-info"
          onClick={onOpenSecurity}
          className="text-xs font-medium text-stone-600 hover:text-stone-900 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 transition-colors"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Security Architecture</span>
        </button>
      </nav>

      {/* Main hero & sign in */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 flex flex-col items-center justify-center text-center">
        {/* Security / Privacy pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-white text-stone-700 border border-stone-200 shadow-xs mb-6">
          <Lock className="w-3.5 h-3.5 text-stone-500" />
          <span>End-to-End User Isolation with Cloud Firestore</span>
        </div>

        {/* Display Typography Heading */}
        <h1 className="text-3xl sm:text-5xl font-serif tracking-tight text-stone-900 max-w-2xl leading-[1.15]">
          A mindful space to reflect, brainstorm, and converse with AI.
        </h1>

        <p className="mt-5 text-base sm:text-lg text-stone-600 max-w-xl leading-relaxed">
          Write multi-turn journal entries, explore ideas with Gemini 3.6 Flash, and preserve your thoughts in an isolated, private database.
        </p>

        {/* Sign In Card */}
        <div className="mt-8 w-full max-w-sm bg-white p-6 rounded-2xl border border-stone-200 shadow-sm text-left">
          <h2 className="text-sm font-semibold text-stone-900">Sign in to your private journal</h2>
          <p className="text-xs text-stone-500 mt-1">
            Authenticate via Google. No passwords stored in code; your documents are isolated to your unique identity.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            id="btn-google-signin"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="mt-5 w-full flex items-center justify-center gap-3 px-4 py-3 bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white font-medium text-sm rounded-xl transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Signing in...</span>
              </div>
            ) : (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3 0-.8.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15s.7 5.3 1.9 7.7l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z"
                  />
                </svg>
                <span>Continue with Google</span>
                <ArrowRight className="w-4 h-4 ml-auto text-stone-400" />
              </>
            )}
          </button>

          <div className="mt-4 pt-4 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Firestore Protected
            </span>
            <span>Gemini 3.6 Flash</span>
          </div>
        </div>

        {/* 3 Core pillars */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left w-full max-w-4xl">
          <div className="p-5 bg-white rounded-xl border border-stone-200">
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center mb-3">
              <Sparkles className="w-4 h-4 text-amber-600" />
            </div>
            <h3 className="font-semibold text-sm text-stone-900">Multi-Turn Reflections</h3>
            <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
              Converse with Gemini to explore your thinking, examine blind spots, and receive thoughtful follow-up questions.
            </p>
          </div>

          <div className="p-5 bg-white rounded-xl border border-stone-200">
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center mb-3">
              <BrainCircuit className="w-4 h-4 text-blue-600" />
            </div>
            <h3 className="font-semibold text-sm text-stone-900">Divergent Brainstorming</h3>
            <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
              Switch modes to branch out ideas, organize complex projects, and turn scattered concepts into clear roadmaps.
            </p>
          </div>

          <div className="p-5 bg-white rounded-xl border border-stone-200">
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center mb-3">
              <ListCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="font-semibold text-sm text-stone-900">Executive Summaries</h3>
            <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
              Auto-generate structured summaries and key takeaways for any conversation turn with a single click.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 text-center text-xs text-stone-500 border-t border-stone-200">
        <p>Built with Google Cloud Run, Cloud Firestore, Firebase Authentication, and Gemini API.</p>
      </footer>
    </div>
  );
};
