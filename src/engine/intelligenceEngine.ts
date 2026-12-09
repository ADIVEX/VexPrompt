import type {
  ActionRecommendation,
  AnomalyItem,
  CrossCorrelation,
  ForecastPoint,
  IntelligenceReport,
  MetricSeries,
  RawDataSource,
  ScenarioParameters,
  UnstructuredEvent,
} from '../types/intelligence';
import { parseCsvContent, parseJsonContent, parseUnstructuredText } from './dataParser';

interface RawSeriesEntry {
  key: string;
  label: string;
  sourceName: string;
  values: number[];
  labels: string[];
}

function formatMetricLabel(rawKey: string): string {
  return rawKey
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function inferUnit(key: string): string {
  const lower = key.toLowerCase();
  if (lower.includes('pct') || lower.includes('rate') || lower.includes('churn') || lower.includes('margin') || lower.includes('cpu')) {
    return '%';
  }
  if (lower.includes('rev') || lower.includes('mrr') || lower.includes('cost') || lower.includes('spend') || lower.includes('usd') || lower.includes('profit') || lower.includes('budget')) {
    return '$';
  }
  if (lower.includes('latency') || lower.includes('ms')) {
    return 'ms';
  }
  return '';
}

function computeStats(values: number[]) {
  const n = values.length;
  if (n === 0) {
    return { mean: 0, stdDev: 0, min: 0, max: 0, slope: 0, intercept: 0, rSquared: 0 };
  }

  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / Math.max(1, n);
  const stdDev = Math.sqrt(variance);
  const min = Math.min(...values);
  const max = Math.max(...values);

  const xMean = (n - 1) / 2;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - mean);
    den += (i - xMean) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = mean - slope * xMean;

  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * i;
    ssRes += (values[i] - pred) ** 2;
    ssTot += (values[i] - mean) ** 2;
  }
  const rSquared = ssTot === 0 ? 1 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));

  return { mean, stdDev, min, max, slope, intercept, rSquared };
}

function pearsonCorrelation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 3) return 0;

  const sliceA = a.slice(0, n);
  const sliceB = b.slice(0, n);
  const meanA = sliceA.reduce((s, v) => s + v, 0) / n;
  const meanB = sliceB.reduce((s, v) => s + v, 0) / n;

  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i++) {
    const da = sliceA[i] - meanA;
    const db = sliceB[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }

  const denom = Math.sqrt(denA * denB);
  return denom === 0 ? 0 : num / denom;
}

/** Generates historical trend fit and future damped forecast points with 95% confidence bands. */
function generateForecast(
  series: MetricSeries,
  horizonSteps: number,
  driverAdjustmentPct = 0
): ForecastPoint[] {
  const n = series.values.length;
  const { slope, intercept } = computeStats(series.values);

  let sse = 0;
  for (let i = 0; i < n; i++) {
    const fit = intercept + slope * i;
    sse += (series.values[i] - fit) ** 2;
  }
  const residualStdErr = Math.sqrt(sse / Math.max(1, n - 2));

  const points: ForecastPoint[] = series.values.map((val, i) => {
    const fit = intercept + slope * i;
    const band = 1.96 * residualStdErr;
    return {
      index: i,
      label: series.labels[i] ?? `T+${i + 1}`,
      actual: val,
      predicted: Number(fit.toFixed(2)),
      lower95: Number((fit - band).toFixed(2)),
      upper95: Number((fit + band).toFixed(2)),
      isForecast: false,
    };
  });

  const lastActual = series.values[n - 1] ?? 0;
  const adjustmentFactor = 1 + driverAdjustmentPct / 100;

  for (let h = 1; h <= horizonSteps; h++) {
    const idx = n - 1 + h;
    const damping = Math.pow(0.94, h - 1);
    const basePred = (lastActual + slope * h * damping) * adjustmentFactor;
    const uncertaintyMultiplier = Math.sqrt(1 + h * 0.35);
    const halfBand = 1.96 * Math.max(residualStdErr, series.stdDev * 0.25) * uncertaintyMultiplier;

    points.push({
      index: idx,
      label: `F+${h}`,
      predicted: Number(basePred.toFixed(2)),
      lower95: Number((basePred - halfBand).toFixed(2)),
      upper95: Number((basePred + halfBand).toFixed(2)),
      isForecast: true,
    });
  }

  return points;
}

function alignSeriesToTimeline(rawList: RawSeriesEntry[], primaryLabels: string[]): MetricSeries[] {
  return rawList.map((raw) => {
    const alignedValues =
      raw.values.length === primaryLabels.length
        ? raw.values
        : primaryLabels.map(
            (_, i) => raw.values[Math.min(raw.values.length - 1, Math.floor((i / primaryLabels.length) * raw.values.length))] ?? 0
          );

    const stats = computeStats(alignedValues);
    const latest = alignedValues[alignedValues.length - 1] ?? 0;
    const previous = alignedValues[alignedValues.length - 2] ?? latest;
    const deltaPct = previous === 0 ? 0 : ((latest - previous) / Math.abs(previous)) * 100;
    const first = alignedValues[0] ?? 0;
    const growthPct = first === 0 ? 0 : ((latest - first) / Math.abs(first)) * 100;
    const volatility = stats.mean === 0 ? 0 : (stats.stdDev / Math.abs(stats.mean)) * 100;
    const healthScore = Math.max(25, Math.min(99, Math.round(92 - Math.min(45, volatility * 0.7))));

    return {
      key: raw.key,
      label: raw.label,
      sourceName: raw.sourceName,
      unit: inferUnit(raw.label),
      values: alignedValues,
      labels: primaryLabels,
      mean: Number(stats.mean.toFixed(2)),
      stdDev: Number(stats.stdDev.toFixed(2)),
      min: Number(stats.min.toFixed(2)),
      max: Number(stats.max.toFixed(2)),
      latest: Number(latest.toFixed(2)),
      previous: Number(previous.toFixed(2)),
      deltaPct: Number(deltaPct.toFixed(1)),
      trendSlope: Number(stats.slope.toFixed(3)),
      rSquared: Number(stats.rSquared.toFixed(2)),
      growthPct: Number(growthPct.toFixed(1)),
      volatility: Number(volatility.toFixed(1)),
      healthScore,
    };
  });
}

function detectCrossCorrelations(series: MetricSeries[]): CrossCorrelation[] {
  const correlations: CrossCorrelation[] = [];

  for (let i = 0; i < series.length; i++) {
    for (let j = i + 1; j < series.length; j++) {
      const a = series[i];
      const b = series[j];
      const r0 = pearsonCorrelation(a.values, b.values);
      const rLead = a.values.length > 4 ? pearsonCorrelation(a.values.slice(0, -1), b.values.slice(1)) : 0;

      const useLead = Math.abs(rLead) > Math.abs(r0) + 0.08;
      const bestR = useLead ? rLead : r0;
      const absR = Math.abs(bestR);

      if (absR >= 0.42) {
        const strength = absR >= 0.72 ? 'strong' : absR >= 0.55 ? 'moderate' : 'weak';
        const direction = bestR >= 0 ? 'positive' : 'negative';
        const lagSteps = useLead ? 1 : 0;

        correlations.push({
          id: `corr-${i}-${j}`,
          metricA: a.key,
          metricB: b.key,
          labelA: a.label,
          labelB: b.label,
          r: Number(bestR.toFixed(2)),
          lagSteps,
          strength,
          direction,
          insight:
            lagSteps === 1
              ? `${a.label} acts as a leading indicator for ${b.label} (+1 step lag, r = ${bestR.toFixed(2)}).`
              : `${a.label} and ${b.label} move ${direction === 'positive' ? 'together' : 'inversely'} (r = ${bestR.toFixed(2)}).`,
        });
      }
    }
  }

  return correlations.sort((x, y) => Math.abs(y.r) - Math.abs(x.r));
}

function detectAnomalies(
  series: MetricSeries[],
  events: UnstructuredEvent[],
  zThresh: number
): AnomalyItem[] {
  const anomalies: AnomalyItem[] = [];

  for (const s of series) {
    if (s.stdDev === 0) continue;
    s.values.forEach((val, idx) => {
      const z = (val - s.mean) / s.stdDev;
      if (Math.abs(z) >= zThresh) {
        const deviationPct = s.mean === 0 ? 0 : ((val - s.mean) / Math.abs(s.mean)) * 100;
        const correlatedEvents = events.filter((evt) => Math.abs(evt.alignedIndex - idx) <= 1);
        const severity: 'critical' | 'warning' = Math.abs(z) >= zThresh + 0.65 ? 'critical' : 'warning';

        const eventHint =
          correlatedEvents.length > 0
            ? ` Aligned with ${correlatedEvents.length} unstructured signal(s): "${correlatedEvents[0].summary.slice(0, 75)}..."`
            : ' No direct text log matched; likely structural or upstream shift.';

        anomalies.push({
          id: `anom-${s.key}-${idx}`,
          metricKey: s.key,
          metricLabel: s.label,
          index: idx,
          label: s.labels[idx] ?? `Step ${idx + 1}`,
          value: Number(val.toFixed(2)),
          expected: s.mean,
          zScore: Number(z.toFixed(2)),
          deviationPct: Number(deviationPct.toFixed(1)),
          severity,
          explanation: `${s.label} hit ${val}${s.unit} (${deviationPct > 0 ? '+' : ''}${deviationPct.toFixed(1)}% vs baseline ${s.mean}${s.unit}, z=${z.toFixed(2)}).${eventHint}`,
          correlatedEvents,
        });
      }
    });
  }

  return anomalies.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));
}

function generateRecommendations(
  series: MetricSeries[],
  anomalies: AnomalyItem[],
  correlations: CrossCorrelation[],
  horizonSteps: number
): ActionRecommendation[] {
  const recommendations: ActionRecommendation[] = [];

  if (anomalies.length > 0) {
    const topAnom = anomalies[0];
    recommendations.push({
      id: 'rec-anom-1',
      priority: topAnom.severity === 'critical' ? 'P0' : 'P1',
      title: `Investigate & Stabilize ${topAnom.metricLabel} Spike at ${topAnom.label}`,
      rationale: topAnom.explanation,
      expectedImpact: `Reduces operational variance by ~${Math.min(42, Math.round(Math.abs(topAnom.deviationPct) * 0.6))}%`,
      confidencePct: 88,
      category: 'Anomaly Mitigation',
    });
  }

  if (correlations.length > 0) {
    const topCorr = correlations[0];
    recommendations.push({
      id: 'rec-corr-1',
      priority: 'P1',
      title: `Set Automated Early-Warning Trigger on ${topCorr.labelA}`,
      rationale: `${topCorr.insight} Monitoring ${topCorr.labelA} provides proactive visibility before ${topCorr.labelB} degrades.`,
      expectedImpact: 'Enables proactive intervention 1 cycle ahead of downstream impact',
      confidencePct: Math.min(95, Math.round(Math.abs(topCorr.r) * 100)),
      category: 'Cost & Risk',
    });
  }

  const positiveGrower = series.find((s) => s.growthPct > 5 && !s.key.includes('unstructured'));
  if (positiveGrower) {
    recommendations.push({
      id: 'rec-growth-1',
      priority: 'P2',
      title: `Capitalize on ${positiveGrower.label} Momentum (+${positiveGrower.growthPct}%)`,
      rationale: `Forecast model projects sustained trajectory (R²=${positiveGrower.rSquared}) over the next ${horizonSteps} periods.`,
      expectedImpact: `Projected +${Math.max(4, Math.round(positiveGrower.growthPct * 0.35))}% upside if driver capacity is maintained`,
      confidencePct: Math.max(68, Math.round(positiveGrower.rSquared * 92)),
      category: 'Growth Opportunity',
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: 'rec-default-1',
      priority: 'P2',
      title: 'Maintain Baseline Telemetry & Expand Unstructured Log Coverage',
      rationale: 'Current metrics are operating within normal statistical bounds with no severe outliers.',
      expectedImpact: 'Improves causal attribution accuracy across disconnected sources',
      confidencePct: 82,
      category: 'Data Quality',
    });
  }

  return recommendations;
}

function synthesizeSummary(
  series: MetricSeries[],
  events: UnstructuredEvent[],
  correlations: CrossCorrelation[],
  anomalies: AnomalyItem[],
  sourceCount: number
): string[] {
  const summary: string[] = [];

  if (series.length > 0) {
    const topMover = [...series].sort((a, b) => Math.abs(b.growthPct) - Math.abs(a.growthPct))[0];
    summary.push(
      `Analyzed ${series.length} metric streams and ${events.length} unstructured signals across ${sourceCount} disconnected sources.`
    );
    summary.push(
      `Primary trajectory: ${topMover.label} shifted ${topMover.growthPct > 0 ? '+' : ''}${topMover.growthPct}% overall (R²=${topMover.rSquared}).`
    );
  }
  if (correlations.length > 0) {
    summary.push(`Strongest cross-source link: ${correlations[0].insight}`);
  }
  if (anomalies.length > 0) {
    summary.push(
      `Detected ${anomalies.length} statistical anomaly point(s); highest severity at ${anomalies[0].label} on ${anomalies[0].metricLabel} (z=${anomalies[0].zScore}).`
    );
  }

  return summary;
}

/**
 * Fuses disconnected CSV, JSON, and unstructured text sources into a unified
 * predictive intelligence report with forecasts, anomalies, correlations, and actions.
 */
export function buildIntelligenceReport(
  sources: RawDataSource[],
  scenarioTitle: string,
  params: ScenarioParameters
): IntelligenceReport {
  let primaryLabels: string[] = [];
  const rawSeriesList: RawSeriesEntry[] = [];

  for (const src of sources) {
    if (src.kind === 'csv' || src.kind === 'json') {
      const parsed = src.kind === 'csv' ? parseCsvContent(src.content) : parseJsonContent(src.content);
      if (parsed.labels.length > primaryLabels.length) {
        primaryLabels = parsed.labels;
      }
      for (const [col, values] of Object.entries(parsed.numericColumns)) {
        rawSeriesList.push({
          key: `${src.id}__${col}`,
          label: formatMetricLabel(col),
          sourceName: src.name,
          values,
          labels: parsed.labels,
        });
      }
    }
  }

  if (primaryLabels.length === 0) {
    primaryLabels = Array.from({ length: 14 }, (_, i) => `Day ${i + 1}`);
  }

  const allEvents: UnstructuredEvent[] = sources
    .filter((src) => src.kind === 'text')
    .flatMap((src) => parseUnstructuredText(src.content, src.name, primaryLabels));

  if (allEvents.length > 0 && primaryLabels.length > 0) {
    const incidentSignal = new Array<number>(primaryLabels.length).fill(0);
    allEvents.forEach((evt) => {
      const idx = Math.max(0, Math.min(primaryLabels.length - 1, evt.alignedIndex));
      if (evt.severity === 'critical') incidentSignal[idx] += 3;
      else if (evt.severity === 'warning') incidentSignal[idx] += 1.5;
      else if (evt.severity === 'positive') incidentSignal[idx] -= 0.5;
      else incidentSignal[idx] += 0.25;
    });
    rawSeriesList.push({
      key: 'unstructured__risk_signal',
      label: 'Log Risk Intensity',
      sourceName: 'Unstructured Text Fusion',
      values: incidentSignal.map((v) => Number(Math.max(0, v).toFixed(2))),
      labels: primaryLabels,
    });
  }

  const series = alignSeriesToTimeline(rawSeriesList, primaryLabels);
  const correlations = detectCrossCorrelations(series);

  const forecastsByMetric: Record<string, ForecastPoint[]> = {};
  for (const s of series) {
    let effectiveAdj = params.driverAdjustments[s.key] ?? 0;
    for (const [driverKey, driverAdj] of Object.entries(params.driverAdjustments)) {
      if (driverKey === s.key || driverAdj === 0) continue;
      const corr = correlations.find(
        (c) => (c.metricA === driverKey && c.metricB === s.key) || (c.metricB === driverKey && c.metricA === s.key)
      );
      if (corr) effectiveAdj += driverAdj * corr.r * 0.65;
    }
    forecastsByMetric[s.key] = generateForecast(s, params.horizonSteps, effectiveAdj);
  }

  const anomalies = detectAnomalies(series, allEvents, params.anomalyThresholdZ);

  const criticalCount =
    anomalies.filter((a) => a.severity === 'critical').length +
    allEvents.filter((e) => e.severity === 'critical').length;
  const avgMetricHealth = series.length > 0 ? series.reduce((sum, s) => sum + s.healthScore, 0) / series.length : 85;
  const overallHealthScore = Math.max(15, Math.min(99, Math.round(avgMetricHealth - criticalCount * 4.5)));

  const riskLevel: IntelligenceReport['riskLevel'] =
    overallHealthScore < 50 ? 'CRITICAL' : overallHealthScore < 70 ? 'HIGH' : overallHealthScore < 85 ? 'MODERATE' : 'LOW';

  const executiveSummary = synthesizeSummary(series, allEvents, correlations, anomalies, sources.length);
  const recommendations = generateRecommendations(series, anomalies, correlations, params.horizonSteps);
  const totalRecordsAnalyzed = sources.reduce((sum, s) => sum + s.recordCount, 0) + allEvents.length;

  return {
    generatedAt: new Date().toISOString(),
    scenarioTitle,
    overallHealthScore,
    riskLevel,
    totalRecordsAnalyzed,
    sourcesConnected: sources.length,
    timelineLabels: primaryLabels,
    series,
    forecastsByMetric,
    anomalies,
    correlations,
    unstructuredEvents: allEvents,
    executiveSummary,
    recommendations,
  };
}
