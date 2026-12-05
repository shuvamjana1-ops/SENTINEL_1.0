import {
  MAX_MESSAGE_LENGTH,
  MESSAGE_LABEL_MAP,
  MODEL_VERSION,
} from "../shared/config.ts";
import type {
  EmbeddedUrlFinding,
  LinguisticCue,
  MessageAnalysisResult,
  ModelEvaluationReport,
  TokenContribution,
} from "../shared/types.ts";
import { validateTextInput } from "./helpers.ts";
import { analyzeUrl } from "./urlAnalyzer.ts";

interface TrainingExample {
  label: 0 | 1; // 1 = phishing-like, 0 = legitimate-like
  text: string;
}

// Curated educational corpus: 24 phishing-like (1) + 24 legitimate-like (0) = 48 unique messages
const CURATED_CORPUS: readonly TrainingExample[] = [
  // Phishing-like examples (label = 1)
  {
    label: 1,
    text: "URGENT: Your bank account has been suspended due to unusual login activity. Verify your password and identity immediately at http://secure-bank-verify.tk/login to avoid permanent closure.",
  },
  {
    label: 1,
    text: "Final warning: Your Microsoft 365 password expires today. Click here to keep your same password and confirm your credentials before access is locked.",
  },
  {
    label: 1,
    text: "Dear Customer, we noticed an unauthorized sign-in attempt on your PayPal wallet. Confirm your card number and billing details within 24 hours to unlock your account.",
  },
  {
    label: 1,
    text: "USPS Delivery Notice: Your package cannot be delivered due to an unpaid customs fee of $2.95. Pay now via bit.ly/delivery-fee-update to reschedule.",
  },
  {
    label: 1,
    text: "Security Alert! Someone requested a wire transfer from your corporate account. If this was not you, reply immediately with your OTP verification code to cancel.",
  },
  {
    label: 1,
    text: "Hi, are you at your desk? I am stuck in a meeting and need you to purchase 5 Apple gift cards urgently for a client presentation. Keep this confidential.",
  },
  {
    label: 1,
    text: "IRS Tax Refund Notification: You are eligible for a direct deposit refund of $1,420. Submit your SSN and bank routing details on our secure portal immediately.",
  },
  {
    label: 1,
    text: "Netflix Billing Error: Your payment method was declined. Update your credit card information within 12 hours or your membership will be terminated.",
  },
  {
    label: 1,
    text: "Action Required: Unusual activity detected on your crypto wallet. Connect your seed phrase now to verify ownership and prevent automatic asset freeze.",
  },
  {
    label: 1,
    text: "HR Policy Update: All employees must re-authenticate their payroll direct deposit login before 5 PM today or salary disbursement will be delayed.",
  },
  {
    label: 1,
    text: "Congratulations! You have won a $500 reward voucher. Claim your prize immediately by entering your personal details and confirming your mobile PIN.",
  },
  {
    label: 1,
    text: "IT Helpdesk: Your mailbox storage is 99% full. Click the link below to validate your webmail account credentials and upgrade quota immediately.",
  },
  {
    label: 1,
    text: "Account Compromise Warning: Multiple failed login attempts from unknown IP. Click verify-account-unlock.xyz to reset your security questions now.",
  },
  {
    label: 1,
    text: "Your Apple ID has been locked for security reasons. Sign in at http://192.168.10.22/apple-verify to restore iCloud access immediately.",
  },
  {
    label: 1,
    text: "DocuSign: You have received an urgent confidential invoice requiring immediate signature. Enter your email password to view the encrypted PDF.",
  },
  {
    label: 1,
    text: "Bank Alert: A $980 Zelle transfer is pending. Reply STOP or verify your debit card PIN at secure-banking-confirm.top to block this transaction.",
  },
  {
    label: 1,
    text: "Important notice regarding your suspended cloud subscription. Update billing immediately to avoid permanent deletion of all stored backups today.",
  },
  {
    label: 1,
    text: "Verify your 2FA backup codes right now via our emergency portal or your administrator privileges will be revoked within 2 hours.",
  },
  {
    label: 1,
    text: "DHL Express: Your parcel is held at customs. Confirm your home address and pay the $3.50 redelivery charge on tinyurl.com/dhl-hold.",
  },
  {
    label: 1,
    text: "Attention user, we detected suspicious sign in. Failure to validate your username and passcode will result in immediate account suspension.",
  },
  {
    label: 1,
    text: "Urgent University Portal Notice: Your student email login will be deactivated tonight unless you confirm your password and recovery phone now.",
  },
  {
    label: 1,
    text: "Amazon Security: Your Prime membership is suspended due to unverified billing. Re-enter your card CVV immediately to restore shipping benefits.",
  },
  {
    label: 1,
    text: "Warning: A login from Moscow was blocked. Reply with your 6-digit authentication code immediately so our support team can secure your profile.",
  },
  {
    label: 1,
    text: "Payroll Alert: Update your bank routing number before 4 PM today using the emergency HR login link to receive this week's salary transfer.",
  },

  // Legitimate-like examples (label = 0)
  {
    label: 0,
    text: "Hi team, I uploaded the Q3 architecture slides to our shared drive. Let me know if you have any feedback before Thursday's design review.",
  },
  {
    label: 0,
    text: "Your order #48291 has shipped via UPS. You can view your receipt and tracking history anytime by signing into your account on our official website.",
  },
  {
    label: 0,
    text: "Reminder: Our weekly engineering sync starts at 10:30 AM in Conference Room B. Agenda includes sprint planning and release checklist.",
  },
  {
    label: 0,
    text: "Thanks for registering for the cybersecurity workshop on Friday. The session link and reading materials are available in your student portal.",
  },
  {
    label: 0,
    text: "Your monthly statement is now ready. No action is required; log in through your usual bookmark if you would like to download the PDF.",
  },
  {
    label: 0,
    text: "Hey Alex, are we still on for lunch at 12:30? I can meet near the main lobby if that works for your schedule.",
  },
  {
    label: 0,
    text: "GitHub: A new pull request was opened in sentinel-core by @maria. Review the diff and test results when you have a moment.",
  },
  {
    label: 0,
    text: "Appointment confirmation: Your dental checkup is scheduled for Tuesday, May 14 at 2:00 PM. Reply C to confirm or call our front desk to reschedule.",
  },
  {
    label: 0,
    text: "Library notice: The book you requested is ready for pickup at the circulation desk and will be held for five business days.",
  },
  {
    label: 0,
    text: "We never ask for your password, PIN, or one-time verification code by email or text message. Visit our help center for account safety tips.",
  },
  {
    label: 0,
    text: "Release notes for v2.4: Added keyboard shortcuts for ledger filtering, improved CSV export performance, and fixed timezone formatting.",
  },
  {
    label: 0,
    text: "Hi Sam, please find attached the meeting minutes from yesterday's budget discussion. Let's review the staffing section next Monday.",
  },
  {
    label: 0,
    text: "Your flight itinerary for Boston has been updated. Check your airline mobile app for the latest gate assignment and boarding group.",
  },
  {
    label: 0,
    text: "Weekly digest: Three new articles on static URL analysis, domain hygiene, and defensive password management are published on the blog.",
  },
  {
    label: 0,
    text: "Thank you for contacting support. Ticket #9031 has been assigned to a specialist and we will follow up inside the support portal.",
  },
  {
    label: 0,
    text: "Calendar invitation: Project Retrospective on Wednesday from 3:00 PM to 3:45 PM. Optional attendance if you are out on leave.",
  },
  {
    label: 0,
    text: "Your electric utility bill for April is $84.20 and autopay is scheduled for May 1. Manage preferences anytime in your customer dashboard.",
  },
  {
    label: 0,
    text: "Lab status update: Automated unit tests passed on the staging branch. Ready for final peer review before merging.",
  },
  {
    label: 0,
    text: "Good morning! Remember to bring your badge to the front desk tomorrow as visitor passes are being updated for the workshop.",
  },
  {
    label: 0,
    text: "Subscription confirmation: You are subscribed to the monthly security newsletter. You can update your email preferences at any time.",
  },
  {
    label: 0,
    text: "Faculty announcement: Office hours on Wednesday will run from 2:00 PM to 4:00 PM in Lab 204 for anyone with questions on Assignment 3.",
  },
  {
    label: 0,
    text: "Invoice summary: Your cloud hosting receipt for March is attached for your records. No payment action is needed as autopay succeeded.",
  },
  {
    label: 0,
    text: "Study group reminder: We are meeting at the campus library second floor at 5:30 PM to practice Python unit tests together.",
  },
  {
    label: 0,
    text: "Welcome to the fall semester! Check your official student dashboard for your updated class timetable and lab room assignments.",
  },
];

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

function tokenize(text: string): string[] {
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

interface TrainedModel {
  vocab: Map<string, number>;
  tokensByIndex: string[];
  idf: number[];
  weights: number[];
  bias: number;
  trainingSamples: number;
  evaluation: ModelEvaluationReport;
}

function vectorize(
  text: string,
  vocab: Map<string, number>,
  idf: number[],
): Map<number, number> {
  const tokens = tokenize(text);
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

function fitLogisticRegression(
  docs: readonly TrainingExample[],
): {
  vocab: Map<string, number>;
  tokensByIndex: string[];
  idf: number[];
  weights: number[];
  bias: number;
} {
  const docFreq = new Map<string, number>();
  const tokenizedDocs = docs.map((doc) => tokenize(doc.text));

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

function buildAndEvaluateModel(): TrainedModel {
  // Deterministic stratified 75% train / 25% held-out test split (no train/test leakage)
  const phishingDocs = CURATED_CORPUS.filter((d) => d.label === 1);
  const legitDocs = CURATED_CORPUS.filter((d) => d.label === 0);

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
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const accuracy = testDocs.length > 0 ? (tp + tn) / testDocs.length : 0;

  // Train final runtime inference pipeline on the full deduplicated curated corpus
  const fullModel = fitLogisticRegression(CURATED_CORPUS);

  return {
    ...fullModel,
    trainingSamples: CURATED_CORPUS.length,
    evaluation: {
      algorithm: "TF-IDF (1–2 n-grams) + L2 Logistic Regression",
      model_version: MODEL_VERSION,
      label_mapping: {
        "1": MESSAGE_LABEL_MAP[1],
        "0": MESSAGE_LABEL_MAP[0],
      },
      total_samples: CURATED_CORPUS.length,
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
      dataset_notes:
        "Evaluated on a stratified 75/25 held-out split of the 48-sample classroom educational corpus (24 phishing-like, 24 legitimate-like). Small academic corpora do not represent evolving real-world phishing campaigns; treat scores as educational advisory signals only.",
    },
  };
}

const MODEL: TrainedModel = buildAndEvaluateModel();

const URGENCY_RE =
  /\b(urgent|immediately|final warning|within \d+ hours?|expires today|right now|act now|before \d+ pm|deadline|last chance)\b/gi;
const CREDENTIAL_RE =
  /\b(password|passcode|pin|otp|verification code|seed phrase|ssn|social security|credit card|debit card|routing|cvv|2fa|backup codes|login credentials|re-authenticate)\b/gi;
const ACCOUNT_THREAT_RE =
  /\b(suspended|locked|terminated|frozen|compromise|unauthorized|declined|permanent closure|revoked|held at customs|unpaid)\b/gi;
const FINANCIAL_LURE_RE =
  /\b(wire transfer|gift cards?|refund|won a|prize|voucher|customs fee|redelivery charge|zelle|crypto wallet)\b/gi;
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

function extractEmbeddedUrls(text: string): EmbeddedUrlFinding[] {
  const rawUrls = [
    ...(text.match(URL_IN_TEXT_RE) ?? []),
    ...(text.match(BARE_SHORTENER_RE) ?? []),
  ];
  const uniqueUrls = [...new Set(rawUrls.map((u) => u.replace(/[.,;!?)]+$/, "")))];

  return uniqueUrls.slice(0, 5).map((url) => {
    const res = analyzeUrl(url);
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
    algorithm: MODEL.evaluation.algorithm,
    model_version: MODEL_VERSION,
    vocabulary_size: MODEL.tokensByIndex.length,
    training_samples: MODEL.trainingSamples,
  };
}

export function getModelEvaluationReport(): ModelEvaluationReport {
  return MODEL.evaluation;
}

export function analyzeMessage(rawText: unknown): MessageAnalysisResult {
  const validation = validateTextInput(rawText, MAX_MESSAGE_LENGTH, "Message");
  const modelMeta = getMessageModelMetadata();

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
  const vec = vectorize(text, MODEL.vocab, MODEL.idf);

  let z = MODEL.bias;
  const contributions: TokenContribution[] = [];

  for (const [idx, tfidfVal] of vec.entries()) {
    const weight = MODEL.weights[idx];
    const contribution = tfidfVal * weight;
    z += contribution;
    if (Math.abs(contribution) > 0.001) {
      contributions.push({
        token: MODEL.tokensByIndex[idx],
        tfidf: Number(tfidfVal.toFixed(4)),
        weight: Number(weight.toFixed(4)),
        contribution: Number(contribution.toFixed(4)),
        direction: contribution >= 0 ? "phishing" : "legitimate",
      });
    }
  }

  contributions.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  const topFeatures = contributions.slice(0, 8);

  // Per PRD FR-05: Keep ML model confidence strictly separate from URL heuristic scores
  const mlProb = sigmoid(z);
  const phishingPct = Math.round(mlProb * 100);
  const predictedClass: 0 | 1 = mlProb >= 0.5 ? 1 : 0;
  const predictedClassName = MESSAGE_LABEL_MAP[predictedClass];

  const linguisticCues = extractLinguisticCues(text);
  const embeddedUrls = extractEmbeddedUrls(text);

  let riskBand: "Low" | "Medium" | "High";
  if (phishingPct >= 60) {
    riskBand = "High";
  } else if (phishingPct >= 35) {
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
      `Inspect the ${embeddedUrls.length} embedded link(s) separately in the URL Scanner; read the registered domain right-to-left before visiting.`,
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
      "Model Confidence Notice: This percentage reflects TF-IDF + Logistic Regression confidence on a small educational corpus (0 = legitimate-like, 1 = phishing-like), NOT ground-truth risk. It cannot inspect email headers (SPF/DKIM/DMARC). Embedded URL scores are evaluated separately.",
    top_features: topFeatures,
    linguistic_cues: linguisticCues,
    embedded_urls: embeddedUrls,
    recommendations,
    model_meta: modelMeta,
  };
}
