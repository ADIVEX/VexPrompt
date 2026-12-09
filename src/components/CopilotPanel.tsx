import React, { useState } from 'react';
import { Bot, KeyRound, Send, Sparkles } from 'lucide-react';
import type { CopilotMessage, GeminiDeepBrief, IntelligenceReport, RawDataSource } from '../types/intelligence';
import { askDataCopilot, generateGeminiDeepBrief } from '../engine/geminiService';

interface CopilotPanelProps {
  report: IntelligenceReport;
  sources: RawDataSource[];
  apiKey: string;
  onOpenKeyModal: () => void;
}

const QUICK_PROMPTS = [
  'Why did the biggest anomaly happen?',
  'What are the strongest cross-source patterns?',
  'Predict the next few periods for the primary metric.',
  'What P0/P1 actions should we take right now?',
];

export const CopilotPanel: React.FC<CopilotPanelProps> = ({
  report,
  sources,
  apiKey,
  onOpenKeyModal,
}) => {
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [briefLoading, setBriefLoading] = useState(false);
  const [deepBrief, setDeepBrief] = useState<GeminiDeepBrief | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSend = async (questionText?: string) => {
    const q = (questionText ?? input).trim();
    if (!q || loading) return;

    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      engine: apiKey ? 'gemini' : 'local',
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!questionText) setInput('');
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await askDataCopilot(q, report, messages, apiKey);
      const botMsg: CopilotMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        engine: res.engine,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to query Gemini API.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateBrief = async () => {
    if (!apiKey) {
      onOpenKeyModal();
      return;
    }
    setBriefLoading(true);
    setErrorMsg('');
    try {
      const brief = await generateGeminiDeepBrief(report, sources, apiKey);
      setDeepBrief(brief);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate Gemini brief.');
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Ask Your Data</h3>
            <p className="text-[11px] text-slate-400">
              {apiKey ? 'Powered by Gemini 3.5 Flash Lite' : 'Local Statistical Engine (Add Gemini Key for AI)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerateBrief}
            disabled={briefLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 transition cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {briefLoading ? 'Synthesizing...' : 'Gemini Deep Brief'}
          </button>
          <button
            onClick={onOpenKeyModal}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
              apiKey
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <KeyRound className="h-3 w-3" />
            {apiKey ? 'Key Active' : 'Add Key'}
          </button>
        </div>
      </div>

      {/* Gemini Deep Brief Card */}
      {deepBrief && (
        <div className="mt-3 rounded-xl border border-violet-500/35 bg-violet-500/10 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-violet-200 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-violet-300" />
              Gemini 3.5 Flash Lite Executive Synthesis
            </span>
            <button
              onClick={() => setDeepBrief(null)}
              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              Hide
            </button>
          </div>
          <p className="text-slate-200 leading-relaxed">{deepBrief.executiveNarrative}</p>
          {deepBrief.hiddenPatterns.length > 0 && (
            <div>
              <p className="font-semibold text-indigo-300 mt-1">Hidden Patterns:</p>
              <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                {deepBrief.hiddenPatterns.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          {deepBrief.strategicActions.length > 0 && (
            <div>
              <p className="font-semibold text-emerald-300 mt-1">Strategic Actions:</p>
              <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                {deepBrief.strategicActions.map((a, i) => (
                  <li key={i}>
                    <strong>{a.title}</strong> — {a.impact} ({a.timeframe})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Quick Prompts */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            onClick={() => handleSend(qp)}
            className="rounded-full border border-slate-700/80 bg-slate-800/60 px-2.5 py-1 text-[11px] text-slate-300 hover:border-indigo-500/50 hover:text-white transition cursor-pointer"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="mt-3 flex-1 min-h-[180px] max-h-[290px] overflow-y-auto space-y-2.5 pr-1">
        {messages.length === 0 && (
          <div className="rounded-xl border border-slate-800/70 bg-slate-950/40 p-3.5 text-xs text-slate-400">
            Ask any question about anomalies, cross-source correlations, forecasts, or recommended actions. Works offline with the local statistical engine or with Gemini 2.5 Flash.
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-xl p-3 text-xs leading-relaxed whitespace-pre-wrap ${
              m.role === 'user'
                ? 'ml-8 bg-indigo-600/25 border border-indigo-500/35 text-indigo-100'
                : 'mr-4 bg-slate-950/70 border border-slate-800 text-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
              <span className="font-semibold uppercase">
                {m.role === 'user' ? 'You' : m.engine === 'gemini' ? 'Gemini 3.5 Flash Lite' : 'Local Statistical Engine'}
              </span>
              <span>{m.timestamp}</span>
            </div>
            {m.content}
          </div>
        ))}
        {loading && (
          <div className="mr-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-indigo-300 animate-pulse">
            Analyzing fused intelligence graph...
          </div>
        )}
      </div>

      {errorMsg && <p className="mt-2 text-xs text-rose-400">{errorMsg}</p>}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          aria-label="Ask a question about your data"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about patterns, root causes, or predictions..."
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Send question"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3.5 py-2 text-white hover:bg-indigo-500 disabled:opacity-40 transition cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
