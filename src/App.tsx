import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Brain,
  Download,
  FileText,
  GitMerge,
  MessageSquare,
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
import { DataIngestionModal } from './components/DataIngestionModal';
import { CopilotPanel } from './components/CopilotPanel';
import { GeminiKeyModal } from './components/GeminiKeyModal';

type WorkspaceTab = 'overview' | 'patterns' | 'copilot';

const DEFAULT_PARAMS: ScenarioParameters = {
  horizonSteps: 5,
  anomalyThresholdZ: 1.8,
  driverAdjustments: {},
};

export function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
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
      `Health Score: ${report.overallHealthScore}/100 (${report.riskLevel} Risk)`,
      '',
      '## Key Insights',
      ...report.executiveSummary.map((s) => `- ${s}`),
      '',
      '## Anomalies Detected',
      ...(report.anomalies.length
        ? report.anomalies.map((a) => `- [${a.severity.toUpperCase()}] ${a.metricLabel} (${a.label}): ${a.explanation}`)
        : ['- None']),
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

  const currentAdjustment = activeSeries ? (params.driverAdjustments[activeSeries.key] ?? 0) : 0;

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

      {/* Clean Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060913]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">SynapseIQ</h1>
              <p className="text-[11px] text-slate-400">Make Data Think • Intelligence &amp; Prediction</p>
            </div>
          </div>

          {/* Scenario Switcher + 2 Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900/70 p-1">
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
              Upload Data
            </button>

            <button
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6">
        {/* 3 Clear KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>System Health</span>
              <Activity className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-white">{report.overallHealthScore}/100</span>
              <span className={`ml-auto rounded-full border px-2 py-0.5 text-[10px] font-semibold ${riskBadgeStyle}`}>
                {report.riskLevel} RISK
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Anomalies &amp; Patterns</span>
              <AlertOctagon className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-white">{report.anomalies.length}</span>
              <span className="text-xs text-slate-400">
                outliers • {report.correlations.length} cross-source links
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Sources Fused</span>
              <GitMerge className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-white">{report.sourcesConnected}</span>
              <span className="text-xs text-slate-400">
                ({report.totalRecordsAnalyzed} records &amp; log signals)
              </span>
            </div>
          </div>
        </section>

        {/* Simple 3-Tab Navigation */}
        <nav className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
          <button
            onClick={() => setActiveTab('overview')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            1. Predict &amp; Decide
          </button>

          <button
            onClick={() => setActiveTab('patterns')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'patterns'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <GitMerge className="h-3.5 w-3.5" />
            2. Anomalies &amp; Patterns ({report.anomalies.length})
          </button>

          <button
            onClick={() => setActiveTab('copilot')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'copilot'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            3. Ask Your Data (AI)
          </button>
        </nav>

        {/* TAB 1: PREDICT & DECIDE */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Plain-English Insight Summary */}
            <section className="rounded-2xl border border-indigo-500/25 bg-indigo-950/30 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300 mb-2">
                <Sparkles className="h-3.5 w-3.5" />
                Key Intelligence — {report.scenarioTitle}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {report.executiveSummary.map((line, i) => (
                  <p key={i} className="text-xs text-slate-200 leading-relaxed flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-400 shrink-0" />
                    <span>{line}</span>
                  </p>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Forecast Chart + Simple What-If Slider */}
              <section className="lg:col-span-8 rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Predictive Forecast (95% Confidence)</h2>
                    <p className="text-xs text-slate-400">Select any metric to inspect its trajectory and anomalies.</p>
                  </div>
                  {activeSeries && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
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
                      {activeSeries.growthPct > 0 ? `+${activeSeries.growthPct}%` : `${activeSeries.growthPct}%`} (R²={activeSeries.rSquared})
                    </span>
                  )}
                </div>

                {/* Metric Pills */}
                <div className="flex flex-wrap gap-1.5">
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
                  <>
                    <ForecastChart
                      series={activeSeries}
                      points={report.forecastsByMetric[activeSeries.key] ?? []}
                      anomalies={report.anomalies}
                    />

                    {/* Single Clean What-If Slider */}
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs">
                        <span className="font-semibold text-slate-200">What-If Simulator: </span>
                        <span className="text-slate-400">
                          Simulate a change in {activeSeries.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          step={5}
                          value={currentAdjustment}
                          onChange={(e) =>
                            setParams({
                              ...params,
                              driverAdjustments: {
                                ...params.driverAdjustments,
                                [activeSeries.key]: Number(e.target.value),
                              },
                            })
                          }
                          className="flex-1 accent-indigo-500 cursor-pointer"
                        />
                        <span
                          className={`w-12 text-right font-mono text-xs font-semibold ${
                            currentAdjustment > 0
                              ? 'text-emerald-400'
                              : currentAdjustment < 0
                                ? 'text-rose-400'
                                : 'text-slate-400'
                          }`}
                        >
                          {currentAdjustment > 0 ? `+${currentAdjustment}%` : `${currentAdjustment}%`}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-sm text-slate-400">
                    Upload a CSV or JSON file to view predictions.
                  </div>
                )}
              </section>

              {/* Recommended Actions */}
              <section className="lg:col-span-4 rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 space-y-3">
                <h2 className="text-sm font-semibold text-white">Recommended Actions</h2>
                <div className="space-y-3">
                  {report.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-1.5"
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
            </div>
          </div>
        )}

        {/* TAB 2: ANOMALIES & PATTERNS */}
        {activeTab === 'patterns' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Anomaly &amp; Root-Cause Radar</h2>
                <span className="text-[11px] font-mono text-slate-400">Z-score ≥ {params.anomalyThresholdZ.toFixed(1)}σ</span>
              </div>
              <AnomalyRadar
                anomalies={report.anomalies}
                onSelectMetric={(key) => {
                  setSelectedMetricKey(key);
                  setActiveTab('overview');
                }}
              />
            </section>

            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Cross-Source Correlations</h2>
                  <span className="text-[11px] font-mono text-slate-400">Pearson + Lead/Lag</span>
                </div>
                <CorrelationMatrix correlations={report.correlations} />
              </section>

              <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-violet-400" />
                    <h2 className="text-sm font-semibold text-white">Extracted Log Signals</h2>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">{report.unstructuredEvents.length} events</span>
                </div>
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {report.unstructuredEvents.map((evt) => (
                    <div key={evt.id} className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-indigo-300">{evt.timestampLabel}</span>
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
                      <p className="mt-1 text-slate-300 leading-relaxed">{evt.summary}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 3: ASK YOUR DATA (AI) */}
        {activeTab === 'copilot' && (
          <div className="max-w-4xl mx-auto">
            <CopilotPanel
              report={report}
              sources={sources}
              apiKey={geminiKey}
              onOpenKeyModal={() => setIsKeyModalOpen(true)}
            />
          </div>
        )}
      </main>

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
