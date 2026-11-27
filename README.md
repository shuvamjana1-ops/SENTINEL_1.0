# SENTINEL AI

**Security Evaluation and Network Threat Intelligence Learning Engine**

> **Mission:** DETECT. EXPLAIN. EDUCATE. PROTECT.

SENTINEL AI is a beginner-friendly, defensive cybersecurity awareness and analysis platform built with Python, Streamlit, and Scikit-learn. It helps users inspect suspicious URLs using static structural indicators, classify phishing-like vs. legitimate-like message text with TF-IDF + Logistic Regression, understand *why* items were flagged, and learn safer online practices.

> **Disclaimer:** SENTINEL AI is an educational and defensive awareness tool. Automated heuristic scores and machine-learning predictions are advisory only and cannot guarantee that a URL or message is safe or malicious. Never click suspicious links or share credentials.

---

## Project Setup (Phase 1)

### 1. Create and Activate Virtual Environment (Windows PowerShell)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 2. Install Dependencies

```powershell
pip install -r requirements.txt
```

### 3. Run the Application

```powershell
streamlit run app.py
```

---

## Project Structure

```text
SENTINEL_1.0/
├── app.py                # Main Streamlit dashboard entry point
├── config.py             # Centralized paths, limits, and app constants
├── requirements.txt      # Pinned/tested Python dependencies
├── README.md             # Project documentation and setup guide
├── .gitignore            # Keeps venv, local DBs, and secrets out of Git
├── data/                 # Labelled training/evaluation dataset
├── models/               # Saved ML pipeline artifacts (.pkl)
├── modules/              # Core URL, text, risk, explainability, and academy logic
├── database/             # SQLite persistence layer
├── utils/                # Shared validation and formatting helpers
├── tests/                # Automated pytest test suite
└── assets/               # Static images or UI assets
```
