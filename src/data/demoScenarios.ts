import type { RawDataSource } from '../types/intelligence';
import { summarizeSourceMetadata } from '../engine/dataParser';

export interface DemoScenario {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  sources: RawDataSource[];
}

const FINOPS_CSV = `date,daily_revenue_usd,churn_rate_pct,active_customers
2026-11-15,48200,1.8,1420
2026-11-16,49100,1.7,1435
2026-11-17,50400,1.8,1452
2026-11-18,51200,1.9,1468
2026-11-19,52800,1.7,1485
2026-11-20,53900,1.8,1504
2026-11-21,54600,2.0,1518
2026-11-22,43100,3.9,1470
2026-11-23,41800,4.2,1448
2026-11-24,49800,2.4,1462
2026-11-25,55100,1.9,1490
2026-11-26,56800,1.8,1515
2026-11-27,58400,1.6,1540
2026-11-28,60200,1.5,1568`;

const FINOPS_JSON = `[
  {"date": "2026-11-15", "cloud_spend_usd": 6200, "payment_retry_rate": 1.1},
  {"date": "2026-11-16", "cloud_spend_usd": 6350, "payment_retry_rate": 1.2},
  {"date": "2026-11-17", "cloud_spend_usd": 6400, "payment_retry_rate": 1.1},
  {"date": "2026-11-18", "cloud_spend_usd": 6550, "payment_retry_rate": 1.3},
  {"date": "2026-11-19", "cloud_spend_usd": 6700, "payment_retry_rate": 1.2},
  {"date": "2026-11-20", "cloud_spend_usd": 6850, "payment_retry_rate": 1.4},
  {"date": "2026-11-21", "cloud_spend_usd": 7900, "payment_retry_rate": 2.9},
  {"date": "2026-11-22", "cloud_spend_usd": 11400, "payment_retry_rate": 7.8},
  {"date": "2026-11-23", "cloud_spend_usd": 10900, "payment_retry_rate": 6.9},
  {"date": "2026-11-24", "cloud_spend_usd": 7400, "payment_retry_rate": 2.1},
  {"date": "2026-11-25", "cloud_spend_usd": 7100, "payment_retry_rate": 1.4},
  {"date": "2026-11-26", "cloud_spend_usd": 7250, "payment_retry_rate": 1.2},
  {"date": "2026-11-27", "cloud_spend_usd": 7300, "payment_retry_rate": 1.1},
  {"date": "2026-11-28", "cloud_spend_usd": 7450, "payment_retry_rate": 1.0}
]`;

const FINOPS_TEXT = `2026-11-16 INFO: Enterprise onboarding batch completed smoothly (+15 seats).
2026-11-19 POSITIVE: Marketing campaign v3 launched; strong conversion surge on annual plans.
2026-11-21 WARNING: Elevated checkout webhook latency detected in EU-West gateway; retry backlog rising.
2026-11-22 CRITICAL: Payment gateway timeout 500 error outage on recurring billing workers; 48 enterprise accounts churned or stalled.
2026-11-23 CRITICAL: Billing retry storm drove cloud spend spike ($10,900) and support ticket complaint surge.
2026-11-24 POSITIVE: Hotfix deployed, payment queue recovered and backlog resolved.
2026-11-27 POSITIVE: Record daily revenue milestone ($58,400) after enterprise renewals closed.`;

const INFRA_CSV = `day,api_latency_ms,error_rate_pct,requests_per_min
Day 1,118,0.4,4200
Day 2,122,0.5,4350
Day 3,115,0.4,4410
Day 4,125,0.6,4580
Day 5,130,0.5,4620
Day 6,128,0.7,4790
Day 7,195,1.8,5100
Day 8,485,6.4,5450
Day 9,410,4.9,5200
Day 10,145,0.9,4880
Day 11,132,0.5,4950
Day 12,126,0.4,5120
Day 13,121,0.4,5280
Day 14,119,0.3,5400`;

const INFRA_JSON = `[
  {"day": "Day 1", "cpu_utilization_pct": 44, "db_connections": 180},
  {"day": "Day 2", "cpu_utilization_pct": 46, "db_connections": 185},
  {"day": "Day 3", "cpu_utilization_pct": 45, "db_connections": 182},
  {"day": "Day 4", "cpu_utilization_pct": 49, "db_connections": 195},
  {"day": "Day 5", "cpu_utilization_pct": 51, "db_connections": 205},
  {"day": "Day 6", "cpu_utilization_pct": 53, "db_connections": 212},
  {"day": "Day 7", "cpu_utilization_pct": 78, "db_connections": 340},
  {"day": "Day 8", "cpu_utilization_pct": 96, "db_connections": 495},
  {"day": "Day 9", "cpu_utilization_pct": 89, "db_connections": 460},
  {"day": "Day 10", "cpu_utilization_pct": 58, "db_connections": 240},
  {"day": "Day 11", "cpu_utilization_pct": 52, "db_connections": 215},
  {"day": "Day 12", "cpu_utilization_pct": 50, "db_connections": 210},
  {"day": "Day 13", "cpu_utilization_pct": 48, "db_connections": 205},
  {"day": "Day 14", "cpu_utilization_pct": 47, "db_connections": 202}
]`;

const INFRA_TEXT = `Day 3 INFO: Routine read-replica index maintenance completed.
Day 7 WARNING: Deploy v2.14 introduced unindexed join query; db_connections climbing and latency slow.
Day 8 CRITICAL: Connection pool exhaustion caused cascading API 500 timeout crash across auth nodes.
Day 9 WARNING: Partial mitigation applied; elevated retry traffic still degrading p95 latency.
Day 10 POSITIVE: Query cache & composite index deployed; system recovered and CPU utilization optimized.
Day 14 POSITIVE: Healthy traffic record (5400 rpm) with lowest error rate (0.3%).`;

const SUPPLY_CSV = `period,orders_fulfilled,delivery_delay_hours,inventory_turnover
Nov 01,820,2.1,4.2
Nov 02,845,2.3,4.3
Nov 03,860,2.0,4.4
Nov 04,890,2.4,4.5
Nov 05,910,3.1,4.4
Nov 06,740,9.8,3.6
Nov 07,690,12.4,3.2
Nov 08,760,8.5,3.7
Nov 09,880,3.4,4.3
Nov 10,930,2.5,4.6
Nov 11,960,2.2,4.8
Nov 12,995,2.0,5.0`;

const SUPPLY_JSON = `[
  {"period": "Nov 01", "freight_cost_usd": 12400, "stockout_risk_pct": 4},
  {"period": "Nov 02", "freight_cost_usd": 12600, "stockout_risk_pct": 4},
  {"period": "Nov 03", "freight_cost_usd": 12500, "stockout_risk_pct": 3},
  {"period": "Nov 04", "freight_cost_usd": 12900, "stockout_risk_pct": 5},
  {"period": "Nov 05", "freight_cost_usd": 14100, "stockout_risk_pct": 9},
  {"period": "Nov 06", "freight_cost_usd": 19800, "stockout_risk_pct": 24},
  {"period": "Nov 07", "freight_cost_usd": 22100, "stockout_risk_pct": 31},
  {"period": "Nov 08", "freight_cost_usd": 18200, "stockout_risk_pct": 19},
  {"period": "Nov 09", "freight_cost_usd": 14500, "stockout_risk_pct": 8},
  {"period": "Nov 10", "freight_cost_usd": 13400, "stockout_risk_pct": 5},
  {"period": "Nov 11", "freight_cost_usd": 13200, "stockout_risk_pct": 4},
  {"period": "Nov 12", "freight_cost_usd": 13000, "stockout_risk_pct": 3}
]`;

const SUPPLY_TEXT = `Nov 02 INFO: Regional hub Arestock arrived on schedule.
Nov 05 WARNING: Port congestion warning issued for coastal freight corridor; minor carrier delay.
Nov 06 CRITICAL: Primary cold-chain carrier failed SLA due to severe storm halt; emergency air freight triggered.
Nov 07 CRITICAL: Stockout risk spiked to 31% on Tier-1 SKUs; customer delivery complaint backlog grew.
Nov 09 POSITIVE: Secondary carrier reroute resolved bottleneck; fulfillment recovered.
Nov 12 POSITIVE: Record fulfillment milestone (995 orders) with lowest freight cost per unit.`;

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'finops',
    name: 'FinOps & Revenue Intelligence',
    subtitle: 'Stripe Revenue CSV + Cloud Spend JSON + Billing Incident Logs',
    badge: 'Financial',
    sources: [
      summarizeSourceMetadata('src-fin-csv', 'revenue_ledger.csv', 'csv', FINOPS_CSV),
      summarizeSourceMetadata('src-fin-json', 'cloud_finops.json', 'json', FINOPS_JSON),
      summarizeSourceMetadata('src-fin-txt', 'support_incidents.log', 'text', FINOPS_TEXT),
    ],
  },
  {
    id: 'infra',
    name: 'SaaS Reliability & Anomaly Radar',
    subtitle: 'API Telemetry CSV + Server Metrics JSON + Deploy Postmortems',
    badge: 'Telemetry',
    sources: [
      summarizeSourceMetadata('src-inf-csv', 'api_telemetry.csv', 'csv', INFRA_CSV),
      summarizeSourceMetadata('src-inf-json', 'cluster_resources.json', 'json', INFRA_JSON),
      summarizeSourceMetadata('src-inf-txt', 'deploy_postmortem.txt', 'text', INFRA_TEXT),
    ],
  },
  {
    id: 'supply',
    name: 'Supply Chain & Demand Pulse',
    subtitle: 'Warehouse Orders CSV + Freight Cost JSON + Logistics Alerts',
    badge: 'Operations',
    sources: [
      summarizeSourceMetadata('src-sup-csv', 'warehouse_orders.csv', 'csv', SUPPLY_CSV),
      summarizeSourceMetadata('src-sup-json', 'freight_sla.json', 'json', SUPPLY_JSON),
      summarizeSourceMetadata('src-sup-txt', 'logistics_alerts.log', 'text', SUPPLY_TEXT),
    ],
  },
];
