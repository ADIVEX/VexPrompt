import React, { useState } from 'react';
import type { AnomalyItem, ForecastPoint, MetricSeries } from '../types/intelligence';

interface ForecastChartProps {
  series: MetricSeries;
  points: ForecastPoint[];
  anomalies: AnomalyItem[];
}

function formatVal(val: number, unit: string): string {
  const abs = Math.abs(val);
  const formatted =
    abs >= 10000
      ? `${(val / 1000).toFixed(1)}k`
      : Number.isInteger(val)
        ? val.toLocaleString()
        : val.toFixed(1);
  if (unit === '$') return `$${formatted}`;
  if (unit === '%' || unit === 'ms') return `${formatted}${unit}`;
  return formatted;
}

export const ForecastChart: React.FC<ForecastChartProps> = ({ series, points, anomalies }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 280;
  const pad = { top: 24, right: 20, bottom: 34, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals: number[] = [];
  points.forEach((p) => {
    if (p.actual !== undefined) allVals.push(p.actual);
    allVals.push(p.predicted, p.lower95, p.upper95);
  });
  const rawMin = allVals.length ? Math.min(...allVals) : 0;
  const rawMax = allVals.length ? Math.max(...allVals) : 100;
  const span = Math.max(1e-3, rawMax - rawMin);
  const minY = rawMin - span * 0.12;
  const maxY = rawMax + span * 0.12;
  const yTicks = [0, 0.33, 0.66, 1].map((t) => minY + (maxY - minY) * t);

  const xFor = (i: number) => {
    if (points.length <= 1) return pad.left + plotW / 2;
    return pad.left + (i / (points.length - 1)) * plotW;
  };

  const yFor = (val: number) => {
    const ratio = (val - minY) / Math.max(1e-6, maxY - minY);
    return pad.top + plotH - ratio * plotH;
  };

  const actualPoints = points.filter((p) => p.actual !== undefined);
  const forecastStartIdx = Math.max(0, actualPoints.length - 1);

  const actualPath = actualPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(p.index).toFixed(1)} ${yFor(p.actual!).toFixed(1)}`)
    .join(' ');

  const actualAreaPath =
    actualPoints.length > 1
      ? `${actualPath} L ${xFor(actualPoints[actualPoints.length - 1].index).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xFor(actualPoints[0].index).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : '';

  const forecastPoints = points.slice(forecastStartIdx);
  const forecastPath = forecastPoints
    .map((p, idx) => {
      const yVal = idx === 0 && p.actual !== undefined ? p.actual : p.predicted;
      return `${idx === 0 ? 'M' : 'L'} ${xFor(p.index).toFixed(1)} ${yFor(yVal).toFixed(1)}`;
    })
    .join(' ');

  const ciAreaPath = (() => {
    if (forecastPoints.length < 2) return '';
    const upper = forecastPoints
      .map((p, idx) => {
        const yVal = idx === 0 && p.actual !== undefined ? p.actual : p.upper95;
        return `${idx === 0 ? 'M' : 'L'} ${xFor(p.index).toFixed(1)} ${yFor(yVal).toFixed(1)}`;
      })
      .join(' ');
    const lower = [...forecastPoints]
      .reverse()
      .map((p) => {
        const yVal = p.index === forecastStartIdx && p.actual !== undefined ? p.actual : p.lower95;
        return `L ${xFor(p.index).toFixed(1)} ${yFor(yVal).toFixed(1)}`;
      })
      .join(' ');
    return `${upper} ${lower} Z`;
  })();

  const anomalyMap = new Map<number, AnomalyItem>();
  anomalies.filter((a) => a.metricKey === series.key).forEach((a) => anomalyMap.set(a.index, a));

  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;
  const activeAnomaly = hoverIdx !== null ? anomalyMap.get(hoverIdx) : undefined;

  return (
    <div className="relative w-full select-none">
      <svg
        role="img"
        aria-label={`Predictive forecast chart for ${series.label}`}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="ciGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="actualGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>

        {/* Subtle horizontal grid */}
        {yTicks.map((tick, i) => {
          const y = yFor(tick);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255, 255, 255, 0.06)"
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-mono"
              >
                {formatVal(tick, series.unit)}
              </text>
            </g>
          );
        })}

        {/* Forecast Divider */}
        {actualPoints.length > 0 && forecastPoints.length > 1 && (
          <g>
            <line
              x1={xFor(forecastStartIdx)}
              x2={xFor(forecastStartIdx)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="rgba(167, 139, 250, 0.3)"
              strokeDasharray="4 4"
            />
            <text
              x={xFor(forecastStartIdx) + 8}
              y={pad.top + 12}
              className="fill-violet-300/80 text-[10px] font-medium"
            >
              Forecast →
            </text>
          </g>
        )}

        {/* Area fills */}
        {actualAreaPath && <path d={actualAreaPath} fill="url(#areaFill)" />}
        {ciAreaPath && <path d={ciAreaPath} fill="url(#ciGrad)" />}

        {/* Lines */}
        {actualPath && (
          <path
            d={actualPath}
            fill="none"
            stroke="url(#actualGrad)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {forecastPath && (
          <path
            d={forecastPath}
            fill="none"
            stroke="#c084fc"
            strokeWidth={2.2}
            strokeDasharray="5 4"
            strokeLinecap="round"
          />
        )}

        {/* Points */}
        {points.map((p) => {
          const cx = xFor(p.index);
          const cy = yFor(p.actual !== undefined ? p.actual : p.predicted);
          const anom = anomalyMap.get(p.index);
          const isHovered = hoverIdx === p.index;

          return (
            <g key={p.index}>
              {anom && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 9 : 7}
                  fill={anom.severity === 'critical' ? 'rgba(244, 63, 94, 0.22)' : 'rgba(245, 158, 11, 0.22)'}
                  stroke={anom.severity === 'critical' ? '#fb7185' : '#fbbf24'}
                  strokeWidth={1.5}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 4.5 : anom ? 3.8 : 2.8}
                fill={
                  anom
                    ? anom.severity === 'critical'
                      ? '#f43f5e'
                      : '#f59e0b'
                    : p.isForecast
                      ? '#c084fc'
                      : '#38bdf8'
                }
                stroke="#060913"
                strokeWidth={1.5}
              />
              <rect
                x={cx - plotW / Math.max(1, points.length * 2)}
                y={pad.top}
                width={plotW / Math.max(1, points.length)}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(p.index)}
              />
            </g>
          );
        })}

        {/* X Labels */}
        {points.map((p, idx) => {
          const step = Math.max(1, Math.ceil(points.length / 7));
          if (idx % step !== 0 && idx !== points.length - 1) return null;
          return (
            <text
              key={p.index}
              x={xFor(p.index)}
              y={height - 10}
              textAnchor="middle"
              className={`text-[10px] font-mono ${p.isForecast ? 'fill-violet-300/80' : 'fill-slate-500'}`}
            >
              {p.label}
            </text>
          );
        })}

        {activePoint && (
          <line
            x1={xFor(activePoint.index)}
            x2={xFor(activePoint.index)}
            y1={pad.top}
            y2={height - pad.bottom}
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth={1}
          />
        )}
      </svg>

      {/* Clean Legend + Hover Readout */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        {activePoint ? (
          <div className="flex flex-wrap items-center gap-3 text-slate-200">
            <span className="font-mono font-semibold text-indigo-300">{activePoint.label}</span>
            {activePoint.actual !== undefined && (
              <span>
                Actual: <strong className="text-sky-300">{formatVal(activePoint.actual, series.unit)}</strong>
              </span>
            )}
            <span>
              {activePoint.isForecast ? 'Forecast:' : 'Trend:'}{' '}
              <strong className="text-violet-300">{formatVal(activePoint.predicted, series.unit)}</strong>
            </span>
            <span className="text-slate-400">
              95% CI: {formatVal(activePoint.lower95, series.unit)} – {formatVal(activePoint.upper95, series.unit)}
            </span>
            {activeAnomaly && (
              <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                Anomaly (z={activeAnomaly.zScore})
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-400" /> Historical
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-violet-400" /> Forecast &amp; 95% CI
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" /> Anomaly
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
