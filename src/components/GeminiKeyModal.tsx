import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, X } from 'lucide-react';

interface GeminiKeyModalProps {
  isOpen: boolean;
  currentKey: string;
  onSave: (key: string) => void;
  onClose: () => void;
}

export const GeminiKeyModal: React.FC<GeminiKeyModalProps> = ({
  isOpen,
  currentKey,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState(currentKey);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Google Gemini AI Configuration"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#0b1020] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-indigo-400" />
            <h2 className="text-sm font-semibold text-white">Google Gemini AI Configuration</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Gemini configuration dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-300 leading-relaxed">
          SynapseIQ runs all forecasting, Z-score anomaly detection, and Pearson correlations locally in your browser. Adding a{' '}
          <strong className="text-indigo-300">Google AI Studio (Gemini 3.5 Flash Lite)</strong> API key unlocks deep executive synthesis and free-form natural language reasoning.
        </p>

        <div className="mt-4">
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Gemini API Key (stored locally in your browser)
          </label>
          <input
            type="password"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
          />
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
          >
            Get a free key from Google AI Studio <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          {currentKey && (
            <button
              onClick={() => {
                setDraft('');
                onSave('');
                onClose();
              }}
              className="rounded-xl border border-rose-500/40 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10 cursor-pointer"
            >
              Clear Key
            </button>
          )}
          <button
            onClick={() => {
              onSave(draft.trim());
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Save Key
          </button>
        </div>
      </div>
    </div>
  );
};
