# SENTINEL AI — System Architecture

## 1. High-Level Architecture

SENTINEL AI follows a modular client–server architecture optimized for safe local execution on port `3000`:

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ React 19 + TypeScript Frontend (src/App.tsx, src/pages/*, components/*)  │
│  01 Overview │ 02 URL Threat Analyzer │ 03 AI Message Detector           │
│  04 Explainable AI │ 05 Threat Analytics │ 06 Scan History               │
│  07 Cyber Awareness Academy │ 08 About SENTINEL AI │ 09 Settings         │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ JSON REST API (/api/*)
┌────────────────────────────────────▼─────────────────────────────────────┐
│ Express Backend (server.ts + src/server/routes.ts)                       │
│  ├── Input Validation & SHA-256 Digest (src/server/helpers.ts)           │
│  ├── Static URL Heuristic Engine (src/server/urlAnalyzer.ts)             │
│  ├── TF-IDF + Logistic Regression Engine (src/server/messageDetector.ts) │
│  └── SQLite Privacy Ledger & Settings (src/server/store.ts)              │
└───────────┬───────────────────────────────┬──────────────────────────────┘
            │                               │
┌───────────▼──────────────┐    ┌───────────▼──────────────────────────────┐
│ ML Dataset & Artifact    │    │ Local SQLite Database (node:sqlite)      │
│  data/messages.csv       │    │  database/sentinel.db                    │
│  models/phishing_model.json   │  Tables: scan_history, app_settings      │
└──────────────────────────┘    └──────────────────────────────────────────┘
```

## 2. Logical Data Flow

1. **Untrusted Input Guardrail**: Every submitted URL or message is trimmed, type-checked, and length-bounded (`MAX_URL_LENGTH = 2048`, `MAX_MESSAGE_LENGTH = 10000`).
2. **Engine Separation (PRD FR-05)**:
   - URLs are parsed statically via WHATWG `URL` + `node:net` IP checks—**no DNS resolution, HTTP fetches, or script execution ever occur**.
   - Message text is vectorized using TF-IDF (1–2 n-grams) and scored via L2 Logistic Regression. Embedded URLs inside message bodies are evaluated separately and never blended into ML confidence.
3. **Explainable Output**:
   - URL scans expose every triggered rule weight, evidence string, and plain-language rationale.
   - Message scans expose `z = bias + Σ(tfidf × weight)` logit breakdowns, top contributing tokens, linguistic cues, and held-out dataset metrics.
4. **Privacy-Preserving Persistence**:
   - Inputs are hashed with UTF-8 SHA-256 before writing metadata to `database/sentinel.db` via parameterized SQL statements (`?` bindings). Raw URLs and raw message text are never stored.

## 3. Security & Privacy Controls

- Parameterized SQL queries across all `INSERT`, `SELECT`, `UPDATE`, and `DELETE` operations.
- CSV formula-injection escaping (`=`, `+`, `-`, `@` prefixed) in `/api/history/export.csv`.
- Two-step user confirmation before deleting all local scan history.
- Explicit advisory boundaries stating automated predictions never guarantee safety.
