import React, { useEffect, useState } from "react";
import { MAX_MESSAGE_LENGTH } from "../shared/config.ts";
import type { MessageAnalysisResult, ModelEvaluationReport } from "../shared/types.ts";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

const SAMPLE_MESSAGES: Array<{ label: string; text: string }> = [
  {
    label: "Bank suspension phish",
    text: "URGENT: Your bank account has been suspended due to unusual login activity. Verify your password and identity immediately at http://secure-bank-verify.tk/login to avoid permanent closure.",
  },
  {
    label: "Parcel fee scam",
    text: "USPS Delivery Notice: Your package cannot be delivered due to an unpaid customs fee of $2.95. Pay now via bit.ly/delivery-fee-update within 12 hours to reschedule.",
  },
  {
    label: "CEO gift card lure",
    text: "Hi, are you at your desk? I am stuck in a meeting and need you to purchase 5 Apple gift cards urgently for a client presentation. Reply immediately and keep this confidential.",
  },
  {
    label: "Legitimate team update",
    text: "Hi team, I uploaded the Q3 architecture slides to our shared drive. Let me know if you have any feedback before Thursday's design review.",
  },
  {
    label: "Legitimate order notice",
    text: "Your order #48291 has shipped via UPS. You can view your receipt and tracking history anytime by signing into your account on our official website.",
  },
];

function bandStateClass(band: string): string {
  if (band === "High") return "sentinel-state sentinel-state--negative";
  if (band === "Medium") return "sentinel-state sentinel-state--amber";
  if (band === "Low") return "sentinel-state sentinel-state--positive";
  return "sentinel-state";
}

export function MessageDetectorPage({
  onResult,
  onNavigate,
}: {
  onResult?: (result: MessageAnalysisResult) => void;
  onNavigate?: (page: PageName) => void;
} = {}) {
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MessageAnalysisResult | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ModelEvaluationReport | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/model-evaluation")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setEvaluation(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const runClassification = async (targetText: string) => {
    setLoading(true);
    setErrorText(null);
    try {
      const response = await fetch("/api/analyze-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: targetText }),
      });
      const data: MessageAnalysisResult = await response.json();
      if (!response.ok || !data.is_valid) {
        setResult(null);
        setErrorText(data.error_message ?? "Unable to classify message.");
      } else {
        setResult(data);
        onResult?.(data);
      }
    } catch {
      setErrorText("Network error while contacting the local classification server.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runClassification(messageText);
  };

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="AI Message Detector"
        title="AI Message Detector"
        subtitle="TF-IDF and Logistic Regression classification for phishing-like (1) versus legitimate-like (0) message text"
      />

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <h2 className="sentinel-panel-title">Evaluate suspicious email or SMS text</h2>
          <span className="sentinel-panel-meta">
            {messageText.length.toLocaleString("en-US")} / {MAX_MESSAGE_LENGTH.toLocaleString("en-US")} chars
          </span>
        </div>

        <form className="sentinel-form" onSubmit={handleSubmit}>
          <label className="sentinel-sr-only" htmlFor="sentinel-message-input">
            Message text to evaluate
          </label>
          <textarea
            id="sentinel-message-input"
            className="sentinel-textarea"
            rows={5}
            placeholder="Paste an email, SMS, or chat message to evaluate linguistic phishing signals..."
            value={messageText}
            maxLength={MAX_MESSAGE_LENGTH + 100}
            aria-invalid={Boolean(errorText)}
            aria-describedby={errorText ? "sentinel-message-error" : undefined}
            onChange={(e) => setMessageText(e.target.value)}
          />
          <div className="sentinel-btn-row">
            <button
              type="submit"
              className="sentinel-btn sentinel-btn--primary"
              disabled={loading}
            >
              {loading && <span className="sentinel-spinner" aria-hidden="true" />}
              {loading ? "Classifying..." : "Classify Message"}
            </button>
            {(messageText || result || errorText) && (
              <button
                type="button"
                className="sentinel-btn sentinel-btn--secondary"
                onClick={() => {
                  setMessageText("");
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
          <span className="sentinel-preset-label">Sample examples:</span>
          {SAMPLE_MESSAGES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              className="sentinel-preset-btn"
              onClick={() => {
                setMessageText(sample.text);
                void runClassification(sample.text);
              }}
            >
              {sample.label}
            </button>
          ))}
        </div>

        {errorText && (
          <div id="sentinel-message-error" className="sentinel-alert sentinel-alert--error" role="alert">
            <span className="sentinel-state sentinel-state--negative">Invalid input</span>
            <p className="sentinel-alert-body">{errorText}</p>
          </div>
        )}
      </section>

      {result && (
        <>
          <section className="sentinel-panel" aria-live="polite">
            {result.model_unavailable ? (
              <div className="sentinel-alert sentinel-alert--error">
                <span className="sentinel-state sentinel-state--negative">Model artifact missing or unavailable</span>
                <p className="sentinel-alert-body">{result.summary}</p>
                {onNavigate && (
                  <div className="sentinel-btn-row">
                    <button
                      type="button"
                      className="sentinel-btn sentinel-btn--secondary"
                      onClick={() => onNavigate("Settings")}
                    >
                      Open Settings to Retrain Model
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="sentinel-result-header">
                  <div>
                    <div className="sentinel-result-meta">
                      <span className={bandStateClass(result.risk_band)}>
                        Class {result.predicted_class} ({result.predicted_class_name})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="sentinel-mono-inline">{result.method_used}</span>
                      <span aria-hidden="true">·</span>
                      <span className="sentinel-mono-inline">{result.model_meta.model_version}</span>
                      <span aria-hidden="true">·</span>
                      <span className="sentinel-mono-inline">Ref {result.reference}</span>
                    </div>
                    <h2 className="sentinel-result-title">{result.classification_label}</h2>
                  </div>
                  <div className="sentinel-score-readout">
                    <div className="sentinel-score-value">{result.phishing_probability}%</div>
                    <div className="sentinel-score-unit">model confidence</div>
                  </div>
                </div>

                <div className="sentinel-score-meter" aria-hidden="true">
                  <div
                    className={`sentinel-score-fill sentinel-score-fill--${result.risk_band.toLowerCase()}`}
                    style={{ width: `${Math.max(4, result.phishing_probability)}%` }}
                  />
                </div>

                <p className="sentinel-lesson-body">{result.summary}</p>
                <p className="sentinel-muted-note">{result.limitations_note}</p>
                {onNavigate && (
                  <div className="sentinel-btn-row">
                    <button
                      type="button"
                      className="sentinel-btn sentinel-btn--secondary"
                      onClick={() => onNavigate("Explainable AI")}
                    >
                      Inspect Token Math in Explainable AI
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          <section className="sentinel-split-2-1">
            <div className="sentinel-panel">
              <div className="sentinel-panel-header">
                <h2 className="sentinel-panel-title">Observed linguistic cues &amp; separate URL check</h2>
                <span className="sentinel-panel-meta">
                  {result.linguistic_cues.length} cues · {result.embedded_urls.length} URLs
                </span>
              </div>

              {result.linguistic_cues.length === 0 ? (
                <p className="sentinel-lesson-body">
                  No high-pressure linguistic patterns (urgency, credential solicitation, or financial
                  coercion) were matched in this text.
                </p>
              ) : (
                <div className="sentinel-table-scroll">
                  <table className="sentinel-ledger">
                    <thead>
                      <tr>
                        <th>Cue &amp; matched evidence</th>
                        <th className="num">Severity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.linguistic_cues.map((cue) => (
                        <tr key={cue.id}>
                          <td>
                            <strong>{cue.name}</strong>
                            <span className="sentinel-ledger-sub">{cue.evidence}</span>
                            <span className="sentinel-indicator-explain">{cue.explanation}</span>
                          </td>
                          <td className="num">
                            <span
                              className={`sentinel-state ${
                                cue.severity === "high"
                                  ? "sentinel-state--negative"
                                  : cue.severity === "medium"
                                    ? "sentinel-state--amber"
                                    : ""
                              }`}
                            >
                              {cue.severity}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {result.embedded_urls.length > 0 && (
                <>
                  <div className="sentinel-divider" />
                  <h3 className="sentinel-subpanel-title">
                    Embedded URLs (separate static heuristic — not blended into ML score)
                  </h3>
                  <div className="sentinel-table-scroll">
                    <table className="sentinel-ledger">
                      <thead>
                        <tr>
                          <th>Extracted URL</th>
                          <th>Heuristic Band</th>
                          <th className="num">URL Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.embedded_urls.map((item) => (
                          <tr key={item.url}>
                            <td>
                              <span className="sentinel-mono-inline sentinel-break-all">{item.url}</span>
                              <span className="sentinel-ledger-sub">
                                Host: {item.hostname ?? "Unknown"} · {item.indicator_count} indicators
                              </span>
                            </td>
                            <td>
                              <span className={bandStateClass(item.risk_band)}>{item.risk_band}</span>
                            </td>
                            <td className="num">{item.heuristic_score}/100</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            <div className="sentinel-panel">
              <div className="sentinel-panel-header">
                <h2 className="sentinel-panel-title">Top TF-IDF token drivers</h2>
                <span className="sentinel-panel-meta">{result.top_features.length} terms</span>
              </div>
              {result.top_features.length === 0 ? (
                <p className="sentinel-lesson-body">
                  Submitted text shared few vocabulary n-grams with the training corpus.
                </p>
              ) : (
                <div className="sentinel-table-scroll">
                  <table className="sentinel-ledger">
                    <thead>
                      <tr>
                        <th>Token / bigram</th>
                        <th className="num">Weight delta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.top_features.map((feat) => (
                        <tr key={feat.token}>
                          <td>
                            <span className="sentinel-mono-inline">{feat.token}</span>
                            <span className="sentinel-ledger-sub">
                              {feat.direction === "phishing" ? "Phishing signal" : "Legitimate signal"}
                            </span>
                          </td>
                          <td className="num">
                            <span
                              className={
                                feat.direction === "phishing"
                                  ? "sentinel-state--negative"
                                  : "sentinel-state--positive"
                              }
                            >
                              {feat.contribution > 0
                                ? `+${feat.contribution.toFixed(3)}`
                                : feat.contribution.toFixed(3)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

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

      <section className="sentinel-split-2-1">
        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Held-out test evaluation &amp; confusion matrix</h2>
            <span className="sentinel-panel-meta">
              {evaluation
                ? `${evaluation.train_samples} train / ${evaluation.test_samples} held-out test`
                : "TF-IDF + Logistic Regression"}
            </span>
          </div>

          {evaluation ? (
            <>
              <div className="sentinel-table-scroll">
                <table className="sentinel-ledger">
                  <thead>
                    <tr>
                      <th>Evaluation metric</th>
                      <th className="num">Score / Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Precision (phishing-like = 1)</td>
                      <td className="num">{evaluation.precision.toFixed(3)}</td>
                    </tr>
                    <tr>
                      <td>Recall (phishing-like = 1)</td>
                      <td className="num">{evaluation.recall.toFixed(3)}</td>
                    </tr>
                    <tr>
                      <td>F1-score</td>
                      <td className="num">{evaluation.f1_score.toFixed(3)}</td>
                    </tr>
                    <tr>
                      <td>Confusion Matrix (TP / FP / TN / FN)</td>
                      <td className="num">
                        {evaluation.confusion_matrix.true_positive} /{" "}
                        {evaluation.confusion_matrix.false_positive} /{" "}
                        {evaluation.confusion_matrix.true_negative} /{" "}
                        {evaluation.confusion_matrix.false_negative}
                      </td>
                    </tr>
                    <tr>
                      <td>Label mapping</td>
                      <td className="num">1 = phishing-like · 0 = legitimate-like</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="sentinel-muted-note">{evaluation.dataset_notes}</p>
            </>
          ) : (
            <div className="sentinel-skeleton-group" aria-busy="true" aria-label="Loading model evaluation metrics">
              <div className="sentinel-skeleton-line" />
              <div className="sentinel-skeleton-line sentinel-skeleton-line--med" />
              <div className="sentinel-skeleton-line sentinel-skeleton-line--short" />
            </div>
          )}
        </div>

        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Advisory boundaries</h2>
          </div>
          <p className="sentinel-lesson-body">
            Text classification evaluates linguistic cues such as urgency, credential requests, and
            spoofing phrasing against a labelled classroom dataset.
          </p>
          <p className="sentinel-lesson-body">
            Predictions reflect model confidence only and cannot confirm sender identity or replace
            independent out-of-band verification.
          </p>
        </div>
      </section>
    </div>
  );
}
