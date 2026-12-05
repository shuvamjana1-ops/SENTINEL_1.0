import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { URL_HEURISTIC_WEIGHTS } from "../shared/config.ts";
import type {
  AnalyticsSummary,
  RiskBand,
  ScanHistoryEntry,
  ScanType,
} from "../shared/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, "../../data/scan_history.json");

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
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

class ScanLedgerStore {
  private entries: ScanHistoryEntry[] = [];

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, "utf8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.entries = parsed;
        }
      }
    } catch {
      this.entries = [];
    }
  }

  private saveToDisk(): void {
    try {
      const dir = path.dirname(STORE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(STORE_PATH, JSON.stringify(this.entries, null, 2), "utf8");
    } catch {
      // Ephemeral filesystem fallback: keep in-memory
    }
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
    const existing = this.entries.find(
      (e) => e.sha256 === params.sha256 && e.scan_type === params.scan_type,
    );

    const entry: ScanHistoryEntry = {
      id: crypto.randomUUID(),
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
      occurrences: existing ? existing.occurrences + 1 : 1,
    };

    if (existing) {
      for (const item of this.entries) {
        if (item.sha256 === params.sha256 && item.scan_type === params.scan_type) {
          item.occurrences = entry.occurrences;
        }
      }
    }

    this.entries.unshift(entry);
    if (this.entries.length > 250) {
      this.entries.length = 250;
    }
    this.saveToDisk();
    return entry;
  }

  listEntries(filters?: {
    type?: string;
    band?: string;
    query?: string;
  }): ScanHistoryEntry[] {
    let result = [...this.entries];

    if (filters?.type && filters.type !== "all") {
      result = result.filter((e) => e.scan_type === filters.type);
    }
    if (filters?.band && filters.band !== "all") {
      result = result.filter((e) => e.risk_band === filters.band);
    }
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
    const idx = this.entries.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    this.entries.splice(idx, 1);
    this.saveToDisk();
    return true;
  }

  clearAll(): void {
    this.entries = [];
    this.saveToDisk();
  }

  getAnalytics(): AnalyticsSummary {
    const total = this.entries.length;
    const urlEntries = this.entries.filter((e) => e.scan_type === "url");
    const messageEntries = this.entries.filter((e) => e.scan_type === "message");

    const bandDistribution = { Low: 0, Medium: 0, High: 0 };
    const urlBandDistribution = { Low: 0, Medium: 0, High: 0 };
    const categoryMap = new Map<string, number>();
    let scoreSum = 0;
    const indicatorCounts = new Map<string, { count: number; scan_type: ScanType }>();

    for (const entry of this.entries) {
      bandDistribution[entry.risk_band] += 1;
      if (entry.scan_type === "url") {
        urlBandDistribution[entry.risk_band] += 1;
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

    const timeline = this.entries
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
      average_score: total > 0 ? Math.round(scoreSum / total) : 0,
      band_distribution: bandDistribution,
      url_band_distribution: urlBandDistribution,
      category_counts: categoryCounts,
      indicator_frequency: indicatorFrequency,
      timeline,
    };
  }
}

export const scanStore = new ScanLedgerStore();
