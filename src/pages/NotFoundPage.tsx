import React, { useState } from "react";
import { searchSiteIndex } from "../utils/siteUtils.ts";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

const KEY_LINKS: Array<{ page: PageName; label: string; desc: string }> = [
  {
    page: "Overview",
    label: "Overview Workbench",
    desc: "Main dashboard & aggregate scan summary",
  },
  {
    page: "URL Threat Analyzer",
    label: "URL Threat Analyzer",
    desc: "Offline 13-rule URL syntax scanner",
  },
  {
    page: "AI Message Detector",
    label: "AI Message Detector",
    desc: "TF-IDF + Logistic Regression message evaluation",
  },
  {
    page: "Cyber Awareness Academy",
    label: "Cyber Awareness Academy",
    desc: "Defensive lessons, password checker & quiz",
  },
  {
    page: "About SENTINEL AI",
    label: "About & FAQ",
    desc: "Architecture notes, limitations, and interactive FAQ",
  },
  {
    page: "Privacy Policy",
    label: "Privacy Policy",
    desc: "SHA-256 logging rules & cookie controls",
  },
];

export function NotFoundPage({
  requestedPath,
  onNavigate,
}: {
  requestedPath: string;
  onNavigate: (page: PageName) => void;
}) {
  const [query, setQuery] = useState("");
  const results = searchSiteIndex(query);

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Not Found"
        title="404 — Page Not Found"
        subtitle={`No SENTINEL AI module matched the path "${requestedPath || "/"}". Search the workbench below or return to Overview.`}
        actions={
          <button
            type="button"
            className="sentinel-btn sentinel-btn--primary"
            onClick={() => onNavigate("Overview")}
          >
            Return to Overview
          </button>
        }
      />

      <section className="sentinel-split-2-1">
        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Search SENTINEL AI modules</h2>
            <span className="sentinel-panel-meta">Client-side index</span>
          </div>

          <div className="sentinel-form">
            <label className="sentinel-field">
              <span className="sentinel-field-label">Search pages, tools, or topics</span>
              <input
                type="search"
                className="sentinel-input"
                placeholder="Try: url, phishing, hash, academy, faq, settings..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>

          {query.trim() ? (
            results.length > 0 ? (
              <ul className="sentinel-search-results-list" aria-live="polite">
                {results.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="sentinel-search-result-btn"
                      onClick={() => onNavigate(item.page)}
                    >
                      <span className="sentinel-search-result-title">{item.title}</span>
                      <span className="sentinel-search-result-snippet">{item.snippet}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="sentinel-alert" role="status" aria-live="polite">
                <span className="sentinel-state sentinel-state--amber">No results found</span>
                <p className="sentinel-alert-body">
                  No SENTINEL AI modules matched &ldquo;{query.trim()}&rdquo;. Try keywords such as
                  &ldquo;URL&rdquo;, &ldquo;message&rdquo;, &ldquo;SQLite&rdquo;, or &ldquo;FAQ&rdquo;.
                </p>
              </div>
            )
          ) : (
            <p className="sentinel-muted-note">
              Enter a keyword above to jump straight to any analyzer, documentation panel, or tool.
            </p>
          )}
        </div>

        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Quick links</h2>
          </div>
          <ul className="sentinel-search-results-list">
            {KEY_LINKS.map((link) => (
              <li key={link.page}>
                <button
                  type="button"
                  className="sentinel-search-result-btn"
                  onClick={() => onNavigate(link.page)}
                >
                  <span className="sentinel-search-result-title">{link.label}</span>
                  <span className="sentinel-search-result-snippet">{link.desc}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
