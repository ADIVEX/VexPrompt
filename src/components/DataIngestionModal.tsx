import React, { useState } from 'react';
import { Database, FileCode, FileText, Plus, Trash2, Upload, X } from 'lucide-react';
import type { DataSourceKind, RawDataSource } from '../types/intelligence';
import { detectKind, summarizeSourceMetadata } from '../engine/dataParser';

interface DataIngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  sources: RawDataSource[];
  onAddSource: (src: RawDataSource) => void;
  onRemoveSource: (id: string) => void;
}

export const DataIngestionModal: React.FC<DataIngestionModalProps> = ({
  isOpen,
  onClose,
  sources,
  onAddSource,
  onRemoveSource,
}) => {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<DataSourceKind | 'auto'>('auto');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const detected = detectKind(file.name, text);
      const src = summarizeSourceMetadata(`custom-${Date.now()}`, file.name, detected, text);
      onAddSource(src);
      setError('');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddPasted = () => {
    if (!content.trim()) {
      setError('Paste CSV, JSON, or unstructured log/text data first.');
      return;
    }
    const finalName = name.trim() || `pasted_source_${sources.length + 1}.${kind === 'auto' ? 'txt' : kind}`;
    const resolvedKind = kind === 'auto' ? detectKind(finalName, content) : kind;
    const src = summarizeSourceMetadata(`custom-${Date.now()}`, finalName, resolvedKind, content);
    if (src.recordCount === 0) {
      setError('Could not parse valid records from this input. Check formatting or try Text/Log mode.');
      return;
    }
    onAddSource(src);
    setName('');
    setContent('');
    setError('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Multi-Source Data Ingestion Hub"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#0b1020] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-semibold text-white">Multi-Source Data Ingestion Hub</h2>
              <p className="text-xs text-slate-400">
                Fuse disconnected CSV, JSON, or raw unstructured logs/notes into one intelligence graph.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close data ingestion dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Connected Sources */}
        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Connected Sources ({sources.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {sources.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2.5"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-2">
                    {s.kind === 'json' ? (
                      <FileCode className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    ) : s.kind === 'csv' ? (
                      <Database className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                    )}
                    <span className="truncate text-xs font-medium text-slate-100">{s.name}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400 truncate">
                    {s.kind.toUpperCase()} • {s.recordCount} records • {s.detectedColumns.slice(0, 3).join(', ')}
                  </p>
                </div>
                <button
                  onClick={() => onRemoveSource(s.id)}
                  aria-label={`Remove ${s.name}`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 transition cursor-pointer"
                  title="Remove source"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Upload File */}
        <div className="mt-5 rounded-xl border border-dashed border-indigo-500/40 bg-indigo-500/5 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-indigo-200">Upload CSV, JSON, or Raw Log/Text File</p>
            <p className="text-xs text-slate-400">Processed 100% in-browser with automatic schema & entity detection.</p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition cursor-pointer shrink-0">
            <Upload className="h-3.5 w-3.5" />
            Choose File
            <input type="file" accept=".csv,.tsv,.json,.txt,.log" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>

        {/* Paste Raw Data */}
        <div className="mt-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Or Paste Raw / Unstructured Data
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Source name (e.g. sales_q4.csv)"
              className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as DataSourceKind | 'auto')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              <option value="auto">Auto-Detect Format</option>
              <option value="csv">Structured CSV</option>
              <option value="json">JSON Array / Object</option>
              <option value="text">Unstructured Text / Logs</option>
            </select>
          </div>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste CSV rows, JSON records, or raw incident/support logs here..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              onClick={handleAddPasted}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Fuse Into Intelligence Engine
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
