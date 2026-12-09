import { describe, expect, it } from 'vitest';
import { DEMO_SCENARIOS } from '../../data/demoScenarios';
import { buildIntelligenceReport } from '../intelligenceEngine';

const DEFAULT_PARAMS = {
  horizonSteps: 5,
  anomalyThresholdZ: 1.8,
  driverAdjustments: {},
};

describe('intelligenceEngine', () => {
  it('fuses disconnected CSV, JSON, and log sources into a unified intelligence report', () => {
    const finops = DEMO_SCENARIOS[0];
    const report = buildIntelligenceReport(finops.sources, finops.name, DEFAULT_PARAMS);

    expect(report.sourcesConnected).toBe(3);
    expect(report.series.length).toBeGreaterThanOrEqual(5);
    expect(report.anomalies.length).toBeGreaterThan(0);
    expect(report.correlations.length).toBeGreaterThan(0);
    expect(report.recommendations.length).toBeGreaterThan(0);
    expect(report.overallHealthScore).toBeGreaterThanOrEqual(15);
    expect(report.overallHealthScore).toBeLessThanOrEqual(99);
  });

  it('generates forecasts with 95% confidence intervals (lower95 <= predicted <= upper95)', () => {
    const infra = DEMO_SCENARIOS[1];
    const report = buildIntelligenceReport(infra.sources, infra.name, DEFAULT_PARAMS);
    const firstKey = report.series[0].key;
    const forecast = report.forecastsByMetric[firstKey];

    const futurePoints = forecast.filter((p) => p.isForecast);
    expect(futurePoints).toHaveLength(5);
    for (const pt of futurePoints) {
      expect(pt.lower95).toBeLessThanOrEqual(pt.predicted);
      expect(pt.predicted).toBeLessThanOrEqual(pt.upper95);
    }
  });

  it('attaches concurrent unstructured log events as root-cause attribution to anomalies', () => {
    const finops = DEMO_SCENARIOS[0];
    const report = buildIntelligenceReport(finops.sources, finops.name, DEFAULT_PARAMS);
    const withAttribution = report.anomalies.filter((a) => a.correlatedEvents.length > 0);
    expect(withAttribution.length).toBeGreaterThan(0);
  });

  it('propagates What-If driver adjustments into projected forecast values', () => {
    const finops = DEMO_SCENARIOS[0];
    const baseline = buildIntelligenceReport(finops.sources, finops.name, DEFAULT_PARAMS);
    const targetKey = baseline.series[0].key;

    const boosted = buildIntelligenceReport(finops.sources, finops.name, {
      ...DEFAULT_PARAMS,
      driverAdjustments: { [targetKey]: 25 },
    });

    const baseEnd = baseline.forecastsByMetric[targetKey].at(-1)!.predicted;
    const boostedEnd = boosted.forecastsByMetric[targetKey].at(-1)!.predicted;
    expect(boostedEnd).toBeGreaterThan(baseEnd);
  });
});
