import React from 'react';
import { Trash2, AlertTriangle, X } from 'lucide-react';
import { JournalEntry } from '../types';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  entry: JournalEntry | null;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isDeleting: boolean;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  entry,
  onClose,
  onConfirm,
  isDeleting,
}) => {
  if (!isOpen || !entry) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        id="modal-delete-confirmation"
        className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-stone-200 overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-stone-900 leading-tight">
                Delete Reflection
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                This action cannot be undone
              </p>
            </div>
          </div>

          <button
            id="btn-close-delete-modal"
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-3">
          <p className="text-xs text-stone-600 leading-relaxed">
            Are you sure you want to permanently delete{' '}
            <strong className="text-stone-900 font-semibold font-serif text-sm">
              "{entry.title || 'Untitled Entry'}"
            </strong>
            ? All conversation turns, thoughts, and AI reflections will be removed from your secure Firestore database.
          </p>

          <div className="p-3 bg-stone-100/80 rounded-xl border border-stone-200/80 text-[11px] text-stone-500 flex items-center justify-between">
            <span>Category: <strong className="text-stone-700 font-medium">{entry.category || 'General'}</strong></span>
            <span>{entry.turnsCount} {entry.turnsCount === 1 ? 'turn' : 'turns'}</span>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="px-6 py-3.5 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2.5">
          <button
            id="btn-cancel-delete"
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 text-xs font-medium text-stone-700 bg-white hover:bg-stone-100 border border-stone-300 rounded-xl transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            id="btn-confirm-delete"
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-xl transition-colors shadow-xs disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Reflection</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
