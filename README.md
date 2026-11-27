# SENTINEL AI

**Security Evaluation and Network Threat Intelligence Learning Engine**

> **Live Deployment:** [https://sentinel-1-0.shuvamjana1.workers.dev](https://sentinel-1-0.shuvamjana1.workers.dev)
>
> **Mission:** DETECT. EXPLAIN. EDUCATE. PROTECT.

SENTINEL AI is a beginner-friendly, explainable, defensive cybersecurity awareness and analysis platform. It combines transparent 13-rule static URL structural checks, a TF-IDF + Logistic Regression message classifier trained on a documented educational dataset, an interactive Explainable AI inspector, SQLite privacy-hashed scan history, Threat Analytics, and a Cyber Awareness Academy.

> **Disclaimer:** SENTINEL AI is an educational and defensive awareness aid. Automated heuristic scores and machine-learning confidence percentages are advisory signals only and **never** guarantee that a URL or message is safe or malicious. SENTINEL AI never visits, crawls, or executes submitted URLs.

---

## Problem Statement

People routinely encounter links and messages designed to steal credentials, extract one-time codes, or trick recipients into urgent payments. Simple binary labels ("Safe" / "Unsafe") fail to teach users *why* something looks suspicious—and worse, can create false confidence. SENTINEL AI addresses this gap by exposing observable structural evidence, token-level ML reasoning, honest limitations, and practical defensive guidance.

---

## Main Features

1. **Overview**: Live workspace summary displaying total scans, URL vs. message split, URL heuristic band counts, and quick-action navigation.
2. **URL Threat Analyzer**: Completely offline static URL syntax parser (`WHATWG URL` + `net.isIP`) checking 13 weighted indicators (raw IPv4/IPv6 hosts, `@` userinfo spoofing, `xn--` punycode domains, plain HTTP, non-standard ports, URL shorteners, excessive subdomains/length, suspicious TLDs, hyphens, keywords, and percent-encoding).
3. **AI Message Detector**: In-process **TF-IDF (1–2 n-grams) + L2 Logistic Regression** pipeline (`1 = phishing-like`, `0 = legitimate-like`), complete with top contributing n-grams, separate embedded URL checks, held-out Precision/Recall/F1/Confusion Matrix reporting, and graceful missing-model diagnostics.
4. **Explainable AI**: Dedicated reasoning inspector showing exact additive URL weights, `z = bias + Σ(tfidf × weight)` logit equations, and clear boundaries separating heuristic rules from ML confidence.
5. **Threat Analytics**: Real SQLite-backed KPIs, band distribution bar, interactive evaluation timeline with hover inspection, indicator frequency rankings, and classification breakdown.
6. **Scan History**: Privacy-preserving SQLite ledger (`database/sentinel.db`) storing SHA-256 digests and metadata—never plaintext URLs or messages—with filtering, two-step confirmed clear, CSV export, and a local SHA-256 hash utility.
7. **Cyber Awareness Academy**: Six structured lessons (Phishing, Social Engineering, Suspicious Links, Safe Browsing, Password Security, MFA & Reporting) with labeled examples, warning signs, prevention tips, and a 6-question interactive quiz.
8. **About SENTINEL AI**: Architecture, technology stack, limitations, and defensive scope.
9. **Settings**: Configurable prototype URL/ML band thresholds persisted in SQLite, privacy storage audit, and one-click model retraining/serialization.

---

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the component diagram, logical data flow, and security controls.

```text
SENTINEL_1.0/
├── server.ts                      # Express entry point + Vite dev/prod static serving (port 3000)
├── src/
│   ├── main.tsx                   # React SPA entry point
│   ├── App.tsx                    # Top-level workbench shell, routing, search & theme state
│   ├── shared/
│   │   ├── config.ts              # Centralized limits, weights, bands, and paths
│   │   ├── siteConfig.ts          # SPA routes, SEO metadata, FAQ, and site search index
│   │   └── types.ts               # Shared TypeScript interfaces & PageName union
│   ├── server/
│   │   ├── routes.ts              # Express /api/* route registration
│   │   ├── urlAnalyzer.ts         # Offline 13-rule static URL parser & scorer
│   │   ├── messageDetector.ts     # TF-IDF + Logistic Regression trainer/loader/evaluator
│   │   ├── store.ts               # SQLite persistence (parameterized SQL) & CSV export
│   │   └── helpers.ts             # Input validation, SHA-256 digests, UTC timestamps
│   ├── pages/                     # Route-level React views (11 views)
│   ├── components/                # Shared UI components (PageHeader, ConfirmDialog, etc.)
│   ├── styles/                    # Design tokens (theme-green.css) & workbench.css
│   └── utils/                     # Client-side theme, consent, metadata & search utilities
├── public/                        # Static favicons & icons
├── data/
│   ├── messages.csv               # 100 deduplicated balanced educational messages (50/50)
│   └── README.md                  # Dataset attribution, MIT license, and limitations
├── models/
│   └── phishing_model.json        # Serialized TF-IDF + Logistic Regression pipeline
├── database/
│   └── sentinel.db                # Local SQLite database (gitignored)
├── docs/
│   └── ARCHITECTURE.md            # System architecture & data flow documentation
└── tests/
    └── sentinel.test.ts           # Automated test suite (node --test)
```

---

## Technology Stack

| Layer | Implementation |
| :--- | :--- |
| **Frontend UI** | React 19, TypeScript, Vite |
| **Backend API** | Node.js 22, Express 5, TypeScript (`tsx`) |
| **URL Parsing** | WHATWG `URL` parser & `node:net` IP detection (offline) |
| **Machine Learning** | TF-IDF (1–2 n-grams) + L2 Logistic Regression |
| **Persistence** | SQLite (`node:sqlite` `DatabaseSync` with parameterized SQL) |
| **Privacy Hashing** | Node `node:crypto` SHA-256 |
| **Automated Testing** | Node.js built-in test runner (`node --test`) |

---

## Installation & Execution

### Prerequisites
- **Node.js 22+** (required for native `node:sqlite` and TypeScript execution)
- **npm**

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

### 3. Build & Run in Production Mode
```bash
npm run build
NODE_ENV=production npm start
```

When `dist/` is built, `npm start` (`node server.ts`) serves the compiled frontend bundle alongside all `/api/*` routes on `PORT` (default `3000`). Set `SENTINEL_DB_PATH=/data/sentinel.db` when mounting a persistent disk on Cloud Run, Render, or Railway.

### 4. Deploy with Docker
```bash
docker build -t sentinel-ai .
docker run -p 3000:3000 -e PORT=3000 sentinel-ai
```

### 5. Run Automated Tests & Type Checking
```bash
npm run lint
npm test
```

---

## Machine Learning Methodology & Evaluation

- **Dataset**: [`data/messages.csv`](data/messages.csv) — 100 unique, deduplicated educational examples (`50` phishing-like `1`, `50` legitimate-like `0`). See [`data/README.md`](data/README.md) for license and preprocessing details.
- **Train / Held-Out Test Split**: Deterministic stratified 75% train (76 samples) / 25% held-out test (24 samples) split computed prior to vocabulary/IDF fitting to prevent leakage.
- **Metrics Reported**: Precision, Recall, F1-score, Accuracy, and Confusion Matrix (`TP`, `FP`, `TN`, `FN`) computed directly from the held-out split and surfaced in both **AI Message Detector** and **Settings**.
- **Serialization**: Trained vocabulary, IDF weights, coefficients, bias, and evaluation metadata are serialized to `models/phishing_model.json`. If the artifact is missing or corrupted, the application displays a clear diagnostic and lets users retrain from **Settings**.

---

## Known Limitations

- **Advisory Only**: Neither static URL heuristics nor ML confidence scores prove a link or message is safe or malicious.
- **HTTPS Is Not Proof of Trust**: Encrypted `https://` sites can still host credential-harvesting pages.
- **Small Academic Corpus**: The 100-message educational dataset demonstrates introductory NLP classification and does not cover evolving real-world phishing tactics or non-English campaigns.
- **Body Text Only**: The message detector cannot inspect email authentication headers (`SPF`, `DKIM`, `DMARC`) or attachments.

---

## Future Scope

- Optional opt-in URL reputation API lookup (with explicit external network disclosure).
- Multilingual phishing datasets and calibrated probability thresholds.
- Optional `.eml` header inspection (`SPF`/`DKIM`/`DMARC`) processed locally without retention.
- Model comparison experiments (Naive Bayes, Linear SVM, calibrated Logistic Regression).

---

## Contributors & License

- Built for college cybersecurity & introductory ML demonstration by **Shuvam Jana** and contributors.
- Released under the [MIT License](LICENSE).
