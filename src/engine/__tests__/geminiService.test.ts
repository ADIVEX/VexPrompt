import { describe, expect, it } from 'vitest';
import { DEMO_SCENARIOS } from '../../data/demoScenarios';
import { askDataCopilot } from '../geminiService';
import { buildIntelligenceReport } from '../intelligenceEngine';

describe('geminiService local fallback', () => {
  const report = buildIntelligenceReport(DEMO_SCENARIOS[0].sources, DEMO_SCENARIOS[0].name, {
    horizonSteps: 5,
    anomalyThresholdZ: 1.8,
    driverAdjustments: {},
  });

  it('answers anomaly questions locally when no API key is provided', async () => {
    const res = await askDataCopilot('Why did the anomaly happen?', report, [], '');
    expect(res.engine).toBe('local');
    expect(res.answer).toContain('anomaly');
  });

  it('answers forecast questions locally with predicted values and 95% CI', async () => {
    const res = await askDataCopilot('Predict the next periods', report, [], '');
    expect(res.engine).toBe('local');
    expect(res.answer).toContain('95% CI');
  });

  it('answers correlation and action questions locally', async () => {
    const corrRes = await askDataCopilot('What patterns correlate?', report, [], '');
    expect(corrRes.engine).toBe('local');
    expect(corrRes.answer.length).toBeGreaterThan(20);

    const actRes = await askDataCopilot('What actions do you recommend?', report, [], '');
    expect(actRes.engine).toBe('local');
    expect(actRes.answer).toContain('recommended actions');
  });
});
