import type { DataSourceKind, RawDataSource, UnstructuredEvent } from '../types/intelligence';

export interface ParsedTabularResult {
  labels: string[];
  numericColumns: Record<string, number[]>;
  rowCount: number;
}

const DATE_KEY_CANDIDATES = ['date', 'day', 'time', 'timestamp', 'period', 'month', 'week', 'label', 'step'];

function cleanNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  // Strip currency symbols, commas, percent signs
  const normalized = trimmed.replace(/[$€£¥,%]/g, '').replace(/\s+/g, '');
  if (!/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsvContent(content: string): ParsedTabularResult {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return { labels: [], numericColumns: {}, rowCount: 0 };
  }

  const firstLine = lines[0];
  const delimiter = firstLine.includes('\t') ? '\t' : ',';
  const headers = splitCsvLine(firstLine, delimiter).map((h) => h.replace(/^"|"$/g, '').trim());

  let labelColIndex = headers.findIndex((h) =>
    DATE_KEY_CANDIDATES.some((cand) => h.toLowerCase().includes(cand))
  );
  if (labelColIndex === -1) labelColIndex = 0;

  const columnValues: Record<string, (number | null)[]> = {};
  headers.forEach((h, idx) => {
    if (idx !== labelColIndex) {
      columnValues[h] = [];
    }
  });

  const labels: string[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cells = splitCsvLine(lines[r], delimiter);
    if (cells.length === 0) continue;

    const rawLabel = cells[labelColIndex] ?? `Step ${r}`;
    labels.push(rawLabel.replace(/^"|"$/g, '') || `Step ${r}`);

    headers.forEach((h, idx) => {
      if (idx === labelColIndex) return;
      columnValues[h].push(cleanNumber(cells[idx] ?? ''));
    });
  }

  const numericColumns: Record<string, number[]> = {};
  for (const [col, vals] of Object.entries(columnValues)) {
    const validCount = vals.filter((v) => v !== null).length;
    if (validCount >= Math.max(2, Math.floor(vals.length * 0.5))) {
      // Fill isolated nulls with column mean
      const validNums = vals.filter((v): v is number => v !== null);
      const mean = validNums.reduce((a, b) => a + b, 0) / validNums.length;
      numericColumns[col] = vals.map((v) => (v !== null ? v : Number(mean.toFixed(2))));
    }
  }

  return {
    labels,
    numericColumns,
    rowCount: labels.length,
  };
}

function flattenObject(obj: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}_${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenObject(v as Record<string, unknown>, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

export function parseJsonContent(content: string): ParsedTabularResult {
  try {
    const parsed = JSON.parse(content);
    let rows: Record<string, unknown>[] = [];

    if (Array.isArray(parsed)) {
      rows = parsed.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'));
    } else if (parsed && typeof parsed === 'object') {
      const candidateKey = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
      if (candidateKey) {
        rows = (parsed[candidateKey] as unknown[]).filter(
          (r): r is Record<string, unknown> => Boolean(r && typeof r === 'object')
        );
      } else {
        rows = [parsed as Record<string, unknown>];
      }
    }

    if (rows.length === 0) return { labels: [], numericColumns: {}, rowCount: 0 };

    const flatRows = rows.map((r) => flattenObject(r));
    const allKeys = Array.from(new Set(flatRows.flatMap((r) => Object.keys(r))));
    const labelKey =
      allKeys.find((k) => DATE_KEY_CANDIDATES.some((cand) => k.toLowerCase().includes(cand))) ?? '';

    const labels = flatRows.map((r, idx) =>
      labelKey && r[labelKey] != null ? String(r[labelKey]) : `Record ${idx + 1}`
    );

    const numericColumns: Record<string, number[]> = {};
    for (const key of allKeys) {
      if (key === labelKey) continue;
      const nums = flatRows.map((r) => cleanNumber(r[key]));
      const valid = nums.filter((v): v is number => v !== null);
      if (valid.length >= Math.max(2, Math.floor(flatRows.length * 0.5))) {
        const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
        numericColumns[key] = nums.map((v) => (v !== null ? v : Number(mean.toFixed(2))));
      }
    }

    return {
      labels,
      numericColumns,
      rowCount: flatRows.length,
    };
  } catch {
    return { labels: [], numericColumns: {}, rowCount: 0 };
  }
}

const CRITICAL_KEYWORDS = ['critical', 'outage', 'down', 'crash', 'failed', 'breach', 'severe', 'halt', 'churned', '500', 'timeout'];
const WARNING_KEYWORDS = ['warning', 'warn', 'delay', 'spike', 'elevated', 'slow', 'retry', 'drop', 'complaint', 'backlog', 'degraded'];
const POSITIVE_KEYWORDS = ['resolved', 'recovered', 'record', 'growth', 'launched', 'upgrade', 'optimized', 'healthy', 'milestone', 'surge'];

export function parseUnstructuredText(
  content: string,
  sourceName: string,
  timelineLabels: string[]
): UnstructuredEvent[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 4);

  const events: UnstructuredEvent[] = [];

  lines.forEach((line, idx) => {
    const lower = line.toLowerCase();

    let severity: UnstructuredEvent['severity'] = 'info';
    let sentimentScore = 0;

    if (CRITICAL_KEYWORDS.some((kw) => lower.includes(kw))) {
      severity = 'critical';
      sentimentScore = -0.85;
    } else if (WARNING_KEYWORDS.some((kw) => lower.includes(kw))) {
      severity = 'warning';
      sentimentScore = -0.45;
    } else if (POSITIVE_KEYWORDS.some((kw) => lower.includes(kw))) {
      severity = 'positive';
      sentimentScore = 0.75;
    }

    // Extract timestamp/date token if present
    const dateMatch = line.match(/\b(\d{4}-\d{2}-\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2}|Day\s+\d{1,2})\b/i);
    const timestampLabel = dateMatch ? dateMatch[1] : `Entry ${idx + 1}`;

    // Align to timelineLabels if possible
    let alignedIndex = timelineLabels.length > 0
      ? Math.min(timelineLabels.length - 1, Math.floor((idx / Math.max(1, lines.length)) * timelineLabels.length))
      : idx;

    if (dateMatch && timelineLabels.length > 0) {
      const token = dateMatch[1].toLowerCase();
      const foundIdx = timelineLabels.findIndex((lbl) => lbl.toLowerCase().includes(token));
      if (foundIdx !== -1) {
        alignedIndex = foundIdx;
      }
    }

    // Extract numeric values mentioned in unstructured text
    const numberMatches = line.match(/[-+]?\$?\d[\d,]*(?:\.\d+)?%?/g) ?? [];
    const extractedNumbers = numberMatches
      .map((m) => cleanNumber(m))
      .filter((n): n is number => n !== null);

    // Category detection
    let category = 'Operational Note';
    if (/cpu|latency|memory|server|api|deploy|timeout|500|db|cache/i.test(line)) category = 'Infrastructure';
    else if (/revenue|churn|mrr|invoice|cost|spend|margin|refund|payment/i.test(line)) category = 'Financial';
    else if (/ticket|customer|support|feedback|user|nps|complaint/i.test(line)) category = 'Customer Signal';
    else if (/supply|shipment|warehouse|inventory|supplier|port|delivery/i.test(line)) category = 'Supply Chain';

    // Clean summary
    const summary = line
      .replace(/^\[.*?\]\s*/, '')
      .replace(/^\d{4}-\d{2}-\d{2}[T\s]?\d{0,2}:?\d{0,2}\s*[-|:]?\s*/, '')
      .slice(0, 140);

    events.push({
      id: `${sourceName}-evt-${idx}`,
      timestampLabel,
      alignedIndex,
      sourceName,
      severity,
      category,
      summary,
      rawLine: line,
      sentimentScore,
      extractedNumbers,
    });
  });

  return events;
}

export function detectKind(fileName: string, content: string): DataSourceKind {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.csv') || lower.endsWith('.tsv')) return 'csv';

  const trimmed = content.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // fall through
    }
  }
  const lines = trimmed.split(/\r?\n/).filter(Boolean);
  if (lines.length >= 2 && lines[0].includes(',') && lines[1].includes(',')) {
    return 'csv';
  }
  return 'text';
}

export function summarizeSourceMetadata(
  id: string,
  name: string,
  kind: DataSourceKind,
  content: string
): RawDataSource {
  let recordCount = 0;
  let detectedColumns: string[] = [];

  if (kind === 'csv') {
    const parsed = parseCsvContent(content);
    recordCount = parsed.rowCount;
    detectedColumns = Object.keys(parsed.numericColumns);
  } else if (kind === 'json') {
    const parsed = parseJsonContent(content);
    recordCount = parsed.rowCount;
    detectedColumns = Object.keys(parsed.numericColumns);
  } else {
    const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 4);
    recordCount = lines.length;
    detectedColumns = ['Unstructured Text Signals', 'Sentiment & Severity'];
  }

  return {
    id,
    name,
    kind,
    content,
    recordCount,
    detectedColumns,
    addedAt: new Date().toISOString(),
  };
}
