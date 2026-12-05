import React, { useCallback, useEffect, useRef, useState } from "react";
import { APP_NAME, APP_VERSION } from "./shared/config.ts";
import {
  getPageMetaByPage,
  resolvePageFromPath,
  SITE_CONTACT,
} from "./shared/siteConfig.ts";
import type { MessageAnalysisResult, UrlAnalysisResult } from "./shared/types.ts";
import {
  applyTheme,
  getCookieConsent,
  getInitialTheme,
  loadOptionalAnalytics,
  searchSiteIndex,
  setCookieConsent,
  syncDocumentMeta,
  type CookieConsentState,
  type ThemeMode,
} from "./utils/siteUtils.ts";
import { AboutProjectPage } from "./components/AboutProjectPage.tsx";
import { CyberAcademyPage } from "./components/CyberAcademyPage.tsx";
import { ExplainableAiPage } from "./components/ExplainableAiPage.tsx";
import { MessageDetectorPage } from "./components/MessageDetectorPage.tsx";
import { NotFoundPage } from "./components/NotFoundPage.tsx";
import { OverviewPage } from "./components/OverviewPage.tsx";
import { NAV_ITEMS, type PageName } from "./components/PageHeader.tsx";
import { PrivacyPolicyPage } from "./components/PrivacyPolicyPage.tsx";
import { ScanHistoryPage } from "./components/ScanHistoryPage.tsx";
import { SettingsPage } from "./components/SettingsPage.tsx";
import { ThreatAnalyticsPage } from "./components/ThreatAnalyticsPage.tsx";
import { UrlScannerPage } from "./components/UrlScannerPage.tsx";
import { InteractiveLoadingPage } from "./components/InteractiveLoadingPage.tsx";

function BrandShieldIcon() {
  return (
    <svg
      className="sentinel-brand-mark"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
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
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "URL Threat Analyzer":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M9 17H7A5 5 0 0 1 7 7h2" />
          <path d="M15 7h2a5 5 0 1 1 0 10h-2" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "AI Message Detector":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <line x1="10" y1="9" x2="8" y2="9" />
        </svg>
      );
    case "Explainable AI":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="11" y1="8" x2="11" y2="14" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      );
    case "Threat Analytics":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case "Scan History":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15 14" />
        </svg>
      );
    case "Cyber Awareness Academy":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case "About SENTINEL AI":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case "Settings":
    case "Privacy Policy":
    case "Not Found":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" width={16} height={16} aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.17.07.35.1.54.1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

export default function App() {
  const [selectedPage, setSelectedPage] = useState<PageName>(() =>
    resolvePageFromPath(window.location.pathname),
  );
  const [navHistory, setNavHistory] = useState<PageName[]>(() => [
    resolvePageFromPath(window.location.pathname),
  ]);
  const [requestedPath, setRequestedPath] = useState<string>(
    () => window.location.pathname,
  );
  const [showLoadingScreen, setShowLoadingScreen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [cookieConsent, setCookieConsentState] = useState<CookieConsentState>(
    () => getCookieConsent(),
  );
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const [latestUrlResult, setLatestUrlResult] =
    useState<UrlAnalysisResult | null>(null);
  const [latestMessageResult, setLatestMessageResult] =
    useState<MessageAnalysisResult | null>(null);

  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);
  const hamburgerBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  const pageMeta = getPageMetaByPage(selectedPage);
  const searchResults = searchSiteIndex(searchQuery);
  const currentYear = new Date().getFullYear();

  const navigateTo = useCallback(
    (page: PageName, options?: { hash?: string; pushHistory?: boolean }) => {
      const targetMeta = getPageMetaByPage(page);
      const nextUrl =
        targetMeta.path +
        (window.location.search || "") +
        (options?.hash ? `#${options.hash}` : "");
      if (window.location.pathname !== targetMeta.path) {
        window.history.pushState({ page }, "", nextUrl);
      }
      if (options?.pushHistory !== false) {
        setNavHistory((prev) =>
          prev[prev.length - 1] === page ? prev : [...prev, page],
        );
      }
      setSelectedPage(page);
      setRequestedPath(targetMeta.path);
      setMobileMenuOpen(false);
      setSearchOpen(false);
      setSearchQuery("");

      if (options?.hash) {
        window.setTimeout(() => {
          document
            .getElementById(options.hash as string)
            ?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    },
    [],
  );

  const canGoBack = navHistory.length > 1 || selectedPage !== "Overview";

  const handleGoBack = useCallback(() => {
    if (navHistory.length > 1) {
      const nextStack = navHistory.slice(0, -1);
      const targetPage = nextStack[nextStack.length - 1];
      setNavHistory(nextStack);
      navigateTo(targetPage, { pushHistory: false });
      return;
    }
    if (selectedPage !== "Overview") {
      setNavHistory(["Overview"]);
      navigateTo("Overview", { pushHistory: false });
    }
  }, [navHistory, navigateTo, selectedPage]);

  // Sync theme, document metadata, and consented analytics
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    syncDocumentMeta(pageMeta);
  }, [pageMeta]);

  useEffect(() => {
    loadOptionalAnalytics();
  }, []);

  // Browser back/forward routing
  useEffect(() => {
    const onPopState = () => {
      const resolved = resolvePageFromPath(window.location.pathname);
      setRequestedPath(window.location.pathname);
      setSelectedPage(resolved);
      setNavHistory((prev) =>
        prev[prev.length - 1] === resolved ? prev : [...prev, resolved],
      );
      setMobileMenuOpen(false);
      setSearchOpen(false);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Scroll progress bar, sticky header shadow, back-to-top visibility
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      setScrollProgress(pct);
      setIsScrolled(y > 8);
      setShowBackToTop(y > 320);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Mobile drawer Esc & Focus trap
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const drawer = mobileDrawerRef.current;
    const firstBtn = drawer?.querySelector<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    );
    firstBtn?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileMenuOpen(false);
        hamburgerBtnRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && drawer) {
        const focusables = drawer.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  // Close search dropdown on Escape or outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const handleConsentChoice = (choice: "accepted" | "declined") => {
    setCookieConsent(choice);
    setCookieConsentState(choice);
  };

  const handleScrollToTop = () => {
    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const renderPage = () => {
    switch (selectedPage) {
      case "Overview":
        return <OverviewPage onNavigate={navigateTo} />;
      case "URL Threat Analyzer":
        return (
          <UrlScannerPage
            onResult={(r) => setLatestUrlResult(r)}
            onNavigate={navigateTo}
          />
        );
      case "AI Message Detector":
        return (
          <MessageDetectorPage
            onResult={(r) => setLatestMessageResult(r)}
            onNavigate={navigateTo}
          />
        );
      case "Explainable AI":
        return (
          <ExplainableAiPage
            latestUrlResult={latestUrlResult}
            latestMessageResult={latestMessageResult}
            onNavigate={navigateTo}
          />
        );
      case "Threat Analytics":
        return <ThreatAnalyticsPage onNavigate={navigateTo} />;
      case "Scan History":
        return <ScanHistoryPage onNavigate={navigateTo} />;
      case "Cyber Awareness Academy":
        return <CyberAcademyPage />;
      case "About SENTINEL AI":
        return <AboutProjectPage />;
      case "Settings":
        return <SettingsPage />;
      case "Privacy Policy":
        return (
          <PrivacyPolicyPage
            consentState={cookieConsent}
            onChangeConsent={handleConsentChoice}
            onNavigate={navigateTo}
          />
        );
      case "Not Found":
        return (
          <NotFoundPage
            requestedPath={requestedPath}
            onNavigate={navigateTo}
          />
        );
    }
  };

  const backTargetLabel =
    navHistory.length > 1
      ? navHistory[navHistory.length - 2]
      : "Overview";

  return (
    <div className="sentinel-app-frame">
      {showLoadingScreen && (
        <InteractiveLoadingPage
          initialTargetPage={selectedPage}
          onComplete={(targetPage) => {
            setShowLoadingScreen(false);
            if (targetPage && targetPage !== selectedPage) {
              navigateTo(targetPage);
            }
          }}
        />
      )}

      {/* Skip to content link as first focusable element */}
      <a
        href="#main-content"
        className="sentinel-skip-link"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to content
      </a>

      {/* Top scroll progress bar */}
      <div className="sentinel-scroll-progress-track" aria-hidden="true">
        <div
          className="sentinel-scroll-progress-fill"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* Sticky top utility header with top-left Back button, clickable brand, site search, theme toggle, mobile hamburger */}
      <header
        className={`sentinel-topbar ${isScrolled ? "sentinel-topbar--scrolled" : ""}`}
      >
        <div className="sentinel-topbar-inner">
          <div className="sentinel-topbar-left">
            <button
              type="button"
              className="sentinel-back-btn"
              onClick={handleGoBack}
              disabled={!canGoBack}
              aria-label={
                canGoBack
                  ? `Go back to ${backTargetLabel}`
                  : "Back (currently at Overview)"
              }
              title={canGoBack ? `Back to ${backTargetLabel}` : "Overview"}
            >
              <svg
                className="sentinel-back-icon"
                width={16}
                height={16}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span className="sentinel-back-label">Back</span>
            </button>

            <a
              href="/"
              className="sentinel-brand-link"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("Overview");
              }}
              aria-label={`${APP_NAME} home`}
            >
              <BrandShieldIcon />
              <span className="sentinel-brand-text-wrap">
                <span className="sentinel-brand-name">{APP_NAME}</span>
                <span className="sentinel-brand-sub">v{APP_VERSION} · Workbench</span>
              </span>
            </a>
          </div>

          <div className="sentinel-topbar-search" ref={searchWrapperRef}>
            <label className="sentinel-sr-only" htmlFor="sentinel-site-search">
              Search SENTINEL AI
            </label>
            <input
              id="sentinel-site-search"
              type="search"
              className="sentinel-input sentinel-topbar-search-input"
              placeholder="Search tools, FAQ, lessons..."
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              aria-expanded={searchOpen && searchQuery.trim().length > 0}
              aria-controls="sentinel-site-search-results"
            />
            {searchOpen && searchQuery.trim().length > 0 && (
              <div
                id="sentinel-site-search-results"
                className="sentinel-search-popover"
                role="region"
                aria-label="Site search results"
              >
                {searchResults.length > 0 ? (
                  <ul className="sentinel-search-results-list">
                    {searchResults.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="sentinel-search-result-btn"
                          onClick={() => navigateTo(item.page)}
                        >
                          <span className="sentinel-search-result-title">
                            {item.title}
                          </span>
                          <span className="sentinel-search-result-snippet">
                            {item.snippet}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="sentinel-search-empty" role="status">
                    No results found for &ldquo;{searchQuery.trim()}&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="sentinel-topbar-actions">
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary sentinel-theme-btn"
              onClick={() =>
                setTheme((prev) => (prev === "dark" ? "light" : "dark"))
              }
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              aria-pressed={theme === "light"}
            >
              <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
              <span className="sentinel-theme-label">
                {theme === "dark" ? "Light" : "Dark"}
              </span>
            </button>

            <button
              ref={hamburgerBtnRef}
              type="button"
              className="sentinel-btn sentinel-btn--secondary sentinel-mobile-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="sentinel-mobile-drawer"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              <svg
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                aria-hidden="true"
              >
                {mobileMenuOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </>
                )}
              </svg>
              <span>{mobileMenuOpen ? "Close" : "Menu"}</span>
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          className="sentinel-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileMenuOpen(false);
              hamburgerBtnRef.current?.focus();
            }
          }}
        >
          <div
            id="sentinel-mobile-drawer"
            ref={mobileDrawerRef}
            className="sentinel-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation"
          >
            <div className="sentinel-drawer-head">
              <a
                href="/"
                className="sentinel-brand-link"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo("Overview");
                }}
              >
                <BrandShieldIcon />
                <span className="sentinel-brand-name">{APP_NAME}</span>
              </a>
              <button
                type="button"
                className="sentinel-btn sentinel-btn--secondary"
                onClick={() => {
                  setMobileMenuOpen(false);
                  hamburgerBtnRef.current?.focus();
                }}
                aria-label="Close navigation menu"
              >
                Close
              </button>
            </div>
            <nav className="sentinel-nav-group" aria-label="Workspace navigation links">
              {NAV_ITEMS.map((item) => {
                const isActive = selectedPage === item.label;
                const itemMeta = getPageMetaByPage(item.label);
                return (
                  <a
                    key={item.label}
                    href={itemMeta.path}
                    className={`sentinel-nav-option ${isActive ? "sentinel-nav-option--active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(item.label);
                    }}
                  >
                    <span className="sentinel-nav-icon">
                      <NavIcon page={item.label} />
                    </span>
                    <span className="sentinel-nav-label">{item.label}</span>
                  </a>
                );
              })}
              <a
                href="/privacy-policy"
                className={`sentinel-nav-option ${selectedPage === "Privacy Policy" ? "sentinel-nav-option--active" : ""}`}
                aria-current={selectedPage === "Privacy Policy" ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo("Privacy Policy");
                }}
              >
                <span className="sentinel-nav-icon">
                  <NavIcon page="Privacy Policy" />
                </span>
                <span className="sentinel-nav-label">Privacy Policy</span>
              </a>
            </nav>

            <div className="sentinel-advisory">
              <div className="sentinel-advisory-title">Advisory notice</div>
              <p className="sentinel-advisory-body">
                Automated indicators highlight structural patterns and do not guarantee safety or
                maliciousness.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="sentinel-shell">

        <div className="sentinel-content-column">
          <main
            id="main-content"
            ref={mainRef}
            tabIndex={-1}
            className="sentinel-main"
          >
            <div className="sentinel-main-container">{renderPage()}</div>
          </main>

          <footer className="sentinel-footer">
            <div className="sentinel-footer-grid">
              <div className="sentinel-footer-col">
                <a
                  href="/"
                  className="sentinel-brand-link"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo("Overview");
                  }}
                >
                  <BrandShieldIcon />
                  <span className="sentinel-brand-name">{APP_NAME}</span>
                </a>
                <p className="sentinel-muted-note">
                  Security Evaluation and Network Threat Intelligence Learning Engine. Local
                  explainable URL and phishing awareness workbench.
                </p>
                <p className="sentinel-muted-note">
                  Last updated: {pageMeta.lastUpdated}
                </p>
              </div>

              <div className="sentinel-footer-col">
                <div className="sentinel-footer-heading">Tools</div>
                <ul className="sentinel-footer-links">
                  <li>
                    <a
                      href="/"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("Overview");
                      }}
                    >
                      Overview
                    </a>
                  </li>
                  <li>
                    <a
                      href="/url-analyzer"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("URL Threat Analyzer");
                      }}
                    >
                      URL Threat Analyzer
                    </a>
                  </li>
                  <li>
                    <a
                      href="/message-detector"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("AI Message Detector");
                      }}
                    >
                      AI Message Detector
                    </a>
                  </li>
                  <li>
                    <a
                      href="/explainable-ai"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("Explainable AI");
                      }}
                    >
                      Explainable AI
                    </a>
                  </li>
                  <li>
                    <a
                      href="/history"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("Scan History");
                      }}
                    >
                      Scan History
                    </a>
                  </li>
                </ul>
              </div>

              <div className="sentinel-footer-col">
                <div className="sentinel-footer-heading">Resources &amp; Legal</div>
                <ul className="sentinel-footer-links">
                  <li>
                    <a
                      href="/academy"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("Cyber Awareness Academy");
                      }}
                    >
                      Cyber Awareness Academy
                    </a>
                  </li>
                  <li>
                    <a
                      href="/about"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("About SENTINEL AI");
                      }}
                    >
                      About &amp; FAQ
                    </a>
                  </li>
                  <li>
                    <a
                      href="/settings"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("Settings");
                      }}
                    >
                      Settings
                    </a>
                  </li>
                  <li>
                    <a
                      href="/privacy-policy"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo("Privacy Policy");
                      }}
                    >
                      Privacy Policy
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="sentinel-footer-text-btn"
                      onClick={() => navigateTo("Privacy Policy")}
                    >
                      Cookie Preferences ({cookieConsent === "accepted" ? "Accepted" : "Essential"})
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="sentinel-footer-text-btn"
                      onClick={() => setShowLoadingScreen(true)}
                    >
                      Replay Loading Screen
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            <div className="sentinel-footer-bottom">
              <p className="sentinel-muted-note">
                &copy; {currentYear} {SITE_CONTACT.brandName}. All rights reserved.
              </p>
              <p className="sentinel-muted-note">
                Educational advisory workbench · Never replaces verified incident response
              </p>
            </div>
          </footer>
        </div>
      </div>

      {/* Floating Back-to-top button */}
      {showBackToTop && (
        <div className="sentinel-floating-dock">
          <button
            type="button"
            className="sentinel-fab sentinel-fab--top"
            onClick={handleScrollToTop}
            aria-label="Back to top"
          >
            ↑ Top
          </button>
        </div>
      )}

      {/* Cookie Consent Banner */}
      {cookieConsent === "unset" && (
        <aside
          className="sentinel-cookie-banner"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="sentinel-cookie-text">
            <strong>Privacy &amp; cookie preferences:</strong> SENTINEL AI stores theme and
            consent choices locally. Optional analytics stays disabled unless you accept.{" "}
            <a
              href="/privacy-policy"
              className="sentinel-inline-link"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("Privacy Policy");
              }}
            >
              Read Privacy Policy
            </a>
            .
          </div>
          <div className="sentinel-btn-row">
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => handleConsentChoice("declined")}
            >
              Decline
            </button>
            <button
              type="button"
              className="sentinel-btn sentinel-btn--primary"
              onClick={() => handleConsentChoice("accepted")}
            >
              Accept
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
