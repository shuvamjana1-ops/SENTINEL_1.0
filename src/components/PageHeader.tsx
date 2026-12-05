import React from "react";

export type PageName =
  | "Overview"
  | "URL Threat Analyzer"
  | "AI Message Detector"
  | "Explainable AI"
  | "Threat Analytics"
  | "Scan History"
  | "Cyber Awareness Academy"
  | "About SENTINEL AI"
  | "Settings"
  | "Privacy Policy"
  | "Not Found";

export interface NavItem {
  index: string;
  label: PageName;
  sectionMeta: string;
}

export const NAV_ITEMS: NavItem[] = [
  { index: "01", label: "Overview", sectionMeta: "Workbench overview" },
  { index: "02", label: "URL Threat Analyzer", sectionMeta: "Static URL syntax" },
  { index: "03", label: "AI Message Detector", sectionMeta: "Text classification" },
  { index: "04", label: "Explainable AI", sectionMeta: "Transparent reasoning" },
  { index: "05", label: "Threat Analytics", sectionMeta: "Evaluation readouts" },
  { index: "06", label: "Scan History", sectionMeta: "SQLite privacy ledger" },
  { index: "07", label: "Cyber Awareness Academy", sectionMeta: "Field training" },
  { index: "08", label: "About SENTINEL AI", sectionMeta: "System architecture" },
  { index: "09", label: "Settings", sectionMeta: "Thresholds & model" },
];

const NAV_META: Record<PageName, { index: string; sectionMeta: string }> = {
  ...(Object.fromEntries(
    NAV_ITEMS.map((item) => [
      item.label,
      { index: item.index, sectionMeta: item.sectionMeta },
    ]),
  ) as Record<PageName, { index: string; sectionMeta: string }>),
  "Privacy Policy": { index: "10", sectionMeta: "Privacy & cookies" },
  "Not Found": { index: "404", sectionMeta: "Route not found" },
};

export function PageHeader({
  page,
  title,
  subtitle,
  isOverview = false,
  actions,
}: {
  page: PageName;
  title: string;
  subtitle: string;
  isOverview?: boolean;
  actions?: React.ReactNode;
}) {
  const { index, sectionMeta } = NAV_META[page];
  const titleClass = isOverview
    ? "sentinel-page-title sentinel-page-title--overview"
    : "sentinel-page-title";

  return (
    <header className="sentinel-page-header">
      <div className="sentinel-page-header-row">
        <div>
          <div className="sentinel-eyebrow">
            <span className="sentinel-index-tag">{index}</span>
            <span className="sentinel-sep" aria-hidden="true">·</span>
            <span className="sentinel-section-meta">{sectionMeta}</span>
          </div>
          <h1 className={titleClass}>{title}</h1>
          <p className="sentinel-page-subtitle">{subtitle}</p>
        </div>
        {actions ? <div className="sentinel-header-actions">{actions}</div> : null}
      </div>
    </header>
  );
}
