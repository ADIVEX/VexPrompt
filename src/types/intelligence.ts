export type DataSourceKind = 'csv' | 'json' | 'text';

export interface RawDataSource {
  id: string;
  name: string;
  kind: DataSourceKind;
  content: string;
  recordCount: number;
  detectedColumns: string[];
  addedAt: string;
}

export type EventSeverity = 'critical' | 'warning' | 'info' | 'positive';

export interface UnstructuredEvent {
  id: string;
  timestampLabel: string;
  alignedIndex: number;
  sourceName: string;
  severity: EventSeverity;
  category: string;
  summary: string;
  rawLine: string;
  sentimentScore: number; // -1 to +1
  extractedNumbers: number[];
}

export interface MetricSeries {
  key: string;
  label: string;
  sourceName: string;
  unit: string;
  values: number[];
  labels: string[];
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  latest: number;
  previous: number;
  deltaPct: number;
  trendSlope: number;
  rSquared: number;
  growthPct: number;
  volatility: number; // coefficient of variation %
  healthScore: number; // 0 - 100
}

export interface ForecastPoint {
  index: number;
  label: string;
  actual?: number;
  predicted: number;
  lower95: number;
  upper95: number;
  isForecast: boolean;
}

export interface AnomalyItem {
  id: string;
  metricKey: string;
  metricLabel: string;
  index: number;
  label: string;
  value: number;
  expected: number;
  zScore: number;
  deviationPct: number;
  severity: 'critical' | 'warning';
  explanation: string;
  correlatedEvents: UnstructuredEvent[];
}

export interface CrossCorrelation {
  id: string;
  metricA: string;
  metricB: string;
  labelA: string;
  labelB: string;
  r: number; // -1 to 1
  lagSteps: number; // 0 = concurrent, +1 = A leads B by 1 step
  strength: 'strong' | 'moderate' | 'weak';
  direction: 'positive' | 'negative';
  insight: string;
}

export interface ActionRecommendation {
  id: string;
  priority: 'P0' | 'P1' | 'P2';
  title: string;
  rationale: string;
  expectedImpact: string;
  confidencePct: number;
  category: 'Anomaly Mitigation' | 'Growth Opportunity' | 'Cost & Risk' | 'Data Quality';
}

export interface IntelligenceReport {
  generatedAt: string;
  scenarioTitle: string;
  overallHealthScore: number; // 0 - 100
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  totalRecordsAnalyzed: number;
  sourcesConnected: number;
  timelineLabels: string[];
  series: MetricSeries[];
  forecastsByMetric: Record<string, ForecastPoint[]>;
  anomalies: AnomalyItem[];
  correlations: CrossCorrelation[];
  unstructuredEvents: UnstructuredEvent[];
  executiveSummary: string[];
  recommendations: ActionRecommendation[];
}

export interface ScenarioParameters {
  horizonSteps: number;
  anomalyThresholdZ: number;
  driverAdjustments: Record<string, number>; // metricKey -> % adjustment (-50 to +50)
}

export interface GeminiDeepBrief {
  executiveNarrative: string;
  hiddenPatterns: string[];
  causalHypotheses: string[];
  strategicActions: { title: string; impact: string; timeframe: string }[];
  modelUsed: string;
  generatedAt: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  engine: 'gemini' | 'local';
  timestamp: string;
}
