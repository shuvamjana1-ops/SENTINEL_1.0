import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import {
  DATABASE_PATH,
  DATASET_PATH,
  MODEL_PATH,
  URL_HEURISTIC_WEIGHTS,
} from "../shared/config.ts";
import type {
  AnalyticsSummary,
  AppSettings,
  RiskBand,
  ScanHistoryEntry,
  ScanType,
} from "../shared/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE_PATH = process.env.SENTINEL_DB_PATH
  ? path.resolve(process.env.SENTINEL_DB_PATH)
  : path.resolve(__dirname, "../../", DATABASE_PATH);
const LEGACY_JSON_PATH = path.resolve(__dirname, "../../data/scan_history.json");

const DEFAULT_SETTINGS: Omit<
  AppSettings,
  "database_path" | "model_path" | "dataset_path"
> = {
  url_medium_threshold: 25,
  url_high_threshold: 60,
  ml_medium_threshold: 35,
  ml_high_threshold: 60,
  privacy_hash_only: true,
};

const INDICATOR_DISPLAY_NAMES: Record<string, string> = {
  ip_literal_host: "Raw IP address host",
  userinfo_at_symbol: "Authority @ symbol",
  punycode_domain: "Punycode domain label",
  insecure_http: "Unencrypted HTTP scheme",
  non_standard_port: "Non-standard network port",
  double_slash_in_path: "Double slash in path",
  url_shortener: "Known URL shortener",
  excessive_url_length: "Excessive URL length",
  excessive_subdomains: "Deeply nested subdomains",
  suspicious_tld: "Higher-abuse TLD",
  many_hyphens_in_host: "Multiple hyphens in host",
  suspicious_keywords: "Sensitive action keywords",
  encoded_characters: "Heavy percent-encoding",
  urgency_pressure: "Artificial urgency pressure",
  credential_solicitation: "Credential / OTP solicitation",
  account_threat: "Account suspension framing",
  financial_coercion_or_lure: "Financial coercion or lure",
};

function csvEscape(val: unknown): string {
  let s = String(val ?? "");
  // Prevent spreadsheet formula injection if exported CSV is opened in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

interface SqlScanRow {
  id: string;
  reference: string;
  sha256: string;
  scan_type: string;
  risk_band: string;
  score: number;
  model_version: string | null;
  indicator_ids_json: string;
  indicator_count: number;
  input_length: number;
  classification_label: string;
  timestamp: string;
  occurrences: number;
}

function rowToEntry(row: SqlScanRow): ScanHistoryEntry {
  let parsedIndicators: string[] = [];
  try {
    const raw = JSON.parse(row.indicator_ids_json);
    if (Array.isArray(raw)) {
      parsedIndicators = raw.map((item) => String(item));
    }
  } catch {
    parsedIndicators = [];
  }

  return {
    id: row.id,
    reference: row.reference,
    sha256: row.sha256,
    scan_type: row.scan_type === "message" ? "message" : "url",
    risk_band:
      row.risk_band === "High" || row.risk_band === "Medium" ? row.risk_band : "Low",
    score: Number(row.score),
    model_version: row.model_version,
    indicator_ids: parsedIndicators,
    indicator_count: Number(row.indicator_count),
    input_length: Number(row.input_length),
    classification_label: row.classification_label,
    timestamp: row.timestamp,
    occurrences: Number(row.occurrences),
  };
}

export class ScanLedgerStore {
  private db: DatabaseSync;
  private dbPathLabel: string;

  constructor(dbPath: string = DB_FILE_PATH) {
    this.dbPathLabel = dbPath === ":memory:" ? ":memory:" : DATABASE_PATH;
    try {
      if (dbPath !== ":memory:") {
        const dir = path.dirname(dbPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
      }
      this.db = new DatabaseSync(dbPath);
    } catch {
      this.db = new DatabaseSync(":memory:");
      this.dbPathLabel = ":memory: (ephemeral fallback)";
    }

    this.initSchema();
    if (dbPath === DB_FILE_PATH) {
      this.migrateLegacyJsonIfEmpty();
    }
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scan_history (
        id TEXT PRIMARY KEY,
        reference TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        scan_type TEXT NOT NULL CHECK (scan_type IN ('url', 'message')),
        risk_band TEXT NOT NULL CHECK (risk_band IN ('Low', 'Medium', 'High')),
        score INTEGER NOT NULL,
        model_version TEXT,
        indicator_ids_json TEXT NOT NULL,
        indicator_count INTEGER NOT NULL,
        input_length INTEGER NOT NULL,
        classification_label TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        occurrences INTEGER NOT NULL DEFAULT 1,
        created_seq INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_scan_history_sha_type
        ON scan_history (sha256, scan_type);

      CREATE INDEX IF NOT EXISTS idx_scan_history_seq
        ON scan_history (created_seq DESC);

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    const insertSetting = this.db.prepare(
      "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)",
    );
    insertSetting.run(
      "url_medium_threshold",
      String(DEFAULT_SETTINGS.url_medium_threshold),
    );
    insertSetting.run(
      "url_high_threshold",
      String(DEFAULT_SETTINGS.url_high_threshold),
    );
    insertSetting.run(
      "ml_medium_threshold",
      String(DEFAULT_SETTINGS.ml_medium_threshold),
    );
    insertSetting.run(
      "ml_high_threshold",
      String(DEFAULT_SETTINGS.ml_high_threshold),
    );
    insertSetting.run("privacy_hash_only", "true");
  }

  private migrateLegacyJsonIfEmpty(): void {
    try {
      const countRow = this.db
        .prepare("SELECT COUNT(*) AS cnt FROM scan_history")
        .get() as { cnt: number };
      if (countRow.cnt > 0 || !fs.existsSync(LEGACY_JSON_PATH)) {
        return;
      }

      const raw = fs.readFileSync(LEGACY_JSON_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return;
      }

      const insertStmt = this.db.prepare(`
        INSERT OR IGNORE INTO scan_history (
          id, reference, sha256, scan_type, risk_band, score,
          model_version, indicator_ids_json, indicator_count,
          input_length, classification_label, timestamp, occurrences, created_seq
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const ordered = [...parsed].reverse();
      ordered.forEach((item, index) => {
        if (!item || typeof item !== "object") return;
        const indicatorIds = Array.isArray(item.indicator_ids)
          ? item.indicator_ids.map((x: unknown) => String(x))
          : [];
        insertStmt.run(
          String(item.id || crypto.randomUUID()),
          String(item.reference || ""),
          String(item.sha256 || ""),
          item.scan_type === "message" ? "message" : "url",
          item.risk_band === "High" || item.risk_band === "Medium"
            ? item.risk_band
            : "Low",
          Number(item.score ?? 0),
          item.model_version ? String(item.model_version) : null,
          JSON.stringify(indicatorIds),
          indicatorIds.length,
          Number(item.input_length ?? 0),
          String(item.classification_label || "Recorded scan"),
          String(item.timestamp || new Date().toISOString()),
          Math.max(1, Number(item.occurrences ?? 1)),
          Date.now() + index,
        );
      });
    } catch {
      // Skip invalid legacy JSON silently without exposing errors
    }
  }

  getDatabaseStatus(): { path: string; engine: string; total_rows: number } {
    const row = this.db
      .prepare("SELECT COUNT(*) AS cnt FROM scan_history")
      .get() as { cnt: number };
    return {
      path: this.dbPathLabel,
      engine: "SQLite (node:sqlite parameterized SQL)",
      total_rows: Number(row.cnt),
    };
  }

  getSettings(): AppSettings {
    const rows = this.db
      .prepare("SELECT key, value FROM app_settings")
      .all() as Array<{ key: string; value: string }>;
    const map = new Map(rows.map((r) => [r.key, r.value]));

    const numOrDefault = (key: string, fallback: number): number => {
      const val = Number(map.get(key));
      return Number.isFinite(val) ? val : fallback;
    };

    return {
      url_medium_threshold: numOrDefault(
        "url_medium_threshold",
        DEFAULT_SETTINGS.url_medium_threshold,
      ),
      url_high_threshold: numOrDefault(
        "url_high_threshold",
        DEFAULT_SETTINGS.url_high_threshold,
      ),
      ml_medium_threshold: numOrDefault(
        "ml_medium_threshold",
        DEFAULT_SETTINGS.ml_medium_threshold,
      ),
      ml_high_threshold: numOrDefault(
        "ml_high_threshold",
        DEFAULT_SETTINGS.ml_high_threshold,
      ),
      privacy_hash_only: true,
      database_path: this.dbPathLabel,
      model_path: MODEL_PATH,
      dataset_path: DATASET_PATH,
    };
  }

  updateSettings(partial: Partial<AppSettings>): AppSettings {
    const current = this.getSettings();
    const clamp = (n: unknown, min: number, max: number, fallback: number) => {
      const parsed = Number(n);
      if (!Number.isFinite(parsed)) return fallback;
      return Math.max(min, Math.min(max, Math.round(parsed)));
    };

    let urlMed = clamp(
      partial.url_medium_threshold,
      10,
      85,
      current.url_medium_threshold,
    );
    let urlHigh = clamp(
      partial.url_high_threshold,
      20,
      95,
      current.url_high_threshold,
    );
    if (urlHigh <= urlMed) {
      urlHigh = Math.min(95, urlMed + 10);
    }

    let mlMed = clamp(
      partial.ml_medium_threshold,
      15,
      85,
      current.ml_medium_threshold,
    );
    let mlHigh = clamp(
      partial.ml_high_threshold,
      25,
      95,
      current.ml_high_threshold,
    );
    if (mlHigh <= mlMed) {
      mlHigh = Math.min(95, mlMed + 10);
    }

    const upsert = this.db.prepare(
      "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)",
    );
    upsert.run("url_medium_threshold", String(urlMed));
    upsert.run("url_high_threshold", String(urlHigh));
    upsert.run("ml_medium_threshold", String(mlMed));
    upsert.run("ml_high_threshold", String(mlHigh));
    upsert.run("privacy_hash_only", "true");

    return this.getSettings();
  }

  resetSettings(): AppSettings {
    return this.updateSettings({ ...DEFAULT_SETTINGS });
  }

  recordScan(params: {
    sha256: string;
    reference: string;
    scan_type: ScanType;
    risk_band: RiskBand;
    score: number;
    model_version?: string | null;
    indicator_ids: string[];
    input_length: number;
    classification_label: string;
    timestamp: string;
  }): ScanHistoryEntry {
    const existingRow = this.db
      .prepare(
        "SELECT MAX(occurrences) AS max_occ FROM scan_history WHERE sha256 = ? AND scan_type = ?",
      )
      .get(params.sha256, params.scan_type) as { max_occ: number | null };

    const occurrences =
      existingRow.max_occ !== null && existingRow.max_occ !== undefined
        ? Number(existingRow.max_occ) + 1
        : 1;

    if (occurrences > 1) {
      this.db
        .prepare(
          "UPDATE scan_history SET occurrences = ? WHERE sha256 = ? AND scan_type = ?",
        )
        .run(occurrences, params.sha256, params.scan_type);
    }

    const seqRow = this.db
      .prepare("SELECT COALESCE(MAX(created_seq), 0) + 1 AS next_seq FROM scan_history")
      .get() as { next_seq: number };

    const id = crypto.randomUUID();
    const indicatorsJson = JSON.stringify(params.indicator_ids);

    this.db
      .prepare(`
        INSERT INTO scan_history (
          id, reference, sha256, scan_type, risk_band, score,
          model_version, indicator_ids_json, indicator_count,
          input_length, classification_label, timestamp, occurrences, created_seq
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        params.reference,
        params.sha256,
        params.scan_type,
        params.risk_band,
        params.score,
        params.model_version ?? null,
        indicatorsJson,
        params.indicator_ids.length,
        params.input_length,
        params.classification_label,
        params.timestamp,
        occurrences,
        Number(seqRow.next_seq),
      );

    // Keep latest 250 records bounded cleanly via parameterized DELETE
    this.db
      .prepare(`
        DELETE FROM scan_history
        WHERE id NOT IN (
          SELECT id FROM scan_history ORDER BY created_seq DESC LIMIT 250
        )
      `)
      .run();

    return {
      id,
      reference: params.reference,
      sha256: params.sha256,
      scan_type: params.scan_type,
      risk_band: params.risk_band,
      score: params.score,
      model_version: params.model_version ?? null,
      indicator_ids: params.indicator_ids,
      indicator_count: params.indicator_ids.length,
      input_length: params.input_length,
      classification_label: params.classification_label,
      timestamp: params.timestamp,
      occurrences,
    };
  }

  listEntries(filters?: {
    type?: string;
    band?: string;
    query?: string;
  }): ScanHistoryEntry[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (filters?.type && filters.type !== "all") {
      clauses.push("scan_type = ?");
      params.push(filters.type);
    }
    if (filters?.band && filters.band !== "all") {
      clauses.push("risk_band = ?");
      params.push(filters.band);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = this.db
      .prepare(
        `SELECT id, reference, sha256, scan_type, risk_band, score,
                model_version, indicator_ids_json, indicator_count,
                input_length, classification_label, timestamp, occurrences
         FROM scan_history
         ${whereSql}
         ORDER BY created_seq DESC`,
      )
      .all(...params) as unknown as SqlScanRow[];

    let result = rows.map(rowToEntry);

    if (filters?.query) {
      const q = filters.query.trim().toLowerCase();
      if (q) {
        result = result.filter(
          (e) =>
            e.reference.toLowerCase().includes(q) ||
            e.sha256.toLowerCase().includes(q) ||
            e.classification_label.toLowerCase().includes(q) ||
            e.indicator_ids.some((id) => id.toLowerCase().includes(q)),
        );
      }
    }
    return result;
  }

  exportCsv(filters?: {
    type?: string;
    band?: string;
    query?: string;
  }): string {
    const rows = this.listEntries(filters);
    const header = [
      "scan_id",
      "reference_hash",
      "sha256",
      "input_type",
      "result_category",
      "risk_band",
      "score",
      "model_version",
      "indicator_count",
      "input_length",
      "occurrences",
      "timestamp_utc",
    ].join(",");

    const lines = rows.map((r) =>
      [
        csvEscape(r.id),
        csvEscape(r.reference),
        csvEscape(r.sha256),
        csvEscape(r.scan_type),
        csvEscape(r.classification_label),
        csvEscape(r.risk_band),
        csvEscape(r.score),
        csvEscape(r.model_version ?? ""),
        csvEscape(r.indicator_count),
        csvEscape(r.input_length),
        csvEscape(r.occurrences),
        csvEscape(r.timestamp),
      ].join(","),
    );

    return [header, ...lines].join("\n");
  }

  deleteEntry(id: string): boolean {
    const info = this.db
      .prepare("DELETE FROM scan_history WHERE id = ?")
      .run(id);
    return Number(info.changes) > 0;
  }

  clearAll(): void {
    this.db.prepare("DELETE FROM scan_history").run();
  }

  getAnalytics(): AnalyticsSummary {
    const entries = this.listEntries();
    const total = entries.length;
    const urlEntries = entries.filter((e) => e.scan_type === "url");
    const messageEntries = entries.filter((e) => e.scan_type === "message");

    const bandDistribution = { Low: 0, Medium: 0, High: 0 };
    const urlBandDistribution = { Low: 0, Medium: 0, High: 0 };
    const categoryMap = new Map<string, number>();
    let scoreSum = 0;
    let urlScoreSum = 0;
    let msgScoreSum = 0;
    let potentialPhishingCount = 0;
    const indicatorCounts = new Map<string, { count: number; scan_type: ScanType }>();

    for (const entry of entries) {
      bandDistribution[entry.risk_band] += 1;
      if (entry.scan_type === "url") {
        urlBandDistribution[entry.risk_band] += 1;
        urlScoreSum += entry.score;
        if (entry.risk_band === "High") {
          potentialPhishingCount += 1;
        }
      } else {
        msgScoreSum += entry.score;
        if (entry.classification_label.toLowerCase().includes("phishing-like")) {
          potentialPhishingCount += 1;
        }
      }
      categoryMap.set(
        entry.classification_label,
        (categoryMap.get(entry.classification_label) ?? 0) + 1,
      );
      scoreSum += entry.score;
      for (const id of entry.indicator_ids) {
        const current = indicatorCounts.get(id);
        if (current) {
          current.count += 1;
        } else {
          indicatorCounts.set(id, { count: 1, scan_type: entry.scan_type });
        }
      }
    }

    const categoryCounts = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    const indicatorFrequency = Array.from(indicatorCounts.entries())
      .map(([id, meta]) => ({
        id,
        label:
          INDICATOR_DISPLAY_NAMES[id] ??
          (id in URL_HEURISTIC_WEIGHTS ? id.replace(/_/g, " ") : id),
        count: meta.count,
        scan_type: meta.scan_type,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    const timeline = entries
      .slice(0, 24)
      .reverse()
      .map((e) => ({
        reference: e.reference,
        scan_type: e.scan_type,
        score: e.score,
        risk_band: e.risk_band,
        timestamp: e.timestamp,
      }));

    return {
      total_scans: total,
      url_scans: urlEntries.length,
      message_scans: messageEntries.length,
      potential_phishing_count: potentialPhishingCount,
      average_score: total > 0 ? Math.round(scoreSum / total) : 0,
      url_average_score:
        urlEntries.length > 0 ? Math.round(urlScoreSum / urlEntries.length) : 0,
      message_average_confidence:
        messageEntries.length > 0
          ? Math.round(msgScoreSum / messageEntries.length)
          : 0,
      band_distribution: bandDistribution,
      url_band_distribution: urlBandDistribution,
      category_counts: categoryCounts,
      indicator_frequency: indicatorFrequency,
      timeline,
    };
  }
}

export const scanStore = new ScanLedgerStore();
