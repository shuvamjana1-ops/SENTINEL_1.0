# Product Requirements Document (PRD)

## SENTINEL AI

**Product name:** SENTINEL AI --- Security Evaluation and Network Threat
Intelligence Learning Engine\
**Document version:** 1.0\
**Date:** December 5, 2026\
**Product type:** Beginner-friendly AI + Cybersecurity web application\
**Primary language:** Python\
**Target platform:** Local web application, with optional later
deployment

------------------------------------------------------------------------

## 1. Product Overview

SENTINEL AI is a defensive cybersecurity awareness and analysis platform
designed to help users examine suspicious URLs and email/SMS text. It
combines transparent rule-based URL indicators, a machine-learning text
classifier, understandable explanations, scan history, and cybersecurity
learning material.

The product is intended as a first-year B.Tech college project and a
GitHub portfolio project. It must be simple enough for a beginner to
understand, modular enough to extend, and honest about the limitations
of automated detection.

**Product mission:** Detect. Explain. Educate. Protect.

## 2. Problem Statement

People regularly receive links and messages that may attempt to trick
them into sharing credentials, visiting deceptive websites, or taking
unsafe actions. Many users do not know which warning signs to look for.
A simple safe/unsafe label often does not explain why an item was
flagged.

SENTINEL AI addresses this educational gap by analyzing user-submitted
text and URL structure, displaying observable warning indicators, and
offering practical safety guidance. It is an awareness aid, not a
replacement for professional security products or human judgment.

## 3. Goals and Success Criteria

### 3.1 Product goals

1.  Provide a simple interface for analyzing URLs and message text.
2.  Explain the indicators that influenced each result.
3.  Demonstrate a basic, reproducible machine-learning workflow.
4.  Save useful scan metadata without unnecessarily retaining private
    content.
5.  Teach users common phishing warning signs.
6.  Provide a well-documented, testable GitHub repository.

### 3.2 MVP success criteria

-   The application starts locally using documented commands.
-   A user can submit a URL and receive a structured analysis.
-   A user can submit message text and receive a model classification
    when a trained model is available.
-   Results distinguish rule-based risk indicators from model output.
-   Each result includes understandable reasons and a safety
    recommendation.
-   Invalid and empty inputs are handled gracefully.
-   Scan metadata can be saved and viewed in scan history.
-   Automated tests cover core URL and text-analysis behavior.
-   README instructions allow another student to set up and run the
    project.

### 3.3 Non-goals

-   Guaranteeing that a URL or message is safe.
-   Automatically opening, crawling, or interacting with submitted URLs.
-   Blocking network traffic or acting as an endpoint protection
    product.
-   Performing offensive security testing, exploitation, credential
    collection, or malware execution.
-   Replacing commercial threat-intelligence services.
-   Claiming production-grade detection accuracy from a small classroom
    dataset.

## 4. Target Users

### Primary user

A first-year B.Tech student learning Python, basic cybersecurity, and
introductory machine learning.

### Secondary users

-   College faculty evaluating the project.
-   Students learning phishing awareness.
-   GitHub visitors reviewing the implementation.

### User needs

-   Understand how to run the project without advanced setup.
-   Analyze a suspicious URL or message without visiting the link.
-   Understand why the system produced a result.
-   Review previous scans.
-   Learn safe online practices.

## 5. Scope and Priorities

### MVP --- Must have

1.  Streamlit application shell and navigation.
2.  URL input validation and static URL-feature analysis.
3.  Message text input and TF-IDF + Logistic Regression baseline.
4.  Clear result explanations and limitations.
5.  SQLite scan metadata history.
6.  Basic dashboard metrics.
7.  Input validation, error handling, and automated tests.
8.  Setup documentation and GitHub-ready repository.

### V1.1 --- Should have

-   Improved explainability for text classification.
-   Dataset documentation and evaluation report.
-   CSV export of scan history.
-   More polished charts and UI.
-   Cybersecurity awareness lessons and quiz.

### V2.0 --- Could have

-   Optional integration with a reputable URL reputation API.
-   Additional languages, subject to suitable labelled data.
-   Model comparison experiments.
-   Browser extension prototype that does not automatically trust model
    results.

## 6. Functional Requirements

### FR-01: Application navigation

The application shall provide navigation for: - Overview - URL Scanner -
AI Message Detector - Threat Analytics - Cyber Academy - Scan History -
About Project

For the MVP, pages may be implemented as Streamlit sections or tabs.

### FR-02: URL analyzer

The user shall be able to enter a URL for static analysis.

The analyzer shall: - Validate URL syntax and normalize input safely. -
Parse scheme, hostname, path, query, and length. - Extract documented
structural indicators, such as use of HTTP, IP-literal host, unusual URL
length, user-info component, and selected suspicious patterns. - Return
a list of triggered indicators. - Calculate a configurable heuristic
indicator score. - Clearly state that the score is a heuristic, not a
verified probability of maliciousness.

The analyzer shall not: - Open or browse to the submitted URL. -
Download page content. - Execute scripts or files. - Treat HTTPS as
proof that a site is safe. - Treat a keyword match as proof of phishing.

### FR-03: Message analyzer

The user shall be able to paste email or SMS text.

The analyzer shall: - Validate that input is non-empty and within a
configured length limit. - Apply the same preprocessing pipeline used
during training. - Use a trained TF-IDF + Logistic Regression
pipeline. - Return a phishing-like or legitimate-like predicted class. -
Display the model score/probability with a clear explanation that it is
model confidence, not ground-truth risk. - Handle a missing or
incompatible model gracefully.

### FR-04: Explainability

Each analysis shall display: - The result label. - The method used
(heuristic rules or ML model). - Indicators or features that contributed
to the result, where available. - A concise explanation in plain
language. - A recommended safe next step.

The application shall avoid unsupported claims and shall distinguish
observed indicators from inferred classification.

### FR-05: Risk presentation

The application may show Low, Medium, or High heuristic indicator bands.
Thresholds and weights must be configurable and documented.

The UI shall label these as prototype heuristic bands. The ML score and
URL heuristic score shall remain separate and shall not be combined into
a single score unless a documented, validated method is implemented.

### FR-06: Scan history

The application shall store scan metadata in SQLite: - Scan ID - Input
type - Input hash or privacy-preserving reference - Result category -
Heuristic score, when applicable - Scan timestamp - Model version, when
applicable

By default, the application should not store full submitted message text
or full URLs. If raw input retention is ever added, it must be optional,
clearly disclosed, and disabled by default.

### FR-07: Dashboard and analytics

The overview shall display available aggregate statistics: - Total
scans - URL scans - Message scans - Count by result category - Risk-band
distribution for URL scans

The dashboard shall show an empty state when there is no scan data.

### FR-08: Cyber Academy

The learning area shall provide short educational content on: - Common
phishing warning signs - Safe link-handling practices - Password and
account safety - Multi-factor authentication - Reporting suspicious
messages

A quiz may provide feedback and explanations. Educational examples must
be clearly labelled as examples.

### FR-09: Error handling

The application shall provide understandable messages for: - Empty
input - Invalid URL - Excessively long input - Missing model file -
Missing or invalid dataset - Database errors - Unexpected processing
errors

Technical details should be logged locally without exposing sensitive
user input.

## 7. Non-Functional Requirements

### Usability

-   Beginner-friendly labels and explanations.
-   Consistent navigation and visual design.
-   Results should be understandable without cybersecurity expertise.
-   The application should work at common laptop screen sizes.

### Performance

-   Local static URL analysis should return promptly for ordinary
    inputs.
-   Model inference should be suitable for a normal student laptop.
-   No unnecessary external network calls should be made.

### Reliability

-   Core functions should be modular and unit-testable.
-   Missing optional features should not prevent the MVP from starting.
-   The model pipeline used for inference must match the pipeline used
    for training.

### Maintainability

-   Follow PEP 8 conventions where practical.
-   Use type hints and docstrings for important functions.
-   Keep configuration and model paths centralized.
-   Pin or document tested dependency versions.
-   Use Git commits for meaningful milestones.

### Privacy

-   Do not collect credentials.
-   Do not request users to click suspicious links.
-   Avoid storing raw messages and URLs by default.
-   Explain what scan metadata is stored.
-   Keep API keys and secrets out of source control.

## 8. Technical Architecture

### Technology stack

  Layer                 Technology
  --------------------- -------------------------
  User interface        Streamlit
  Application logic     Python
  URL parsing           urllib.parse, ipaddress
  Data processing       Pandas
  Text vectorization    Scikit-learn TF-IDF
  Baseline classifier   Logistic Regression
  Persistence           SQLite
  Visualization         Plotly
  Model serialization   Joblib
  Testing               pytest
  Version control       Git and GitHub

### Logical data flow

1.  User submits a URL or message.
2.  Input validation checks type, length, and format.
3.  URL input goes to the static URL feature analyzer; message input
    goes to the trained ML pipeline.
4.  The explanation layer formats the findings.
5.  The result view displays method, findings, classification, and safe
    guidance.
6.  Scan metadata is saved to SQLite.
7.  Dashboard analytics summarize stored metadata.

### Suggested project structure

``` text
SENTINEL-AI/
├── app.py
├── config.py
├── requirements.txt
├── README.md
├── data/
│   ├── README.md
│   └── messages.csv
├── models/
│   └── .gitkeep
├── modules/
│   ├── __init__.py
│   ├── url_analyzer.py
│   ├── text_analyzer.py
│   ├── risk_engine.py
│   ├── explainability.py
│   └── awareness.py
├── database/
│   ├── __init__.py
│   └── database.py
├── utils/
│   ├── __init__.py
│   └── helpers.py
├── tests/
│   ├── test_url.py
│   ├── test_text.py
│   └── test_database.py
└── assets/
```

## 9. Machine-Learning Requirements

### Baseline model

-   Text representation: TF-IDF.
-   Classifier: Logistic Regression.
-   Pipeline: one saved Scikit-learn Pipeline containing both vectorizer
    and classifier.
-   Labels: document the exact mapping, for example `1 = phishing-like`,
    `0 = legitimate-like`.

### Dataset requirements

-   Use a reputable, permitted public or academic dataset.
-   Record source, license, retrieval date, label definitions, and
    preprocessing steps.
-   Remove duplicates and inspect class balance.
-   Split data into training and held-out test sets.
-   Avoid leakage between train and test data.
-   Do not use the tiny demonstration examples as evidence of model
    quality.

### Evaluation

Report: - Precision - Recall - F1-score - Confusion matrix -
False-negative and false-positive counts

Do not invent or promise accuracy. Include dataset limitations and
explain that real-world phishing changes over time.

## 10. Security and Safety Requirements

-   Treat all user input as untrusted data.
-   Never automatically visit or fetch user-submitted URLs.
-   Do not execute uploaded files or message content.
-   Do not store passwords, tokens, or credentials.
-   Use parameterized SQL queries.
-   Keep external API credentials in environment variables if
    integrations are added.
-   Add reasonable input-length limits.
-   Avoid logging full private messages or URLs.
-   Display a visible disclaimer that results are advisory and may be
    incorrect.

## 11. User Interface Requirements

### Visual direction

-   Dark navy or charcoal background.
-   Restrained blue/cyan accent colors.
-   High contrast and readable typography.
-   Simple cards, tables, and charts.
-   Responsive layout and clear empty/error states.
-   Avoid excessive animations or visual clutter.

### Key screens

**Overview:** Project summary, scan totals, result distribution, quick
links.

**URL Scanner:** URL input, analysis button, heuristic score, findings,
safety guidance.

**AI Message Detector:** Text area, classification, model score,
explanation, limitations.

**Threat Analytics:** Scan trends and aggregate charts.

**Cyber Academy:** Short lessons, examples, quiz.

**Scan History:** Timestamp, input type, result, score where relevant.
Do not expose private input by default.

**About Project:** Problem statement, architecture, technology stack,
model limitations, credits and references.

## 12. Testing and Acceptance Criteria

### URL analyzer tests

-   Valid HTTPS URL parses correctly.
-   HTTP scheme triggers the configured indicator.
-   IP-literal host is identified.
-   Empty and malformed inputs are handled.
-   A normal URL is not automatically labelled safe merely because no
    indicators are found.

### Text analyzer tests

-   Empty text is rejected.
-   Text over the configured limit is rejected.
-   Missing model produces a helpful message.
-   Inference uses the saved preprocessing/model pipeline.
-   Output label mapping is consistent.

### Database tests

-   Scan metadata is inserted successfully.
-   History can be retrieved.
-   SQL parameters are used safely.
-   Raw message text is not stored by default.

### MVP acceptance

The MVP is accepted when a fresh setup can install documented
dependencies, start the Streamlit app, analyze sample URL and message
inputs, display explanations, save metadata, show scan history, and pass
the documented automated tests.

## 13. Development Roadmap

  Phase   Deliverable
  ------- ----------------------------------------------
  1       Environment setup and project skeleton
  2       Static URL analyzer and unit tests
  3       Dataset preparation and ML training pipeline
  4       Message analyzer and model evaluation
  5       Explainability and result presentation
  6       Streamlit dashboard integration
  7       SQLite history and analytics
  8       Cyber Academy
  9       Testing, documentation and GitHub release

Suggested schedule: four weeks, adjustable to the student's available
time and learning pace.

## 14. GitHub Deliverables

The repository should include: - Source code - `requirements.txt` -
README with setup and run instructions - Architecture diagram -
Screenshots of the application - Dataset attribution and license
information - Model evaluation report - Test instructions and results -
Limitations and future scope - License file, selected appropriately

Do not commit virtual environments, private datasets, API keys, local
databases containing personal information, or large model artifacts
unless their licensing and repository size have been checked.

## 15. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Small or biased dataset             Use reputable data, document
                                      limitations, evaluate on held-out
                                      data

  False positives                     Explain indicators and avoid
                                      absolute labels

  False negatives                     Highlight uncertainty and recommend
                                      independent verification

  Model/environment mismatch          Save and load the complete sklearn
                                      pipeline

  Privacy exposure                    Store metadata, not raw content, by
                                      default

  Unsafe URL handling                 Perform static parsing only in the
                                      MVP

  Scope becomes too large             Finish and test MVP before adding
                                      optional features
  -----------------------------------------------------------------------

## 16. Future Scope

Potential future improvements include: - Trusted domain-reputation API
integration. - More robust URL feature engineering. - Multilingual
message classification. - Model comparison and calibration. - Optional
email-header analysis using user-provided sample files. - Additional
educational content and quizzes. - A browser extension prototype with
clear user consent and conservative warnings.

All future integrations must preserve the project's defensive purpose,
privacy protections, and transparent limitations.

------------------------------------------------------------------------

## Final Product Definition

SENTINEL AI is a beginner-friendly, explainable cybersecurity awareness
platform that combines static URL analysis, machine-learning-based
message classification, scan history, and educational guidance.

**Core promise:** Help users recognize suspicious patterns, understand
why they matter, and make safer decisions --- without claiming that
automated predictions can guarantee security.
