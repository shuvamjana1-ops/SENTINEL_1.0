import React, { useCallback, useEffect, useState } from "react";
import type { AnalyticsSummary } from "../shared/types.ts";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

export function ThreatAnalyticsPage({
  onNavigate,
}: {
  onNavigate: (page: PageName) => void;
}) {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setErrorText(null);
    try {
      const res = await fetch("/api/analytics");
      if (!res.ok) throw new Error("Failed to load analytics");
      const json: AnalyticsSummary = await res.json();
      setData(json);
    } catch {
      setErrorText("Could not load analytics from the local SQLite scan store.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  const handleSeedSamples = async () => {
    setSeeding(true);
    setErrorText(null);
    try {
      const res = await fetch("/api/seed-samples", { method: "POST" });
      if (!res.ok) throw new Error("Failed to load sample evaluations");
      const json: AnalyticsSummary = await res.json();
      setData(json);
    } catch {
      setErrorText("Could not load sample evaluations into the SQLite scan store.");
    } finally {
      setSeeding(false);
    }
  };

  const total = data?.total_scans ?? 0;
  const lowCount = data?.band_distribution.Low ?? 0;
  const medCount = data?.band_distribution.Medium ?? 0;
  const highCount = data?.band_distribution.High ?? 0;
  const lowPct = total > 0 ? Math.round((lowCount / total) * 100) : 0;
  const medPct = total > 0 ? Math.round((medCount / total) * 100) : 0;
  const highPct = total > 0 ? Math.max(0, 100 - lowPct - medPct) : 0;
  const maxIndicatorCount = Math.max(
    1,
    ...(data?.indicator_frequency.map((i) => i.count) ?? [1]),
  );
  const maxCategoryCount = Math.max(
    1,
    ...(data?.category_counts.map((c) => c.count) ?? [1]),
  );

  const hoveredItem =
    hoveredIdx !== null && data?.timeline[hoveredIdx]
      ? data.timeline[hoveredIdx]
      : null;

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Threat Analytics"
        title="Threat Analytics"
        subtitle="Real SQLite-backed indicator frequency, classification distribution, and separate URL vs. ML evaluation trends"
        actions={
          <button
            type="button"
            className="sentinel-btn sentinel-btn--secondary"
            onClick={() => void fetchAnalytics()}
            disabled={loading}
          >
            {loading && <span className="sentinel-spinner" aria-hidden="true" />}
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        }
      />

      {errorText && (
        <div className="sentinel-alert sentinel-alert--error" role="alert">
          <span className="sentinel-state sentinel-state--negative">Load error</span>
          <p className="sentinel-alert-body">{errorText}</p>
        </div>
      )}

      {loading && !data ? (
        <section className="sentinel-panel" aria-busy="true" aria-label="Loading threat analytics">
          <div className="sentinel-skeleton-group">
            <div className="sentinel-skeleton-line" />
            <div className="sentinel-skeleton-line sentinel-skeleton-line--med" />
            <div className="sentinel-skeleton-line sentinel-skeleton-line--short" />
          </div>
        </section>
      ) : total === 0 ? (
        <section className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">No evaluations recorded yet</h2>
            <span className="sentinel-panel-meta">0 SQLite rows</span>
          </div>
          <p className="sentinel-lesson-body">
            Run a static URL scan or message classification to populate live SQLite distributions and
            indicator rankings, or load 6 sample evaluations to inspect the visualizations.
          </p>
          <div className="sentinel-btn-row">
            <button
              type="button"
              className="sentinel-btn sentinel-btn--primary"
              onClick={() => onNavigate("URL Threat Analyzer")}
            >
              Go to URL Threat Analyzer
            </button>
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => onNavigate("AI Message Detector")}
            >
              Go to Message Detector
            </button>
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => void handleSeedSamples()}
              disabled={seeding}
            >
              {seeding && <span className="sentinel-spinner" aria-hidden="true" />}
              {seeding ? "Loading samples..." : "Load 6 Sample Scans"}
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="sentinel-stat-grid sentinel-stat-grid--4">
            <div className="sentinel-stat-card">
              <div className="sentinel-stat-label">Total evaluations</div>
              <div className="sentinel-stat-value">{total}</div>
              <div className="sentinel-stat-source">SQLite privacy-hashed rows</div>
            </div>
            <div className="sentinel-stat-card">
              <div className="sentinel-stat-label">URL / Message split</div>
              <div className="sentinel-stat-value">
                {data?.url_scans ?? 0} / {data?.message_scans ?? 0}
              </div>
              <div className="sentinel-stat-source">Static URL vs. TF-IDF text</div>
            </div>
            <div className="sentinel-stat-card">
              <div className="sentinel-stat-label">Potential phishing flags</div>
              <div className="sentinel-stat-value">{data?.potential_phishing_count ?? 0}</div>
              <div className="sentinel-stat-source">High-band URLs + Class 1 text</div>
            </div>
            <div className="sentinel-stat-card">
              <div className="sentinel-stat-label">Mean URL / ML readout</div>
              <div className="sentinel-stat-value">
                {data?.url_average_score ?? 0} / {data?.message_average_confidence ?? 0}%
              </div>
              <div className="sentinel-stat-source">Kept separate (PRD FR-05)</div>
            </div>
          </section>

          <section className="sentinel-panel">
            <div className="sentinel-panel-header">
              <h2 className="sentinel-panel-title">Score &amp; confidence band distribution</h2>
              <span className="sentinel-panel-meta">{total} evaluations</span>
            </div>
            <div className="sentinel-band-bar" aria-label="Score band distribution bar">
              {lowCount > 0 && (
                <div
                  className="sentinel-band-seg--low"
                  style={{ width: `${(lowCount / total) * 100}%` }}
                  title={`Low: ${lowCount}`}
                />
              )}
              {medCount > 0 && (
                <div
                  className="sentinel-band-seg--medium"
                  style={{ width: `${(medCount / total) * 100}%` }}
                  title={`Medium: ${medCount}`}
                />
              )}
              {highCount > 0 && (
                <div
                  className="sentinel-band-seg--high"
                  style={{ width: `${(highCount / total) * 100}%` }}
                  title={`High: ${highCount}`}
                />
              )}
            </div>
            <div className="sentinel-band-grid">
              <div className="sentinel-band-item">
                <div className="sentinel-band-head">
                  <span className="sentinel-state sentinel-state--positive">Low Band</span>
                  <span className="sentinel-band-range">
                    {lowCount} ({lowPct}%)
                  </span>
                </div>
                <p className="sentinel-band-desc">No or minor indicators detected</p>
              </div>
              <div className="sentinel-band-item">
                <div className="sentinel-band-head">
                  <span className="sentinel-state sentinel-state--amber">Medium Band</span>
                  <span className="sentinel-band-range">
                    {medCount} ({medPct}%)
                  </span>
                </div>
                <p className="sentinel-band-desc">Cautionary traits requiring independent verification</p>
              </div>
              <div className="sentinel-band-item">
                <div className="sentinel-band-head">
                  <span className="sentinel-state sentinel-state--negative">High Band</span>
                  <span className="sentinel-band-range">
                    {highCount} ({highPct}%)
                  </span>
                </div>
                <p className="sentinel-band-desc">Strong structural or phishing-like indicators</p>
              </div>
            </div>
          </section>

          <section className="sentinel-split-2-1">
            <div className="sentinel-panel">
              <div className="sentinel-panel-header">
                <h2 className="sentinel-panel-title">Recent evaluation trend</h2>
                <span className="sentinel-panel-meta">
                  {hoveredItem
                    ? `${hoveredItem.scan_type.toUpperCase()} · Ref ${hoveredItem.reference} · ${hoveredItem.score}/100 (${hoveredItem.risk_band})`
                    : `Hover any bar · Last ${data?.timeline.length ?? 0} scans`}
                </span>
              </div>
              <div className="sentinel-chart-frame">
                <svg
                  className="sentinel-timeline-svg"
                  viewBox="0 0 640 180"
                  role="img"
                  aria-label="Bar chart of recent evaluation scores"
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <line x1="0" y1="30" x2="640" y2="30" stroke="var(--chart-grid)" />
                  <line x1="0" y1="90" x2="640" y2="90" stroke="var(--chart-grid)" />
                  <line x1="0" y1="150" x2="640" y2="150" stroke="var(--border-strong)" />
                  <text x="4" y="25" fill="var(--chart-axis)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                    100
                  </text>
                  <text x="4" y="85" fill="var(--chart-axis)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                    50
                  </text>
                  <text x="4" y="145" fill="var(--chart-axis)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                    0
                  </text>
                  {(data?.timeline ?? []).map((item, idx, arr) => {
                    const usableWidth = 590;
                    const step = usableWidth / Math.max(1, arr.length);
                    const barWidth = Math.min(28, Math.max(8, step * 0.65));
                    const x = 38 + idx * step + (step - barWidth) / 2;
                    const barHeight = Math.max(4, (item.score / 100) * 120);
                    const y = 150 - barHeight;
                    const fill =
                      item.risk_band === "High"
                        ? "var(--semantic-negative)"
                        : item.risk_band === "Medium"
                          ? "var(--semantic-amber)"
                          : "var(--semantic-positive)";
                    return (
                      <g
                        key={`${item.reference}-${idx}`}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        style={{ cursor: "pointer" }}
                      >
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          rx={3}
                          fill={fill}
                          opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.45}
                        >
                          <title>
                            {`${item.scan_type.toUpperCase()} · Ref ${item.reference} · ${item.score}/100 (${item.risk_band})`}
                          </title>
                        </rect>
                        <text
                          x={x + barWidth / 2}
                          y={168}
                          textAnchor="middle"
                          fill="var(--chart-axis)"
                          fontSize="9"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {item.score}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="sentinel-panel">
              <div className="sentinel-panel-header">
                <h2 className="sentinel-panel-title">Triggered indicator frequency</h2>
                <span className="sentinel-panel-meta">
                  {data?.indicator_frequency.length ?? 0} ranked
                </span>
              </div>
              {!data || data.indicator_frequency.length === 0 ? (
                <p className="sentinel-lesson-body">
                  No warning indicators were triggered across the logged scans.
                </p>
              ) : (
                <div className="sentinel-freq-list">
                  {data.indicator_frequency.map((item) => (
                    <div className="sentinel-freq-row" key={item.id}>
                      <div className="sentinel-freq-head">
                        <span className="sentinel-freq-name">{item.label}</span>
                        <span className="sentinel-mono-inline">{item.count}</span>
                      </div>
                      <div className="sentinel-freq-track" aria-hidden="true">
                        <div
                          className="sentinel-freq-fill"
                          style={{ width: `${(item.count / maxIndicatorCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="sentinel-panel">
            <div className="sentinel-panel-header">
              <h2 className="sentinel-panel-title">Classification distribution</h2>
              <span className="sentinel-panel-meta">
                {data?.category_counts.length ?? 0} categories
              </span>
            </div>
            {!data || data.category_counts.length === 0 ? (
              <p className="sentinel-lesson-body">No classification categories recorded yet.</p>
            ) : (
              <div className="sentinel-freq-list">
                {data.category_counts.map((cat) => (
                  <div className="sentinel-freq-row" key={cat.category}>
                    <div className="sentinel-freq-head">
                      <span className="sentinel-freq-name">{cat.category}</span>
                      <span className="sentinel-mono-inline">
                        {cat.count} ({Math.round((cat.count / total) * 100)}%)
                      </span>
                    </div>
                    <div className="sentinel-freq-track" aria-hidden="true">
                      <div
                        className="sentinel-freq-fill"
                        style={{ width: `${(cat.count / maxCategoryCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
