import React, { useCallback, useEffect, useState } from "react";
import { DATABASE_PATH, MAX_MESSAGE_LENGTH } from "../shared/config.ts";
import type { ScanHistoryEntry } from "../shared/types.ts";
import { ConfirmDialog } from "../components/ConfirmDialog.tsx";
import { CopyButton } from "../components/CopyButton.tsx";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

function bandStateClass(band: string): string {
  if (band === "High") return "sentinel-state sentinel-state--negative";
  if (band === "Medium") return "sentinel-state sentinel-state--amber";
  return "sentinel-state sentinel-state--positive";
}

export function ScanHistoryPage({
  onNavigate,
}: {
  onNavigate: (page: PageName) => void;
}) {
  const [entries, setEntries] = useState<ScanHistoryEntry[]>([]);
  const [totalStored, setTotalStored] = useState(0);
  const [dbPath, setDbPath] = useState(DATABASE_PATH);
  const [loading, setLoading] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [hashing, setHashing] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");
  const [bandFilter, setBandFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [hashInput, setHashInput] = useState("");
  const [hashResult, setHashResult] = useState<{
    sha256: string;
    short_reference: string;
    timestamp: string;
  } | null>(null);
  const [hashError, setHashError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setHistoryError(null);
    try {
      const params = new URLSearchParams({
        type: typeFilter,
        band: bandFilter,
        q: searchQuery,
      });
      const res = await fetch(`/api/history?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load scan ledger");
      const json = await res.json();
      setEntries(json.entries ?? []);
      setTotalStored(json.total ?? 0);
      if (json.database?.path) {
        setDbPath(json.database.path);
      }
    } catch {
      setHistoryError("Could not load scan history from the SQLite database.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, bandFilter, searchQuery]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleDeleteEntry = async (id: string) => {
    try {
      const res = await fetch(`/api/history/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        void loadHistory();
      }
    } catch {
      setHistoryError("Could not remove entry from scan history.");
    }
  };

  const handleClearAllConfirmed = async () => {
    setClearing(true);
    try {
      const res = await fetch("/api/history", { method: "DELETE" });
      if (res.ok) {
        setConfirmClear(false);
        void loadHistory();
      }
    } catch {
      setHistoryError("Could not clear SQLite scan history.");
    } finally {
      setClearing(false);
    }
  };

  const handleExportCsv = async () => {
    setHistoryError(null);
    try {
      const params = new URLSearchParams({
        type: typeFilter,
        band: bandFilter,
        q: searchQuery,
      });
      const res = await fetch(`/api/history/export.csv?${params.toString()}`);
      if (!res.ok) throw new Error("Export failed");
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "sentinel_scan_history.csv";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch {
      setHistoryError("Could not export scan history CSV.");
    }
  };

  const handleComputeHash = async (e: React.FormEvent) => {
    e.preventDefault();
    setHashing(true);
    setHashError(null);
    try {
      const res = await fetch("/api/hash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: hashInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setHashResult(null);
        setHashError(data.error ?? "Unable to hash input.");
      } else {
        setHashResult(data);
      }
    } catch {
      setHashResult(null);
      setHashError("Network error while computing hash.");
    } finally {
      setHashing(false);
    }
  };

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Scan History"
        title="Scan History"
        subtitle="SQLite privacy-preserving evaluation log using SHA-256 input references without storing raw user text"
        actions={
          totalStored > 0 ? (
            <div className="sentinel-btn-row">
              <button
                type="button"
                className="sentinel-btn sentinel-btn--secondary"
                onClick={() => void handleExportCsv()}
              >
                Export CSV
              </button>
              <button
                type="button"
                className="sentinel-btn sentinel-btn--secondary"
                onClick={() => setConfirmClear(true)}
              >
                Clear History
              </button>
            </div>
          ) : undefined
        }
      />

      <ConfirmDialog
        open={confirmClear}
        title="Clear SQLite Scan History?"
        description={`This will permanently remove all ${totalStored} scan metadata rows from ${dbPath}. This action cannot be undone.`}
        confirmLabel={`Clear ${totalStored} Entries`}
        cancelLabel="Keep History"
        destructive
        busy={clearing}
        onConfirm={() => void handleClearAllConfirmed()}
        onCancel={() => setConfirmClear(false)}
      />

      {historyError && (
        <div className="sentinel-alert sentinel-alert--error" role="alert">
          <span className="sentinel-state sentinel-state--negative">Load error</span>
          <p className="sentinel-alert-body">{historyError}</p>
        </div>
      )}

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <h2 className="sentinel-panel-title">Privacy-hashed SQLite evaluation ledger</h2>
          <span className="sentinel-panel-meta">
            Showing {entries.length} of {totalStored} entries
          </span>
        </div>

        <div className="sentinel-filter-bar">
          <div className="sentinel-segmented" role="group" aria-label="Filter by scan type">
            {(["all", "url", "message"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`sentinel-seg-btn ${typeFilter === t ? "sentinel-seg-btn--active" : ""}`}
                onClick={() => setTypeFilter(t)}
              >
                {t === "all" ? "All Types" : t === "url" ? "URL" : "Message"}
              </button>
            ))}
          </div>

          <div className="sentinel-segmented" role="group" aria-label="Filter by risk band">
            {(["all", "Low", "Medium", "High"] as const).map((b) => (
              <button
                key={b}
                type="button"
                className={`sentinel-seg-btn ${bandFilter === b ? "sentinel-seg-btn--active" : ""}`}
                onClick={() => setBandFilter(b)}
              >
                {b === "all" ? "All Bands" : b}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="sentinel-input sentinel-filter-search"
            placeholder="Filter by hash prefix or indicator..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Filter scan history"
          />
        </div>

        {loading && entries.length === 0 ? (
          <div className="sentinel-skeleton-group" aria-busy="true" aria-label="Loading scan ledger">
            <div className="sentinel-skeleton-line" />
            <div className="sentinel-skeleton-line sentinel-skeleton-line--med" />
            <div className="sentinel-skeleton-line sentinel-skeleton-line--short" />
          </div>
        ) : entries.length === 0 ? (
          <div className="sentinel-empty-inline">
            <p className="sentinel-lesson-body">
              {totalStored === 0
                ? "No scans logged yet. Run a URL or message check to record a privacy-hashed reference in SQLite."
                : "No entries match your active filters."}
            </p>
            {totalStored === 0 && (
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
                  Classify a Message
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="sentinel-table-scroll">
            <table className="sentinel-ledger">
              <thead>
                <tr>
                  <th>SHA-256 Ref</th>
                  <th>Type</th>
                  <th>Risk Band</th>
                  <th className="num">Score</th>
                  <th>Model Version</th>
                  <th className="num">Seen</th>
                  <th>Timestamp (UTC)</th>
                  <th className="num">Action</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span className="sentinel-mono-inline">{entry.reference}</span>
                      <span className="sentinel-ledger-sub">
                        {entry.input_length} chars · {entry.classification_label}
                      </span>
                    </td>
                    <td className="sentinel-mono-inline">{entry.scan_type.toUpperCase()}</td>
                    <td>
                      <span className={bandStateClass(entry.risk_band)}>{entry.risk_band}</span>
                    </td>
                    <td className="num">{entry.score}/100</td>
                    <td className="sentinel-mono-inline">{entry.model_version ?? "—"}</td>
                    <td className="num">{entry.occurrences}x</td>
                    <td className="sentinel-mono-inline">{entry.timestamp}</td>
                    <td className="num">
                      <button
                        type="button"
                        className="sentinel-text-btn"
                        onClick={() => void handleDeleteEntry(entry.id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="sentinel-split-2-1">
        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">SHA-256 privacy digest utility</h2>
            <span className="sentinel-panel-meta">src/server/helpers.ts</span>
          </div>
          <form className="sentinel-form" onSubmit={handleComputeHash}>
            <div className="sentinel-input-row">
              <input
                type="text"
                className="sentinel-input sentinel-input--mono"
                placeholder="Enter text or URL to compute its one-way SHA-256 reference..."
                value={hashInput}
                maxLength={MAX_MESSAGE_LENGTH}
                aria-invalid={Boolean(hashError)}
                aria-describedby={hashError ? "sentinel-hash-error" : undefined}
                onChange={(e) => setHashInput(e.target.value)}
                aria-label="Input text to hash"
              />
              <button
                type="submit"
                className="sentinel-btn sentinel-btn--secondary"
                disabled={hashing}
              >
                {hashing && <span className="sentinel-spinner" aria-hidden="true" />}
                {hashing ? "Hashing..." : "Compute Hash"}
              </button>
            </div>
          </form>
          {hashError && (
            <p id="sentinel-hash-error" className="sentinel-field-error" role="alert">
              {hashError}
            </p>
          )}
          {hashResult && (
            <>
              <div className="sentinel-mono-block">
                {`Short Ref : ${hashResult.short_reference}\nSHA-256   : ${hashResult.sha256}\nUTC Time  : ${hashResult.timestamp}`}
              </div>
              <div className="sentinel-btn-row">
                <CopyButton
                  text={hashResult.sha256}
                  label="Copy SHA-256 Digest"
                  ariaLabel="Copy full SHA-256 digest to clipboard"
                />
              </div>
            </>
          )}
        </div>

        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">SQLite storage policy</h2>
          </div>
          <p className="sentinel-lesson-body">
            Raw submitted URLs and message bodies are hashed via UTF-8 SHA-256 before writing to{" "}
            <span className="sentinel-code">{dbPath}</span> using parameterized SQL queries, so scan
            counts and metadata persist locally without retaining plaintext user input.
          </p>
          <p className="sentinel-lesson-body">
            Local SQLite databases remain excluded from version control via{" "}
            <span className="sentinel-code">.gitignore</span>.
          </p>
        </div>
      </section>
    </div>
  );
}
