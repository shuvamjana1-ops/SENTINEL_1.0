import React, { useCallback, useEffect, useRef, useState } from "react";
import { APP_MISSION, APP_NAME, APP_VERSION } from "../shared/config.ts";
import type { PageName } from "./PageHeader.tsx";

interface LoadingModuleItem {
  id: string;
  page: PageName;
  title: string;
  subtitle: string;
  detail: string;
}

const LOADING_MODULES: LoadingModuleItem[] = [
  {
    id: "url",
    page: "URL Threat Analyzer",
    title: "Static URL Inspector",
    subtitle: "13 structural syntax rules",
    detail:
      "Evaluates IP-literal hosts, punycode domains, @ spoofing, and link shorteners locally without opening external pages.",
  },
  {
    id: "ml",
    page: "AI Message Detector",
    title: "TF-IDF Message Classifier",
    subtitle: "Logistic Regression scoring",
    detail:
      "Scores suspicious email or SMS text against labelled training patterns while separating embedded links for independent review.",
  },
  {
    id: "xai",
    page: "Explainable AI",
    title: "Explainable Logit Engine",
    subtitle: "Transparent feature weights",
    detail:
      "Breaks down every score into human-readable rule weights, bias terms, and top contributing vocabulary tokens.",
  },
  {
    id: "academy",
    page: "Cyber Awareness Academy",
    title: "Awareness Academy",
    subtitle: "6 defensive practice modules",
    detail:
      "Strengthens everyday link verification, passphrase entropy, multi-factor authentication, and incident reporting habits.",
  },
];

interface InteractiveLoadingPageProps {
  initialTargetPage: PageName;
  onComplete: (targetPage?: PageName) => void;
}

export function InteractiveLoadingPage({
  initialTargetPage,
  onComplete,
}: InteractiveLoadingPageProps) {
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [backendReady, setBackendReady] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const activeModule = LOADING_MODULES[activeIndex] ?? LOADING_MODULES[0];

  const triggerExit = useCallback(
    (targetPage?: PageName) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setIsExiting(true);
      exitTimerRef.current = window.setTimeout(() => {
        onComplete(targetPage);
      }, 320);
    },
    [onComplete],
  );

  // Warm up local API readiness without blocking interaction
  useEffect(() => {
    let cancelled = false;
    fetch("/api/health", { method: "GET" })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          setBackendReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Focus skip button cleanly on mount and bind Escape shortcut
  useEffect(() => {
    skipBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        triggerExit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [triggerExit]);

  // Smooth progress ramp and stage cycling unless paused by user exploration
  useEffect(() => {
    if (isPaused || completedRef.current) return;

    const durationMs = 2200;
    const startValue = progress;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const remainingFraction = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - remainingFraction, 2.2);
      const nextProgress = Math.min(
        100,
        Math.round(startValue + (100 - startValue) * eased),
      );
      setProgress(nextProgress);

      const stageFromProgress = Math.min(
        LOADING_MODULES.length - 1,
        Math.floor((nextProgress / 100) * LOADING_MODULES.length),
      );
      setActiveIndex(stageFromProgress);

      if (nextProgress < 100) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
    // Only restart ramp when pause state changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused]);

  // Auto-enter once progress finishes and backend warmup has resolved
  useEffect(() => {
    if (progress >= 100 && backendReady && !isPaused && !completedRef.current) {
      const autoTimer = window.setTimeout(() => {
        triggerExit();
      }, 280);
      return () => window.clearTimeout(autoTimer);
    }
  }, [progress, backendReady, isPaused, triggerExit]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--mx", `${px.toFixed(1)}%`);
    el.style.setProperty("--my", `${py.toFixed(1)}%`);

    const normX = (px - 50) / 50;
    const normY = (py - 50) / 50;
    setTilt({
      x: Number((-normY * 9).toFixed(2)),
      y: Number((normX * 9).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const handleSelectStage = (index: number) => {
    setIsPaused(true);
    setActiveIndex(index);
    setProgress(100);
    setPulseKey((prev) => prev + 1);
  };

  const handleShieldClick = () => {
    setIsPaused(true);
    setProgress(100);
    setPulseKey((prev) => prev + 1);
    setActiveIndex((prev) => (prev + 1) % LOADING_MODULES.length);
  };

  return (
    <div
      ref={stageRef}
      className={`sentinel-loader-overlay ${isExiting ? "sentinel-loader-overlay--exit" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${APP_NAME} interactive loading screen`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="sentinel-loader-spotlight" aria-hidden="true" />

      <div className="sentinel-loader-card">
        <div className="sentinel-loader-topbar">
          <div className="sentinel-loader-brand">
            <span className="sentinel-loader-brand-dot" aria-hidden="true" />
            <span>{APP_NAME}</span>
            <span className="sentinel-loader-version">v{APP_VERSION}</span>
          </div>

          <button
            ref={skipBtnRef}
            type="button"
            className="sentinel-btn sentinel-btn--secondary sentinel-loader-skip"
            onClick={() => triggerExit()}
          >
            Skip Intro
          </button>
        </div>

        <div className="sentinel-loader-hero">
          <button
            type="button"
            className="sentinel-loader-orb-btn"
            onClick={handleShieldClick}
            aria-label="Pulse security core and cycle module preview"
            style={{
              transform: `perspective(700px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            }}
          >
            <span className="sentinel-loader-ring sentinel-loader-ring--outer" aria-hidden="true" />
            <span className="sentinel-loader-ring sentinel-loader-ring--inner" aria-hidden="true" />
            <span
              key={pulseKey}
              className="sentinel-loader-pulse-wave"
              aria-hidden="true"
            />
            <span className="sentinel-loader-orb-core">
              <svg
                className="sentinel-loader-shield-svg"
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
                <circle cx="12" cy="11.5" r="1.35" fill="currentColor" />
              </svg>
            </span>
          </button>

          <p className="sentinel-loader-tagline">{APP_MISSION}</p>
          <h1 className="sentinel-loader-title">{activeModule.title}</h1>
          <p className="sentinel-loader-detail">{activeModule.detail}</p>
        </div>

        <div className="sentinel-loader-progress-wrap">
          <div className="sentinel-loader-progress-meta">
            <span>
              {isPaused
                ? "Exploring capabilities — click Enter when ready"
                : progress >= 100
                  ? "Workbench ready"
                  : `Preparing ${activeModule.subtitle.toLowerCase()}...`}
            </span>
            <span className="sentinel-mono">{progress}%</span>
          </div>
          <div
            className="sentinel-loader-progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label="Workbench initialization progress"
          >
            <div
              className="sentinel-loader-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div
          className="sentinel-loader-modules"
          role="group"
          aria-label="Interactive module previews"
        >
          {LOADING_MODULES.map((mod, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={mod.id}
                type="button"
                className={`sentinel-loader-module-btn ${
                  isSelected ? "sentinel-loader-module-btn--active" : ""
                }`}
                onClick={() => handleSelectStage(idx)}
                aria-pressed={isSelected}
              >
                <span className="sentinel-loader-module-title">{mod.title}</span>
                <span className="sentinel-loader-module-sub">{mod.subtitle}</span>
              </button>
            );
          })}
        </div>

        <div className="sentinel-loader-actions">
          <button
            type="button"
            className="sentinel-btn sentinel-btn--primary"
            onClick={() => triggerExit()}
          >
            Enter {initialTargetPage === "Overview" ? "Workbench" : initialTargetPage}
          </button>

          {isPaused && (
            <button
              type="button"
              className="sentinel-btn sentinel-btn--secondary"
              onClick={() => triggerExit(activeModule.page)}
            >
              Open {activeModule.title}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
