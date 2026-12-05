/**
 * Centralized configuration for SENTINEL AI.
 *
 * Keeping paths, limits, and constants in one place avoids scattering
 * hardcoded values across modules and makes the project easier to maintain.
 */

export const DATASET_PATH = "data/messages.csv";
export const MODEL_PATH = "models/phishing_model.json";
export const DATABASE_PATH = "database/sentinel.db";

export const APP_NAME = "SENTINEL AI";
export const APP_FULL_TITLE =
  "SENTINEL AI — Security Evaluation and Network Threat Intelligence Learning Engine";
export const APP_MISSION = "DETECT. EXPLAIN. EDUCATE. PROTECT.";
export const APP_VERSION = "1.0.0";
export const MODEL_VERSION = "tfidf-lr-1.0";

export const MESSAGE_LABEL_MAP: Record<0 | 1, string> = {
  0: "legitimate-like",
  1: "phishing-like",
};

export const MAX_URL_LENGTH = 2048;
export const MAX_MESSAGE_LENGTH = 10000;

export const URL_HEURISTIC_WEIGHTS: Record<string, number> = {
  ip_literal_host: 35,
  userinfo_at_symbol: 30,
  punycode_domain: 25,
  insecure_http: 15,
  non_standard_port: 15,
  double_slash_in_path: 15,
  url_shortener: 15,
  excessive_url_length: 15,
  excessive_subdomains: 15,
  suspicious_tld: 15,
  many_hyphens_in_host: 10,
  suspicious_keywords: 10,
  encoded_characters: 10,
};

export const URL_LONG_LENGTH_THRESHOLD = 75;
export const URL_SUBDOMAIN_THRESHOLD = 3;
export const URL_HYPHEN_THRESHOLD = 3;
export const URL_PERCENT_ENCODING_THRESHOLD = 3;

export const URL_RISK_BANDS: Record<string, [number, number]> = {
  Low: [0, 24],
  Medium: [25, 59],
  High: [60, 100],
};

export const SUSPICIOUS_TLDS: readonly string[] = [
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "xyz",
  "top",
  "click",
  "work",
  "zip",
  "mov",
  "ru",
  "su",
];

export const URL_SHORTENER_DOMAINS: readonly string[] = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
];

export const SUSPICIOUS_URL_KEYWORDS: readonly string[] = [
  "login",
  "signin",
  "verify",
  "verification",
  "update",
  "secure",
  "security",
  "account",
  "banking",
  "confirm",
  "password",
  "credential",
  "wallet",
  "urgent",
  "suspended",
  "unlock",
  "webscr",
];
