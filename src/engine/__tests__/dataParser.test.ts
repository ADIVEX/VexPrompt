import { describe, expect, it } from 'vitest';
import {
  detectKind,
  parseCsvContent,
  parseJsonContent,
  parseUnstructuredText,
  summarizeSourceMetadata,
} from '../dataParser';

describe('dataParser', () => {
  it('parses CSV with currency, percentages, and quoted fields', () => {
    const csv = [
      'date,revenue,churn_pct',
      '2026-11-01,"$1,200",1.5%',
      '2026-11-02,"$1,450",1.2%',
      '2026-11-03,"$1,600",1.1%',
    ].join('\n');

    const res = parseCsvContent(csv);
    expect(res.rowCount).toBe(3);
    expect(res.labels).toEqual(['2026-11-01', '2026-11-02', '2026-11-03']);
    expect(res.numericColumns.revenue).toEqual([1200, 1450, 1600]);
    expect(res.numericColumns.churn_pct).toEqual([1.5, 1.2, 1.1]);
  });

  it('parses nested and wrapped JSON arrays', () => {
    const json = JSON.stringify({
      records: [
        { day: 'Day 1', metrics: { latency: 120, errors: 1 } },
        { day: 'Day 2', metrics: { latency: 240, errors: 5 } },
      ],
    });

    const res = parseJsonContent(json);
    expect(res.rowCount).toBe(2);
    expect(res.labels).toEqual(['Day 1', 'Day 2']);
    expect(res.numericColumns.metrics_latency).toEqual([120, 240]);
    expect(res.numericColumns.metrics_errors).toEqual([1, 5]);
  });

  it('returns empty result on invalid JSON', () => {
    const res = parseJsonContent('{bad json');
    expect(res.rowCount).toBe(0);
    expect(res.numericColumns).toEqual({});
  });

  it('extracts severity, sentiment, category, and aligned timeline index from unstructured logs', () => {
    const logs = [
      '2026-11-01 INFO: Routine deploy completed.',
      '2026-11-02 CRITICAL: Payment gateway timeout 500 outage detected.',
      '2026-11-03 POSITIVE: System recovered and record throughput achieved.',
    ].join('\n');

    const events = parseUnstructuredText(logs, 'ops.log', ['2026-11-01', '2026-11-02', '2026-11-03']);
    expect(events).toHaveLength(3);
    expect(events[1].severity).toBe('critical');
    expect(events[1].sentimentScore).toBeLessThan(0);
    expect(events[1].alignedIndex).toBe(1);
    expect(events[2].severity).toBe('positive');
    expect(events[2].sentimentScore).toBeGreaterThan(0);
  });

  it('auto-detects CSV, JSON, and unstructured text formats', () => {
    expect(detectKind('data.csv', 'a,b\n1,2')).toBe('csv');
    expect(detectKind('raw.txt', '[{"a":1},{"a":2}]')).toBe('json');
    expect(detectKind('notes.log', 'Server latency spiked on Tuesday.')).toBe('text');
  });

  it('summarizes source metadata accurately', () => {
    const meta = summarizeSourceMetadata('id-1', 'metrics.csv', 'csv', 'day,val\nD1,10\nD2,20');
    expect(meta.recordCount).toBe(2);
    expect(meta.detectedColumns).toEqual(['val']);
  });
});
