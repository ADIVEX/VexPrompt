import React from 'react';
import { AlertTriangle, FileText, ShieldCheck } from 'lucide-react';
import type { AnomalyItem } from '../types/intelligence';

interface AnomalyRadarProps {
  anomalies: AnomalyItem[];
  onSelectMetric?: (metricKey: string) => void;
}

export const AnomalyRadar: React.FC<AnomalyRadarProps> = ({ anomalies, onSelectMetric }) => {
  if (anomalies.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-sm text-emerald-200">
        <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
        <div>
          <p className="font-medium">All Signals Within Normal Bounds</p>
          <p className="text-xs text-emerald-300/70 mt-0.5">
            No statistical outliers exceeded the current Z-score threshold. Lower the sensitivity threshold in the simulator to inspect subtle shifts.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {anomalies.slice(0, 6).map((a) => {
        const isCritical = a.severity === 'critical';
        return (
          <div
            key={a.id}
            role="button"
            tabIndex={0}
            aria-label={`Inspect ${a.metricLabel} anomaly at ${a.label}`}
            onClick={() => onSelectMetric?.(a.metricKey)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectMetric?.(a.metricKey);
              }
            }}
            className={`cursor-pointer rounded-xl border p-3.5 transition focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isCritical
                ? 'border-rose-500/35 bg-rose-500/5 hover:border-rose-500/60'
                : 'border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`h-4 w-4 shrink-0 ${isCritical ? 'text-rose-400' : 'text-amber-400'}`}
                />
                <span className="text-sm font-semibold text-slate-100">{a.metricLabel}</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                  {a.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    isCritical ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  z = {a.zScore} ({a.deviationPct > 0 ? `+${a.deviationPct}%` : `${a.deviationPct}%`})
                </span>
              </div>
            </div>

            <p className="mt-2 text-xs text-slate-300 leading-relaxed">{a.explanation}</p>

            {a.correlatedEvents.length > 0 && (
              <div className="mt-2.5 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-indigo-300 mb-1">
                  <FileText className="h-3 w-3" />
                  Root-Cause Attribution ({a.correlatedEvents[0].sourceName})
                </div>
                <p className="text-[11px] text-slate-400 font-mono truncate">
                  {a.correlatedEvents[0].rawLine}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
