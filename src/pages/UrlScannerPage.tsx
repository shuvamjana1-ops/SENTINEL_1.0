import React, { useState } from "react";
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
import type { UrlAnalysisResult } from "../shared/types.ts";
import { CopyButton } from "../components/CopyButton.tsx";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

const SAMPLE_URLS: Array<{ label: string; url: string }> = [
  { label: "Clean HTTPS domain", url: "https://www.python.org/downloads/" },
  { label: "IP literal + login", url: "http://192.168.1.50/login?verify=1" },
  { label: "@ authority + .tk", url: "https://trusted.example.com@evil-login.tk/verify" },
  { label: "Punycode label", url: "https://xn--pple-43d.com/signin" },
  { label: "URL shortener", url: "https://bit.ly/3xyzDemo" },
];

const BAND_DESCRIPTIONS: Record<string, string> = {
  Low: "No structural signals or minor traits only; does not guarantee a site is safe",
  Medium: "Multiple structural warning traits; verify the domain independently before visiting",
  High: "Strong structural signals such as IP literals, @ authority, or punycode labels",
};

const INDICATOR_LABELS: Record<string, [string, string]> = {
  ip_literal_host: ["Raw IP address host", "IPv4 or IPv6 literal used instead of domain"],
  userinfo_at_symbol: ["Authority @ symbol", "Text before @ treated as userinfo in URL"],
  punycode_domain: ["Punycode domain label", "Hostname contains xn-- internationalized label"],
  insecure_http: ["Unencrypted HTTP scheme", "Explicit http:// scheme without TLS"],
  non_standard_port: ["Non-standard network port", "Port other than 80 or 443 specified"],
  double_slash_in_path: ["Double slash in path", "Repeated // sequence after authority"],
  url_shortener: ["Known URL shortener", `${URL_SHORTENER_DOMAINS.length} configured shortener domains`],
  excessive_url_length: ["Excessive URL length", `Length above ${URL_LONG_LENGTH_THRESHOLD} characters`],
  excessive_subdomains: ["Deeply nested subdomains", `Subdomain depth of ${URL_SUBDOMAIN_THRESHOLD} or more`],
  suspicious_tld: ["Higher-abuse TLD", `${SUSPICIOUS_TLDS.length} configured top-level domains`],
  many_hyphens_in_host: ["Multiple hyphens in host", `${URL_HYPHEN_THRESHOLD} or more hyphens in hostname`],
  suspicious_keywords: ["Sensitive action keywords", `${SUSPICIOUS_URL_KEYWORDS.length} configured credential terms`],
  encoded_characters: ["Heavy percent-encoding", `${URL_PERCENT_ENCODING_THRESHOLD} or more % sequences`],
};

function bandStateClass(band: string): string {
  if (band === "High") return "sentinel-state sentinel-state--negative";
  if (band === "Medium") return "sentinel-state sentinel-state--amber";
  if (band === "Low") return "sentinel-state sentinel-state--positive";
  return "sentinel-state";
}

export function UrlScannerPage({
  onResult,
  onNavigate,
}: {
  onResult?: (result: UrlAnalysisResult) => void;
  onNavigate?: (page: PageName) => void;
} = {}) {
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UrlAnalysisResult | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);

  const runAnalysis = async (targetUrl: string) => {
    setLoading(true);
    setErrorText(null);
    try {
      const response = await fetch("/api/analyze-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data: UrlAnalysisResult = await response.json();
      if (!response.ok || !data.is_valid) {
        setResult(null);
        setErrorText(data.error_message ?? "Unable to parse URL input.");
      } else {
        setResult(data);
        onResult?.(data);
      }
    } catch {
      setErrorText("Network error while contacting the local analysis server.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis(urlInput);
  };

  const weightEntries = Object.entries(URL_HEURISTIC_WEIGHTS);

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="URL Threat Analyzer"
        title="URL Threat Analyzer"
        subtitle="Static syntax inspection without network requests, DNS lookups, or browser execution"
      />

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <h2 className="sentinel-panel-title">Inspect a URL statically</h2>
          <span className="sentinel-panel-meta">Max {MAX_URL_LENGTH.toLocaleString("en-US")} chars · Never fetched</span>
        </div>

        <form className="sentinel-form" onSubmit={handleSubmit}>
          <label className="sentinel-sr-only" htmlFor="sentinel-url-input">
            URL to analyze
          </label>
          <div className="sentinel-input-row">
            <input
              id="sentinel-url-input"
              type="text"
              className="sentinel-input sentinel-input--mono"
              placeholder="Paste a URL to inspect (e.g., https://example.com/login)"
              value={urlInput}
              maxLength={MAX_URL_LENGTH + 64}
              aria-invalid={Boolean(errorText)}
              aria-describedby={errorText ? "sentinel-url-error" : undefined}
              onChange={(e) => setUrlInput(e.target.value)}
            />
            <button
              type="submit"
              className="sentinel-btn sentinel-btn--primary"
              disabled={loading}
            >
              {loading && <span className="sentinel-spinner" aria-hidden="true" />}
              {loading ? "Analyzing..." : "Analyze URL"}
            </button>
            {(urlInput || result || errorText) && (
              <button
                type="button"
                className="sentinel-btn sentinel-btn--secondary"
                onClick={() => {
                  setUrlInput("");
                  setResult(null);
                  setErrorText(null);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </form>

        <div className="sentinel-preset-row">
          <span className="sentinel-preset-label">Sample inputs:</span>
          {SAMPLE_URLS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              className="sentinel-preset-btn"
              onClick={() => {
                setUrlInput(sample.url);
                void runAnalysis(sample.url);
              }}
            >
              {sample.label}
            </button>
          ))}
        </div>

        {errorText && (
          <div id="sentinel-url-error" className="sentinel-alert sentinel-alert--error" role="alert">
            <span className="sentinel-state sentinel-state--negative">Invalid input</span>
            <p className="sentinel-alert-body">{errorText}</p>
          </div>
        )}
      </section>

      {result && result.features && (
        <>
          <section className="sentinel-panel" aria-live="polite">
            <div className="sentinel-result-header">
              <div>
                <div className="sentinel-result-meta">
                  <span className={bandStateClass(result.risk_band)}>
                    Prototype Heuristic Band: {result.risk_band}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="sentinel-mono-inline">
                    {result.method_used ?? "Static URL Heuristic Rules"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="sentinel-mono-inline">Ref {result.reference}</span>
                  {result.timestamp && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="sentinel-mono-inline">{result.timestamp}</span>
                    </>
                  )}
                </div>
                <h2 className="sentinel-result-title">{result.classification_label}</h2>
              </div>
              <div className="sentinel-score-readout">
                <div className="sentinel-score-value">{result.heuristic_score}</div>
                <div className="sentinel-score-unit">/ 100 heuristic</div>
              </div>
            </div>

            <div className="sentinel-score-meter" aria-hidden="true">
              <div
                className={`sentinel-score-fill sentinel-score-fill--${result.risk_band.toLowerCase()}`}
                style={{ width: `${Math.max(4, result.heuristic_score)}%` }}
              />
            </div>

            <p className="sentinel-lesson-body">{result.summary}</p>
            <p className="sentinel-muted-note">{result.limitations_note}</p>
            <div className="sentinel-btn-row">
              <CopyButton
                text={result.features.normalized_url}
                label="Copy Normalized URL"
                ariaLabel="Copy normalized URL to clipboard"
              />
              {onNavigate && (
                <button
                  type="button"
                  className="sentinel-btn sentinel-btn--secondary"
                  onClick={() => onNavigate("Explainable AI")}
                >
                  Inspect Weight Math in Explainable AI
                </button>
              )}
            </div>
          </section>

          <section className="sentinel-split-2-1">
            <div className="sentinel-panel">
              <div className="sentinel-panel-header">
                <h2 className="sentinel-panel-title">Triggered structural indicators</h2>
                <span className="sentinel-panel-meta">{result.indicators.length} matched</span>
              </div>

              {result.indicators.length === 0 ? (
                <div className="sentinel-empty-inline">
                  <p className="sentinel-lesson-body">
                    Zero structural warning indicators were triggered across the 13 configured rules.
                    Still confirm the registered domain independently if the link was unexpected.
                  </p>
                </div>
              ) : (
                <div className="sentinel-table-scroll">
                  <table className="sentinel-ledger">
                    <thead>
                      <tr>
                        <th>Indicator &amp; evidence</th>
                        <th>Severity</th>
                        <th className="num">Weight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.indicators.map((ind) => (
                        <tr key={ind.id}>
                          <td>
                            <strong>{ind.name}</strong>
                            <span className="sentinel-ledger-sub">{ind.evidence}</span>
                            <span className="sentinel-indicator-explain">{ind.explanation}</span>
                          </td>
                          <td>
                            <span
                              className={`sentinel-state ${
                                ind.severity === "high"
                                  ? "sentinel-state--negative"
                                  : ind.severity === "medium"
                                    ? "sentinel-state--amber"
                                    : ""
                              }`}
                            >
                              {ind.severity}
                            </span>
                          </td>
                          <td className="num">+{ind.weight}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="sentinel-panel">
              <div className="sentinel-panel-header">
                <h2 className="sentinel-panel-title">Extracted URL anatomy</h2>
                <span className="sentinel-panel-meta">
                  {result.features.scheme_assumed ? "Scheme assumed https" : result.features.scheme}
                </span>
              </div>
              <div className="sentinel-table-scroll">
                <table className="sentinel-ledger">
                  <tbody>
                    <tr>
                      <td>Hostname</td>
                      <td className="num">{result.features.hostname}</td>
                    </tr>
                    <tr>
                      <td>Scheme</td>
                      <td className="num">{result.features.scheme}</td>
                    </tr>
                    <tr>
                      <td>Port</td>
                      <td className="num">{result.features.port ?? "Default"}</td>
                    </tr>
                    <tr>
                      <td>TLD</td>
                      <td className="num">{result.features.tld ? `.${result.features.tld}` : "None (IP)"}</td>
                    </tr>
                    <tr>
                      <td>Subdomain depth</td>
                      <td className="num">{result.features.subdomain_count}</td>
                    </tr>
                    <tr>
                      <td>URL length</td>
                      <td className="num">{result.features.url_length} chars</td>
                    </tr>
                    <tr>
                      <td>Percent-encodings</td>
                      <td className="num">{result.features.percent_encoding_count}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="sentinel-divider" />

              <h3 className="sentinel-subpanel-title">Defensive recommendations</h3>
              <ul className="sentinel-rec-list">
                {result.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <div>
            <h2 className="sentinel-panel-title">Configured risk bands &amp; heuristic rules</h2>
            <span className="sentinel-panel-meta">
              0–100 capped sum · {weightEntries.length} weighted rules
            </span>
          </div>
          <button
            type="button"
            className="sentinel-btn sentinel-btn--secondary"
            onClick={() => setShowRules((prev) => !prev)}
          >
            {showRules ? "Hide rule table" : "View all 13 rules"}
          </button>
        </div>

        <div className="sentinel-band-bar" aria-hidden="true">
          <div className="sentinel-band-seg--low" />
          <div className="sentinel-band-seg--medium" />
          <div className="sentinel-band-seg--high" />
        </div>

        <div className="sentinel-band-grid">
          {Object.entries(URL_RISK_BANDS).map(([bandName, [low, high]]) => (
            <div className="sentinel-band-item" key={bandName}>
              <div className="sentinel-band-head">
                <span className={bandStateClass(bandName)}>{bandName}</span>
                <span className="sentinel-band-range">
                  {low}–{high}
                </span>
              </div>
              <p className="sentinel-band-desc">
                {BAND_DESCRIPTIONS[bandName] ?? "Configured score range"}
              </p>
            </div>
          ))}
        </div>

        {showRules && (
          <div className="sentinel-table-scroll">
            <table className="sentinel-ledger">
              <thead>
                <tr>
                  <th>Indicator</th>
                  <th className="num">Weight</th>
                </tr>
              </thead>
              <tbody>
                {weightEntries.map(([key, weight]) => {
                  const [label, note] = INDICATOR_LABELS[key] ?? [key, "Configured rule"];
                  return (
                    <tr key={key}>
                      <td>
                        {label}
                        <span className="sentinel-ledger-sub">
                          {key} · {note}
                        </span>
                      </td>
                      <td className="num">{weight}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
