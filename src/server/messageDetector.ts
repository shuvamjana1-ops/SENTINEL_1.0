import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DATASET_PATH,
  MAX_MESSAGE_LENGTH,
  MESSAGE_LABEL_MAP,
  MODEL_PATH,
  MODEL_VERSION,
} from "../shared/config.ts";
import type {
  EmbeddedUrlFinding,
  LinguisticCue,
  MessageAnalysisResult,
  ModelEvaluationReport,
  TokenContribution,
} from "../shared/types.ts";
import { utcTimestampIso, validateTextInput } from "./helpers.ts";
import { analyzeUrl } from "./urlAnalyzer.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATASET_FILE = path.resolve(__dirname, "../../", DATASET_PATH);
const DEFAULT_MODEL_FILE = path.resolve(__dirname, "../../", MODEL_PATH);

export interface TrainingExample {
  label: 0 | 1; // 1 = phishing-like, 0 = legitimate-like
  category?: string;
  text: string;
}

interface SerializedModelArtifact {
  model_version: string;
  algorithm: string;
  trained_at: string;
  tokens_by_index: string[];
  idf: number[];
  weights: number[];
  bias: number;
  training_samples: number;
  evaluation: ModelEvaluationReport;
}

interface RuntimeModelState {
  status: "ready" | "missing" | "error";
  statusMessage: string;
  vocab: Map<string, number>;
  tokensByIndex: string[];
  idf: number[];
  weights: number[];
  bias: number;
  trainingSamples: number;
  evaluation: ModelEvaluationReport;
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "is",
  "are",
  "was",
  "were",
  "be",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "at",
  "by",
  "from",
  "as",
  "it",
  "this",
  "that",
  "you",
  "your",
  "we",
  "our",
  "my",
  "i",
]);

function parseCsvRows(rawCsv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < rawCsv.length; i++) {
    const ch = rawCsv[i];
    if (inQuotes) {
      if (ch === '"') {
        if (rawCsv[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) {
        rows.push(row);
      }
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) {
      rows.push(row);
    }
  }
  return rows;
}

export function loadDatasetFromCsv(datasetFile: string = DEFAULT_DATASET_FILE): {
  examples: TrainingExample[];
  duplicatesRemoved: number;
  error?: string;
} {
  if (!fs.existsSync(datasetFile)) {
    return {
      examples: [],
      duplicatesRemoved: 0,
      error: `Dataset file not found at ${DATASET_PATH}.`,
    };
  }

  let raw = "";
  try {
    raw = fs.readFileSync(datasetFile, "utf8");
  } catch {
    return {
      examples: [],
      duplicatesRemoved: 0,
      error: `Unable to read dataset file at ${DATASET_PATH}.`,
    };
  }

  const rows = parseCsvRows(raw);
  if (rows.length < 2) {
    return {
      examples: [],
      duplicatesRemoved: 0,
      error: "Dataset CSV has no training rows.",
    };
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const labelIdx = header.indexOf("label");
  const textIdx = header.indexOf("text");
  const catIdx = header.indexOf("category");

  if (labelIdx === -1 || textIdx === -1) {
    return {
      examples: [],
      duplicatesRemoved: 0,
      error: "Dataset CSV must include 'label' and 'text' columns.",
    };
  }

  const seenTexts = new Set<string>();
  const examples: TrainingExample[] = [];
  let duplicatesRemoved = 0;

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    const rawLabel = (cols[labelIdx] ?? "").trim();
    const rawText = (cols[textIdx] ?? "").trim();
    const category = catIdx !== -1 ? (cols[catIdx] ?? "").trim() : undefined;

    if ((rawLabel !== "0" && rawLabel !== "1") || !rawText) {
      continue;
    }

    const dedupeKey = rawText.toLowerCase();
    if (seenTexts.has(dedupeKey)) {
      duplicatesRemoved += 1;
      continue;
    }
    seenTexts.add(dedupeKey);

    examples.push({
      label: rawLabel === "1" ? 1 : 0,
      category,
      text: rawText,
    });
  }

  if (examples.length < 8) {
    return {
      examples: [],
      duplicatesRemoved,
      error: "Dataset contains too few valid labelled messages to train.",
    };
  }

  return { examples, duplicatesRemoved };
}

export function tokenizeMessageText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " url_token ")
    .replace(/[^a-z0-9_]+/g, " ")
    .trim();
  if (!cleaned) return [];
  const rawTokens = cleaned
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
  const bigrams: string[] = [];
  for (let i = 0; i < rawTokens.length - 1; i++) {
    bigrams.push(`${rawTokens[i]} ${rawTokens[i + 1]}`);
  }
  return [...rawTokens, ...bigrams];
}

function vectorize(
  text: string,
  vocab: Map<string, number>,
  idf: number[],
): Map<number, number> {
  const tokens = tokenizeMessageText(text);
  const tf = new Map<number, number>();
  for (const tok of tokens) {
    const idx = vocab.get(tok);
    if (idx !== undefined) {
      tf.set(idx, (tf.get(idx) ?? 0) + 1);
    }
  }

  let normSq = 0;
  const vec = new Map<number, number>();
  for (const [idx, count] of tf.entries()) {
    const sublinearTf = 1 + Math.log(count);
    const val = sublinearTf * idf[idx];
    vec.set(idx, val);
    normSq += val * val;
  }

  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (const [idx, val] of vec.entries()) {
      vec.set(idx, val / norm);
    }
  }
  return vec;
}

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

function fitLogisticRegression(docs: readonly TrainingExample[]): {
  vocab: Map<string, number>;
  tokensByIndex: string[];
  idf: number[];
  weights: number[];
  bias: number;
} {
  const docFreq = new Map<string, number>();
  const tokenizedDocs = docs.map((doc) => tokenizeMessageText(doc.text));

  for (const tokens of tokenizedDocs) {
    const seen = new Set(tokens);
    for (const tok of seen) {
      docFreq.set(tok, (docFreq.get(tok) ?? 0) + 1);
    }
  }

  const vocab = new Map<string, number>();
  const tokensByIndex: string[] = [];
  const idf: number[] = [];
  const nDocs = docs.length;

  for (const [tok, df] of docFreq.entries()) {
    const idx = tokensByIndex.length;
    vocab.set(tok, idx);
    tokensByIndex.push(tok);
    idf.push(Math.log((1 + nDocs) / (1 + df)) + 1);
  }

  const vectors = docs.map((doc) => vectorize(doc.text, vocab, idf));
  const weights = new Array<number>(tokensByIndex.length).fill(0);
  let bias = 0;

  const learningRate = 0.75;
  const l2Lambda = 0.004;
  const epochs = 320;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array<number>(tokensByIndex.length).fill(0);
    let gradB = 0;

    for (let i = 0; i < nDocs; i++) {
      const vec = vectors[i];
      let z = bias;
      for (const [idx, val] of vec.entries()) {
        z += weights[idx] * val;
      }
      const pred = sigmoid(z);
      const err = pred - docs[i].label;
      gradB += err;
      for (const [idx, val] of vec.entries()) {
        gradW[idx] += err * val;
      }
    }

    bias -= (learningRate * gradB) / nDocs;
    for (let j = 0; j < weights.length; j++) {
      const reg = l2Lambda * weights[j];
      weights[j] -= learningRate * (gradW[j] / nDocs + reg);
    }
  }

  return { vocab, tokensByIndex, idf, weights, bias };
}

function emptyReport(
  status: "missing" | "error",
  statusMessage: string,
): ModelEvaluationReport {
  return {
    status,
    status_message: statusMessage,
    algorithm: "TF-IDF (1–2 n-grams) + L2 Logistic Regression",
    model_version: MODEL_VERSION,
    dataset_path: DATASET_PATH,
    model_artifact_path: MODEL_PATH,
    label_mapping: {
      "1": MESSAGE_LABEL_MAP[1],
      "0": MESSAGE_LABEL_MAP[0],
    },
    total_samples: 0,
    duplicates_removed: 0,
    train_samples: 0,
    test_samples: 0,
    vocabulary_size: 0,
    precision: 0,
    recall: 0,
    f1_score: 0,
    accuracy: 0,
    confusion_matrix: {
      true_positive: 0,
      false_positive: 0,
      true_negative: 0,
      false_negative: 0,
    },
    dataset_notes: statusMessage,
    trained_at: "",
  };
}

function trainFromDataset(
  datasetFile: string = DEFAULT_DATASET_FILE,
  modelFile: string = DEFAULT_MODEL_FILE,
): RuntimeModelState {
  const loaded = loadDatasetFromCsv(datasetFile);
  if (loaded.error || loaded.examples.length === 0) {
    const msg = loaded.error ?? "Dataset is unavailable.";
    return {
      status: "error",
      statusMessage: msg,
      vocab: new Map(),
      tokensByIndex: [],
      idf: [],
      weights: [],
      bias: 0,
      trainingSamples: 0,
      evaluation: emptyReport("error", msg),
    };
  }

  const examples = loaded.examples;
  const phishingDocs = examples.filter((d) => d.label === 1);
  const legitDocs = examples.filter((d) => d.label === 0);

  // Deterministic stratified 75% train / 25% held-out test split (zero leakage)
  const trainDocs: TrainingExample[] = [];
  const testDocs: TrainingExample[] = [];

  for (let i = 0; i < phishingDocs.length; i++) {
    if (i % 4 === 3) testDocs.push(phishingDocs[i]);
    else trainDocs.push(phishingDocs[i]);
  }
  for (let i = 0; i < legitDocs.length; i++) {
    if (i % 4 === 3) testDocs.push(legitDocs[i]);
    else trainDocs.push(legitDocs[i]);
  }

  const evalModel = fitLogisticRegression(trainDocs);
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const sample of testDocs) {
    const vec = vectorize(sample.text, evalModel.vocab, evalModel.idf);
    let z = evalModel.bias;
    for (const [idx, val] of vec.entries()) {
      z += evalModel.weights[idx] * val;
    }
    const predLabel: 0 | 1 = sigmoid(z) >= 0.5 ? 1 : 0;
    if (sample.label === 1 && predLabel === 1) tp += 1;
    else if (sample.label === 0 && predLabel === 1) fp += 1;
    else if (sample.label === 0 && predLabel === 0) tn += 1;
    else fn += 1;
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 =
    precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const accuracy = testDocs.length > 0 ? (tp + tn) / testDocs.length : 0;

  const fullModel = fitLogisticRegression(examples);
  const trainedAt = utcTimestampIso();

  const evaluation: ModelEvaluationReport = {
    status: "ready",
    status_message: `Loaded ${MODEL_PATH} (${fullModel.tokensByIndex.length} n-grams, ${examples.length} samples).`,
    algorithm: "TF-IDF (1–2 n-grams) + L2 Logistic Regression",
    model_version: MODEL_VERSION,
    dataset_path: DATASET_PATH,
    model_artifact_path: MODEL_PATH,
    label_mapping: {
      "1": MESSAGE_LABEL_MAP[1],
      "0": MESSAGE_LABEL_MAP[0],
    },
    total_samples: examples.length,
    duplicates_removed: loaded.duplicatesRemoved,
    train_samples: trainDocs.length,
    test_samples: testDocs.length,
    vocabulary_size: fullModel.tokensByIndex.length,
    precision: Number(precision.toFixed(3)),
    recall: Number(recall.toFixed(3)),
    f1_score: Number(f1.toFixed(3)),
    accuracy: Number(accuracy.toFixed(3)),
    confusion_matrix: {
      true_positive: tp,
      false_positive: fp,
      true_negative: tn,
      false_negative: fn,
    },
    dataset_notes: `Evaluated on a deterministic stratified 75/25 held-out split of ${DATASET_PATH} (${examples.length} unique samples: ${phishingDocs.length} phishing-like, ${legitDocs.length} legitimate-like; ${loaded.duplicatesRemoved} duplicates removed). Academic datasets cannot capture evolving real-world phishing; treat outputs as educational advisory signals only.`,
    trained_at: trainedAt,
  };

  const artifact: SerializedModelArtifact = {
    model_version: MODEL_VERSION,
    algorithm: evaluation.algorithm,
    trained_at: trainedAt,
    tokens_by_index: fullModel.tokensByIndex,
    idf: fullModel.idf,
    weights: fullModel.weights,
    bias: fullModel.bias,
    training_samples: examples.length,
    evaluation,
  };

  try {
    const dir = path.dirname(modelFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(modelFile, JSON.stringify(artifact), "utf8");
  } catch {
    // Ephemeral filesystem fallback: keep trained pipeline in memory
  }

  return {
    status: "ready",
    statusMessage: evaluation.status_message,
    vocab: fullModel.vocab,
    tokensByIndex: fullModel.tokensByIndex,
    idf: fullModel.idf,
    weights: fullModel.weights,
    bias: fullModel.bias,
    trainingSamples: examples.length,
    evaluation,
  };
}

export function loadSerializedModel(
  modelFile: string = DEFAULT_MODEL_FILE,
): RuntimeModelState {
  if (!fs.existsSync(modelFile)) {
    const msg = `Model artifact not found at ${MODEL_PATH}. Train or retrain the classifier to generate it.`;
    return {
      status: "missing",
      statusMessage: msg,
      vocab: new Map(),
      tokensByIndex: [],
      idf: [],
      weights: [],
      bias: 0,
      trainingSamples: 0,
      evaluation: emptyReport("missing", msg),
    };
  }

  try {
    const raw = fs.readFileSync(modelFile, "utf8");
    const parsed = JSON.parse(raw) as Partial<SerializedModelArtifact>;

    if (
      !Array.isArray(parsed.tokens_by_index) ||
      !Array.isArray(parsed.idf) ||
      !Array.isArray(parsed.weights) ||
      typeof parsed.bias !== "number" ||
      parsed.tokens_by_index.length === 0 ||
      parsed.tokens_by_index.length !== parsed.idf.length ||
      parsed.tokens_by_index.length !== parsed.weights.length ||
      !parsed.evaluation
    ) {
      const msg = `Serialized model at ${MODEL_PATH} is corrupted or incompatible.`;
      return {
        status: "error",
        statusMessage: msg,
        vocab: new Map(),
        tokensByIndex: [],
        idf: [],
        weights: [],
        bias: 0,
        trainingSamples: 0,
        evaluation: emptyReport("error", msg),
      };
    }

    const vocab = new Map<string, number>();
    parsed.tokens_by_index.forEach((tok, idx) => vocab.set(String(tok), idx));

    const evaluation: ModelEvaluationReport = {
      ...parsed.evaluation,
      status: "ready",
      status_message: `Loaded serialized pipeline from ${MODEL_PATH} (${parsed.tokens_by_index.length} n-grams).`,
    };

    return {
      status: "ready",
      statusMessage: evaluation.status_message,
      vocab,
      tokensByIndex: parsed.tokens_by_index.map(String),
      idf: parsed.idf.map(Number),
      weights: parsed.weights.map(Number),
      bias: parsed.bias,
      trainingSamples: Number(parsed.training_samples ?? evaluation.total_samples),
      evaluation,
    };
  } catch {
    const msg = `Failed to parse model artifact at ${MODEL_PATH}. Retrain the pipeline to regenerate it.`;
    return {
      status: "error",
      statusMessage: msg,
      vocab: new Map(),
      tokensByIndex: [],
      idf: [],
      weights: [],
      bias: 0,
      trainingSamples: 0,
      evaluation: emptyReport("error", msg),
    };
  }
}

function initializeModelState(): RuntimeModelState {
  if (fs.existsSync(DEFAULT_MODEL_FILE)) {
    const loaded = loadSerializedModel(DEFAULT_MODEL_FILE);
    if (loaded.status === "ready") {
      return loaded;
    }
  }
  return trainFromDataset(DEFAULT_DATASET_FILE, DEFAULT_MODEL_FILE);
}

let CURRENT_MODEL: RuntimeModelState = initializeModelState();

export function retrainAndSaveModel(): ModelEvaluationReport {
  CURRENT_MODEL = trainFromDataset(DEFAULT_DATASET_FILE, DEFAULT_MODEL_FILE);
  return CURRENT_MODEL.evaluation;
}

const URGENCY_RE =
  /\b(urgent|urgently|immediately|final warning|within \d+ hours?|expires today|expires tonight|right now|act now|before \d+ pm|deadline|last chance)\b/gi;
const CREDENTIAL_RE =
  /\b(password|passphrase|passcode|pin|otp|verification code|seed phrase|recovery phrase|ssn|social security|credit card|debit card|routing|cvv|2fa|backup codes|login credentials|re-authenticate|authentication code)\b/gi;
const ACCOUNT_THREAT_RE =
  /\b(suspended|locked|terminated|frozen|compromise|unauthorized|declined|permanent closure|revoked|held at customs|unpaid|deactivated|shutoff|disconnection)\b/gi;
const FINANCIAL_LURE_RE =
  /\b(wire transfer|gift cards?|refund|won a|prize|voucher|customs fee|redelivery charge|redelivery fee|zelle|crypto wallet|rebate|payout)\b/gi;
const URL_IN_TEXT_RE = /\bhttps?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const BARE_SHORTENER_RE =
  /\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|rb\.gy|cutt\.ly|shorturl\.at)\/[^\s<>"{}|\\^`[\]]+/gi;

function extractLinguisticCues(text: string): LinguisticCue[] {
  const cues: LinguisticCue[] = [];

  const urgencyMatches = [...new Set(text.match(URGENCY_RE) ?? [])];
  if (urgencyMatches.length > 0) {
    cues.push({
      id: "urgency_pressure",
      name: "Artificial Urgency or Deadline Pressure",
      severity: "medium",
      evidence: `Matched phrases: ${urgencyMatches.slice(0, 4).join(", ")}`,
      explanation:
        "Phishing messages frequently manufacture tight deadlines to rush recipients into acting before verifying the sender.",
    });
  }

  const credMatches = [...new Set(text.match(CREDENTIAL_RE) ?? [])];
  if (credMatches.length > 0) {
    cues.push({
      id: "credential_solicitation",
      name: "Credential, OTP, or Sensitive Data Request",
      severity: "high",
      evidence: `Matched terms: ${credMatches.slice(0, 4).join(", ")}`,
      explanation:
        "Legitimate organizations rarely ask you to submit passwords, one-time codes, PINs, or payment details via an unsolicited message.",
    });
  }

  const threatMatches = [...new Set(text.match(ACCOUNT_THREAT_RE) ?? [])];
  if (threatMatches.length > 0) {
    cues.push({
      id: "account_threat",
      name: "Account Suspension or Penalty Framing",
      severity: "medium",
      evidence: `Matched terms: ${threatMatches.slice(0, 4).join(", ")}`,
      explanation:
        "Claims of locked, suspended, or compromised accounts create fear so victims click an unverified recovery link.",
    });
  }

  const finMatches = [...new Set(text.match(FINANCIAL_LURE_RE) ?? [])];
  if (finMatches.length > 0) {
    cues.push({
      id: "financial_coercion_or_lure",
      name: "Financial Payment, Gift Card, or Reward Lure",
      severity: "high",
      evidence: `Matched terms: ${finMatches.slice(0, 4).join(", ")}`,
      explanation:
        "Requests for gift cards, small delivery fees, wire transfers, or unexpected prizes are common social-engineering pretexts.",
    });
  }

  return cues;
}

function extractEmbeddedUrls(
  text: string,
  urlThresholds?: { medium_min?: number; high_min?: number },
): EmbeddedUrlFinding[] {
  const rawUrls = [
    ...(text.match(URL_IN_TEXT_RE) ?? []),
    ...(text.match(BARE_SHORTENER_RE) ?? []),
  ];
  const uniqueUrls = [...new Set(rawUrls.map((u) => u.replace(/[.,;!?)]+$/, "")))];

  return uniqueUrls.slice(0, 5).map((url) => {
    const res = analyzeUrl(url, urlThresholds);
    return {
      url,
      hostname: res.features?.hostname ?? null,
      heuristic_score: res.heuristic_score,
      risk_band: res.risk_band,
      indicator_count: res.indicators.length,
    };
  });
}

export function getMessageModelMetadata() {
  return {
    status: CURRENT_MODEL.status,
    algorithm: CURRENT_MODEL.evaluation.algorithm,
    model_version: MODEL_VERSION,
    vocabulary_size: CURRENT_MODEL.tokensByIndex.length,
    training_samples: CURRENT_MODEL.trainingSamples,
  };
}

export function getModelEvaluationReport(): ModelEvaluationReport {
  return CURRENT_MODEL.evaluation;
}

export function analyzeMessage(
  rawText: unknown,
  options?: {
    modelOverride?: RuntimeModelState;
    mlThresholds?: { medium_min?: number; high_min?: number };
    urlThresholds?: { medium_min?: number; high_min?: number };
  },
): MessageAnalysisResult {
  const validation = validateTextInput(rawText, MAX_MESSAGE_LENGTH, "Message");
  const activeModel = options?.modelOverride ?? CURRENT_MODEL;
  const modelMeta = {
    status: activeModel.status,
    algorithm: activeModel.evaluation.algorithm,
    model_version: MODEL_VERSION,
    vocabulary_size: activeModel.tokensByIndex.length,
    training_samples: activeModel.trainingSamples,
  };

  if (!validation.isValid) {
    return {
      is_valid: false,
      error_message: validation.errorMessage,
      method_used: "TF-IDF + Logistic Regression Classifier",
      predicted_class: null,
      predicted_class_name: "invalid",
      character_count: 0,
      word_count: 0,
      phishing_probability: 0,
      risk_score: 0,
      risk_band: "Invalid",
      classification_label: "Invalid Message Input",
      summary: validation.errorMessage,
      limitations_note:
        "Message classification requires non-empty text within the configured character limit.",
      top_features: [],
      linguistic_cues: [],
      embedded_urls: [],
      recommendations: [
        "Paste an email, SMS, or chat message body (up to 10,000 characters) to evaluate.",
      ],
      model_meta: modelMeta,
    };
  }

  const text = validation.cleanedText;
  const linguisticCues = extractLinguisticCues(text);
  const embeddedUrls = extractEmbeddedUrls(text, options?.urlThresholds);

  // Graceful handling if model has not been trained or failed to load (PRD FR-03 & FR-09)
  if (activeModel.status !== "ready") {
    return {
      is_valid: true,
      model_unavailable: true,
      error_message: activeModel.statusMessage,
      method_used: "Model Unavailable (Fallback Diagnostic)",
      predicted_class: null,
      predicted_class_name: "unavailable",
      character_count: text.length,
      word_count: text.split(/\s+/).filter(Boolean).length,
      phishing_probability: 0,
      risk_score: 0,
      risk_band: "Unavailable",
      classification_label: "Trained ML Model Not Available",
      summary: `${activeModel.statusMessage} Supporting linguistic cues (${linguisticCues.length}) and embedded URL heuristics (${embeddedUrls.length}) were still checked locally without ML inference.`,
      limitations_note:
        "Train or reload the serialized TF-IDF + Logistic Regression artifact from Settings to enable ML confidence scoring.",
      top_features: [],
      linguistic_cues: linguisticCues,
      embedded_urls: embeddedUrls,
      recommendations: [
        "Open Settings and click Retrain & Save Model to regenerate models/phishing_model.json from data/messages.csv.",
        "Do not click embedded links or share credentials before verifying through official channels.",
      ],
      model_meta: modelMeta,
    };
  }

  const vec = vectorize(text, activeModel.vocab, activeModel.idf);
  let featureSum = 0;
  const contributions: TokenContribution[] = [];

  for (const [idx, tfidfVal] of vec.entries()) {
    const weight = activeModel.weights[idx];
    const contribution = tfidfVal * weight;
    featureSum += contribution;
    if (Math.abs(contribution) > 0.001) {
      contributions.push({
        token: activeModel.tokensByIndex[idx],
        tfidf: Number(tfidfVal.toFixed(4)),
        weight: Number(weight.toFixed(4)),
        contribution: Number(contribution.toFixed(4)),
        direction: contribution >= 0 ? "phishing" : "legitimate",
      });
    }
  }

  const totalLogit = activeModel.bias + featureSum;
  contributions.sort(
    (a, b) => Math.abs(b.contribution) - Math.abs(a.contribution),
  );
  const topFeatures = contributions.slice(0, 8);

  // Per PRD FR-05: Keep ML model confidence strictly separate from URL heuristic scores
  const mlProb = sigmoid(totalLogit);
  const phishingPct = Math.round(mlProb * 100);
  const predictedClass: 0 | 1 = mlProb >= 0.5 ? 1 : 0;
  const predictedClassName = MESSAGE_LABEL_MAP[predictedClass];

  const mlMedMin = options?.mlThresholds?.medium_min ?? 35;
  const mlHighMin = options?.mlThresholds?.high_min ?? 60;

  let riskBand: "Low" | "Medium" | "High";
  if (phishingPct >= mlHighMin) {
    riskBand = "High";
  } else if (phishingPct >= mlMedMin) {
    riskBand = "Medium";
  } else {
    riskBand = "Low";
  }

  let classificationLabel: string;
  let summary: string;

  if (riskBand === "High") {
    classificationLabel = "Phishing-like (High Model Confidence)";
    summary = `TF-IDF + Logistic Regression assigned ${phishingPct}% phishing-like confidence (class 1). Observed ${linguisticCues.length} supporting linguistic cue(s). Do not click embedded links or share credentials without independent verification.`;
  } else if (riskBand === "Medium") {
    classificationLabel =
      predictedClass === 1
        ? "Phishing-like (Moderate Model Confidence)"
        : "Legitimate-like (Borderline Model Confidence)";
    summary = `TF-IDF + Logistic Regression assigned ${phishingPct}% phishing-like confidence (class ${predictedClass}). Treat as cautionary and verify the sender via a trusted phone number or official bookmark.`;
  } else {
    classificationLabel = "Legitimate-like (Low Phishing Confidence)";
    summary = `TF-IDF + Logistic Regression assigned ${phishingPct}% phishing-like confidence (class 0). This reflects model confidence against the classroom corpus—not ground-truth proof of safety.`;
  }

  const recommendations: string[] = [
    "Verify unexpected requests out-of-band using a known official phone number, app, or saved bookmark—never reply directly to unverified prompts.",
    "Never share passwords, PINs, seed phrases, or one-time verification codes in response to an email or text.",
  ];
  if (embeddedUrls.length > 0) {
    recommendations.push(
      `Inspect the ${embeddedUrls.length} embedded link(s) separately in the URL Threat Analyzer; read the registered domain right-to-left before visiting.`,
    );
  }
  if (linguisticCues.some((c) => c.id === "urgency_pressure")) {
    recommendations.push(
      "Pause when a message demands immediate action—artificial urgency is a primary tactic to bypass careful verification.",
    );
  }

  return {
    is_valid: true,
    error_message: null,
    method_used: "TF-IDF + Logistic Regression Classifier",
    predicted_class: predictedClass,
    predicted_class_name: predictedClassName,
    character_count: text.length,
    word_count: text.split(/\s+/).filter(Boolean).length,
    phishing_probability: phishingPct,
    risk_score: phishingPct,
    risk_band: riskBand,
    classification_label: classificationLabel,
    summary,
    limitations_note:
      "Model Confidence Notice: This percentage reflects TF-IDF + Logistic Regression confidence on an educational corpus (0 = legitimate-like, 1 = phishing-like), NOT ground-truth risk. It cannot inspect email headers (SPF/DKIM/DMARC). Embedded URL scores are evaluated separately.",
    top_features: topFeatures,
    linguistic_cues: linguisticCues,
    embedded_urls: embeddedUrls,
    recommendations,
    logit_breakdown: {
      bias: Number(activeModel.bias.toFixed(4)),
      feature_sum: Number(featureSum.toFixed(4)),
      total_logit: Number(totalLogit.toFixed(4)),
      active_token_count: vec.size,
    },
    model_meta: modelMeta,
  };
}
