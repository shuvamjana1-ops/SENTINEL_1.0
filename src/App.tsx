import React, { useState } from "react";
import { APP_NAME, APP_VERSION } from "./shared/config.ts";
import { AboutProjectPage } from "./components/AboutProjectPage.tsx";
import { CyberAcademyPage } from "./components/CyberAcademyPage.tsx";
import { MessageDetectorPage } from "./components/MessageDetectorPage.tsx";
import { OverviewPage } from "./components/OverviewPage.tsx";
import { NAV_ITEMS, type PageName } from "./components/PageHeader.tsx";
import { ScanHistoryPage } from "./components/ScanHistoryPage.tsx";
import { ThreatAnalyticsPage } from "./components/ThreatAnalyticsPage.tsx";
import { UrlScannerPage } from "./components/UrlScannerPage.tsx";

function BrandShieldIcon() {
  return (
    <svg
      className="sentinel-brand-mark"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21s7-3.5 7-9.5V5.5L12 3 5 5.5v6c0 6 7 9.5 7 9.5z" />
      <path d="M12 7.5v7" />
      <circle cx="12" cy="11.5" r="1.25" fill="currentColor" />
    </svg>
  );
}

function NavIcon({ page }: { page: PageName }) {
  switch (page) {
    case "Overview":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "URL Scanner":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M9 17H7A5 5 0 0 1 7 7h2" />
          <path d="M15 7h2a5 5 0 1 1 0 10h-2" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "AI Message Detector":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <line x1="10" y1="9" x2="8" y2="9" />
        </svg>
      );
    case "Threat Analytics":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case "Cyber Academy":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case "Scan History":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15 14" />
        </svg>
      );
    case "About Project":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
  }
}

export default function App() {
  const [selectedPage, setSelectedPage] = useState<PageName>("Overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateTo = (page: PageName) => {
    setSelectedPage(page);
    setMobileMenuOpen(false);
  };

  const renderPage = () => {
    switch (selectedPage) {
      case "Overview":
        return <OverviewPage onNavigate={navigateTo} />;
      case "URL Scanner":
        return <UrlScannerPage />;
      case "AI Message Detector":
        return <MessageDetectorPage />;
      case "Threat Analytics":
        return <ThreatAnalyticsPage onNavigate={navigateTo} />;
      case "Cyber Academy":
        return <CyberAcademyPage />;
      case "Scan History":
        return <ScanHistoryPage onNavigate={navigateTo} />;
      case "About Project":
        return <AboutProjectPage />;
    }
  };

  return (
    <div className="sentinel-shell">
      <div className="sentinel-mobile-bar">
        <div className="sentinel-brand" style={{ marginBottom: 0, padding: 0 }}>
          <BrandShieldIcon />
          <span className="sentinel-brand-name">{APP_NAME}</span>
        </div>
        <button
          type="button"
          className="sentinel-mobile-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? "Close" : "Menu"}
        </button>
      </div>

      <aside
        className={`sentinel-sidebar ${mobileMenuOpen ? "" : "sentinel-sidebar--collapsed"}`}
        aria-label="Workspace navigation"
      >
        <div className="sentinel-brand">
          <BrandShieldIcon />
          <span className="sentinel-brand-name">{APP_NAME}</span>
        </div>
        <div className="sentinel-brand-meta">v{APP_VERSION} · Local workbench</div>
        <div className="sentinel-nav-heading">Navigation</div>
        <nav className="sentinel-nav-group" role="radiogroup" aria-label="Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = selectedPage === item.label;
            return (
              <button
                key={item.label}
                type="button"
                role="radio"
                aria-checked={isActive}
                className={`sentinel-nav-option ${isActive ? "sentinel-nav-option--active" : ""}`}
                onClick={() => navigateTo(item.label)}
              >
                <span className="sentinel-nav-icon">
                  <NavIcon page={item.label} />
                </span>
                <span className="sentinel-nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sentinel-advisory">
          <div className="sentinel-advisory-title">Advisory notice</div>
          <p className="sentinel-advisory-body">
            Automated indicators highlight structural patterns and do not guarantee safety or
            maliciousness
          </p>
        </div>
      </aside>

      <main className="sentinel-main">
        <div className="sentinel-main-container">{renderPage()}</div>
      </main>
    </div>
  );
}
