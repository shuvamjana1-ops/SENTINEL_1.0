import React, { useState } from "react";
import { URL_HEURISTIC_WEIGHTS } from "../shared/config.ts";
import { PageHeader } from "../components/PageHeader.tsx";

interface AcademyLesson {
  id: string;
  number: string;
  title: string;
  badge: string;
  explanation: string;
  example: string;
  warningSigns: string[];
  preventionTips: string[];
}

interface QuizScenario {
  id: string;
  prompt: string;
  artifact: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const w = URL_HEURISTIC_WEIGHTS;

const LESSONS: AcademyLesson[] = [
  {
    id: "phishing-awareness",
    number: "01",
    title: "Phishing awareness & @ authority spoofing",
    badge: `Weight ${w.userinfo_at_symbol}`,
    explanation:
      "Phishing messages impersonate trusted banks, schools, or cloud providers to steal logins or payment details. Deceptive links sometimes abuse the '@' userinfo syntax before the real hostname.",
    example:
      "Example: https://trusted.example@other-host.test/login — browsers connect to 'other-host.test', not 'trusted.example'.",
    warningSigns: [
      "Mismatched sender address or '@' inside the URL authority",
      "Generic greetings paired with alarming account-closure threats",
    ],
    preventionTips: [
      "Always read the registered domain right-to-left before the first '/'",
      "Open banking or campus accounts via saved bookmarks instead of email links",
    ],
  },
  {
    id: "social-engineering",
    number: "02",
    title: "Social engineering & urgency coercion",
    badge: "Behavioral cues",
    explanation:
      "Social engineering targets human emotion—fear, curiosity, or helpfulness—rather than software bugs. Attackers impersonate executives, IT helpdesks, or couriers to rush your judgment.",
    example:
      "Example: 'Hi, I am stuck in a meeting and need 5 gift cards urgently. Keep this confidential and reply with codes.'",
    warningSigns: [
      "Artificial deadlines ('within 2 hours', 'expires tonight')",
      "Requests for secrecy, gift cards, wire transfers, or bypassing normal approval",
    ],
    preventionTips: [
      "Pause and verify unexpected requests using a known phone number or internal chat",
      "Treat confidentiality demands combined with financial asks as major red flags",
    ],
  },
  {
    id: "suspicious-links",
    number: "03",
    title: "Suspicious links, punycode & shorteners",
    badge: `Punycode ${w.punycode_domain} · IP ${w.ip_literal_host}`,
    explanation:
      "Attackers disguise destinations using raw IP addresses, internationalized punycode ('xn--') homoglyphs, deeply nested brand subdomains, or link shorteners.",
    example:
      "Example: https://xn--pple-43d.com/signin or http://192.0.2.10/login or https://bit.ly/demo-link",
    warningSigns: [
      "Raw IP literals, 'xn--' labels, or multiple hyphens mimicking brand names",
      "Shortened URLs hiding the final domain in unsolicited SMS messages",
    ],
    preventionTips: [
      "Inspect links statically in SENTINEL AI before deciding whether to trust them",
      "Remember that HTTPS encryption does NOT prove the website owner is legitimate",
    ],
  },
  {
    id: "safe-browsing",
    number: "04",
    title: "Safe browsing practices",
    badge: `HTTP ${w.insecure_http}`,
    explanation:
      "Safe browsing combines skeptical link inspection with browser hygiene so unencrypted traffic, malicious downloads, and lookalike login forms cannot easily compromise your session.",
    example:
      "Example: A link starting with http:// (unencrypted) asks you to submit student portal credentials over public campus Wi-Fi.",
    warningSigns: [
      "Unencrypted http:// login forms or non-standard ports like :8443 / :8080",
      "Unexpected file downloads (.zip, .exe, .html) masquerading as invoices",
    ],
    preventionTips: [
      "Keep your browser and OS patched and avoid entering credentials over plain HTTP",
      "Never disable browser security warnings on unfamiliar portals",
    ],
  },
  {
    id: "password-security",
    number: "05",
    title: "Password & credential security",
    badge: "Credential hygiene",
    explanation:
      "Reusing passwords lets attackers take over multiple accounts after a single breach through credential stuffing. Long, unique passphrases dramatically reduce account takeover risk.",
    example:
      "Example: Reusing the same 8-character password across social media, shopping sites, and your primary email inbox.",
    warningSigns: [
      "Unsolicited prompts asking you to 'confirm your current password' via a form",
      "Using shared, predictable, or short passwords across multiple services",
    ],
    preventionTips: [
      "Use a unique 12+ character passphrase for every account stored in a password manager",
      "Never type your primary password into a site reached from an unexpected message",
    ],
  },
  {
    id: "mfa-and-reporting",
    number: "06",
    title: "Two-factor authentication & reporting",
    badge: "Defense-in-depth",
    explanation:
      "Multi-factor authentication (MFA) stops most credential-theft attacks, while prompt reporting helps IT security block malicious senders for everyone else.",
    example:
      "Example: Receiving a push alert or SMS asking 'Reply with your 6-digit OTP to cancel this transfer'.",
    warningSigns: [
      "Unexpected MFA approval prompts when you are not trying to sign in",
      "Anyone asking you to read aloud or forward a one-time verification code",
    ],
    preventionTips: [
      "Prefer authenticator apps or FIDO2 hardware keys over SMS codes where available",
      "Deny unexpected MFA prompts, change your password, and report suspicious messages to IT",
    ],
  },
];

const QUIZ_SCENARIOS: QuizScenario[] = [
  {
    id: "at-authority",
    prompt: "Educational Example: Which host will a browser actually connect to when opening this link?",
    artifact: "https://account.google.com@login-verify-portal.tk/signin",
    options: [
      "account.google.com",
      "login-verify-portal.tk",
      "Both hosts sequentially",
    ],
    correctIndex: 1,
    explanation:
      "Text before '@' in a URL authority is treated as userinfo. Browsers connect to the host after '@', which is login-verify-portal.tk.",
  },
  {
    id: "subdomain-spoof",
    prompt: "Educational Example: Who controls the registered domain for this link?",
    artifact: "https://secure.paypal.com.account-check.xyz/update",
    options: [
      "paypal.com",
      "account-check.xyz",
      "secure.paypal.com",
    ],
    correctIndex: 1,
    explanation:
      "Always read the domain right-to-left before the first '/'. Here 'secure.paypal.com' is just a subdomain of 'account-check.xyz'.",
  },
  {
    id: "https-myth",
    prompt: "Educational Example: A link uses https:// and triggers zero heuristic flags. What does that guarantee?",
    artifact: "https://clean-lookalike-portal.example/login",
    options: [
      "The site is operated by the trusted brand",
      "Traffic is encrypted in transit, but the site can still be malicious",
      "Passwords entered on the page are verified safe",
    ],
    correctIndex: 1,
    explanation:
      "HTTPS only encrypts traffic between your browser and the server—phishing operators routinely obtain free TLS certificates.",
  },
  {
    id: "social-eng-giftcard",
    prompt: "Educational Example: You get a message claiming to be a manager asking for urgent gift cards and secrecy. Best response?",
    artifact: "Email (Example): 'In a client meeting—buy 5 gift cards right now, keep confidential.'",
    options: [
      "Buy the gift cards quickly to help out",
      "Verify through a trusted phone call or known official channel before taking any action",
      "Reply directly to the email asking if they need more",
    ],
    correctIndex: 1,
    explanation:
      "Artificial urgency paired with secrecy and gift card requests is a classic social-engineering pretext. Always verify out-of-band.",
  },
  {
    id: "password-hygiene",
    prompt: "Which password practice gives the strongest protection if one website suffers a data breach?",
    artifact: "Account security practice (Example)",
    options: [
      "Changing one character at the end of the same favorite password",
      "Using a unique 12+ character passphrase per site managed in a password manager",
      "Saving one shared password in a plain text file",
    ],
    correctIndex: 1,
    explanation:
      "Unique long passphrases prevent attackers from reusing leaked credentials across your email, banking, and campus accounts.",
  },
  {
    id: "mfa-prompt",
    prompt: "You receive an unexpected push notification asking to approve a login you did not initiate. What should you do?",
    artifact: "Push alert (Example): Approve sign-in from unknown device? [Approve] [Deny]",
    options: [
      "Approve once so notifications stop",
      "Deny the request, change your password immediately, and report it to IT/security",
      "Ignore it without updating your password",
    ],
    correctIndex: 1,
    explanation:
      "Unexpected MFA prompts mean someone may already have your password. Always deny the prompt, rotate your password, and report the attempt.",
  },
];

function evaluatePassphrase(pwd: string): {
  label: string;
  band: "low" | "medium" | "high";
  score: number;
  tips: string[];
} {
  if (!pwd) {
    return {
      label: "Enter a sample passphrase to inspect locally",
      band: "high",
      score: 0,
      tips: ["Type a test passphrase (never your real bank/email password) to check length and variety."],
    };
  }
  const hasLower = /[a-z]/.test(pwd);
  const hasUpper = /[A-Z]/.test(pwd);
  const hasDigit = /\d/.test(pwd);
  const hasSymbol = /[^A-Za-z0-9]/.test(pwd);
  const variety = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  let score = Math.min(60, pwd.length * 4) + variety * 10;
  if (pwd.length < 8) score = Math.min(score, 30);
  score = Math.min(100, score);

  const tips: string[] = [];
  if (pwd.length < 12) tips.push("Use 12+ characters (a multi-word passphrase is easier to remember).");
  if (!hasUpper || !hasLower) tips.push("Mix uppercase and lowercase characters.");
  if (!hasDigit) tips.push("Add at least one number.");
  if (!hasSymbol) tips.push("Include punctuation or symbols to expand keyspace.");
  if (tips.length === 0) {
    tips.push("Strong length and character variety. Still keep every account password unique.");
  }

  if (score >= 75) return { label: "Strong passphrase structure", band: "low", score, tips };
  if (score >= 45) return { label: "Moderate passphrase — lengthen for resilience", band: "medium", score, tips };
  return { label: "Weak passphrase — vulnerable to guessing", band: "high", score, tips };
}

export function CyberAcademyPage() {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [samplePassphrase, setSamplePassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_SCENARIOS.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length;
  const pwdEval = evaluatePassphrase(samplePassphrase);

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Cyber Awareness Academy"
        title="Cyber Awareness Academy"
        subtitle="Structured defensive lessons covering phishing, social engineering, suspicious links, safe browsing, passwords, MFA, and reporting"
      />

      <section className="sentinel-lesson-grid">
        {LESSONS.map((lesson) => (
          <article className="sentinel-lesson-card" key={lesson.id}>
            <div className="sentinel-lesson-head">
              <h2 className="sentinel-lesson-title">
                {lesson.number} · {lesson.title}
              </h2>
              <span className="sentinel-mono-inline">{lesson.badge}</span>
            </div>
            <p className="sentinel-lesson-body">{lesson.explanation}</p>
            <div className="sentinel-mono-block sentinel-quiz-artifact">{lesson.example}</div>
            <div className="sentinel-lesson-meta-list">
              <div>
                <div className="sentinel-field-label">Warning signs</div>
                <ul className="sentinel-rec-list">
                  {lesson.warningSigns.map((sign) => (
                    <li key={sign}>{sign}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="sentinel-field-label">Prevention tips</div>
                <ul className="sentinel-rec-list">
                  {lesson.preventionTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <div>
            <h2 className="sentinel-panel-title">Local passphrase strength lab</h2>
            <span className="sentinel-panel-meta">100% browser-local · Never transmitted or saved</span>
          </div>
          <span className="sentinel-mono-inline">{samplePassphrase.length} chars</span>
        </div>

        <div className="sentinel-form">
          <label className="sentinel-field">
            <span className="sentinel-field-label">
              Test a made-up passphrase (do not enter real account passwords)
            </span>
            <div className="sentinel-input-with-toggle">
              <input
                type={showPassphrase ? "text" : "password"}
                className="sentinel-input sentinel-input--mono"
                autoComplete="off"
                placeholder="e.g., Cedar-Forest-Lantern-94!"
                value={samplePassphrase}
                onChange={(e) => setSamplePassphrase(e.target.value)}
              />
              <button
                type="button"
                className="sentinel-btn sentinel-btn--secondary"
                aria-pressed={showPassphrase}
                aria-label={showPassphrase ? "Hide sample passphrase" : "Show sample passphrase"}
                onClick={() => setShowPassphrase((prev) => !prev)}
              >
                {showPassphrase ? "Hide" : "Show"}
              </button>
              {samplePassphrase && (
                <button
                  type="button"
                  className="sentinel-btn sentinel-btn--secondary"
                  onClick={() => setSamplePassphrase("")}
                >
                  Clear
                </button>
              )}
            </div>
          </label>
        </div>

        <div className="sentinel-score-meter" aria-hidden="true">
          <div
            className={`sentinel-score-fill sentinel-score-fill--${pwdEval.band}`}
            style={{ width: `${Math.max(samplePassphrase ? 8 : 0, pwdEval.score)}%` }}
          />
        </div>
        <p className="sentinel-lesson-body">
          <strong>{pwdEval.label}</strong>
        </p>
        <ul className="sentinel-rec-list">
          {pwdEval.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <div>
            <h2 className="sentinel-panel-title">Interactive self-check quiz</h2>
            <span className="sentinel-panel-meta">
              {answeredCount} / {QUIZ_SCENARIOS.length} answered · {correctCount} correct
            </span>
          </div>
          {answeredCount > 0 && (
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => setAnswers({})}
            >
              Reset Check
            </button>
          )}
        </div>

        <div className="sentinel-quiz-list">
          {QUIZ_SCENARIOS.map((q, qIdx) => {
            const selected = answers[q.id];
            const isAnswered = selected !== undefined;
            const isCorrect = selected === q.correctIndex;
            return (
              <div className="sentinel-quiz-item" key={q.id}>
                <div className="sentinel-quiz-q">
                  <span className="sentinel-mono-inline">0{qIdx + 1}</span> {q.prompt}
                </div>
                <div className="sentinel-mono-block sentinel-quiz-artifact">{q.artifact}</div>
                <div className="sentinel-quiz-options">
                  {q.options.map((opt, optIdx) => {
                    const chosen = selected === optIdx;
                    let stateCls = "";
                    if (isAnswered) {
                      if (optIdx === q.correctIndex) stateCls = "sentinel-quiz-opt--correct";
                      else if (chosen) stateCls = "sentinel-quiz-opt--wrong";
                    }
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        className={`sentinel-quiz-opt ${stateCls}`}
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: optIdx,
                          }))
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {isAnswered && (
                  <p className="sentinel-quiz-feedback">
                    <span
                      className={
                        isCorrect
                          ? "sentinel-state sentinel-state--positive"
                          : "sentinel-state sentinel-state--negative"
                      }
                    >
                      {isCorrect ? "Correct" : "Review"}
                    </span>{" "}
                    — {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
