import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Brain,
  Database,
  Download,
  FileText,
  GitMerge,
  KeyRound,
  Layers,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { DEMO_SCENARIOS } from './data/demoScenarios';
import { buildIntelligenceReport } from './engine/intelligenceEngine';
import { getStoredGeminiKey, saveGeminiKey } from './engine/geminiService';
import type { RawDataSource, ScenarioParameters } from './types/intelligence';
import { ForecastChart } from './components/ForecastChart';
import { CorrelationMatrix } from './components/CorrelationMatrix';
import { AnomalyRadar } from './components/AnomalyRadar';
import { ScenarioSimulator } from './components/ScenarioSimulator';
import { DataIngestionModal } from './components/DataIngestionModal';
import { CopilotPanel } from './components/CopilotPanel';
import { GeminiKeyModal } from './components/GeminiKeyModal';

const DEFAULT_PARAMS: ScenarioParameters = {
  horizonSteps: 5,
  anomalyThresholdZ: 1.8,
  driverAdjustments: {},
};

export function App() {
  const [activeScenarioId, setActiveScenarioId] = useState<string>(DEMO_SCENARIOS[0].id);
  const [sources, setSources] = useState<RawDataSource[]>(DEMO_SCENARIOS[0].sources);
  const [scenarioTitle, setScenarioTitle] = useState<string>(DEMO_SCENARIOS[0].name);
  const [params, setParams] = useState<ScenarioParameters>(DEFAULT_PARAMS);
  const [selectedMetricKey, setSelectedMetricKey] = useState<string>('');
  const [isIngestOpen, setIsIngestOpen] = useState(false);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [geminiKey, setGeminiKey] = useState<string>(() => getStoredGeminiKey());

  const report = useMemo(
    () => buildIntelligenceReport(sources, scenarioTitle, params),
    [sources, scenarioTitle, params]
  );

  const activeSeries = useMemo(() => {
    if (report.series.length === 0) return null;
    return report.series.find((s) => s.key === selectedMetricKey) ?? report.series[0];
  }, [report.series, selectedMetricKey]);

  const handleSelectDemo = (id: string) => {
    const found = DEMO_SCENARIOS.find((s) => s.id === id);
    if (!found) return;
    setActiveScenarioId(found.id);
    setSources(found.sources);
    setScenarioTitle(found.name);
    setParams(DEFAULT_PARAMS);
    setSelectedMetricKey('');
  };

  const handleAddSource = (src: RawDataSource) => {
    setActiveScenarioId('custom');
    setSources((prev) => [...prev, src]);
  };

  const handleRemoveSource = (id: string) => {
    setSources((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveKey = (key: string) => {
    saveGeminiKey(key);
    setGeminiKey(key);
  };

  const handleExportMarkdown = () => {
    const lines = [
      `# SynapseIQ Intelligence Brief — ${report.scenarioTitle}`,
      `Generated: ${new Date(report.generatedAt).toLocaleString()}`,
      `Overall Health Score: ${report.overallHealthScore}/100 (Risk: ${report.riskLevel})`,
      `Sources Fused: ${report.sourcesConnected} | Records & Signals: ${report.totalRecordsAnalyzed}`,
      '',
      '## Executive Summary',
      ...report.executiveSummary.map((s) => `- ${s}`),
      '',
      '## Key Anomalies',
      ...(report.anomalies.length
        ? report.anomalies.map((a) => `- [${a.severity.toUpperCase()}] ${a.metricLabel} (${a.label}): ${a.explanation}`)
        : ['- No statistical anomalies detected.']),
      '',
      '## Cross-Source Correlations',
      ...(report.correlations.length
        ? report.correlations.map((c) => `- ${c.insight}`)
        : ['- No strong correlations detected.']),
      '',
      '## Recommended Actions',
      ...report.recommendations.map(
        (r) => `- **[${r.priority}] ${r.title}** — ${r.expectedImpact} (${r.confidencePct}% confidence)`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `synapseiq-brief-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const riskBadgeStyle =
    report.riskLevel === 'CRITICAL'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
      : report.riskLevel === 'HIGH'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
        : report.riskLevel === 'MODERATE'
          ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';

  return (
    <div className="relative min-h-screen bg-[#060913] text-slate-100 flex flex-col overflow-hidden">
      {/* Animated Ambient Neural Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="bg-neural-grid absolute inset-0" />
        <div className="animate-aurora-slow absolute -top-36 left-1/4 h-[420px] w-[520px] rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="animate-aurora-reverse absolute top-1/3 -right-24 h-[380px] w-[460px] rounded-full bg-violet-600/15 blur-[130px]" />
        <div className="animate-aurora-slow absolute -bottom-32 left-1/3 h-[340px] w-[440px] rounded-full bg-sky-500/10 blur-[120px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060913]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">SynapseIQ</h1>
                <span className="rounded-full border border-indigo-500/35 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                  Make Data Think
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Multi-Source Fusion • Predictive Forecasting • Anomaly &amp; Decision Intelligence
              </p>
            </div>
          </div>

          {/* Scenario Switcher + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden md:flex items-center rounded-xl border border-slate-800 bg-slate-900/70 p-1">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => handleSelectDemo(sc.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    activeScenarioId === sc.id
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sc.badge}
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsIngestOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Ingest Data ({sources.length})
            </button>

            <button
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export Brief
            </button>

            <button
              onClick={() => setIsKeyModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                geminiKey
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-indigo-500/50'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {geminiKey ? 'Gemini AI Active' : 'Gemini Key'}
            </button>
          </div>
        </div>

        {/* Mobile Scenario Switcher */}
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto px-4 pb-2.5">
          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              onClick={() => handleSelectDemo(sc.id)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                activeScenarioId === sc.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {sc.name}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-5 sm:px-6">
        {/* Top KPI Intelligence Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">System Health Index</span>
              <Activity className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono text-white">{report.overallHealthScore}</span>
              <span className="text-xs text-slate-400">/ 100</span>
              <span className={`ml-auto rounded-full border px-2 py-0.5 text-[10px] font-semibold ${riskBadgeStyle}`}>
                {report.riskLevel} RISK
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Disconnected Sources Fused</span>
              <Layers className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-white">{report.sourcesConnected}</span>
              <span className="text-xs text-slate-400">
                ({report.totalRecordsAnalyzed} records &amp; log signals)
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Detected Anomalies</span>
              <AlertOctagon className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono text-white">{report.anomalies.length}</span>
              <span className="text-xs text-slate-400">
                ({report.anomalies.filter((a) => a.severity === 'critical').length} critical)
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Cross-Source Patterns</span>
              <GitMerge className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono text-white">{report.correlations.length}</span>
              <span className="text-xs text-slate-400">
                {report.correlations[0]
                  ? `Top r = ${report.correlations[0].r}`
                  : 'No strong links yet'}
              </span>
            </div>
          </div>
        </section>

        {/* Executive Synthesis Banner */}
        <section className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-950/50 via-slate-900/70 to-violet-950/40 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            Automated Intelligence Synthesis — {report.scenarioTitle}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {report.executiveSummary.map((line, i) => (
              <p key={i} className="text-xs text-slate-200 leading-relaxed flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                <span>{line}</span>
              </p>
            ))}
          </div>
        </section>

        {/* Main 12-Col Dashboard */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left 8 Columns: Predictive Chart + Simulator + Correlations + Unstructured Signals */}
          <div className="xl:col-span-8 space-y-5">
            {/* Predictive Forecast Card */}
            <section className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Predictive Trajectory &amp; 95% Confidence Forecast
                  </h2>
                  <p className="text-xs text-slate-400">
                    Historical actuals, OLS + damped trend projection, 95% confidence band, and Z-score anomaly pins.
                  </p>
                </div>

                {activeSeries && (
                  <div className="flex items-center gap-3 text-xs">
                    <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-slate-300">
                      R² = {activeSeries.rSquared}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono font-semibold ${
                        activeSeries.growthPct >= 0
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {activeSeries.growthPct >= 0 ? (
                        <TrendingUp className="h-3.5 w-3.5" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5" />
                      )}
                      {activeSeries.growthPct > 0 ? `+${activeSeries.growthPct}%` : `${activeSeries.growthPct}%`}
                    </span>
                  </div>
                )}
              </div>

              {/* Metric Selector Tabs */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {report.series.map((s) => {
                  const isSelected = activeSeries?.key === s.key;
                  return (
                    <button
                      key={s.key}
                      onClick={() => setSelectedMetricKey(s.key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer border ${
                        isSelected
                          ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                          : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>

              {activeSeries ? (
                <ForecastChart
                  series={activeSeries}
                  points={report.forecastsByMetric[activeSeries.key] ?? []}
                  anomalies={report.anomalies}
                />
              ) : (
                <div className="py-16 text-center text-sm text-slate-400">
                  Ingest at least one CSV or JSON dataset to visualize predictions.
                </div>
              )}
            </section>

            {/* What-If Simulator */}
            <ScenarioSimulator
              series={report.series}
              params={params}
              onChange={setParams}
              onReset={() => setParams(DEFAULT_PARAMS)}
            />

            {/* Cross-Source Patterns + Unstructured Text Fusion */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-white">Cross-Source Pattern Discovery</h3>
                  <span className="text-[11px] font-mono text-slate-400">Pearson + Lead/Lag</span>
                </div>
                <CorrelationMatrix correlations={report.correlations} />
              </section>

              <section className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-violet-400" />
                    <h3 className="text-sm font-semibold text-white">Unstructured Signal Extraction</h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {report.unstructuredEvents.length} events
                  </span>
                </div>

                {report.unstructuredEvents.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-xs text-slate-400">
                    No unstructured text/log sources connected. Add raw logs or notes via "Ingest Data" to fuse qualitative signals.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                    {report.unstructuredEvents.map((evt) => (
                      <div
                        key={evt.id}
                        className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-indigo-300">{evt.timestampLabel}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                              {evt.category}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                evt.severity === 'critical'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : evt.severity === 'warning'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : evt.severity === 'positive'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-slate-700/60 text-slate-300'
                              }`}
                            >
                              {evt.severity}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1.5 text-slate-300 leading-relaxed">{evt.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* Right 4 Columns: Recommendations + Anomaly Radar + AI Copilot */}
          <div className="xl:col-span-4 space-y-5">
            {/* Recommended Actions */}
            <section className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">Actionable Decision Support</h3>
                <span className="text-[11px] text-slate-400">Ranked by Impact</span>
              </div>
              <div className="space-y-2.5">
                {report.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          rec.priority === 'P0'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : rec.priority === 'P1'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                        }`}
                      >
                        {rec.priority}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-300">
                        {rec.confidencePct}% confidence
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-100">{rec.title}</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{rec.rationale}</p>
                    <p className="text-[11px] font-medium text-indigo-300">Impact: {rec.expectedImpact}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Anomaly Radar */}
            <section className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">Anomaly &amp; Root-Cause Radar</h3>
                <span className="text-[11px] font-mono text-slate-400">
                  |z| ≥ {params.anomalyThresholdZ.toFixed(1)}
                </span>
              </div>
              <AnomalyRadar
                anomalies={report.anomalies}
                onSelectMetric={(key) => setSelectedMetricKey(key)}
              />
            </section>

            {/* AI Copilot */}
            <CopilotPanel
              report={report}
              sources={sources}
              apiKey={geminiKey}
              onOpenKeyModal={() => setIsKeyModalOpen(true)}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800/70 py-3 px-6 text-center text-[11px] text-slate-500 flex flex-wrap items-center justify-center gap-2">
        <Database className="h-3.5 w-3.5 text-indigo-400" />
        <span>SynapseIQ — Built for PromptWars (Make Data Think: Intelligence &amp; Prediction)</span>
      </footer>

      {/* Modals */}
      <DataIngestionModal
        isOpen={isIngestOpen}
        onClose={() => setIsIngestOpen(false)}
        sources={sources}
        onAddSource={handleAddSource}
        onRemoveSource={handleRemoveSource}
      />

      <GeminiKeyModal
        isOpen={isKeyModalOpen}
        currentKey={geminiKey}
        onSave={handleSaveKey}
        onClose={() => setIsKeyModalOpen(false)}
      />
    </div>
  );
}

export default App;
