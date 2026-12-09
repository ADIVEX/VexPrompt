import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Brain,
  Download,
  FileText,
  GitMerge,
  KeyRound,
  MessageSquare,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { DEMO_SCENARIOS } from './data/demoScenarios';
import { buildIntelligenceReport } from './engine/intelligenceEngine';
import { getStoredGeminiKey, saveGeminiKey } from './engine/geminiService';
import type { RawDataSource, ScenarioParameters } from './types/intelligence';
import { NeuralBackground } from './components/NeuralBackground';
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

  const activeForecast = useMemo(() => {
    if (!activeSeries) return [];
    return report.forecastsByMetric[activeSeries.key] ?? [];
  }, [activeSeries, report.forecastsByMetric]);

  const projectedEnd = activeForecast.length > 0 ? activeForecast[activeForecast.length - 1] : null;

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
    setScenarioTitle('Custom Fused Dataset');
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
      ? 'bg-rose-500/15 text-rose-300'
      : report.riskLevel === 'HIGH'
        ? 'bg-amber-500/15 text-amber-300'
        : report.riskLevel === 'MODERATE'
          ? 'bg-sky-500/15 text-sky-300'
          : 'bg-emerald-500/15 text-emerald-300';

  return (
    <div className="relative min-h-screen bg-[#060913] text-slate-100 flex flex-col lg:flex-row">
      <NeuralBackground />

      {/* Left Sidebar Feature Bar */}
      <aside
        aria-label="Primary navigation"
        className="relative z-20 w-full lg:w-64 lg:shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#060913]/80 backdrop-blur-xl p-5 flex flex-col justify-between gap-6"
      >
        <div className="space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white">SynapseIQ</h1>
              <p className="text-[11px] text-slate-400">Make Data Think</p>
            </div>
          </div>

          {/* Features Navigation */}
          <div className="space-y-1.5" role="tablist" aria-label="Intelligence views">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Intelligence
            </p>
            <button
              role="tab"
              aria-selected={activeTab === 'overview'}
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Predict &amp; Decide</span>
            </button>

            <button
              role="tab"
              aria-selected={activeTab === 'patterns'}
              onClick={() => setActiveTab('patterns')}
              className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                activeTab === 'patterns'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <GitMerge className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Anomalies &amp; Patterns</span>
              </span>
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                {report.anomalies.length}
              </span>
            </button>

            <button
              role="tab"
              aria-selected={activeTab === 'copilot'}
              onClick={() => setActiveTab('copilot')}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                activeTab === 'copilot'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ask AI</span>
            </button>
          </div>

          {/* Demo Datasets */}
          <div className="space-y-1.5">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Sample Datasets
            </p>
            <div className="grid grid-cols-3 lg:grid-cols-1 gap-1.5">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => handleSelectDemo(sc.id)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                    activeScenarioId === sc.id
                      ? 'bg-white/[0.09] text-white border border-white/10'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                  }`}
                >
                  <span>{sc.badge}</span>
                  <span className="hidden lg:inline text-[10px] text-slate-500">
                    {sc.sources.length} files
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 pt-2 border-t border-white/[0.06]">
          <button
            onClick={() => setIsIngestOpen(true)}
            className="w-full inline-flex items-center justify-center lg:justify-start gap-2 rounded-xl bg-white text-slate-950 px-3 py-2 text-xs font-semibold hover:bg-slate-200 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Upload Data</span>
          </button>

          <button
            onClick={handleExportMarkdown}
            className="w-full inline-flex items-center justify-center lg:justify-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.07] transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Brief</span>
          </button>

          <button
            onClick={() => setIsKeyModalOpen(true)}
            className={`w-full inline-flex items-center justify-center lg:justify-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
              geminiKey
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{geminiKey ? 'Gemini Active' : 'Gemini Key'}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="relative z-10 flex-1 min-w-0 px-5 py-7 sm:px-8 lg:px-10 max-w-6xl space-y-6">
        {/* 3 Clean KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>System Health</span>
              <Activity className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-3xl font-semibold font-mono text-white">
                {report.overallHealthScore}
                <span className="text-sm font-normal text-slate-500">/100</span>
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${riskBadgeStyle}`}>
                {report.riskLevel}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Anomalies &amp; Patterns</span>
              <AlertOctagon className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold font-mono text-white">{report.anomalies.length}</span>
              <span className="text-xs text-slate-400">
                outliers • {report.correlations.length} cross-links
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Fused Data Sources</span>
              <GitMerge className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold font-mono text-white">{report.sourcesConnected}</span>
              <span className="text-xs text-slate-400">
                {report.totalRecordsAnalyzed} records &amp; logs
              </span>
            </div>
          </div>
        </section>

        {/* TAB 1: PREDICT & DECIDE */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {report.executiveSummary.length > 0 && (
              <div className="flex items-start gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.07] backdrop-blur-sm px-5 py-4">
                <Sparkles className="mt-0.5 h-4 w-4 text-indigo-300 shrink-0" />
                <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  <span className="font-semibold text-white">{report.scenarioTitle}: </span>
                  {report.executiveSummary.slice(0, 2).join(' ')}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Forecast Card */}
              <section className="xl:col-span-8 rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-white">Predictive Forecast</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Trend projection with 95% confidence interval and detected anomalies.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {report.series.length > 0 && (
                      <select
                        aria-label="Select metric to forecast"
                        value={activeSeries?.key ?? ''}
                        onChange={(e) => setSelectedMetricKey(e.target.value)}
                        className="rounded-xl border border-white/10 bg-[#0d1326] px-3 py-1.5 text-xs font-medium text-slate-100 focus:border-indigo-500 focus:outline-none cursor-pointer"
                      >
                        {report.series.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    )}

                    {activeSeries && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono text-xs font-semibold ${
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
                    )}
                  </div>
                </div>

                {activeSeries ? (
                  <>
                    <ForecastChart
                      series={activeSeries}
                      points={activeForecast}
                      anomalies={report.anomalies}
                    />

                    {/* Working What-If Slider with Live Projected Readout & Reset */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                      <div className="text-xs text-slate-300">
                        <span className="font-medium text-white">What-If Simulation:</span>{' '}
                        {activeSeries.label}
                        {projectedEnd && (
                          <span className="ml-2 font-mono text-violet-300">
                            (Projected {projectedEnd.label}: {activeSeries.unit === '$' ? `$${projectedEnd.predicted}` : `${projectedEnd.predicted}${activeSeries.unit}`})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 min-w-[230px]">
                        <input
                          type="range"
                          aria-label={`What-If simulation adjustment for ${activeSeries.label}`}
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
                          className={`w-11 text-right font-mono text-xs font-semibold ${
                            currentAdjustment > 0
                              ? 'text-emerald-400'
                              : currentAdjustment < 0
                                ? 'text-rose-400'
                                : 'text-slate-400'
                          }`}
                        >
                          {currentAdjustment > 0 ? `+${currentAdjustment}%` : `${currentAdjustment}%`}
                        </span>
                        {currentAdjustment !== 0 && (
                          <button
                            onClick={() => setParams(DEFAULT_PARAMS)}
                            aria-label="Reset What-If simulation"
                            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                            title="Reset simulation"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-16 text-center text-sm text-slate-400 space-y-3">
                    <p>No structured metrics loaded.</p>
                    <button
                      onClick={() => handleSelectDemo(DEMO_SCENARIOS[0].id)}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition cursor-pointer"
                    >
                      Restore Sample Dataset
                    </button>
                  </div>
                )}
              </section>

              {/* Recommended Actions */}
              <section className="xl:col-span-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-6 space-y-4">
                <h2 className="text-base font-semibold text-white">Recommended Actions</h2>
                <div className="divide-y divide-white/[0.06]">
                  {report.recommendations.map((rec) => (
                    <div key={rec.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                            rec.priority === 'P0'
                              ? 'bg-rose-500/20 text-rose-300'
                              : rec.priority === 'P1'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-indigo-500/20 text-indigo-300'
                          }`}
                        >
                          {rec.priority}
                        </span>
                        <span className="text-[11px] font-mono text-emerald-300">
                          {rec.confidencePct}% conf.
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-100 leading-snug">{rec.title}</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{rec.expectedImpact}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: ANOMALIES & PATTERNS */}
        {activeTab === 'patterns' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Anomaly &amp; Root-Cause Radar</h2>
                <span className="text-xs font-mono text-slate-400">Z ≥ {params.anomalyThresholdZ.toFixed(1)}σ</span>
              </div>
              <AnomalyRadar
                anomalies={report.anomalies}
                onSelectMetric={(key) => {
                  setSelectedMetricKey(key);
                  setActiveTab('overview');
                }}
              />
            </section>

            <div className="space-y-6">
              <section className="rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-6 space-y-4">
                <h2 className="text-base font-semibold text-white">Cross-Source Correlations</h2>
                <CorrelationMatrix correlations={report.correlations} />
              </section>

              <section className="rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-violet-400" />
                    <h2 className="text-base font-semibold text-white">Extracted Log Signals</h2>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{report.unstructuredEvents.length}</span>
                </div>
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                  {report.unstructuredEvents.map((evt) => (
                    <div key={evt.id} className="rounded-xl bg-white/[0.03] p-3 text-xs">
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
                      <p className="mt-1.5 text-slate-300 leading-relaxed">{evt.summary}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 3: ASK AI */}
        {activeTab === 'copilot' && (
          <div className="max-w-3xl">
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

      {isKeyModalOpen && (
        <GeminiKeyModal
          isOpen={isKeyModalOpen}
          currentKey={geminiKey}
          onSave={handleSaveKey}
          onClose={() => setIsKeyModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
