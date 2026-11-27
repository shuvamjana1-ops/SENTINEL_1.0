import React, { useState } from "react";
import { URL_HEURISTIC_WEIGHTS } from "../shared/config.ts";
import type { MessageAnalysisResult, UrlAnalysisResult } from "../shared/types.ts";
import { CopyButton } from "../components/CopyButton.tsx";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

export function ExplainableAiPage({
  latestUrlResult,
  latestMessageResult,
  onNavigate,
}: {
  latestUrlResult: UrlAnalysisResult | null;
  latestMessageResult: MessageAnalysisResult | null;
  onNavigate: (page: PageName) => void;
}) {
  const [activeTab, setActiveTab] = useState<"url" | "message">(
    latestMessageResult && !latestUrlResult ? "message" : "url",
  );

  const urlTotalRaw = latestUrlResult
    ? latestUrlResult.indicators.reduce((sum, i) => sum + i.weight, 0)
    : 0;

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Explainable AI"
        title="Explainable AI Engine"
        subtitle="Transparent scoring formulas, observed structural evidence, TF-IDF token weights, and confidence boundaries"
        actions={
          <div className="sentinel-btn-row">
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => onNavigate("URL Threat Analyzer")}
            >
              Run URL Scan
            </button>
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => onNavigate("AI Message Detector")}
            >
              Run Message Scan
            </button>
          </div>
        }
      />

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <div>
            <h2 className="sentinel-panel-title">Separation of engines &amp; advisory boundaries</h2>
            <span className="sentinel-panel-meta">PRD FR-04 &amp; FR-05 compliance</span>
          </div>
          <div className="sentinel-segmented" role="group" aria-label="Explainability mode">
            <button
              type="button"
              className={`sentinel-seg-btn ${activeTab === "url" ? "sentinel-seg-btn--active" : ""}`}
              onClick={() => setActiveTab("url")}
            >
              URL Heuristic Math
            </button>
            <button
              type="button"
              className={`sentinel-seg-btn ${activeTab === "message" ? "sentinel-seg-btn--active" : ""}`}
              onClick={() => setActiveTab("message")}
            >
              TF-IDF + Logistic Regression Math
            </button>
          </div>
        </div>

        <p className="sentinel-lesson-body">
          SENTINEL AI never blends URL structural scores with machine-learning message confidence.
          Rule-based URL heuristics measure observable syntax patterns only, whereas the message
          classifier reports statistical confidence against a labelled classroom dataset—never
          verified ground-truth maliciousness.
        </p>
      </section>

      {activeTab === "url" ? (
        <>
          <section className="sentinel-panel">
            <div className="sentinel-panel-header">
              <h2 className="sentinel-panel-title">Latest URL structural explanation</h2>
              <span className="sentinel-panel-meta">
                {latestUrlResult
                  ? `Ref ${latestUrlResult.reference ?? "session"} · ${latestUrlResult.risk_band} Band`
                  : "No URL scanned in this session"}
              </span>
            </div>

            {!latestUrlResult || !latestUrlResult.features ? (
              <div className="sentinel-empty-inline">
                <p className="sentinel-lesson-body">
                  No URL scan is loaded in the current session yet. Analyze a URL first to inspect
                  its exact additive weight breakdown and structural evidence here.
                </p>
                <div className="sentinel-btn-row">
                  <button
                    type="button"
                    className="sentinel-btn sentinel-btn--primary"
                    onClick={() => onNavigate("URL Threat Analyzer")}
                  >
                    Open URL Threat Analyzer
                  </button>
                </div>
              </div>
            ) : (
              <>
                {(() => {
                  const mathText = [
                    `Method        : ${latestUrlResult.method_used}`,
                    `Normalized    : ${latestUrlResult.features.normalized_url}`,
                    `Raw Sum       : ${latestUrlResult.indicators.map((i) => `${i.id}(+${i.weight})`).join(" + ") || "0 (no rules triggered)"} = ${urlTotalRaw}`,
                    `Capped Score  : min(100, ${urlTotalRaw}) = ${latestUrlResult.heuristic_score} / 100`,
                    `Heuristic Band: ${latestUrlResult.risk_band} (${latestUrlResult.classification_label})`,
                  ].join("\n");
                  return (
                    <>
                      <div className="sentinel-mono-block">{mathText}</div>
                      <div className="sentinel-btn-row">
                        <CopyButton
                          text={mathText}
                          label="Copy URL Math"
                          ariaLabel="Copy URL heuristic math breakdown"
                        />
                      </div>
                    </>
                  );
                })()}

                {latestUrlResult.indicators.length > 0 ? (
                  <div className="sentinel-table-scroll">
                    <table className="sentinel-ledger">
                      <thead>
                        <tr>
                          <th>Rule &amp; observed evidence</th>
                          <th>Why it matters</th>
                          <th className="num">Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {latestUrlResult.indicators.map((ind) => {
                          const sharePct =
                            urlTotalRaw > 0
                              ? Math.round((ind.weight / urlTotalRaw) * 100)
                              : 0;
                          return (
                            <tr key={ind.id}>
                              <td>
                                <strong>{ind.name}</strong>
                                <span className="sentinel-ledger-sub">{ind.evidence}</span>
                              </td>
                              <td>
                                <span className="sentinel-lesson-body">{ind.explanation}</span>
                              </td>
                              <td className="num">
                                +{ind.weight} ({sharePct}%)
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="sentinel-lesson-body">
                    Zero structural rules matched. Remember: clean syntax and HTTPS encryption do
                    not prove a domain is legitimate.
                  </p>
                )}
              </>
            )}
          </section>

          <section className="sentinel-panel">
            <div className="sentinel-panel-header">
              <h2 className="sentinel-panel-title">Transparent 13-rule heuristic weight table</h2>
              <span className="sentinel-panel-meta">
                {Object.keys(URL_HEURISTIC_WEIGHTS).length} rules · Additive capped at 100
              </span>
            </div>
            <div className="sentinel-table-scroll">
              <table className="sentinel-ledger">
                <thead>
                  <tr>
                    <th>Rule identifier</th>
                    <th>Category</th>
                    <th className="num">Weight</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(URL_HEURISTIC_WEIGHTS).map(([ruleId, weight]) => (
                    <tr key={ruleId}>
                      <td className="sentinel-mono-inline">{ruleId}</td>
                      <td>
                        {weight >= 25
                          ? "High-signal host deception"
                          : weight >= 15
                            ? "Transport, length, or obfuscation trait"
                            : "Supporting context pattern"}
                      </td>
                      <td className="num">+{weight}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="sentinel-panel">
            <div className="sentinel-panel-header">
              <h2 className="sentinel-panel-title">
                Latest message TF-IDF + Logistic Regression explanation
              </h2>
              <span className="sentinel-panel-meta">
                {latestMessageResult
                  ? `Class ${latestMessageResult.predicted_class ?? "—"} · ${latestMessageResult.phishing_probability}% confidence`
                  : "No message scanned in this session"}
              </span>
            </div>

            {!latestMessageResult ? (
              <div className="sentinel-empty-inline">
                <p className="sentinel-lesson-body">
                  No message classification is loaded in the current session yet. Evaluate an email
                  or SMS in AI Message Detector to inspect the exact linear logit and token weights.
                </p>
                <div className="sentinel-btn-row">
                  <button
                    type="button"
                    className="sentinel-btn sentinel-btn--primary"
                    onClick={() => onNavigate("AI Message Detector")}
                  >
                    Open AI Message Detector
                  </button>
                </div>
              </div>
            ) : latestMessageResult.model_unavailable ? (
              <div className="sentinel-alert sentinel-alert--error">
                <span className="sentinel-state sentinel-state--negative">Model unavailable</span>
                <p className="sentinel-alert-body">{latestMessageResult.error_message}</p>
              </div>
            ) : (
              <>
                {latestMessageResult.logit_breakdown && (() => {
                  const logitText = [
                    `Model         : ${latestMessageResult.model_meta.algorithm} (${latestMessageResult.model_meta.model_version})`,
                    `Intercept (b) : ${latestMessageResult.logit_breakdown.bias.toFixed(4)}`,
                    `Token Sum     : ${latestMessageResult.logit_breakdown.feature_sum.toFixed(4)} across ${latestMessageResult.logit_breakdown.active_token_count} matched n-grams`,
                    `Linear Logit z: ${latestMessageResult.logit_breakdown.bias.toFixed(4)} + (${latestMessageResult.logit_breakdown.feature_sum.toFixed(4)}) = ${latestMessageResult.logit_breakdown.total_logit.toFixed(4)}`,
                    `Sigmoid P(y=1): 1 / (1 + e^-z) = ${latestMessageResult.phishing_probability}% confidence (${latestMessageResult.predicted_class_name})`,
                  ].join("\n");
                  return (
                    <>
                      <div className="sentinel-mono-block">{logitText}</div>
                      <div className="sentinel-btn-row">
                        <CopyButton
                          text={logitText}
                          label="Copy Logit Math"
                          ariaLabel="Copy TF-IDF logistic regression math breakdown"
                        />
                      </div>
                    </>
                  );
                })()}

                <div className="sentinel-table-scroll">
                  <table className="sentinel-ledger">
                    <thead>
                      <tr>
                        <th>Matched token / bigram</th>
                        <th className="num">TF-IDF</th>
                        <th className="num">LR Weight</th>
                        <th className="num">Contribution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {latestMessageResult.top_features.map((feat) => (
                        <tr key={feat.token}>
                          <td>
                            <span className="sentinel-mono-inline">{feat.token}</span>
                            <span className="sentinel-ledger-sub">
                              Pushes toward{" "}
                              {feat.direction === "phishing"
                                ? "phishing-like (1)"
                                : "legitimate-like (0)"}
                            </span>
                          </td>
                          <td className="num">{feat.tfidf.toFixed(4)}</td>
                          <td className="num">{feat.weight.toFixed(4)}</td>
                          <td className="num">
                            <span
                              className={
                                feat.direction === "phishing"
                                  ? "sentinel-state--negative"
                                  : "sentinel-state--positive"
                              }
                            >
                              {feat.contribution > 0
                                ? `+${feat.contribution.toFixed(4)}`
                                : feat.contribution.toFixed(4)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="sentinel-muted-note">{latestMessageResult.limitations_note}</p>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
