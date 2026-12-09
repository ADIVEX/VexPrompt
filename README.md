<div align="center">

# SynapseIQ — Make Data Think

**Multi-Source Data Fusion • Predictive Forecasting • Anomaly & Decision Intelligence**

[![Live Demo](https://img.shields.io/badge/Live_Demo-vex--prompt.vercel.app-6366F1?style=for-the-badge&logo=vercel&logoColor=white)](https://vex-prompt.vercel.app/)
[![Built with Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-3.5_Flash_Lite-8E75B2?style=flat-square&logo=google&logoColor=white)](https://aistudio.google.com/)

*Built for **PromptWars x Rungta University** — Problem Statement: **Make Data Think (Intelligence & Prediction)***

**[Launch Live App → https://vex-prompt.vercel.app/](https://vex-prompt.vercel.app/)**

</div>

---

## Screenshots

### 1. Predict & Decide — Forecasting, What-If Simulation & Recommended Actions
![SynapseIQ Predict and Decide](docs/screenshots/predict-and-decide.jpg)

### 2. Anomalies & Patterns — Root-Cause Attribution & Cross-Source Correlations
![SynapseIQ Anomalies and Patterns](docs/screenshots/anomalies-and-patterns.jpg)

### 3. Ask AI — Natural-Language Intelligence & Gemini Deep Brief
![SynapseIQ Ask AI](docs/screenshots/ask-ai.jpg)

---

## Overview

Modern teams drown in disconnected spreadsheets, JSON telemetry dumps, and unstructured incident logs. **SynapseIQ** transforms raw, unstructured, and disconnected data into **actionable intelligence**—going beyond static charts to uncover hidden cross-source patterns, pinpoint root causes of anomalies, forecast outcomes with 95% confidence intervals, and simulate "What-If" decisions in real time.

### Why It Stands Out
- **Zero-Friction & Resilient**: Runs a complete statistical & predictive intelligence engine 100% locally in-browser (OLS regression, damped trend forecasting, Z-score anomaly detection, Pearson lead/lag correlation).
- **Supercharged with Gemini AI**: Connects to **Google Gemini (`gemini-3.5-flash-lite`)** for deep executive synthesis, causal hypotheses, and natural-language Q&A grounded in your fused metrics.

---

## Core Capabilities

| Capability | What It Does |
| :--- | :--- |
| **Multi-Source Data Fusion** | Ingests disconnected **CSV**, **JSON**, and **unstructured text/log** files via upload or paste, automatically aligning timestamps, extracting sentiment/severity, and building a unified timeline. |
| **Predictive Forecasting** | Projects future trajectories using OLS + damped trend modeling with **95% confidence bands** (`ForecastChart`) and interactive hover inspection. |
| **Anomaly & Root-Cause Radar** | Flags statistical outliers (`|z| >= threshold`) and automatically pairs them with concurrent unstructured log/event signals for instant root-cause attribution. |
| **Cross-Source Pattern Discovery** | Computes Pearson correlations and `+1 step` lead/lag relationships across structured metrics and unstructured log intensity. |
| **What-If Decision Simulator** | Adjust metric perturbations (`-40%` to `+40%`) and watch projected outcomes and correlated downstream metrics update live. |
| **Actionable Decision Support** | Ranks concrete `P0` / `P1` / `P2` recommendations with quantified impact and confidence scores, plus one-click Markdown executive brief export. |
| **Ask Your Data (AI)** | Conversational Q&A powered by **Gemini 3.5 Flash Lite** (with automatic local statistical fallback when offline or unconfigured). |

---

## Built-In Sample Datasets

1. **Financial (`FinOps & Revenue Intelligence`)** — Fuses Stripe-style revenue/churn CSV + cloud spend JSON + billing incident logs.
2. **Telemetry (`SaaS Reliability & Anomaly Radar`)** — Fuses API latency/error CSV + cluster resource JSON + deployment postmortem notes.
3. **Operations (`Supply Chain & Demand Pulse`)** — Fuses warehouse fulfillment CSV + freight SLA JSON + logistics disruption alerts.

---

## Project Architecture

```text
src/
├── components/
│   ├── AnomalyRadar.tsx        # Z-score outlier feed with log root-cause attribution
│   ├── CopilotPanel.tsx        # Ask Your Data chat + Gemini Deep Brief generator
│   ├── CorrelationMatrix.tsx   # Cross-source Pearson & lead/lag pattern cards
│   ├── DataIngestionModal.tsx  # CSV / JSON / Raw Text upload & paste hub
│   ├── ForecastChart.tsx       # Interactive SVG chart with 95% CI & anomaly pins
│   ├── GeminiKeyModal.tsx      # In-app Google AI Studio API key configuration
│   └── NeuralBackground.tsx    # 60fps HTML5 Canvas neural particle + aurora backdrop
├── data/
│   └── demoScenarios.ts        # 3 curated multi-source scenarios
├── engine/
│   ├── dataParser.ts           # CSV, JSON, and unstructured text/log parser
│   ├── geminiService.ts        # Gemini 3.5 Flash Lite client + local fallback
│   └── intelligenceEngine.ts   # Forecasting, anomaly detection, correlations & actions
├── types/
│   └── intelligence.ts         # Core TypeScript domain models
├── App.tsx                     # Left-sidebar workspace & state orchestration
└── index.css                   # Tailwind v4 + ambient aurora styling
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** 20+ and **npm**

### Setup
```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure Gemini API Key
cp .env.example .env
# Add your key to .env: VITE_GEMINI_API_KEY=your_api_key_here
# (Or paste it directly inside the app via the "Gemini Key" button)

# 3. Start development server
npm run dev
```

### Build, Test & Lint
```bash
npm test        # Runs Vitest unit & integration suite
npm run build   # Type-checks (tsc -b) and builds production bundle
npm run lint    # Runs oxlint across the codebase
```

---

## Deployment

### Deployed Live on Vercel
- **Live URL:** [https://vex-prompt.vercel.app/](https://vex-prompt.vercel.app/)
- Configured via [`vercel.json`](vercel.json) with SPA routing.

### Deploy to Google Cloud Run
This repository includes a multi-stage [`Dockerfile`](Dockerfile) and [`nginx.conf`](nginx.conf) configured to listen on port `8080`.
```bash
gcloud run deploy synapseiq \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

---

<div align="center">
  <sub>Built with Google Antigravity &amp; Google Gemini • PromptWars x Rungta University</sub>
</div>
