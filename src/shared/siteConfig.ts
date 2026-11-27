import type { PageName } from "./types.ts";

// TODO: Replace placeholder domain and analytics values before public deployment
export const SITE_CONTACT = {
  brandName: "SENTINEL AI",
  siteUrl: "https://sentinel-ai.example.com", // TODO: Replace with production domain
  analyticsId: "G-TODO000000", // TODO: Replace with real GA4 / analytics ID (loaded only after consent)
  privacyPolicyPath: "/privacy-policy",
};

export interface PageMetaConfig {
  page: PageName;
  path: string;
  title: string;
  description: string;
  lastUpdated: string;
}

export const PAGE_META_LIST: PageMetaConfig[] = [
  {
    page: "Overview",
    path: "/",
    title: "Overview | SENTINEL AI",
    description:
      "Inspect suspicious URLs statically, classify phishing-like messages with TF-IDF ML, and learn defensive cybersecurity practices locally.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "URL Threat Analyzer",
    path: "/url-analyzer",
    title: "URL Analyzer | SENTINEL AI",
    description:
      "Analyze suspicious URLs offline for IP hosts, punycode, @ spoofing, and structural indicators without loading external web pages.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "AI Message Detector",
    path: "/message-detector",
    title: "Message Detector | SENTINEL AI",
    description:
      "Evaluate suspicious email or SMS text using TF-IDF and Logistic Regression with token-level explanations and separate URL checks.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "Explainable AI",
    path: "/explainable-ai",
    title: "Explainable AI | SENTINEL AI",
    description:
      "Inspect transparent 13-rule URL weights, TF-IDF linear logit math, and advisory boundaries behind every SENTINEL AI classification.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "Threat Analytics",
    path: "/analytics",
    title: "Threat Analytics | SENTINEL AI",
    description:
      "Explore real SQLite scan totals, URL vs. message evaluation trends, score band distributions, and top triggered warning indicators.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "Scan History",
    path: "/history",
    title: "Scan History | SENTINEL AI",
    description:
      "Review privacy-preserving SHA-256 scan history stored in SQLite, export CSV logs, compute input hashes, and clear local records safely.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "Cyber Awareness Academy",
    path: "/academy",
    title: "Cyber Academy | SENTINEL AI",
    description:
      "Practice defensive phishing awareness, safe link handling, password strength hygiene, multi-factor authentication, and reporting skills.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "About SENTINEL AI",
    path: "/about",
    title: "About | SENTINEL AI",
    description:
      "Learn about SENTINEL AI system architecture, technology stack, dataset limitations, and frequently asked defensive questions.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "Settings",
    path: "/settings",
    title: "Settings | SENTINEL AI",
    description:
      "Configure prototype URL and ML confidence thresholds in SQLite, audit hash-only privacy rules, and retrain the serialized classifier.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "Privacy Policy",
    path: "/privacy-policy",
    title: "Privacy Policy | SENTINEL AI",
    description:
      "Read how SENTINEL AI protects user privacy using one-way SHA-256 hashing, local SQLite storage, and opt-in cookie consent controls.",
    lastUpdated: "December 5, 2026",
  },
  {
    page: "Not Found",
    path: "/404",
    title: "Page Not Found | SENTINEL AI",
    description:
      "The requested SENTINEL AI page could not be found. Search cybersecurity tools or return to the main defensive inspection workbench.",
    lastUpdated: "December 5, 2026",
  },
];

export function getPageMetaByPage(page: PageName): PageMetaConfig {
  return (
    PAGE_META_LIST.find((m) => m.page === page) ?? PAGE_META_LIST[0]
  );
}

export function resolvePageFromPath(pathname: string): PageName {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "").toLowerCase() : "/";
  const found = PAGE_META_LIST.find(
    (m) => m.path === normalized && m.page !== "Not Found",
  );
  return found ? found.page : "Not Found";
}

export const VALID_SPA_PATHS = new Set(
  PAGE_META_LIST.filter((m) => m.page !== "Not Found").map((m) => m.path),
);

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-no-crawl",
    question: "Does SENTINEL AI visit or crawl submitted URLs?",
    answer:
      "No. The URL Threat Analyzer performs strictly offline syntax and structural parsing locally without opening network connections, resolving DNS, or executing scripts.",
  },
  {
    id: "faq-https-safety",
    question: "Does HTTPS or a heuristic score of 0 mean a website is guaranteed safe?",
    answer:
      "No. Phishing operators routinely use valid HTTPS certificates and clean-looking domains. SENTINEL AI highlights observable structural warning clues and never guarantees safety.",
  },
  {
    id: "faq-score-separation",
    question: "Why are URL heuristic scores kept separate from ML message confidence?",
    answer:
      "Rule-based URL heuristics measure structural URL syntax, whereas the TF-IDF + Logistic Regression classifier measures text similarity against a labelled educational corpus. Keeping them separate avoids misleading blended percentages.",
  },
  {
    id: "faq-privacy-hashing",
    question: "Does SENTINEL AI store my submitted messages or URLs?",
    answer:
      "No. Submitted URLs and message bodies are converted into one-way UTF-8 SHA-256 hashes before saving scan metadata to SQLite. Plaintext user inputs are never persisted by default.",
  },
];

export interface SearchIndexItem {
  id: string;
  title: string;
  page: PageName;
  section: string;
  keywords: string;
  snippet: string;
}

export const SITE_SEARCH_INDEX: SearchIndexItem[] = [
  {
    id: "search-overview",
    title: "Overview Workbench",
    page: "Overview",
    section: "Navigation",
    keywords: "overview dashboard home summary scans pipeline",
    snippet: "Aggregate scan totals, URL vs. message split, and defensive pipeline overview.",
  },
  {
    id: "search-url-analyzer",
    title: "URL Threat Analyzer (13 Static Rules)",
    page: "URL Threat Analyzer",
    section: "Scanner",
    keywords: "url link ip literal userinfo @ punycode xn-- shortener http port tld keywords",
    snippet: "Static offline URL syntax parser checking IP hosts, @ spoofing, punycode, and shorteners.",
  },
  {
    id: "search-message-detector",
    title: "AI Message Detector (TF-IDF + Logistic Regression)",
    page: "AI Message Detector",
    section: "Classifier",
    keywords: "email sms phishing text machine learning tfidf logistic regression precision recall f1 confusion matrix",
    snippet: "Evaluate email or SMS phrasing with token contributions and held-out model metrics.",
  },
  {
    id: "search-explainable",
    title: "Explainable AI Engine",
    page: "Explainable AI",
    section: "Transparency",
    keywords: "explainable ai weights logit sigmoid math bias token drivers heuristic",
    snippet: "Inspect additive rule weights and linear logit math behind every classification.",
  },
  {
    id: "search-analytics",
    title: "Threat Analytics Dashboard",
    page: "Threat Analytics",
    section: "Charts",
    keywords: "analytics charts trend distribution indicator frequency classification",
    snippet: "Live SQLite scan trends, band distribution, and top triggered warning indicators.",
  },
  {
    id: "search-history",
    title: "Scan History & SHA-256 Hash Utility",
    page: "Scan History",
    section: "Ledger",
    keywords: "history sqlite sha256 hash export csv clear delete ledger",
    snippet: "Filter privacy-hashed SQLite scan logs, export CSV, or compute SHA-256 digests.",
  },
  {
    id: "search-academy",
    title: "Cyber Awareness Academy & Password Checker",
    page: "Cyber Awareness Academy",
    section: "Learning",
    keywords: "academy quiz phishing social engineering safe browsing password strength mfa reporting",
    snippet: "Six defensive cybersecurity lessons, local passphrase strength checker, and quiz.",
  },
  {
    id: "search-about",
    title: "About SENTINEL AI & FAQ",
    page: "About SENTINEL AI",
    section: "Documentation",
    keywords: "about architecture stack limitations faq defensive scope",
    snippet: "System architecture, model limitations, and interactive FAQ.",
  },
  {
    id: "search-settings",
    title: "Settings & Model Management",
    page: "Settings",
    section: "Configuration",
    keywords: "settings thresholds retrain model sqlite privacy policy",
    snippet: "Tune prototype URL/ML band thresholds, audit privacy storage, and retrain the model.",
  },
  {
    id: "search-privacy",
    title: "Privacy Policy & Cookie Preferences",
    page: "Privacy Policy",
    section: "Compliance",
    keywords: "privacy policy cookies consent analytics sha256 data retention",
    snippet: "Details on hash-only SQLite storage, cookie consent, and local-first processing.",
  },
];
