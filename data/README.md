# Dataset Documentation (`data/messages.csv`)

## Overview
`messages.csv` is a curated, deduplicated classroom cybersecurity awareness dataset created for **SENTINEL AI** to train and evaluate the baseline **TF-IDF + L2 Logistic Regression** message classifier.

- **Filename:** `data/messages.csv`
- **Creation / Retrieval Date:** December 5, 2026
- **License:** MIT License (original synthetic/educational corpus authored specifically for SENTINEL AI; contains zero personal data, private emails, or scraped copyrighted text)
- **Format:** UTF-8 CSV with columns `label,category,text`

## Label Definitions
- `1` = **`phishing-like`** (Messages exhibiting urgency pressure, credential/OTP harvesting, account-suspension coercion, impersonated delivery/billing lures, or suspicious domain pretexts)
- `0` = **`legitimate-like`** (Routine workplace, academic, travel, e-commerce receipt, support portal, calendar, and defensive security-awareness messages)

## Class Balance & Deduplication
- **Total records:** 100 unique messages (after exact/trimmed deduplication)
- **Phishing-like (`1`):** 50 messages (50.0%)
- **Legitimate-like (`0`):** 50 messages (50.0%)

## Preprocessing & Evaluation Split
1. Trim whitespace and reject empty or over-limit inputs (`MAX_MESSAGE_LENGTH = 10000`).
2. Lowercase text, normalize inline `http(s)://...` URLs to `url_token`, strip punctuation, filter stop words, and extract unigrams + bigrams (1–2 n-grams).
3. Perform a **deterministic stratified 75% train / 25% held-out test split** (76 train / 24 test) before fitting TF-IDF IDF weights and Logistic Regression coefficients to prevent train/test data leakage.
4. Report Precision, Recall, F1-score, Accuracy, and Confusion Matrix (`TP`, `FP`, `TN`, `FN`) honestly from the held-out test partition.

## Limitations
- A 100-message educational dataset demonstrates introductory NLP classification mechanics only; it does **not** capture the breadth, obfuscation, or evolving language of real-world phishing campaigns.
- The classifier inspects message body text only and cannot verify sender headers (`SPF`, `DKIM`, `DMARC`) or attachment payloads.
- Always treat output percentages as **model confidence**, never as ground-truth proof of safety or maliciousness.
