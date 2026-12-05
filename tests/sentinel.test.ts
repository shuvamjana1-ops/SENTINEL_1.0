import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_MESSAGE_LENGTH,
  MAX_URL_LENGTH,
  URL_HEURISTIC_WEIGHTS,
} from "../src/shared/config.ts";
import {
  hashInputSha256,
  shortHashReference,
  validateTextInput,
} from "../src/server/helpers.ts";
import {
  analyzeMessage,
  getModelEvaluationReport,
} from "../src/server/messageDetector.ts";
import { scanStore } from "../src/server/store.ts";
import { analyzeUrl } from "../src/server/urlAnalyzer.ts";

// ---------------------------------------------------------------------------
// PRD Section 12.1: URL Analyzer Tests
// ---------------------------------------------------------------------------

test("valid HTTPS URL parses cleanly without claiming guaranteed safety", () => {
  const result = analyzeUrl("https://www.python.org/downloads/");
  assert.equal(result.is_valid, true);
  assert.equal(result.error_message, null);
  assert.ok(result.features);
  assert.equal(result.features.scheme, "https");
  assert.equal(result.features.hostname, "www.python.org");
  assert.equal(result.heuristic_score, 0);
  assert.equal(result.risk_band, "Low");
  assert.equal(result.classification_label.toLowerCase().includes("safe"), false);
  assert.equal(result.summary.toLowerCase().includes("does not guarantee"), true);
});

test("HTTP scheme triggers insecure_http indicator", () => {
  const result = analyzeUrl("http://example.org/welcome");
  assert.equal(result.is_valid, true);
  const ids = new Set(result.indicators.map((i) => i.id));
  assert.equal(ids.has("insecure_http"), true);
  assert.ok(result.heuristic_score >= URL_HEURISTIC_WEIGHTS.insecure_http);
});

test("bare domain assumes https and does not trigger insecure_http", () => {
  const result = analyzeUrl("example.org/about");
  assert.equal(result.is_valid, true);
  assert.ok(result.features);
  assert.equal(result.features.scheme_assumed, true);
  const ids = new Set(result.indicators.map((i) => i.id));
  assert.equal(ids.has("insecure_http"), false);
});

test("IPv4 and IPv6 literal hosts are identified", () => {
  const ipv4 = analyzeUrl("http://192.168.1.50/login");
  assert.equal(ipv4.is_valid, true);
  assert.equal(ipv4.features?.is_ip_literal, true);
  assert.equal(ipv4.indicators.some((i) => i.id === "ip_literal_host"), true);

  const ipv6 = analyzeUrl("https://[2001:db8::1]/portal");
  assert.equal(ipv6.is_valid, true);
  assert.equal(ipv6.features?.is_ip_literal, true);
  assert.equal(ipv6.indicators.some((i) => i.id === "ip_literal_host"), true);
});

test("userinfo @, punycode, and URL shortener indicators trigger", () => {
  const atRes = analyzeUrl("https://trusted.example.com@evil-login.tk/verify");
  assert.equal(atRes.is_valid, true);
  const atIds = new Set(atRes.indicators.map((i) => i.id));
  assert.equal(atIds.has("userinfo_at_symbol"), true);
  assert.equal(atIds.has("suspicious_tld"), true);
  assert.equal(atIds.has("suspicious_keywords"), true);

  const punyRes = analyzeUrl("https://xn--pple-43d.com/signin");
  assert.equal(punyRes.indicators.some((i) => i.id === "punycode_domain"), true);

  const shortRes = analyzeUrl("https://bit.ly/3xyzDemo");
  assert.equal(shortRes.indicators.some((i) => i.id === "url_shortener"), true);
});

test("empty and malformed URL inputs are handled gracefully", () => {
  const badInputs: unknown[] = [
    null,
    "",
    "   ",
    "not a valid url",
    "justoneword",
    "http://",
    "javascript:alert(1)",
    "ftp://files.example.com/archive.zip",
    "https://example.com:notaport/test",
    "https://bad..domain.com/test",
    "https://example.com/" + "a".repeat(MAX_URL_LENGTH + 50),
  ];

  for (const bad of badInputs) {
    const res = analyzeUrl(bad);
    assert.equal(res.is_valid, false);
    assert.ok(res.error_message);
    assert.equal(res.risk_band, "Invalid");
  }
});

// ---------------------------------------------------------------------------
// PRD Section 12.2: Text Analyzer & ML Evaluation Tests
// ---------------------------------------------------------------------------

test("text analyzer rejects empty and over-limit inputs", () => {
  const emptyRes = analyzeMessage("   ");
  assert.equal(emptyRes.is_valid, false);
  assert.equal(emptyRes.risk_band, "Invalid");

  const longRes = analyzeMessage("x".repeat(MAX_MESSAGE_LENGTH + 20));
  assert.equal(longRes.is_valid, false);
  assert.equal(longRes.risk_band, "Invalid");
});

test("text analyzer classifies phishing-like and legitimate-like messages consistently", () => {
  const phish = analyzeMessage(
    "URGENT: Your bank account has been suspended. Verify your password immediately at http://secure-bank-verify.tk/login.",
  );
  assert.equal(phish.is_valid, true);
  assert.equal(phish.predicted_class, 1);
  assert.equal(phish.predicted_class_name, "phishing-like");
  assert.ok(phish.phishing_probability >= 50);

  const legit = analyzeMessage(
    "Hi team, I uploaded the Q3 architecture slides to our shared drive for Thursday's engineering review.",
  );
  assert.equal(legit.is_valid, true);
  assert.equal(legit.predicted_class, 0);
  assert.equal(legit.predicted_class_name, "legitimate-like");
  assert.ok(legit.phishing_probability < 50);
});

test("held-out test evaluation report includes precision, recall, F1, and confusion matrix", () => {
  const report = getModelEvaluationReport();
  assert.equal(report.total_samples, 48);
  assert.equal(report.train_samples + report.test_samples, report.total_samples);
  assert.ok(report.precision >= 0 && report.precision <= 1);
  assert.ok(report.recall >= 0 && report.recall <= 1);
  assert.ok(report.f1_score >= 0 && report.f1_score <= 1);
  const cm = report.confusion_matrix;
  assert.equal(
    cm.true_positive + cm.false_positive + cm.true_negative + cm.false_negative,
    report.test_samples,
  );
});

// ---------------------------------------------------------------------------
// PRD Section 12.3: Privacy Hashing & Scan History Store Tests
// ---------------------------------------------------------------------------

test("helpers validate text and produce SHA-256 digests", () => {
  const ok = validateTextInput("  hello world  ", 50, "Message");
  assert.equal(ok.isValid, true);
  assert.equal(ok.cleanedText, "hello world");

  const digest = hashInputSha256("https://example.com");
  assert.equal(digest.length, 64);
  assert.equal(shortHashReference("https://example.com", 12), digest.slice(0, 12));
});

test("scan store records privacy-hashed metadata without storing raw plaintext input", () => {
  scanStore.clearAll();
  const secretMessage = "Sensitive private message body with password123";
  const digest = hashInputSha256(secretMessage);
  const ref = shortHashReference(secretMessage);

  scanStore.recordScan({
    sha256: digest,
    reference: ref,
    scan_type: "message",
    risk_band: "High",
    score: 82,
    model_version: "tfidf-lr-1.0",
    indicator_ids: ["credential_solicitation"],
    input_length: secretMessage.length,
    classification_label: "Phishing-like (High Model Confidence)",
    timestamp: "2026-12-05T12:00:00+00:00",
  });

  const entries = scanStore.listEntries();
  assert.equal(entries.length, 1);
  assert.equal(entries[0].reference, ref);
  assert.equal(entries[0].model_version, "tfidf-lr-1.0");

  const serialized = JSON.stringify(entries);
  assert.equal(serialized.includes("password123"), false);
  assert.equal(serialized.includes("Sensitive private message"), false);

  const csv = scanStore.exportCsv();
  assert.equal(csv.includes("scan_id,reference_hash,sha256"), true);
  assert.equal(csv.includes(ref), true);

  scanStore.clearAll();
});
