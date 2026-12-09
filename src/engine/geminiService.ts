import type { CopilotMessage, GeminiDeepBrief, IntelligenceReport, RawDataSource } from '../types/intelligence';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

export function getStoredGeminiKey(): string {
  const envKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? '';
  if (envKey.trim()) return envKey.trim();
  try {
    return localStorage.getItem('synapseiq_gemini_key') ?? '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key: string): void {
  try {
    if (key.trim()) {
      localStorage.setItem('synapseiq_gemini_key', key.trim());
    } else {
      localStorage.removeItem('synapseiq_gemini_key');
    }
  } catch {
    // ignore storage errors
  }
}

function buildCompactContext(report: IntelligenceReport, sources?: RawDataSource[]): string {
  const metricsSummary = report.series
    .slice(0, 8)
    .map(
      (s) =>
        `- ${s.label} (${s.sourceName}): latest=${s.latest}${s.unit}, mean=${s.mean}${s.unit}, growth=${s.growthPct}%, R2=${s.rSquared}, volatility=${s.volatility}%`
    )
    .join('\n');

  const topAnomalies = report.anomalies
    .slice(0, 5)
    .map((a) => `- [${a.severity.toUpperCase()}] ${a.metricLabel} at ${a.label}: ${a.value} (z=${a.zScore}) — ${a.explanation}`)
    .join('\n');

  const topCorrs = report.correlations
    .slice(0, 5)
    .map((c) => `- ${c.insight}`)
    .join('\n');

  const sampleLogs = report.unstructuredEvents
    .filter((e) => e.severity === 'critical' || e.severity === 'warning')
    .slice(0, 6)
    .map((e) => `- [${e.timestampLabel}] (${e.severity}) ${e.summary}`)
    .join('\n');

  const sourceList = sources?.map((s) => `${s.name} (${s.kind}, ${s.recordCount} records)`).join(', ') ?? '';

  return `Scenario: ${report.scenarioTitle}
Health Score: ${report.overallHealthScore}/100 (Risk: ${report.riskLevel})
Connected Sources: ${sourceList || report.sourcesConnected}

METRICS:
${metricsSummary || 'None'}

ANOMALIES:
${topAnomalies || 'None detected'}

CROSS-SOURCE CORRELATIONS:
${topCorrs || 'None significant'}

KEY UNSTRUCTURED SIGNALS:
${sampleLogs || 'None'}`;
}

export async function generateGeminiDeepBrief(
  report: IntelligenceReport,
  sources: RawDataSource[],
  apiKey: string
): Promise<GeminiDeepBrief> {
  const context = buildCompactContext(report, sources);
  const prompt = `You are SynapseIQ, an elite Predictive Intelligence & Decision Support AI.
Analyze the following fused multi-source data digest and return ONLY valid JSON (no markdown fences) with this exact shape:
{
  "executiveNarrative": "2-3 sentence sharp executive synthesis connecting structured metrics with unstructured signals",
  "hiddenPatterns": ["pattern 1", "pattern 2", "pattern 3"],
  "causalHypotheses": ["hypothesis 1", "hypothesis 2"],
  "strategicActions": [
    {"title": "action 1", "impact": "quantified impact", "timeframe": "Immediate / 48h / 2w"}
  ]
}

DATA DIGEST:
${context}`;

  const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 160)}`);
  }

  const data = await res.json();
  const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);

  return {
    executiveNarrative: parsed.executiveNarrative ?? report.executiveSummary.join(' '),
    hiddenPatterns: Array.isArray(parsed.hiddenPatterns) ? parsed.hiddenPatterns : [],
    causalHypotheses: Array.isArray(parsed.causalHypotheses) ? parsed.causalHypotheses : [],
    strategicActions: Array.isArray(parsed.strategicActions) ? parsed.strategicActions : [],
    modelUsed: 'gemini-3.5-flash-lite',
    generatedAt: new Date().toISOString(),
  };
}

function answerLocally(question: string, report: IntelligenceReport): string {
  const q = question.toLowerCase();

  if (q.includes('anomal') || q.includes('spike') || q.includes('outlier') || q.includes('risk') || q.includes('why')) {
    if (report.anomalies.length === 0) {
      return `No statistical anomalies exceeded the current Z-score threshold. Overall system health is ${report.overallHealthScore}/100 (${report.riskLevel} risk).`;
    }
    const top = report.anomalies.slice(0, 3);
    return (
      `Found ${report.anomalies.length} anomaly point(s). Top signals:\n` +
      top.map((a, i) => `${i + 1}. **${a.metricLabel}** at **${a.label}** (z=${a.zScore}): ${a.explanation}`).join('\n')
    );
  }

  if (q.includes('predict') || q.includes('forecast') || q.includes('future') || q.includes('next')) {
    const primary = report.series[0];
    if (!primary) return 'No numeric series available to forecast.';
    const fc = report.forecastsByMetric[primary.key] ?? [];
    const futurePoints = fc.filter((p) => p.isForecast);
    const lastFuture = futurePoints[futurePoints.length - 1];
    if (!lastFuture) return 'Forecast horizon is 0.';
    return `For **${primary.label}**, the model projects **${lastFuture.predicted}${primary.unit}** by **${lastFuture.label}** (95% CI: ${lastFuture.lower95} to ${lastFuture.upper95}${primary.unit}, historical R²=${primary.rSquared}).`;
  }

  if (q.includes('correlat') || q.includes('pattern') || q.includes('link') || q.includes('connect')) {
    if (report.correlations.length === 0) {
      return 'No strong cross-source correlations (|r| >= 0.42) were detected in the current dataset.';
    }
    return (
      `Top cross-source patterns discovered:\n` +
      report.correlations.slice(0, 3).map((c, i) => `${i + 1}. ${c.insight}`).join('\n')
    );
  }

  if (q.includes('action') || q.includes('recommend') || q.includes('do') || q.includes('fix')) {
    return (
      `Top recommended actions:\n` +
      report.recommendations
        .map((r) => `- **[${r.priority}] ${r.title}**: ${r.expectedImpact} (${r.confidencePct}% confidence)`)
        .join('\n')
    );
  }

  return (
    `**System Health:** ${report.overallHealthScore}/100 (${report.riskLevel} risk) across ${report.sourcesConnected} connected sources.\n` +
    report.executiveSummary.map((line) => `• ${line}`).join('\n') +
    `\n\n*Tip: Add a Google Gemini API key in "Gemini AI Config" for free-form natural language reasoning.*`
  );
}

export async function askDataCopilot(
  question: string,
  report: IntelligenceReport,
  history: CopilotMessage[],
  apiKey: string
): Promise<{ answer: string; engine: 'gemini' | 'local' }> {
  if (!apiKey.trim()) {
    return {
      answer: answerLocally(question, report),
      engine: 'local',
    };
  }

  const context = buildCompactContext(report);
  const recentHistory = history
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const prompt = `You are SynapseIQ Intelligence Assistant. Answer the user's question concisely and accurately using ONLY the provided fused data digest. Cite exact metrics, dates, z-scores, and correlations when relevant.

DATA DIGEST:
${context}

RECENT CHAT:
${recentHistory || 'None'}

USER QUESTION:
${question}`;

  const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.25 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 140)}`);
  }

  const data = await res.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return {
    answer: text.trim() || answerLocally(question, report),
    engine: 'gemini',
  };
}
