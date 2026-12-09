import React from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import type { MetricSeries, ScenarioParameters } from '../types/intelligence';

interface ScenarioSimulatorProps {
  series: MetricSeries[];
  params: ScenarioParameters;
  onChange: (next: ScenarioParameters) => void;
  onReset: () => void;
}

export const ScenarioSimulator: React.FC<ScenarioSimulatorProps> = ({
  series,
  params,
  onChange,
  onReset,
}) => {
  const controllableSeries = series
    .filter((s) => !s.key.includes('unstructured'))
    .slice(0, 4);

  const hasAdjustments =
    Object.values(params.driverAdjustments).some((v) => v !== 0) ||
    params.horizonSteps !== 5 ||
    params.anomalyThresholdZ !== 1.8;

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-slate-100">What-If Decision Simulator</h3>
        </div>
        {hasAdjustments && (
          <button
            onClick={onReset}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Forecast Horizon</span>
            <span className="font-mono font-semibold text-indigo-300">+{params.horizonSteps} steps</span>
          </div>
          <input
            type="range"
            min={3}
            max={12}
            step={1}
            value={params.horizonSteps}
            onChange={(e) => onChange({ ...params, horizonSteps: Number(e.target.value) })}
            className="w-full accent-indigo-500 cursor-pointer"
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Anomaly Sensitivity (Z)</span>
            <span className="font-mono font-semibold text-amber-300">{params.anomalyThresholdZ.toFixed(1)}σ</span>
          </div>
          <input
            type="range"
            min={1.4}
            max={3.0}
            step={0.1}
            value={params.anomalyThresholdZ}
            onChange={(e) => onChange({ ...params, anomalyThresholdZ: Number(e.target.value) })}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
      </div>

      {controllableSeries.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Driver Perturbations (Propagates via Cross-Correlations)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {controllableSeries.map((s) => {
              const val = params.driverAdjustments[s.key] ?? 0;
              return (
                <div key={s.key} className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-2.5">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300 truncate pr-2">{s.label}</span>
                    <span
                      className={`font-mono font-semibold ${
                        val > 0 ? 'text-emerald-400' : val < 0 ? 'text-rose-400' : 'text-slate-400'
                      }`}
                    >
                      {val > 0 ? `+${val}%` : `${val}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    step={5}
                    value={val}
                    onChange={(e) =>
                      onChange({
                        ...params,
                        driverAdjustments: {
                          ...params.driverAdjustments,
                          [s.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-violet-500 cursor-pointer"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
