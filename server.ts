import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
} from "./src/shared/config.ts";
import type { RiskBand } from "./src/shared/types.ts";
import {
  hashInputSha256,
  shortHashReference,
  utcTimestampIso,
  validateTextInput,
} from "./src/server/helpers.ts";
import {
  analyzeMessage,
  getMessageModelMetadata,
  getModelEvaluationReport,
} from "./src/server/messageDetector.ts";
import { scanStore } from "./src/server/store.ts";
import { analyzeUrl } from "./src/server/urlAnalyzer.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = "0.0.0.0";

function normalizeRiskBand(band: string): RiskBand {
  if (band === "High" || band === "Medium" || band === "Low") {
    return band;
  }
  return "Low";
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      app: APP_NAME,
      version: APP_VERSION,
      model_version: MODEL_VERSION,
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

  app.get("/api/overview", (_req, res) => {
    const analytics = scanStore.getAnalytics();
    res.json({
      indicator_count: Object.keys(URL_HEURISTIC_WEIGHTS).length,
      max_url_length: MAX_URL_LENGTH,
      max_message_length: MAX_MESSAGE_LENGTH,
      total_scans: analytics.total_scans,
      url_scans: analytics.url_scans,
      message_scans: analytics.message_scans,
      url_band_distribution: analytics.url_band_distribution,
      category_counts: analytics.category_counts,
      model_meta: getMessageModelMetadata(),
    });
  });

  app.get("/api/model-evaluation", (_req, res) => {
    res.json(getModelEvaluationReport());
  });

  app.post("/api/analyze-url", (req, res) => {
    const rawUrl = req.body?.url;
    const result = analyzeUrl(rawUrl);
    if (result.is_valid && result.features) {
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

      res.json({
        ...result,
        reference,
        timestamp,
      });
      return;
    }
    res.status(400).json(result);
  });

  app.post("/api/analyze-message", (req, res) => {
    const rawMessage = req.body?.message;
    const result = analyzeMessage(rawMessage);
    if (result.is_valid) {
      const text = String(rawMessage).trim();
      const sha256 = hashInputSha256(text);
      const reference = shortHashReference(text);
      const timestamp = utcTimestampIso();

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

      res.json({
        ...result,
        reference,
        timestamp,
      });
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
      const r = analyzeUrl(url);
      if (r.is_valid && r.features) {
        scanStore.recordScan({
          sha256: hashInputSha256(r.features.normalized_url),
          reference: shortHashReference(r.features.normalized_url),
          scan_type: "url",
          risk_band: normalizeRiskBand(r.risk_band),
          score: r.heuristic_score,
          model_version: null,
          indicator_ids: r.indicators.map((i) => i.id),
          input_length: r.features.normalized_url.length,
          classification_label: r.classification_label,
          timestamp: utcTimestampIso(),
        });
      }
    }

    for (const msg of sampleMessages) {
      const r = analyzeMessage(msg);
      if (r.is_valid) {
        scanStore.recordScan({
          sha256: hashInputSha256(msg),
          reference: shortHashReference(msg),
          scan_type: "message",
          risk_band: normalizeRiskBand(r.risk_band),
          score: r.risk_score,
          model_version: r.model_meta.model_version,
          indicator_ids: r.linguistic_cues.map((c) => c.id),
          input_length: r.character_count,
          classification_label: r.classification_label,
          timestamp: utcTimestampIso(),
        });
      }
    }

    res.json(scanStore.getAnalytics());
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.join(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`SENTINEL AI workbench listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
