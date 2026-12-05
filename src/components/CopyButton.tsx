import React, { useEffect, useState } from "react";
import { copyTextWithFallback } from "../utils/siteUtils.ts";

export function CopyButton({
  text,
  label = "Copy",
  ariaLabel,
}: {
  text: string;
  label?: string;
  ariaLabel?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const handleCopy = async () => {
    const ok = await copyTextWithFallback(text);
    setStatus(ok ? "copied" : "failed");
  };

  return (
    <button
      type="button"
      className="sentinel-btn sentinel-btn--secondary sentinel-copy-btn"
      onClick={() => void handleCopy()}
      aria-label={ariaLabel ?? `${label} to clipboard`}
    >
      <svg
        width={14}
        height={14}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      <span aria-live="polite">
        {status === "copied" ? "Copied!" : status === "failed" ? "Copy failed" : label}
      </span>
    </button>
  );
}
