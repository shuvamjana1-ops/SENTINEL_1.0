import React, { useCallback, useEffect, useState } from "react";
import type { AppSettings, ModelEvaluationReport } from "../shared/types.ts";
import { ConfirmDialog } from "../components/ConfirmDialog.tsx";
import { PageHeader } from "../components/PageHeader.tsx";

interface SettingsPayload {
  settings: AppSettings;
  database: {
    path: string;
    engine: string;
    total_rows: number;
  };
  model_evaluation: ModelEvaluationReport;
}

export function SettingsPage() {
  const [payload, setPayload] = useState<SettingsPayload | null>(null);
  const [urlMed, setUrlMed] = useState(25);
  const [urlHigh, setUrlHigh] = useState(60);
  const [mlMed, setMlMed] = useState(35);
  const [mlHigh, setMlHigh] = useState(60);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [retraining, setRetraining] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/settings");
      if (!res.ok) throw new Error("Failed to load settings");
      const data: SettingsPayload = await res.json();
      setPayload(data);
      setUrlMed(data.settings.url_medium_threshold);
      setUrlHigh(data.settings.url_high_threshold);
      setMlMed(data.settings.ml_medium_threshold);
      setMlHigh(data.settings.ml_high_threshold);
    } catch {
      setErrorMsg("Could not load settings from the local server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    const nextFieldErrors: Record<string, string> = {};
    if (urlHigh <= urlMed) {
      nextFieldErrors.urlHigh = "URL High threshold must be greater than Medium.";
    }
    if (mlHigh <= mlMed) {
      nextFieldErrors.mlHigh = "ML High threshold must be greater than Medium.";
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setErrorMsg("Please correct the threshold ordering before saving.");
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url_medium_threshold: urlMed,
          url_high_threshold: urlHigh,
          ml_medium_threshold: mlMed,
          ml_high_threshold: mlHigh,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();
      setUrlMed(data.settings.url_medium_threshold);
      setUrlHigh(data.settings.url_high_threshold);
      setMlMed(data.settings.ml_medium_threshold);
      setMlHigh(data.settings.ml_high_threshold);
      setStatusMsg("Prototype threshold settings saved to SQLite.");
    } catch {
      setErrorMsg("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/settings/reset", { method: "POST" });
      if (!res.ok) throw new Error("Reset failed");
      const data = await res.json();
      setUrlMed(data.settings.url_medium_threshold);
      setUrlHigh(data.settings.url_high_threshold);
      setMlMed(data.settings.ml_medium_threshold);
      setMlHigh(data.settings.ml_high_threshold);
      setConfirmReset(false);
      setStatusMsg("Thresholds restored to PRD default values.");
    } catch {
      setErrorMsg("Failed to reset settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/model/retrain", { method: "POST" });
      if (!res.ok) throw new Error("Retrain failed");
      const evalReport: ModelEvaluationReport = await res.json();
      setPayload((prev) =>
        prev ? { ...prev, model_evaluation: evalReport } : prev,
      );
      setStatusMsg(
        `Retrained and serialized pipeline (${evalReport.vocabulary_size} n-grams, held-out F1 ${evalReport.f1_score.toFixed(3)}).`,
      );
    } catch {
      setErrorMsg("Failed to retrain the message classification pipeline.");
    } finally {
      setRetraining(false);
    }
  };

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Settings"
        title="Settings &amp; Governance"
        subtitle="Configure prototype heuristic band thresholds, inspect privacy-first SQLite storage, and manage the serialized ML pipeline"
      />

      {errorMsg && (
        <div className="sentinel-alert sentinel-alert--error" role="alert">
          <span className="sentinel-state sentinel-state--negative">Error</span>
          <p className="sentinel-alert-body">{errorMsg}</p>
        </div>
      )}

      {statusMsg && (
        <div className="sentinel-alert" role="status">
          <span className="sentinel-state sentinel-state--positive">Updated</span>
          <p className="sentinel-alert-body">{statusMsg}</p>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Restore Default Thresholds?"
        description="This will reset URL (25 / 60) and ML confidence (35% / 60%) risk-band cutoffs back to the PRD baseline in SQLite."
        confirmLabel="Restore Defaults"
        cancelLabel="Cancel"
        busy={saving}
        onConfirm={() => void handleReset()}
        onCancel={() => setConfirmReset(false)}
      />

      {loading && !payload ? (
        <section className="sentinel-panel" aria-busy="true" aria-label="Loading workspace configuration">
          <div className="sentinel-skeleton-group">
            <div className="sentinel-skeleton-line" />
            <div className="sentinel-skeleton-line sentinel-skeleton-line--med" />
            <div className="sentinel-skeleton-line sentinel-skeleton-line--short" />
          </div>
        </section>
      ) : (
        <section className="sentinel-split-2-1">
          <div className="sentinel-panel">
            <div className="sentinel-panel-header">
              <h2 className="sentinel-panel-title">Prototype risk-band thresholds</h2>
              <span className="sentinel-panel-meta">Persisted in SQLite</span>
            </div>

            <form className="sentinel-form" onSubmit={handleSave}>
              <div className="sentinel-settings-grid">
                <label className="sentinel-field">
                  <span className="sentinel-field-label">URL Medium Band Min (default 25)</span>
                  <input
                    type="number"
                    min={10}
                    max={85}
                    className="sentinel-input sentinel-input--mono"
                    value={urlMed}
                    onChange={(e) => setUrlMed(Number(e.target.value))}
                  />
                </label>

                <label className="sentinel-field">
                  <span className="sentinel-field-label">URL High Band Min (default 60)</span>
                  <input
                    type="number"
                    min={20}
                    max={95}
                    className="sentinel-input sentinel-input--mono"
                    value={urlHigh}
                    aria-invalid={Boolean(fieldErrors.urlHigh)}
                    aria-describedby={fieldErrors.urlHigh ? "settings-url-high-err" : undefined}
                    onChange={(e) => setUrlHigh(Number(e.target.value))}
                  />
                  {fieldErrors.urlHigh && (
                    <p id="settings-url-high-err" className="sentinel-field-error">
                      {fieldErrors.urlHigh}
                    </p>
                  )}
                </label>

                <label className="sentinel-field">
                  <span className="sentinel-field-label">ML Medium Confidence Min % (default 35)</span>
                  <input
                    type="number"
                    min={15}
                    max={85}
                    className="sentinel-input sentinel-input--mono"
                    value={mlMed}
                    onChange={(e) => setMlMed(Number(e.target.value))}
                  />
                </label>

                <label className="sentinel-field">
                  <span className="sentinel-field-label">ML High Confidence Min % (default 60)</span>
                  <input
                    type="number"
                    min={25}
                    max={95}
                    className="sentinel-input sentinel-input--mono"
                    value={mlHigh}
                    aria-invalid={Boolean(fieldErrors.mlHigh)}
                    aria-describedby={fieldErrors.mlHigh ? "settings-ml-high-err" : undefined}
                    onChange={(e) => setMlHigh(Number(e.target.value))}
                  />
                  {fieldErrors.mlHigh && (
                    <p id="settings-ml-high-err" className="sentinel-field-error">
                      {fieldErrors.mlHigh}
                    </p>
                  )}
                </label>
              </div>

              <div className="sentinel-btn-row">
                <button
                  type="submit"
                  className="sentinel-btn sentinel-btn--primary"
                  disabled={saving}
                >
                  {saving && <span className="sentinel-spinner" aria-hidden="true" />}
                  {saving ? "Saving..." : "Save Thresholds"}
                </button>
                <button
                  type="button"
                  className="sentinel-btn sentinel-btn--secondary"
                  onClick={() => setConfirmReset(true)}
                  disabled={saving}
                >
                  Restore Defaults
                </button>
              </div>
            </form>
          </div>

          <div className="sentinel-panel">
            <div className="sentinel-panel-header">
              <h2 className="sentinel-panel-title">Privacy &amp; storage policy</h2>
              <span className="sentinel-state sentinel-state--positive">Hash-only enforced</span>
            </div>
            <div className="sentinel-table-scroll">
              <table className="sentinel-ledger">
                <tbody>
                  <tr>
                    <td>Database engine</td>
                    <td className="num">{payload?.database.engine}</td>
                  </tr>
                  <tr>
                    <td>Database path</td>
                    <td className="num">{payload?.database.path}</td>
                  </tr>
                  <tr>
                    <td>Stored scan rows</td>
                    <td className="num">{payload?.database.total_rows ?? 0}</td>
                  </tr>
                  <tr>
                    <td>Raw input retention</td>
                    <td className="num">Disabled (SHA-256 only)</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="sentinel-muted-note">
              Raw submitted URLs and messages are never written to SQLite. Only SHA-256 digests,
              lengths, indicator IDs, and band classifications are persisted.
            </p>
          </div>
        </section>
      )}

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <div>
            <h2 className="sentinel-panel-title">Serialized ML pipeline &amp; dataset diagnostics</h2>
            <span className="sentinel-panel-meta">
              {payload?.model_evaluation.model_artifact_path ?? "models/phishing_model.json"}
            </span>
          </div>
          <button
            type="button"
            className="sentinel-btn sentinel-btn--secondary"
            onClick={() => void handleRetrain()}
            disabled={retraining}
          >
            {retraining && <span className="sentinel-spinner" aria-hidden="true" />}
            {retraining ? "Retraining..." : "Retrain & Save Model"}
          </button>
        </div>

        {payload && (
          <div className="sentinel-table-scroll">
            <table className="sentinel-ledger">
              <tbody>
                <tr>
                  <td>Model status</td>
                  <td className="num">
                    <span
                      className={
                        payload.model_evaluation.status === "ready"
                          ? "sentinel-state sentinel-state--positive"
                          : "sentinel-state sentinel-state--negative"
                      }
                    >
                      {payload.model_evaluation.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>Dataset path</td>
                  <td className="num">{payload.model_evaluation.dataset_path}</td>
                </tr>
                <tr>
                  <td>Unique samples / vocabulary</td>
                  <td className="num">
                    {payload.model_evaluation.total_samples} samples ·{" "}
                    {payload.model_evaluation.vocabulary_size} n-grams
                  </td>
                </tr>
                <tr>
                  <td>Held-out F1 / Precision / Recall</td>
                  <td className="num">
                    {payload.model_evaluation.f1_score.toFixed(3)} /{" "}
                    {payload.model_evaluation.precision.toFixed(3)} /{" "}
                    {payload.model_evaluation.recall.toFixed(3)}
                  </td>
                </tr>
                <tr>
                  <td>Last trained timestamp</td>
                  <td className="num">{payload.model_evaluation.trained_at || "Not trained"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
