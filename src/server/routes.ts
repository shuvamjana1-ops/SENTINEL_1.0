import type { Express } from "express";
import {
  APP_FULL_TITLE,
  APP_MISSION,
  APP_NAME,
  APP_VERSION,
  MAX_MESSAGE_LENGTH,
  MAX_URL_LENGTH,
  MODEL_VERSION,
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
import type {
  AppSettings,
  MessageAnalysisResult,
  RiskBand,
  UrlAnalysisResult,
} from "../shared/types.ts";
import {
  hashInputSha256,
  shortHashReference,
  utcTimestampIso,
  validateTextInput,
} from "./helpers.ts";
import {
  analyzeMessage,
  getMessageModelMetadata,
  getModelEvaluationReport,
  retrainAndSaveModel,
} from "./messageDetector.ts";
import { scanStore } from "./store.ts";
import { analyzeUrl } from "./urlAnalyzer.ts";

function normalizeRiskBand(band: string): RiskBand {
  if (band === "High" || band === "Medium" || band === "Low") {
    return band;
  }
  return "Low";
}

function evaluateAndRecordUrl(
  rawUrl: unknown,
  settings: AppSettings,
): { result: UrlAnalysisResult; reference?: string; timestamp?: string } {
  const result = analyzeUrl(rawUrl, {
    medium_min: settings.url_medium_threshold,
    high_min: settings.url_high_threshold,
  });

  if (!result.is_valid || !result.features) {
    return { result };
  }

  const sha256 = hashInputSha256(result.features.normalized_url);
  const reference = shortHashReference(result.features.normalized_url);
  const timestamp = utcTimestampIso();

  scanStore.recordScan({
    sha256,
    reference,
    scan_type: "url",
    risk_band: normalizeRiskBand(result.risk_band),
    score: result.heuristic_score,
    model_version: null,
    indicator_ids: result.indicators.map((ind) => ind.id),
    input_length: result.features.normalized_url.length,
    classification_label: result.classification_label,
    timestamp,
  });

  return { result, reference, timestamp };
}

function evaluateAndRecordMessage(
  rawMessage: unknown,
  settings: AppSettings,
): { result: MessageAnalysisResult; reference?: string; timestamp?: string } {
  const result = analyzeMessage(rawMessage, {
    mlThresholds: {
      medium_min: settings.ml_medium_threshold,
      high_min: settings.ml_high_threshold,
    },
    urlThresholds: {
      medium_min: settings.url_medium_threshold,
      high_min: settings.url_high_threshold,
    },
  });

  if (!result.is_valid) {
    return { result };
  }

  const text = String(rawMessage).trim();
  const sha256 = hashInputSha256(text);
  const reference = shortHashReference(text);
  const timestamp = utcTimestampIso();

  if (!result.model_unavailable) {
    scanStore.recordScan({
      sha256,
      reference,
      scan_type: "message",
      risk_band: normalizeRiskBand(result.risk_band),
      score: result.risk_score,
      model_version: result.model_meta.model_version,
      indicator_ids: result.linguistic_cues.map((c) => c.id),
      input_length: result.character_count,
      classification_label: result.classification_label,
      timestamp,
    });
  }

  return { result, reference, timestamp };
}

/**
 * Register all JSON / CSV `/api/*` endpoints on the Express application.
 */
export function registerApiRoutes(app: Express): void {
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      app: APP_NAME,
      version: APP_VERSION,
      model_version: MODEL_VERSION,
      database: scanStore.getDatabaseStatus(),
    });
  });

  app.get("/api/config", (_req, res) => {
    res.json({
      APP_NAME,
      APP_FULL_TITLE,
      APP_MISSION,
      APP_VERSION,
      MODEL_VERSION,
      MAX_URL_LENGTH,
      MAX_MESSAGE_LENGTH,
      URL_HEURISTIC_WEIGHTS,
      URL_LONG_LENGTH_THRESHOLD,
      URL_SUBDOMAIN_THRESHOLD,
      URL_HYPHEN_THRESHOLD,
      URL_PERCENT_ENCODING_THRESHOLD,
      URL_RISK_BANDS,
      SUSPICIOUS_TLDS,
      URL_SHORTENER_DOMAINS,
      SUSPICIOUS_URL_KEYWORDS,
    });
  });

  app.get("/api/settings", (_req, res) => {
    res.json({
      settings: scanStore.getSettings(),
      database: scanStore.getDatabaseStatus(),
      model_evaluation: getModelEvaluationReport(),
    });
  });

  app.put("/api/settings", (req, res) => {
    const updated = scanStore.updateSettings(req.body ?? {});
    res.json({
      settings: updated,
      database: scanStore.getDatabaseStatus(),
    });
  });

  app.post("/api/settings/reset", (_req, res) => {
    const reset = scanStore.resetSettings();
    res.json({
      settings: reset,
      database: scanStore.getDatabaseStatus(),
    });
  });

  app.get("/api/overview", (_req, res) => {
    const analytics = scanStore.getAnalytics();
    res.json({
      indicator_count: Object.keys(URL_HEURISTIC_WEIGHTS).length,
      max_url_length: MAX_URL_LENGTH,
      max_message_length: MAX_MESSAGE_LENGTH,
      total_scans: analytics.total_scans,
      url_scans: analytics.url_scans,
      message_scans: analytics.message_scans,
      potential_phishing_count: analytics.potential_phishing_count,
      url_band_distribution: analytics.url_band_distribution,
      category_counts: analytics.category_counts,
      model_meta: getMessageModelMetadata(),
      database: scanStore.getDatabaseStatus(),
    });
  });

  app.get("/api/model-evaluation", (_req, res) => {
    res.json(getModelEvaluationReport());
  });

  app.post("/api/model/retrain", (_req, res) => {
    res.json(retrainAndSaveModel());
  });

  app.post("/api/analyze-url", (req, res) => {
    const settings = scanStore.getSettings();
    const { result, reference, timestamp } = evaluateAndRecordUrl(
      req.body?.url,
      settings,
    );
    if (result.is_valid && result.features) {
      res.json({ ...result, reference, timestamp });
      return;
    }
    res.status(400).json(result);
  });

  app.post("/api/analyze-message", (req, res) => {
    const settings = scanStore.getSettings();
    const { result, reference, timestamp } = evaluateAndRecordMessage(
      req.body?.message,
      settings,
    );
    if (result.is_valid) {
      res.json({ ...result, reference, timestamp });
      return;
    }
    res.status(400).json(result);
  });

  app.post("/api/hash", (req, res) => {
    const validation = validateTextInput(
      req.body?.text,
      MAX_MESSAGE_LENGTH,
      "Input",
    );
    if (!validation.isValid) {
      res.status(400).json({ error: validation.errorMessage });
      return;
    }
    res.json({
      sha256: hashInputSha256(validation.cleanedText),
      short_reference: shortHashReference(validation.cleanedText),
      timestamp: utcTimestampIso(),
    });
  });

  app.get("/api/history", (req, res) => {
    const type = typeof req.query.type === "string" ? req.query.type : "all";
    const band = typeof req.query.band === "string" ? req.query.band : "all";
    const query = typeof req.query.q === "string" ? req.query.q : "";
    const entries = scanStore.listEntries({ type, band, query });
    res.json({
      entries,
      total: scanStore.listEntries().length,
      database: scanStore.getDatabaseStatus(),
    });
  });

  app.get("/api/history/export.csv", (req, res) => {
    const type = typeof req.query.type === "string" ? req.query.type : "all";
    const band = typeof req.query.band === "string" ? req.query.band : "all";
    const query = typeof req.query.q === "string" ? req.query.q : "";
    const csv = scanStore.exportCsv({ type, band, query });
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="sentinel_scan_history.csv"',
    );
    res.send(csv);
  });

  app.delete("/api/history/:id", (req, res) => {
    const deleted = scanStore.deleteEntry(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Scan entry not found" });
      return;
    }
    res.json({ deleted: true });
  });

  app.delete("/api/history", (_req, res) => {
    scanStore.clearAll();
    res.json({ cleared: true });
  });

  app.get("/api/analytics", (_req, res) => {
    res.json(scanStore.getAnalytics());
  });

  app.post("/api/seed-samples", (_req, res) => {
    const settings = scanStore.getSettings();
    const sampleUrls = [
      "https://www.python.org/downloads/",
      "http://192.168.1.50/login?verify=1",
      "https://trusted.example.com@evil-login.tk/verify",
      "https://xn--pple-43d.com/signin",
    ];
    const sampleMessages = [
      "URGENT: Your bank account has been suspended due to unusual login activity. Verify your password immediately at http://secure-bank-verify.tk/login.",
      "Hi team, I uploaded the Q3 architecture slides to our shared drive. Let me know if you have any feedback before Thursday's design review.",
    ];

    for (const url of sampleUrls) {
      evaluateAndRecordUrl(url, settings);
    }
    for (const msg of sampleMessages) {
      evaluateAndRecordMessage(msg, settings);
    }

    res.json(scanStore.getAnalytics());
  });

  app.all("/api/{*splat}", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
}
