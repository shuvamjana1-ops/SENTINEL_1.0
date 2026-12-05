import net from "node:net";
import {
  MAX_URL_LENGTH,
  SUSPICIOUS_TLDS,
  SUSPICIOUS_URL_KEYWORDS,
  URL_HEURISTIC_WEIGHTS,
  URL_HYPHEN_THRESHOLD,
  URL_LONG_LENGTH_THRESHOLD,
  URL_PERCENT_ENCODING_THRESHOLD,
  URL_RISK_BANDS,
  URL_SHORTENER_DOMAINS,
  URL_SUBDOMAIN_THRESHOLD,
} from "../shared/config.ts";

const CONTROL_OR_WHITESPACE_RE = /[\s\x00-\x1f\x7f]/;
const ALLOWED_SCHEMES = new Set(["http", "https"]);

export interface UrlIndicator {
  id: string;
  name: string;
  severity: string;
  weight: number;
  evidence: string;
  explanation: string;
}

export interface UrlFeatures {
  original_input: string;
  normalized_url: string;
  scheme: string;
  scheme_assumed: boolean;
  hostname: string;
  port: number | null;
  path: string;
  query: string;
  url_length: number;
  hostname_length: number;
  path_length: number;
  query_length: number;
  dot_count: number;
  subdomain_count: number;
  hyphen_count_in_host: number;
  digit_count_in_host: number;
  percent_encoding_count: number;
  is_ip_literal: boolean;
  has_userinfo: boolean;
  has_punycode: boolean;
  tld: string;
  has_suspicious_tld: boolean;
  is_url_shortener: boolean;
  has_double_slash_in_path: boolean;
  has_non_standard_port: boolean;
  suspicious_keywords: string[];
}

export interface UrlAnalysisResult {
  is_valid: boolean;
  error_message: string | null;
  method_used: string;
  features: UrlFeatures | null;
  indicators: UrlIndicator[];
  heuristic_score: number;
  risk_band: string;
  classification_label: string;
  summary: string;
  limitations_note: string;
  recommendations: string[];
}

function invalidResult(errorMessage: string): UrlAnalysisResult {
  return {
    is_valid: false,
    error_message: errorMessage,
    method_used: "Static URL Heuristic Rules",
    features: null,
    indicators: [],
    heuristic_score: 0,
    risk_band: "Invalid",
    classification_label: "Invalid URL Input",
    summary: errorMessage,
    limitations_note:
      "Static URL analysis requires a valid HTTP or HTTPS web address.",
    recommendations: [
      "Check that you pasted a complete web URL (for example, https://example.com).",
      "Do not open unfamiliar links directly in your browser.",
    ],
  };
}

function looksLikeHostWithPort(value: string): boolean {
  const hostPart = value.split("/", 1)[0];
  if (!hostPart.includes(":")) {
    return false;
  }
  const lastColon = hostPart.lastIndexOf(":");
  const host = hostPart.slice(0, lastColon);
  const maybePort = hostPart.slice(lastColon + 1);
  return (
    Boolean(host) &&
    /^\d+$/.test(maybePort) &&
    (host.includes(".") || host.toLowerCase() === "localhost")
  );
}

function isIpAddress(hostname: string): boolean {
  const clean =
    hostname.startsWith("[") && hostname.endsWith("]")
      ? hostname.slice(1, -1)
      : hostname;
  return net.isIP(clean) !== 0;
}

function extractTld(hostname: string, isIp: boolean): string {
  if (isIp || !hostname.includes(".")) {
    return "";
  }
  const parts = hostname.split(".");
  return (parts[parts.length - 1] ?? "").toLowerCase();
}

function countSubdomains(hostname: string, isIp: boolean): number {
  if (isIp || !hostname.includes(".")) {
    return 0;
  }
  const labels = hostname.split(".").filter(Boolean);
  return Math.max(0, labels.length - 2);
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let idx = 0;
  while ((idx = haystack.indexOf(needle, idx)) !== -1) {
    count += 1;
    idx += needle.length;
  }
  return count;
}

export function validateAndNormalizeUrl(rawUrl: unknown): {
  isValid: boolean;
  normalizedUrl: string;
  schemeAssumed: boolean;
  errorMessage: string;
} {
  if (rawUrl === null || rawUrl === undefined || typeof rawUrl !== "string") {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage: "URL input must be a text string.",
    };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage: "Please enter a URL to analyze.",
    };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage: `URL exceeds the maximum allowed length of ${MAX_URL_LENGTH} characters.`,
    };
  }

  if (CONTROL_OR_WHITESPACE_RE.test(trimmed)) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage:
        "Invalid URL: URLs cannot contain spaces or control characters.",
    };
  }

  let schemeAssumed = false;
  let candidate = trimmed;

  if (trimmed.includes("://")) {
    const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//.exec(trimmed);
    const schemeLower = schemeMatch ? schemeMatch[1].toLowerCase() : "";
    if (!ALLOWED_SCHEMES.has(schemeLower)) {
      return {
        isValid: false,
        normalizedUrl: "",
        schemeAssumed: false,
        errorMessage: `Unsupported URL scheme '${schemeLower}'. Only http and https are analyzed.`,
      };
    }
  } else {
    const prefixScheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(trimmed);
    if (prefixScheme && !looksLikeHostWithPort(trimmed)) {
      return {
        isValid: false,
        normalizedUrl: "",
        schemeAssumed: false,
        errorMessage: `Unsupported or malformed URL scheme '${prefixScheme[1]}'. Use http:// or https://.`,
      };
    }
    candidate = `https://${trimmed}`;
    schemeAssumed = true;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch (err) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage: `Malformed URL port or structure: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const scheme = parsed.protocol.replace(/:$/, "").toLowerCase();
  if (!ALLOWED_SCHEMES.has(scheme)) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage: "Only http and https URLs are supported.",
    };
  }

  const rawHostname = parsed.hostname;
  if (!rawHostname) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage: "Invalid URL: missing hostname (domain or IP address).",
    };
  }

  const cleanHostname =
    rawHostname.startsWith("[") && rawHostname.endsWith("]")
      ? rawHostname.slice(1, -1)
      : rawHostname;

  if (
    schemeAssumed &&
    !cleanHostname.includes(".") &&
    cleanHostname.toLowerCase() !== "localhost" &&
    !isIpAddress(cleanHostname)
  ) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage:
        "Invalid URL: please include a domain extension (e.g., https://example.com).",
    };
  }

  if (
    cleanHostname.includes("..") ||
    cleanHostname.startsWith(".") ||
    cleanHostname.endsWith(".")
  ) {
    return {
      isValid: false,
      normalizedUrl: "",
      schemeAssumed: false,
      errorMessage: "Invalid URL: malformed domain dots in hostname.",
    };
  }

  return {
    isValid: true,
    normalizedUrl: candidate,
    schemeAssumed,
    errorMessage: "",
  };
}

export function extractUrlFeatures(
  rawUrl: string,
  normalizedUrl: string,
  schemeAssumed: boolean,
): UrlFeatures {
  const parsed = new URL(normalizedUrl);
  const rawHost = parsed.hostname.toLowerCase();
  const hostname =
    rawHost.startsWith("[") && rawHost.endsWith("]")
      ? rawHost.slice(1, -1)
      : rawHost;
  const isIp = isIpAddress(hostname);
  const tld = extractTld(hostname, isIp);

  const hasUserinfo = Boolean(parsed.username || parsed.password) ||
    normalizedUrl.split("://", 2)[1]?.split("/", 1)[0]?.includes("@") === true;

  const hasPunycode = hostname
    .split(".")
    .some((label) => label.startsWith("xn--"));

  const cleanHost = hostname.startsWith("www.") ? hostname.slice(4) : hostname;
  const isShortener = URL_SHORTENER_DOMAINS.includes(cleanHost);

  const port = parsed.port ? Number.parseInt(parsed.port, 10) : null;
  const hasNonStandardPort = port !== null && port !== 80 && port !== 443;

  const rawAfterAuthority = (() => {
    const afterScheme = normalizedUrl.split("://", 2)[1] ?? "";
    const slashIdx = afterScheme.indexOf("/");
    if (slashIdx === -1) return "";
    const pathAndRest = afterScheme.slice(slashIdx);
    const qIdx = pathAndRest.indexOf("?");
    const hIdx = pathAndRest.indexOf("#");
    const cut =
      qIdx !== -1 && hIdx !== -1
        ? Math.min(qIdx, hIdx)
        : qIdx !== -1
          ? qIdx
          : hIdx;
    return cut === -1 ? pathAndRest : pathAndRest.slice(0, cut);
  })();

  const hasDoubleSlashInPath = rawAfterAuthority.includes("//");
  const query = parsed.search.startsWith("?")
    ? parsed.search.slice(1)
    : parsed.search;

  const targetForKeywords =
    `${hostname}${rawAfterAuthority}?${query}`.toLowerCase();
  const keywordsFound = SUSPICIOUS_URL_KEYWORDS.filter((kw) =>
    targetForKeywords.includes(kw),
  );

  let digitCount = 0;
  for (const ch of hostname) {
    if (ch >= "0" && ch <= "9") digitCount += 1;
  }

  return {
    original_input: rawUrl.trim(),
    normalized_url: normalizedUrl,
    scheme: parsed.protocol.replace(/:$/, "").toLowerCase(),
    scheme_assumed: schemeAssumed,
    hostname,
    port,
    path: rawAfterAuthority || "/",
    query,
    url_length: normalizedUrl.length,
    hostname_length: hostname.length,
    path_length: rawAfterAuthority.length,
    query_length: query.length,
    dot_count: countOccurrences(normalizedUrl, "."),
    subdomain_count: countSubdomains(hostname, isIp),
    hyphen_count_in_host: countOccurrences(hostname, "-"),
    digit_count_in_host: digitCount,
    percent_encoding_count: countOccurrences(normalizedUrl, "%"),
    is_ip_literal: isIp,
    has_userinfo: hasUserinfo,
    has_punycode: hasPunycode,
    tld,
    has_suspicious_tld: SUSPICIOUS_TLDS.includes(tld),
    is_url_shortener: isShortener,
    has_double_slash_in_path: hasDoubleSlashInPath,
    has_non_standard_port: hasNonStandardPort,
    suspicious_keywords: keywordsFound,
  };
}

function evaluateIndicators(features: UrlFeatures): UrlIndicator[] {
  const weights = URL_HEURISTIC_WEIGHTS;
  const indicators: UrlIndicator[] = [];

  if (features.is_ip_literal) {
    indicators.push({
      id: "ip_literal_host",
      name: "Raw IP Address Host",
      severity: "high",
      weight: weights.ip_literal_host,
      evidence: `Hostname is an IP address (${features.hostname})`,
      explanation:
        "Legitimate public websites almost always use a registered domain name. Attackers sometimes host phishing pages on raw IP addresses to evade domain filters.",
    });
  }

  if (features.has_userinfo) {
    indicators.push({
      id: "userinfo_at_symbol",
      name: "'@' Symbol in Domain Authority",
      severity: "high",
      weight: weights.userinfo_at_symbol,
      evidence: "Found '@' inside the URL authority section",
      explanation:
        "In a URL like https://trusted.com@other-site.example, browsers treat the text before '@' as a username and actually connect to the domain after '@'.",
    });
  }

  if (features.has_punycode) {
    indicators.push({
      id: "punycode_domain",
      name: "Punycode (xn--) Internationalized Domain",
      severity: "high",
      weight: weights.punycode_domain,
      evidence: `Hostname contains 'xn--' label (${features.hostname})`,
      explanation:
        "Punycode encodes non-ASCII characters in domains. While used legitimately for international languages, attackers also abuse look-alike characters (homograph attacks).",
    });
  }

  if (features.scheme === "http" && !features.scheme_assumed) {
    indicators.push({
      id: "insecure_http",
      name: "Unencrypted HTTP Protocol",
      severity: "medium",
      weight: weights.insecure_http,
      evidence: "Scheme is 'http://' instead of 'https://'",
      explanation:
        "Traffic over plain HTTP is not encrypted in transit, leaving data vulnerable to eavesdropping or tampering. (Note: HTTPS alone still does not prove a site is safe.)",
    });
  }

  if (features.has_non_standard_port) {
    indicators.push({
      id: "non_standard_port",
      name: "Non-Standard Network Port",
      severity: "medium",
      weight: weights.non_standard_port,
      evidence: `Port :${features.port} specified`,
      explanation:
        "Standard web traffic uses ports 80 (HTTP) or 443 (HTTPS). Unusual ports in user-facing links can indicate temporary or unauthorized hosting.",
    });
  }

  if (features.has_double_slash_in_path) {
    indicators.push({
      id: "double_slash_in_path",
      name: "Double Slash ('//') in URL Path",
      severity: "medium",
      weight: weights.double_slash_in_path,
      evidence: `Path contains '//' (${features.path})`,
      explanation:
        "A '//' after the domain is sometimes used in open-redirect tricks or to disguise a redirect target inside a seemingly familiar link.",
    });
  }

  if (features.is_url_shortener) {
    indicators.push({
      id: "url_shortener",
      name: "URL Shortening Service",
      severity: "medium",
      weight: weights.url_shortener,
      evidence: `Domain '${features.hostname}' is a known URL shortener`,
      explanation:
        "URL shorteners hide the true destination domain until you click. Legitimate users share them too, so inspect the destination carefully before trusting shortened links.",
    });
  }

  if (features.url_length > URL_LONG_LENGTH_THRESHOLD) {
    indicators.push({
      id: "excessive_url_length",
      name: "Unusually Long URL",
      severity: "low",
      weight: weights.excessive_url_length,
      evidence: `URL length is ${features.url_length} characters (threshold: ${URL_LONG_LENGTH_THRESHOLD})`,
      explanation:
        "Long URLs with heavy tracking or redirect parameters can obscure the real domain name in email clients or mobile browsers.",
    });
  }

  if (features.subdomain_count >= URL_SUBDOMAIN_THRESHOLD) {
    indicators.push({
      id: "excessive_subdomains",
      name: "Deeply Nested Subdomains",
      severity: "medium",
      weight: weights.excessive_subdomains,
      evidence: `Detected ${features.subdomain_count} subdomain levels in '${features.hostname}'`,
      explanation:
        "Phishing links sometimes place trusted brand names as subdomains (for example, login.bank.example-phish.com), whereas the real owner is the rightmost registered domain.",
    });
  }

  if (features.has_suspicious_tld) {
    indicators.push({
      id: "suspicious_tld",
      name: "Higher-Abuse Top-Level Domain (TLD)",
      severity: "low",
      weight: weights.suspicious_tld,
      evidence: `Uses '.${features.tld}' TLD`,
      explanation:
        "Certain low-cost or permissive TLDs appear more frequently in spam/phishing campaigns. Legitimate sites use them too, so treat this as supporting context only.",
    });
  }

  if (features.hyphen_count_in_host >= URL_HYPHEN_THRESHOLD) {
    indicators.push({
      id: "many_hyphens_in_host",
      name: "Multiple Hyphens in Hostname",
      severity: "low",
      weight: weights.many_hyphens_in_host,
      evidence: `Hostname contains ${features.hyphen_count_in_host} hyphens`,
      explanation:
        "Look-alike domains often string multiple words together with hyphens (such as secure-account-login-verify.example).",
    });
  }

  if (features.suspicious_keywords.length > 0) {
    indicators.push({
      id: "suspicious_keywords",
      name: "Sensitive Account / Action Keywords",
      severity: "low",
      weight: weights.suspicious_keywords,
      evidence: `Matched keywords: ${features.suspicious_keywords.join(", ")}`,
      explanation:
        "Words like 'login', 'verify', or 'account' are common on legitimate portals too, so a keyword match alone is NEVER proof of phishing—combine it with domain verification.",
    });
  }

  if (features.percent_encoding_count >= URL_PERCENT_ENCODING_THRESHOLD) {
    indicators.push({
      id: "encoded_characters",
      name: "Heavy Percent-Encoding in URL",
      severity: "low",
      weight: weights.encoded_characters,
      evidence: `Found ${features.percent_encoding_count} '%' encoded sequences`,
      explanation:
        "Excessive '%XX' URL encoding can be used to hide text or redirect parameters from casual inspection.",
    });
  }

  return indicators;
}

function determineRiskBand(
  score: number,
  thresholds?: { medium_min?: number; high_min?: number },
): string {
  const medMin = thresholds?.medium_min ?? URL_RISK_BANDS.Medium[0];
  const highMin = thresholds?.high_min ?? URL_RISK_BANDS.High[0];
  if (score >= highMin) return "High";
  if (score >= medMin) return "Medium";
  return "Low";
}

function buildRecommendations(
  indicators: UrlIndicator[],
  features: UrlFeatures,
): string[] {
  const recommendations = [
    `Verify the registered domain name carefully: read right-to-left before the first '/' (${features.hostname}).`,
    "Never enter passwords or OTPs after clicking a link in an unexpected email or SMS—navigate manually via an official bookmark.",
  ];
  const indicatorIds = new Set(indicators.map((ind) => ind.id));

  if (indicatorIds.has("insecure_http")) {
    recommendations.push(
      "Avoid submitting sensitive information over unencrypted http:// connections.",
    );
  }
  if (indicatorIds.has("url_shortener")) {
    recommendations.push(
      "Use a trusted link-expander or verify the sender out-of-band before visiting shortened URLs.",
    );
  }
  if (indicators.length === 0) {
    recommendations.push(
      "Even when no structural indicators appear, confirm the sender's identity if the link arrived unexpectedly.",
    );
  }

  return recommendations;
}

export function analyzeUrl(
  rawUrl: unknown,
  thresholds?: { medium_min?: number; high_min?: number },
): UrlAnalysisResult {
  const validation = validateAndNormalizeUrl(rawUrl);
  if (!validation.isValid) {
    return invalidResult(validation.errorMessage);
  }

  const features = extractUrlFeatures(
    String(rawUrl),
    validation.normalizedUrl,
    validation.schemeAssumed,
  );
  const indicators = evaluateIndicators(features);

  const rawScore = indicators.reduce((sum, ind) => sum + ind.weight, 0);
  const heuristicScore = Math.min(100, rawScore);
  const riskBand = determineRiskBand(heuristicScore, thresholds);

  let classificationLabel: string;
  let summary: string;

  if (indicators.length === 0) {
    classificationLabel = "Low Heuristic Risk (No Structural Indicators Found)";
    summary =
      "No common structural warning indicators were triggered in this URL. However, this does NOT guarantee the website is safe—deceptive sites can still use clean-looking HTTPS domains.";
  } else if (riskBand === "Low") {
    classificationLabel = "Low Heuristic Risk (Minor Indicators)";
    summary = `Detected ${indicators.length} minor structural indicator(s) (prototype heuristic score: ${heuristicScore}/100). Verify the domain matches the intended organization.`;
  } else if (riskBand === "Medium") {
    classificationLabel = "Medium Heuristic Risk (Suspicious Patterns)";
    summary = `Detected ${indicators.length} structural warning indicator(s) (prototype heuristic score: ${heuristicScore}/100). Treat this link cautiously until verified independently.`;
  } else {
    classificationLabel = "High Heuristic Risk (Multiple Strong Indicators)";
    summary = `Detected ${indicators.length} structural warning indicator(s) (prototype heuristic score: ${heuristicScore}/100). Avoid visiting or entering credentials unless verified through official channels.`;
  }

  const limitationsNote =
    "Prototype Heuristic Notice: This score measures structural URL traits only. It is not a live threat-intelligence verdict or a verified probability of maliciousness. SENTINEL AI never visits or downloads submitted URLs.";

  return {
    is_valid: true,
    error_message: null,
    method_used: "Static URL Heuristic Rules",
    features,
    indicators,
    heuristic_score: heuristicScore,
    risk_band: riskBand,
    classification_label: classificationLabel,
    summary,
    limitations_note: limitationsNote,
    recommendations: buildRecommendations(indicators, features),
  };
}
