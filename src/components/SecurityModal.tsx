import React from 'react';
import { X, ShieldCheck, Lock, Key, Database, Cpu, CheckCircle } from 'lucide-react';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div
        id="modal-security-architecture"
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-stone-900 leading-tight">
                Security Architecture & Threat Model
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                5-Zone Defense, Owner-Bound Firestore Isolation & Secret Management
              </p>
            </div>
          </div>

          <button
            id="btn-close-security-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs text-stone-700 leading-relaxed">
          {/* Threat Model Summary Table */}
          <div>
            <h4 className="font-semibold text-xs text-stone-900 uppercase tracking-wider mb-2">
              Agentic Threat Model Summary Table
            </h4>
            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-stone-100 text-stone-800 font-semibold border-b border-stone-200">
                  <tr>
                    <th className="p-2.5">Threat Zone</th>
                    <th className="p-2.5">Identified Risk</th>
                    <th className="p-2.5">Implemented Countermeasure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 bg-white">
                  <tr>
                    <td className="p-2.5 font-medium text-stone-900">1. Input Surfaces</td>
                    <td className="p-2.5">Untrusted payloads, oversized prompt injection, malicious formatting</td>
                    <td className="p-2.5">Strict schema validation, 10MB payload cap, zero-crash undefined-stripping</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-stone-900">2. Planning & Reasoning</td>
                    <td className="p-2.5">System prompt overriding, unauthorized prompt jailbreaking</td>
                    <td className="p-2.5">Bounded persona instructions, immutable system guidelines, separation of data & prompt</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-stone-900">3. AI Execution</td>
                    <td className="p-2.5">Model outage, quota depletion, rate limit denial-of-service</td>
                    <td className="p-2.5">Multi-tier model fallback ladder (gemini-3.6-flash → gemini-3.1-flash-lite → dynamic fallback)</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-stone-900">4. Memory & State</td>
                    <td className="p-2.5">Cross-user data leakage, unauthorized reads/writes to reflections</td>
                    <td className="p-2.5">Owner-bound Firestore Security Rules enforcing <code>request.auth.uid == userId</code></td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-stone-900">5. Secret Management</td>
                    <td className="p-2.5">API key exposure in client bundles or public repositories</td>
                    <td className="p-2.5">Zero hardcoded keys; server-side proxy via Secret Manager / environment variables</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Firestore Security Rules Block */}
          <div>
            <h4 className="font-semibold text-xs text-stone-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-stone-600" />
              Active Firestore Security Rules (Zero Insecure Defaults)
            </h4>
            <div className="bg-stone-900 text-stone-100 p-3.5 rounded-xl font-mono text-[11px] overflow-x-auto">
              <pre>{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User-isolated documents & subcollections
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}`}</pre>
            </div>
            <p className="text-[11px] text-stone-500 mt-1.5">
              No user can ever query or write to another user's journal entries or reflection history.
            </p>
          </div>

          {/* Core Guarantees */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl">
              <div className="flex items-center gap-2 font-medium text-stone-900 mb-1">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Federated Identity</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Authentication is outsourced entirely to Google via Firebase Auth. No raw passwords are stored or handled in application code.
              </p>
            </div>

            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl">
              <div className="flex items-center gap-2 font-medium text-stone-900 mb-1">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Server-Side AI Proxy</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Gemini API calls are negotiated strictly by the Express backend. Client browsers never receive the Gemini API Key.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-stone-200 bg-stone-50 flex justify-end">
          <button
            id="btn-close-security-modal-footer"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
