import React, { useEffect, useState } from "react";
import {
  MAX_MESSAGE_LENGTH,
  MAX_URL_LENGTH,
  URL_HEURISTIC_WEIGHTS,
} from "../shared/config.ts";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

interface OverviewStats {
  indicator_count: number;
  max_url_length: number;
  max_message_length: number;
  total_scans: number;
  url_scans: number;
  message_scans: number;
  url_band_distribution: {
    Low: number;
    Medium: number;
    High: number;
  };
  category_counts: Array<{
    category: string;
    count: number;
  }>;
  model_meta: {
    algorithm: string;
    model_version: string;
    vocabulary_size: number;
    training_samples: number;
  };
}

export function OverviewPage({
  onNavigate,
}: {
  onNavigate: (page: PageName) => void;
}) {
  const [stats, setStats] = useState<OverviewStats | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setStats(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const indicatorCount = stats?.indicator_count ?? Object.keys(URL_HEURISTIC_WEIGHTS).length;
  const maxUrl = (stats?.max_url_length ?? MAX_URL_LENGTH).toLocaleString("en-US");
  const maxMsg = (stats?.max_message_length ?? MAX_MESSAGE_LENGTH).toLocaleString("en-US");
  const totalScans = stats?.total_scans ?? 0;
  const urlScans = stats?.url_scans ?? 0;
  const msgScans = stats?.message_scans ?? 0;
  const urlBands = stats?.url_band_distribution ?? { Low: 0, Medium: 0, High: 0 };

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Overview"
        title="Security evaluation and network threat intelligence"
        subtitle="Defensive inspection workbench for static URL syntax checks, TF-IDF message classification, and phishing literacy"
        isOverview
        actions={
          <div className="sentinel-btn-row">
            <button
              type="button"
              className="sentinel-btn sentinel-btn--primary"
              onClick={() => onNavigate("URL Threat Analyzer")}
            >
              Scan a URL
            </button>
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => onNavigate("AI Message Detector")}
            >
              Inspect Message
            </button>
          </div>
        }
      />

      <section className="sentinel-stat-grid sentinel-stat-grid--4" aria-label="Configured workspace boundaries">
        <div className="sentinel-stat-card">
          <div className="sentinel-stat-label">Total scans</div>
          <div className="sentinel-stat-value">{totalScans.toLocaleString("en-US")}</div>
          <div className="sentinel-stat-source">Privacy-hashed ledger</div>
        </div>
        <div className="sentinel-stat-card">
          <div className="sentinel-stat-label">URL / Message scans</div>
          <div className="sentinel-stat-value">
            {urlScans} / {msgScans}
          </div>
          <div className="sentinel-stat-source">Static URL vs. ML text</div>
        </div>
        <div className="sentinel-stat-card">
          <div className="sentinel-stat-label">URL heuristic rules</div>
          <div className="sentinel-stat-value">{indicatorCount}</div>
          <div className="sentinel-stat-source">
            {stats?.model_meta ? `${stats.model_meta.vocabulary_size} ML n-grams` : "Configured rules"}
          </div>
        </div>
        <div className="sentinel-stat-card">
          <div className="sentinel-stat-label">Input guardrails</div>
          <div className="sentinel-stat-value">{maxUrl}</div>
          <div className="sentinel-stat-source">Max URL chars · {maxMsg} msg</div>
        </div>
      </section>

      <section className="sentinel-split-2-1">
        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Inspection pipeline</h2>
            <span className="sentinel-panel-meta">Local execution · No outbound fetches</span>
          </div>
          <div className="sentinel-pipeline-grid">
            <div className="sentinel-stage-card sentinel-stage-card--active">
              <div className="sentinel-stage-top">
                <span className="sentinel-stage-idx">01</span>
                <span className="sentinel-stage-meta">Static parse</span>
              </div>
              <h3 className="sentinel-stage-title">Syntax parser</h3>
              <div className="sentinel-stage-ref">src/server/urlAnalyzer.ts</div>
              <p className="sentinel-stage-desc">
                Normalizes scheme and host locally without DNS lookups or HTTP fetches
              </p>
            </div>
            <div className="sentinel-stage-card">
              <div className="sentinel-stage-top">
                <span className="sentinel-stage-idx">02</span>
                <span className="sentinel-stage-meta">Separate engines</span>
              </div>
              <h3 className="sentinel-stage-title">Rules &amp; TF-IDF ML</h3>
              <div className="sentinel-stage-ref">{indicatorCount} rules · {stats?.model_meta?.model_version ?? "tfidf-lr-1.0"}</div>
              <p className="sentinel-stage-desc">
                Evaluates URL rules separately from TF-IDF + Logistic Regression confidence
              </p>
            </div>
            <div className="sentinel-stage-card">
              <div className="sentinel-stage-top">
                <span className="sentinel-stage-idx">03</span>
                <span className="sentinel-stage-meta">One-way digest</span>
              </div>
              <h3 className="sentinel-stage-title">Privacy hash</h3>
              <div className="sentinel-stage-ref">src/server/helpers.ts</div>
              <p className="sentinel-stage-desc">
                Stores SHA-256 reference digests instead of retaining raw URLs or message text
              </p>
            </div>
            <div className="sentinel-stage-card">
              <div className="sentinel-stage-top">
                <span className="sentinel-stage-idx">04</span>
                <span className="sentinel-stage-meta">Guidance</span>
              </div>
              <h3 className="sentinel-stage-title">Advisory output</h3>
              <div className="sentinel-stage-ref">Explainable evidence</div>
              <p className="sentinel-stage-desc">
                Lists triggered indicators, token contributions, and defensive next steps
              </p>
            </div>
          </div>
        </div>

        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Aggregate scan summary</h2>
            <span className="sentinel-panel-meta">
              {totalScans === 0 ? "Empty state" : `${totalScans} total`}
            </span>
          </div>

          {totalScans === 0 ? (
            <div className="sentinel-empty-inline">
              <p className="sentinel-lesson-body">
                No scan metadata recorded yet. Run a static URL check or message classification to
                populate URL risk-band counts and result categories.
              </p>
              <div className="sentinel-btn-row">
                <button
                  type="button"
                  className="sentinel-btn sentinel-btn--secondary"
                  onClick={() => onNavigate("Threat Analytics")}
                >
                  Open Analytics
                </button>
                <button
                  type="button"
                  className="sentinel-btn sentinel-btn--secondary"
                  onClick={() => onNavigate("Cyber Awareness Academy")}
                >
                  Cyber Academy
                </button>
              </div>
            </div>
          ) : (
            <div className="sentinel-table-scroll">
              <table className="sentinel-ledger">
                <thead>
                  <tr>
                    <th>Metric / Band</th>
                    <th className="num">Count</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>URL Low Heuristic Band</td>
                    <td className="num">{urlBands.Low}</td>
                  </tr>
                  <tr>
                    <td>URL Medium Heuristic Band</td>
                    <td className="num">{urlBands.Medium}</td>
                  </tr>
                  <tr>
                    <td>URL High Heuristic Band</td>
                    <td className="num">{urlBands.High}</td>
                  </tr>
                  {(stats?.category_counts ?? []).slice(0, 3).map((item) => (
                    <tr key={item.category}>
                      <td>{item.category}</td>
                      <td className="num">{item.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
