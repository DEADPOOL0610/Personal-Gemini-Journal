import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { X, Sparkles, Copy, Check, RotateCw } from 'lucide-react';
import { JournalEntry } from '../types';

interface SummaryViewerModalProps {
  entry: JournalEntry | null;
  isOpen: boolean;
  onClose: () => void;
  onRegenerateSummary: () => Promise<void>;
  isSummarizing: boolean;
}

export const SummaryViewerModal: React.FC<SummaryViewerModalProps> = ({
  entry,
  isOpen,
  onClose,
  onRegenerateSummary,
  isSummarizing,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !entry) return null;

  const handleCopy = () => {
    if (!entry.summary) return;
    navigator.clipboard.writeText(entry.summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div
        id="modal-summary-viewer"
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl border border-stone-200 overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-amber-700" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-stone-900 leading-tight">
                AI Reflection Synthesis
              </h3>
              <p className="text-xs text-stone-500 mt-0.5 truncate max-w-md">
                {entry.title || 'Untitled Entry'} • {entry.category}
              </p>
            </div>
          </div>

          <button
            id="btn-close-summary-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {entry.summary ? (
            <div className="prose prose-stone prose-sm max-w-none text-stone-800 leading-relaxed">
              <ReactMarkdown>{entry.summary}</ReactMarkdown>
            </div>
          ) : (
            <div className="text-center py-12 text-stone-500 text-sm">
              <p>No summary has been generated for this entry yet.</p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-stone-200 bg-stone-50 flex items-center justify-between">
          <button
            id="btn-modal-regenerate-summary"
            onClick={onRegenerateSummary}
            disabled={isSummarizing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white hover:bg-stone-100 border border-stone-200 rounded-lg transition-colors disabled:opacity-50"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isSummarizing ? 'animate-spin' : ''}`} />
            <span>{isSummarizing ? 'Regenerating...' : 'Regenerate'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              id="btn-modal-copy-summary"
              onClick={handleCopy}
              disabled={!entry.summary}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-stone-700 bg-white hover:bg-stone-100 border border-stone-200 rounded-lg transition-colors disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-stone-500" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              id="btn-modal-done"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-medium text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
