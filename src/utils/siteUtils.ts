import {
  SITE_CONTACT,
  SITE_SEARCH_INDEX,
  type PageMetaConfig,
  type SearchIndexItem,
} from "../shared/siteConfig.ts";

export type ThemeMode = "dark" | "light";
export type CookieConsentState = "accepted" | "declined" | "unset";

export interface UtmParams {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
}

const THEME_KEY = "sentinel_theme";
const COOKIE_KEY = "sentinel_cookie_consent";
const UTM_SESSION_KEY = "sentinel_utm_params";

export function getInitialTheme(): ThemeMode {
  try {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    if (window.matchMedia?.("(prefers-color-scheme: light)").matches) {
      return "light";
    }
  } catch {
    // Fallback safely
  }
  return "dark";
}

export function applyTheme(theme: ThemeMode): void {
  try {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    document.documentElement.setAttribute("data-theme", theme);
  }
}

export function getCookieConsent(): CookieConsentState {
  try {
    const val = localStorage.getItem(COOKIE_KEY);
    if (val === "accepted" || val === "declined") return val;
  } catch {
    // Ignore storage error
  }
  return "unset";
}

export function setCookieConsent(choice: "accepted" | "declined"): void {
  try {
    localStorage.setItem(COOKIE_KEY, choice);
  } catch {
    // Ignore storage error
  }
  if (choice === "accepted") {
    loadOptionalAnalytics();
  }
}

/**
 * Only loads optional analytics after explicit visitor consent (Task 35).
 * Replace SITE_CONTACT.analyticsId before enabling in production.
 */
export function loadOptionalAnalytics(): void {
  if (getCookieConsent() !== "accepted") return;
  if (
    !SITE_CONTACT.analyticsId ||
    SITE_CONTACT.analyticsId.includes("TODO")
  ) {
    return;
  }
  const scriptId = "sentinel-analytics-script";
  if (document.getElementById(scriptId)) return;
  const script = document.createElement("script");
  script.id = scriptId;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(SITE_CONTACT.analyticsId)}`;
  document.head.appendChild(script);
}

export function captureUtmFromUrl(): UtmParams {
  const empty: UtmParams = {
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_term: "",
    utm_content: "",
  };

  try {
    const search = new URLSearchParams(window.location.search);
    const hasAny =
      search.has("utm_source") ||
      search.has("utm_medium") ||
      search.has("utm_campaign") ||
      search.has("utm_term") ||
      search.has("utm_content");

    if (hasAny) {
      const captured: UtmParams = {
        utm_source: search.get("utm_source") ?? "",
        utm_medium: search.get("utm_medium") ?? "",
        utm_campaign: search.get("utm_campaign") ?? "",
        utm_term: search.get("utm_term") ?? "",
        utm_content: search.get("utm_content") ?? "",
      };
      sessionStorage.setItem(UTM_SESSION_KEY, JSON.stringify(captured));
      return captured;
    }

    const stored = sessionStorage.getItem(UTM_SESSION_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<UtmParams>;
      return {
        utm_source: String(parsed.utm_source ?? ""),
        utm_medium: String(parsed.utm_medium ?? ""),
        utm_campaign: String(parsed.utm_campaign ?? ""),
        utm_term: String(parsed.utm_term ?? ""),
        utm_content: String(parsed.utm_content ?? ""),
      };
    }
  } catch {
    // Ignore storage error
  }
  return empty;
}

export function syncDocumentMeta(meta: PageMetaConfig): void {
  document.title = meta.title;

  const setMeta = (selector: string, attr: string, value: string) => {
    const el = document.querySelector(selector);
    if (el) {
      el.setAttribute(attr, value);
    }
  };

  setMeta('meta[name="description"]', "content", meta.description);
  setMeta('meta[property="og:title"]', "content", meta.title);
  setMeta('meta[property="og:description"]', "content", meta.description);

  const baseUrl = SITE_CONTACT.siteUrl.includes("example.com")
    ? window.location.origin
    : SITE_CONTACT.siteUrl;
  const canonicalUrl = `${baseUrl}${meta.path === "/404" ? "" : meta.path}`;
  setMeta('link[rel="canonical"]', "href", canonicalUrl);
  setMeta('meta[property="og:url"]', "content", canonicalUrl);
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function searchSiteIndex(query: string): SearchIndexItem[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return [];
  const terms = cleaned.split(/\s+/).filter(Boolean);
  return SITE_SEARCH_INDEX.filter((item) => {
    const haystack =
      `${item.title} ${item.section} ${item.keywords} ${item.snippet}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
