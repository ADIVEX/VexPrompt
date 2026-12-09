import React from 'react';
import { ArrowRight, GitCompare } from 'lucide-react';
import type { CrossCorrelation } from '../types/intelligence';

interface CorrelationMatrixProps {
  correlations: CrossCorrelation[];
}

export const CorrelationMatrix: React.FC<CorrelationMatrixProps> = ({ correlations }) => {
  if (correlations.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-5 text-sm text-slate-400">
        No significant cross-source correlations (|r| ≥ 0.42) detected yet. Connect additional metrics or time-aligned logs to uncover hidden relationships.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {correlations.slice(0, 6).map((c) => {
        const pct = Math.round(Math.abs(c.r) * 100);
        const isPos = c.direction === 'positive';
        return (
          <div
            key={c.id}
            className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-3.5 transition hover:border-indigo-500/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                <GitCompare className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                <span>{c.labelA}</span>
                <ArrowRight className="h-3 w-3 text-slate-500" />
                <span>{c.labelB}</span>
                {c.lagSteps > 0 && (
                  <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-mono text-indigo-300 border border-indigo-500/30">
                    +{c.lagSteps} step lead
                  </span>
                )}
              </div>

              <span
                className={`font-mono text-xs font-semibold px-2 py-0.5 rounded-full ${
                  isPos
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                r = {c.r > 0 ? `+${c.r}` : c.r}
              </span>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${isPos ? 'bg-emerald-400' : 'bg-rose-400'}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-400 leading-relaxed">{c.insight}</p>
          </div>
        );
      })}
    </div>
  );
};
