import React from "react";
import { DATABASE_PATH } from "../shared/config.ts";
import type { CookieConsentState } from "../utils/siteUtils.ts";
import { PageHeader, type PageName } from "../components/PageHeader.tsx";

export function PrivacyPolicyPage({
  consentState,
  onChangeConsent,
  onNavigate,
}: {
  consentState: CookieConsentState;
  onChangeConsent: (choice: "accepted" | "declined") => void;
  onNavigate: (page: PageName) => void;
}) {
  return (
    <div className="sentinel-main-view">
      <PageHeader
        page="Privacy Policy"
        title="Privacy Policy & Cookie Controls"
        subtitle="Hash-only local SQLite scan records, zero third-party URL fetching, and explicit opt-in analytics controls"
        actions={
          <button
            type="button"
            className="sentinel-btn sentinel-btn--secondary"
            onClick={() => onNavigate("Overview")}
          >
            Back to Overview
          </button>
        }
      />

      <section className="sentinel-split-2-1">
        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Hash-only evaluation logging</h2>
            <span className="sentinel-state sentinel-state--positive">
              Zero plaintext storage
            </span>
          </div>
          <p className="sentinel-lesson-body">
            When you inspect a URL or message in SENTINEL AI, the input is converted into a one-way
            UTF-8 SHA-256 cryptographic digest before writing scan counts, score bands, and rule
            identifiers to the local SQLite database (<span className="sentinel-code">{DATABASE_PATH}</span>).
            Raw URLs and message contents are never persisted to disk.
          </p>
          <p className="sentinel-lesson-body">
            Static URL inspection runs completely offline inside local syntax parsers—submitted
            links are never visited, resolved via DNS, or rendered in a headless browser.
          </p>
          <div className="sentinel-btn-row">
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => onNavigate("Scan History")}
            >
              Inspect or Clear Scan History
            </button>
          </div>
        </div>

        <div className="sentinel-panel">
          <div className="sentinel-panel-header">
            <h2 className="sentinel-panel-title">Cookie &amp; analytics preferences</h2>
            <span className="sentinel-panel-meta">
              Status:{" "}
              {consentState === "accepted"
                ? "Optional analytics allowed"
                : consentState === "declined"
                  ? "Essential storage only"
                  : "Not yet selected"}
            </span>
          </div>
          <p className="sentinel-lesson-body">
            SENTINEL AI uses browser <span className="sentinel-code">localStorage</span> solely to
            remember your dark/light theme preference and your cookie choice. Optional analytics
            scripts remain blocked unless you explicitly accept them.
          </p>
          <div className="sentinel-btn-row">
            <button
              type="button"
              className="sentinel-btn sentinel-btn--primary"
              onClick={() => onChangeConsent("accepted")}
              aria-pressed={consentState === "accepted"}
            >
              Accept Optional Analytics
            </button>
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => onChangeConsent("declined")}
              aria-pressed={consentState === "declined"}
            >
              Use Essential Only
            </button>
          </div>
        </div>
      </section>

      <section className="sentinel-panel">
        <div className="sentinel-panel-header">
          <h2 className="sentinel-panel-title">Local data ownership &amp; deletion</h2>
          <span className="sentinel-panel-meta">Last updated: December 5, 2026</span>
        </div>
        <p className="sentinel-lesson-body">
          All scan metadata resides locally inside your SQLite workbench database and can be
          exported as CSV or permanently deleted at any time from{" "}
          <a
            href="/history"
            className="sentinel-inline-link"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("Scan History");
            }}
          >
            Scan History
          </a>
          .
        </p>
      </section>
    </div>
  );
}
