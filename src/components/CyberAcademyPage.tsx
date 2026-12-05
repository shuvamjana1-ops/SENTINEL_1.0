import React, { useState } from "react";
import { URL_HEURISTIC_WEIGHTS } from "../shared/config.ts";
import { PageHeader } from "./PageHeader.tsx";

interface QuizScenario {
  id: string;
  prompt: string;
  artifact: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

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

export function CyberAcademyPage() {
  const w = URL_HEURISTIC_WEIGHTS;
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_SCENARIOS.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length;

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Cyber Academy"
        title="Cyber Academy"
        subtitle="Defensive awareness lessons covering phishing warning signs, safe link handling, password hygiene, MFA, and reporting"
      />

      <section className="sentinel-lesson-grid">
        <article className="sentinel-lesson-card">
          <div className="sentinel-lesson-head">
            <h2 className="sentinel-lesson-title">01 · Common phishing signs &amp; @ spoofing</h2>
            <span className="sentinel-mono-inline">Weight {w.userinfo_at_symbol}</span>
          </div>
          <p className="sentinel-lesson-body">
            Watch for artificial urgency, unexpected attachments, and deceptive URLs. For example,
            in <span className="sentinel-code">https://trusted.example@other-host.test</span>{" "}
            (Example), browsers treat the text before <span className="sentinel-code">@</span> as
            userinfo and connect to <span className="sentinel-code">other-host.test</span>.
          </p>
          <p className="sentinel-lesson-body">
            Rule <span className="sentinel-code">userinfo_at_symbol</span> flags{" "}
            <span className="sentinel-code">@</span> inside the URL authority section before any
            link is opened.
          </p>
        </article>

        <article className="sentinel-lesson-card">
          <div className="sentinel-lesson-head">
            <h2 className="sentinel-lesson-title">02 · Punycode &amp; homograph lookalikes</h2>
            <span className="sentinel-mono-inline">Weight {w.punycode_domain}</span>
          </div>
          <p className="sentinel-lesson-body">
            Internationalized domains encode non-ASCII characters using{" "}
            <span className="sentinel-code">xn--</span> punycode prefixes (Example:{" "}
            <span className="sentinel-code">xn--pple-43d.com</span>). While valid for regional
            languages, attackers also use lookalike glyphs to mimic well-known brands.
          </p>
          <p className="sentinel-lesson-body">
            Rule <span className="sentinel-code">punycode_domain</span> surfaces{" "}
            <span className="sentinel-code">xn--</span> labels so you inspect the real host text.
          </p>
        </article>

        <article className="sentinel-lesson-card">
          <div className="sentinel-lesson-head">
            <h2 className="sentinel-lesson-title">03 · Safe link-handling practices</h2>
            <span className="sentinel-mono-inline">
              IP {w.ip_literal_host} · Shortener {w.url_shortener}
            </span>
          </div>
          <p className="sentinel-lesson-body">
            Never click unfamiliar shortened links (Example:{" "}
            <span className="sentinel-code">bit.ly/demo-link</span>) or raw IP hosts (Example:{" "}
            <span className="sentinel-code">http://192.0.2.10/login</span>) from an email or SMS.
          </p>
          <p className="sentinel-lesson-body">
            Read the registered domain right-to-left before the first slash and open sensitive
            accounts only through saved bookmarks or official apps.
          </p>
        </article>

        <article className="sentinel-lesson-card">
          <div className="sentinel-lesson-head">
            <h2 className="sentinel-lesson-title">04 · Password &amp; account safety</h2>
            <span className="sentinel-mono-inline">Credential hygiene</span>
          </div>
          <p className="sentinel-lesson-body">
            Use a unique passphrase of 12+ characters for every account, backed by a reputable
            password manager so a breach on one site never exposes your email or banking login.
          </p>
          <p className="sentinel-lesson-body">
            Never share passwords, PINs, or recovery phrases in response to an email, phone call, or
            text message.
          </p>
        </article>

        <article className="sentinel-lesson-card">
          <div className="sentinel-lesson-head">
            <h2 className="sentinel-lesson-title">05 · Multi-factor authentication (MFA)</h2>
            <span className="sentinel-mono-inline">Defense-in-depth</span>
          </div>
          <p className="sentinel-lesson-body">
            Enable phishing-resistant MFA (hardware security keys or authenticator apps) rather than
            SMS codes whenever available.
          </p>
          <p className="sentinel-lesson-body">
            Never approve unexpected MFA push prompts or read out one-time codes (Example:{" "}
            <span className="sentinel-code">&quot;Reply with your 6-digit OTP to cancel&quot;</span>
            ).
          </p>
        </article>

        <article className="sentinel-lesson-card">
          <div className="sentinel-lesson-head">
            <h2 className="sentinel-lesson-title">06 · Reporting suspicious messages</h2>
            <span className="sentinel-mono-inline">Incident response</span>
          </div>
          <p className="sentinel-lesson-body">
            If you receive a suspected phishing email or SMS at school or work, do not reply, click
            links, or open attachments.
          </p>
          <p className="sentinel-lesson-body">
            Forward or report the message to your campus IT helpdesk or security team, and use the
            &quot;Report Phishing&quot; button in your email client so filters protect others.
          </p>
        </article>
      </section>

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <div>
            <h2 className="sentinel-panel-title">Interactive self-check: spot the structural clue</h2>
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
