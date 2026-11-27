import React, { useEffect, useState } from "react";
import { APP_FULL_TITLE, APP_MISSION, APP_VERSION, MODEL_VERSION } from "../shared/config.ts";
import type { ModelEvaluationReport } from "../shared/types.ts";
import { CopyButton } from "../components/CopyButton.tsx";
import { FaqAccordion } from "../components/FaqAccordion.tsx";
import { PageHeader } from "../components/PageHeader.tsx";

function formatMissionSentence(rawMission: string): string {
  const parts = rawMission
    .split(".")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  if (parts.length === 0) return rawMission;
  const joined = parts.join(", ");
  return joined[0].toUpperCase() + joined.slice(1);
}

export function AboutProjectPage() {
  const [evaluation, setEvaluation] = useState<ModelEvaluationReport | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/model-evaluation")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setEvaluation(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const missionSentence = formatMissionSentence(APP_MISSION);
  const treeText = [
    "SENTINEL_1.0/",
    "├── server.ts                      Express server entry point (port 3000)",
    "├── src/App.tsx                    Main React workbench shell + routing",
    "├── src/components/                Modular views, FAQ accordion & accessible modal",
    "├── src/shared/config.ts           Centralized limits, bands, and heuristic weights",
    "├── src/shared/siteConfig.ts       SEO metadata, FAQ data, and site search index",
    "├── src/server/urlAnalyzer.ts      Static URL parser & 13-rule heuristic scorer",
    "├── src/server/messageDetector.ts  TF-IDF + Logistic Regression pipeline",
    "├── src/server/helpers.ts          Validation, SHA-256 hashing, and UTC formatting",
    "├── src/server/store.ts            SQLite persistence (parameterized SQL) & CSV export",
    "├── data/messages.csv              Curated 100-sample balanced educational dataset",
    "├── models/phishing_model.json     Serialized TF-IDF + Logistic Regression artifact",
    "├── database/sentinel.db           Local SQLite metadata & settings database",
    "└── tests/sentinel.test.ts         Automated unit & acceptance test suite",
  ].join("\n");

  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="About SENTINEL AI"
        title="About SENTINEL AI"
        subtitle="Problem statement, architecture, technology stack, model limitations, and frequently asked questions"
      />

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <h2 className="sentinel-panel-title">{APP_FULL_TITLE}</h2>
          <span className="sentinel-mono-inline">
            v{APP_VERSION} · {MODEL_VERSION}
          </span>
        </div>
        <p className="sentinel-lesson-body">
          <strong>Mission:</strong> {missionSentence}
        </p>
        <p className="sentinel-lesson-body">
          <strong>Problem Statement:</strong> People regularly receive links and messages that
          attempt to trick them into sharing credentials, visiting deceptive websites, or taking
          unsafe actions. Simple safe/unsafe labels fail to teach users why an item was flagged.
          SENTINEL AI bridges this educational gap by combining static URL structural checks,
          explainable TF-IDF + Logistic Regression message classification, privacy-preserving
          history, and cybersecurity literacy lessons.
        </p>
      </section>

      <section className="sentinel-split-2-1">
        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Workspace structure &amp; data flow</h2>
            <CopyButton
              text={treeText}
              label="Copy Tree"
              ariaLabel="Copy workspace directory structure"
            />
          </div>
          <pre className="sentinel-mono-block">{treeText}</pre>
          <p className="sentinel-muted-note">
            Data flow: Input validation checks bounds → URL inputs route to the static URL analyzer
            while text routes separately to TF-IDF + Logistic Regression → Plain-language explanations
            and safety recommendations render → Privacy-hashed metadata (no plaintext) saves to the
            local ledger.
          </p>
        </div>

        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Technology stack</h2>
          </div>
          <div className="sentinel-table-scroll">
            <table className="sentinel-ledger">
              <thead>
                <tr>
                  <th>Layer</th>
                  <th className="num">Implementation</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>User interface</td>
                  <td className="num">React 19 + Vite</td>
                </tr>
                <tr>
                  <td>Backend API</td>
                  <td className="num">Express + TypeScript</td>
                </tr>
                <tr>
                  <td>URL parsing</td>
                  <td className="num">WHATWG URL + net.isIP</td>
                </tr>
                <tr>
                  <td>Text ML pipeline</td>
                  <td className="num">TF-IDF + Logistic Regression</td>
                </tr>
                <tr>
                  <td>Privacy &amp; persistence</td>
                  <td className="num">SHA-256 + SQLite (parameterized SQL)</td>
                </tr>
                <tr>
                  <td>Automated testing</td>
                  <td className="num">node --test runner</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="sentinel-split-2-1">
        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Model limitations &amp; held-out evaluation</h2>
            <span className="sentinel-panel-meta">
              {evaluation
                ? `${evaluation.total_samples} curated samples · F1 ${evaluation.f1_score.toFixed(3)}`
                : MODEL_VERSION}
            </span>
          </div>
          <p className="sentinel-lesson-body">
            Automated heuristic scores and TF-IDF + Logistic Regression predictions are advisory
            educational signals only—they never guarantee that a URL or message is safe or
            malicious. Real-world phishing techniques evolve continuously and a small classroom
            dataset cannot represent all attack campaigns.
          </p>
          {evaluation && (
            <p className="sentinel-muted-note">{evaluation.dataset_notes}</p>
          )}
        </div>

        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Defensive scope &amp; references</h2>
          </div>
          <p className="sentinel-lesson-body">
            The static URL analyzer never opens, fetches, resolves DNS, or executes submitted URLs.
            URL heuristic scores and ML model confidence are kept strictly separate.
          </p>
          <p className="sentinel-lesson-body">
            Built as an educational cybersecurity &amp; introductory ML project (SENTINEL AI v
            {APP_VERSION}) aligned with defensive awareness best practices.
          </p>
        </div>
      </section>

      <section className="sentinel-panel" id="faq-section">
        <div className="sentinel-panel-header">
          <h2 className="sentinel-panel-title">Frequently asked questions</h2>
          <span className="sentinel-panel-meta">Expandable FAQPage schema</span>
        </div>
        <FaqAccordion />
      </section>
    </div>
  );
}
