"""SENTINEL AI — Main Streamlit Application Workbench Shell.

Run locally with:
    streamlit run app.py
"""

from __future__ import annotations

import html

import streamlit as st

import config

st.set_page_config(
    page_title=config.APP_NAME,
    page_icon=":material/shield:",
    layout="wide",
    initial_sidebar_state="expanded",
)

NAV_ITEMS: list[tuple[str, str, str]] = [
    ("01", "Overview", "Workbench overview"),
    ("02", "URL Scanner", "Static URL syntax"),
    ("03", "AI Message Detector", "Text classification"),
    ("04", "Threat Analytics", "Evaluation readouts"),
    ("05", "Cyber Academy", "Field reference"),
    ("06", "Scan History", "Privacy ledger"),
    ("07", "About Project", "System architecture"),
]

NAV_OPTIONS: list[str] = [label for _, label, _ in NAV_ITEMS]
NAV_META: dict[str, tuple[str, str]] = {
    label: (index, section_meta) for index, label, section_meta in NAV_ITEMS
}

# Clean 24x24 viewBox line icons (1.5px stroke) encoded as CSS mask data URIs
_NAV_ICON_SVGS: list[str] = [
    # 01 Overview (layout-grid)
    (
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
        "fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' "
        "stroke-linejoin='round'%3E%3Crect x='3' y='3' width='7' height='7' rx='1.5'/%3E"
        "%3Crect x='14' y='3' width='7' height='7' rx='1.5'/%3E"
        "%3Crect x='14' y='14' width='7' height='7' rx='1.5'/%3E"
        "%3Crect x='3' y='14' width='7' height='7' rx='1.5'/%3E%3C/svg%3E"
    ),
    # 02 URL Scanner (link-2)
    (
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
        "fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' "
        "stroke-linejoin='round'%3E%3Cpath d='M9 17H7A5 5 0 0 1 7 7h2'/%3E"
        "%3Cpath d='M15 7h2a5 5 0 1 1 0 10h-2'/%3E"
        "%3Cline x1='8' y1='12' x2='16' y2='12'/%3E%3C/svg%3E"
    ),
    # 03 AI Message Detector (file-text)
    (
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
        "fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' "
        "stroke-linejoin='round'%3E%3Cpath d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/%3E"
        "%3Cpolyline points='14 2 14 8 20 8'/%3E"
        "%3Cline x1='16' y1='13' x2='8' y2='13'/%3E"
        "%3Cline x1='16' y1='17' x2='8' y2='17'/%3E"
        "%3Cline x1='10' y1='9' x2='8' y2='9'/%3E%3C/svg%3E"
    ),
    # 04 Threat Analytics (bar-chart-2)
    (
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
        "fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' "
        "stroke-linejoin='round'%3E%3Cline x1='18' y1='20' x2='18' y2='10'/%3E"
        "%3Cline x1='12' y1='20' x2='12' y2='4'/%3E"
        "%3Cline x1='6' y1='20' x2='6' y2='14'/%3E%3C/svg%3E"
    ),
    # 05 Cyber Academy (book-open)
    (
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
        "fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' "
        "stroke-linejoin='round'%3E%3Cpath d='M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z'/%3E"
        "%3Cpath d='M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z'/%3E%3C/svg%3E"
    ),
    # 06 Scan History (clock)
    (
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
        "fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' "
        "stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E"
        "%3Cpolyline points='12 7 12 12 15 14'/%3E%3C/svg%3E"
    ),
    # 07 About Project (shield)
    (
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
        "fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' "
        "stroke-linejoin='round'%3E%3Cpath d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/%3E%3C/svg%3E"
    ),
]

_BRAND_SHIELD_MASK = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' "
    "fill='none' stroke='%23000' stroke-width='1.6' stroke-linecap='round' "
    "stroke-linejoin='round'%3E%3Cpath d='M12 21s7-3.5 7-9.5V5.5L12 3 5 5.5v6c0 6 7 9.5 7 9.5z'/%3E"
    "%3Cpath d='M12 7.5v7'/%3E%3Ccircle cx='12' cy='11.5' r='1.25' fill='%23000'/%3E%3C/svg%3E"
)

_NAV_ICON_CSS = "\n".join(
    f"""
    section[data-testid="stSidebar"] [data-testid="stRadio"] [data-testid="stRadioGroup"] > div:nth-of-type({idx}) label[data-testid="stRadioOption"]::before {{
        -webkit-mask-image: url("{uri}");
        mask-image: url("{uri}");
    }}"""
    for idx, uri in enumerate(_NAV_ICON_SVGS, start=1)
)

_WORKBENCH_CSS = f"""
<style>
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap');

:root {{
    --bg-sidebar: #0f0f10;
    --bg-page: #141415;
    --bg-surface: #19191b;
    --bg-raised: #232325;
    --border-hairline: rgba(237, 237, 237, 0.08);
    --border-strong: rgba(237, 237, 237, 0.14);
    --text-primary: #ededed;
    --text-secondary: #a1a1a6;
    --text-muted: #85858b;
    --accent: #e09f3e;
    --accent-subtle: rgba(224, 159, 62, 0.12);
    --semantic-positive: #4cc38a;
    --semantic-negative: #e85c61;
    --font-sans: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}}

[data-testid="stDecoration"] {{
    display: none;
}}

[data-testid="stHeader"] {{
    background: transparent;
    border-bottom: none;
    pointer-events: none;
}}

[data-testid="stHeader"] button,
[data-testid="stHeader"] a,
[data-testid="stHeader"] [role="button"] {{
    pointer-events: auto;
    color: var(--text-secondary);
}}

.stApp {{
    background-color: var(--bg-page);
    color: var(--text-primary);
    font-family: var(--font-sans);
}}

.stApp h1,
.stApp h2,
.stApp h3,
.stApp h4,
.stApp p,
.stApp li,
.stApp td,
.stApp th {{
    font-family: var(--font-sans);
}}

.stApp h1,
.stApp h2,
.stApp h3 {{
    font-weight: 500;
}}

[data-testid="stMainBlockContainer"] {{
    max-width: 1440px;
    margin: 0 auto;
    padding: 56px 32px 48px 32px;
}}

@media (max-width: 767px) {{
    [data-testid="stMainBlockContainer"] {{
        padding: 56px 16px 40px 16px;
    }}
}}

@media (min-width: 768px) {{
    section[data-testid="stSidebar"][data-collapsed="false"] {{
        width: 264px !important;
        min-width: 264px !important;
        max-width: 264px !important;
    }}
}}

section[data-testid="stSidebar"] {{
    background-color: var(--bg-sidebar);
    border-right: 1px solid var(--border-hairline);
}}

section[data-testid="stSidebar"] [data-testid="stSidebarContent"] {{
    padding: 0;
}}

section[data-testid="stSidebar"] [data-testid="stSidebarUserContent"] {{
    padding: 8px 16px 20px 16px;
}}

section[data-testid="stSidebar"] [data-testid="stVerticalBlock"] {{
    gap: 0;
}}

section[data-testid="stSidebar"] [data-testid="stElementContainer"] {{
    width: 100%;
}}

.sentinel-brand {{
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 4px 0 4px;
    margin-bottom: 4px;
}}

.sentinel-brand-mark {{
    width: 18px;
    height: 18px;
    flex: 0 0 18px;
    display: inline-block;
    background-color: var(--accent);
    -webkit-mask-image: url("{_BRAND_SHIELD_MASK}");
    mask-image: url("{_BRAND_SHIELD_MASK}");
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-position: center;
    -webkit-mask-size: 18px 18px;
    mask-size: 18px 18px;
}}

.sentinel-brand-name {{
    font-family: var(--font-sans);
    font-size: 16px;
    line-height: 20px;
    font-weight: 600;
    letter-spacing: 0;
    color: var(--text-primary);
}}

.sentinel-brand-meta {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    letter-spacing: 0.01em;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
    padding-left: 32px;
    margin-bottom: 24px;
}}

.sentinel-nav-heading {{
    font-family: var(--font-sans);
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    letter-spacing: 0.01em;
    color: var(--text-muted);
    padding: 0 12px;
    margin: 0 0 8px 0;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] {{
    width: 100%;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] > label {{
    display: none;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] [data-testid="stRadioGroup"] {{
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] [data-testid="stRadioGroup"] > div {{
    width: 100%;
    margin: 0;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] input[type="radio"] {{
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    pointer-events: none;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"] {{
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 36px;
    padding: 8px 12px;
    gap: 8px;
    margin: 0;
    border-radius: 8px;
    border: 1px solid transparent;
    background-color: transparent;
    color: var(--text-secondary);
    cursor: pointer;
    box-sizing: border-box;
    transition: background-color 140ms var(--ease-out),
                border-color 140ms var(--ease-out),
                color 140ms var(--ease-out);
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]::before {{
    content: "";
    width: 16px;
    height: 16px;
    flex: 0 0 16px;
    background-color: var(--text-muted);
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-position: center;
    -webkit-mask-size: 16px 16px;
    mask-size: 16px 16px;
    transition: background-color 140ms var(--ease-out);
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"] > div {{
    display: flex;
    align-items: center;
    flex: 1 1 auto;
    min-width: 0;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"] > div > div:first-child {{
    display: none;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"] [data-testid="stMarkdownContainer"] {{
    flex: 1 1 auto;
    min-width: 0;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"] p {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    font-weight: 400;
    color: inherit;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]:hover {{
    background-color: var(--bg-surface);
    color: var(--text-primary);
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]:hover::before {{
    background-color: var(--text-primary);
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"][data-selected="true"],
section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]:has(input:checked) {{
    background-color: var(--bg-raised);
    border-color: rgba(237, 237, 237, 0.10);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
    color: var(--text-primary);
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"][data-selected="true"]::before,
section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]:has(input:checked)::before {{
    background-color: var(--text-primary);
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"][data-selected="true"]::after,
section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]:has(input:checked)::after {{
    content: "";
    width: 6px;
    height: 6px;
    flex: 0 0 6px;
    border-radius: 50%;
    background-color: var(--accent);
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"][data-selected="true"] p,
section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]:has(input:checked) p {{
    font-weight: 500;
}}

section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]:has(input:focus-visible) {{
    outline: 2px solid var(--accent);
    outline-offset: 2px;
}}

{_NAV_ICON_CSS}

.sentinel-advisory {{
    margin-top: 24px;
    padding: 12px 16px;
    background-color: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
}}

.sentinel-advisory-title {{
    font-family: var(--font-sans);
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    letter-spacing: 0.01em;
    color: var(--text-primary);
    margin: 0 0 4px 0;
}}

.sentinel-advisory-body {{
    font-family: var(--font-sans);
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
    color: var(--text-secondary);
    margin: 0;
}}

@keyframes sentinelEnter {{
    from {{
        opacity: 0;
        transform: translateY(6px);
    }}
    to {{
        opacity: 1;
        transform: translateY(0);
    }}
}}

.sentinel-main-view {{
    display: flex;
    flex-direction: column;
    gap: 24px;
    animation: sentinelEnter 320ms var(--ease-out) both;
}}

@media (prefers-reduced-motion: reduce) {{
    .sentinel-main-view {{
        animation: none;
    }}
    section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"],
    section[data-testid="stSidebar"] [data-testid="stRadio"] label[data-testid="stRadioOption"]::before {{
        transition: none;
    }}
}}

.sentinel-page-header {{
    min-height: 64px;
    padding-bottom: 20px;
    border-bottom: 1px solid var(--border-hairline);
}}

.sentinel-eyebrow {{
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}}

.sentinel-watch-dot {{
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--accent);
    flex: 0 0 6px;
}}

.sentinel-index-tag {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.01em;
    color: var(--accent);
}}

.sentinel-section-meta {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    letter-spacing: 0.01em;
    color: var(--text-muted);
}}

.sentinel-page-title {{
    margin: 0 0 8px 0;
    font-family: var(--font-sans);
    font-size: 28px;
    line-height: 1.15;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: var(--text-primary);
}}

.sentinel-page-title--overview {{
    font-size: 32px;
}}

.sentinel-page-subtitle {{
    margin: 0;
    max-width: 48rem;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    font-weight: 400;
    color: var(--text-secondary);
}}

.sentinel-stat-grid {{
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
}}

.sentinel-stat-card {{
    background-color: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}}

.sentinel-stat-label {{
    font-family: var(--font-sans);
    font-size: 13px;
    line-height: 20px;
    font-weight: 400;
    color: var(--text-secondary);
    margin: 0;
}}

.sentinel-stat-value {{
    font-family: var(--font-mono);
    font-size: 28px;
    line-height: 32px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.01em;
    color: var(--text-primary);
    margin: 0;
}}

.sentinel-stat-source {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    letter-spacing: 0.01em;
    color: var(--text-muted);
    margin: 0;
}}

.sentinel-split-2-1 {{
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
    gap: 16px;
    align-items: stretch;
}}

.sentinel-panel {{
    background-color: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 16px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
}}

.sentinel-panel-header {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
}}

.sentinel-panel-title {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 16px;
    line-height: 24px;
    font-weight: 500;
    color: var(--text-primary);
}}

.sentinel-panel-meta {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    letter-spacing: 0.01em;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
}}

.sentinel-chip {{
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border-radius: 6px;
    background-color: var(--bg-raised);
    border: 1px solid var(--border-hairline);
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
    color: var(--text-secondary);
}}

.sentinel-chip--amber {{
    background-color: var(--accent-subtle);
    border-color: rgba(224, 159, 62, 0.24);
    color: var(--accent);
}}

.sentinel-pipeline-grid {{
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    align-items: stretch;
    flex: 1 1 auto;
}}

.sentinel-stage-card {{
    position: relative;
    background-color: var(--bg-page);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}}

.sentinel-stage-card--active {{
    border-color: rgba(224, 159, 62, 0.36);
}}

.sentinel-stage-top {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}}

.sentinel-stage-idx {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
}}

.sentinel-stage-card--active .sentinel-stage-idx {{
    color: var(--accent);
}}

.sentinel-stage-title {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    color: var(--text-primary);
}}

.sentinel-stage-ref {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    color: var(--text-secondary);
}}

.sentinel-stage-desc {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
    color: var(--text-secondary);
}}

.sentinel-pipeline-track {{
    position: relative;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    align-items: center;
    height: 16px;
}}

.sentinel-pipeline-track::before {{
    content: "";
    position: absolute;
    left: 16px;
    right: 16px;
    top: 50%;
    height: 1px;
    background-color: var(--border-strong);
}}

.sentinel-track-node {{
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    padding-left: 16px;
}}

.sentinel-track-dot {{
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: var(--text-muted);
    border: 2px solid var(--bg-surface);
    box-sizing: content-box;
}}

.sentinel-track-dot--amber {{
    background-color: var(--accent);
}}

.sentinel-track-dot--positive {{
    background-color: var(--semantic-positive);
}}

.sentinel-ledger {{
    width: 100%;
    border-collapse: collapse;
}}

.sentinel-ledger th {{
    text-align: left;
    padding: 0 0 8px 0;
    border-bottom: 1px solid var(--border-hairline);
    font-family: var(--font-sans);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    color: var(--text-muted);
}}

.sentinel-ledger th.num,
.sentinel-ledger td.num {{
    text-align: right;
}}

.sentinel-ledger td {{
    padding: 10px 8px 10px 0;
    border-bottom: 1px solid var(--border-hairline);
    vertical-align: middle;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    font-weight: 400;
    color: var(--text-primary);
}}

.sentinel-ledger td.num {{
    padding-right: 0;
    font-family: var(--font-mono);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--text-primary);
}}

.sentinel-ledger tr:last-child td {{
    border-bottom: none;
}}

.sentinel-ledger-sub {{
    display: block;
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    color: var(--text-muted);
}}

.sentinel-status {{
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-family: var(--font-sans);
    font-size: 13px;
    line-height: 20px;
    color: var(--text-secondary);
}}

.sentinel-dot {{
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex: 0 0 6px;
}}

.sentinel-dot--positive {{
    background-color: var(--semantic-positive);
}}

.sentinel-dot--amber {{
    background-color: var(--accent);
}}

.sentinel-dot--negative {{
    background-color: var(--semantic-negative);
}}

.sentinel-dot--muted {{
    background-color: var(--text-muted);
}}

.sentinel-notice-bar {{
    background-color: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    padding: 16px 20px;
    display: flex;
    align-items: flex-start;
    gap: 12px;
}}

.sentinel-notice-dot {{
    margin-top: 7px;
}}

.sentinel-notice-text {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    font-weight: 400;
    color: var(--text-secondary);
}}

.sentinel-band-bar {{
    display: flex;
    width: 100%;
    height: 8px;
    border-radius: 4px;
    overflow: hidden;
    background-color: var(--bg-page);
    border: 1px solid var(--border-hairline);
}}

.sentinel-band-seg--low {{
    background-color: var(--semantic-positive);
}}

.sentinel-band-seg--medium {{
    background-color: var(--accent);
}}

.sentinel-band-seg--high {{
    background-color: var(--semantic-negative);
}}

.sentinel-band-grid {{
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
}}

.sentinel-band-item {{
    background-color: var(--bg-page);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}}

.sentinel-band-head {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}}

.sentinel-band-name {{
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    color: var(--text-primary);
}}

.sentinel-band-range {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
    color: var(--text-secondary);
}}

.sentinel-band-desc {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 13px;
    line-height: 18px;
    color: var(--text-muted);
}}

.sentinel-lesson-grid {{
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
}}

.sentinel-lesson-card {{
    background-color: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}}

.sentinel-lesson-head {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}}

.sentinel-lesson-title {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 15px;
    line-height: 20px;
    font-weight: 500;
    color: var(--text-primary);
}}

.sentinel-lesson-body {{
    margin: 0;
    font-family: var(--font-sans);
    font-size: 13px;
    line-height: 20px;
    color: var(--text-secondary);
}}

.sentinel-code {{
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 16px;
    color: var(--text-secondary);
    background-color: var(--bg-raised);
    border: 1px solid var(--border-hairline);
    border-radius: 6px;
    padding: 1px 6px;
}}

.sentinel-mono-block {{
    margin: 0;
    padding: 16px;
    background-color: var(--bg-page);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 20px;
    color: var(--text-secondary);
    overflow-x: auto;
    white-space: pre;
}}

@media (max-width: 1023px) {{
    .sentinel-split-2-1 {{
        grid-template-columns: minmax(0, 1fr);
    }}
    .sentinel-pipeline-grid {{
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }}
    .sentinel-pipeline-track {{
        display: none;
    }}
}}

@media (max-width: 767px) {{
    .sentinel-stat-grid,
    .sentinel-band-grid,
    .sentinel-lesson-grid,
    .sentinel-pipeline-grid {{
        grid-template-columns: minmax(0, 1fr);
    }}
    .sentinel-page-title--overview {{
        font-size: 28px;
    }}
}}
</style>
"""


def _esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def _format_mission_sentence(raw_mission: str) -> str:
    parts = [part.strip().lower() for part in raw_mission.split(".") if part.strip()]
    if not parts:
        return raw_mission
    joined = ", ".join(parts)
    return joined[0].upper() + joined[1:]


def _render_sidebar() -> str:
    st.html(
        f"""
        <div class="sentinel-brand">
            <span class="sentinel-brand-mark" aria-hidden="true"></span>
            <span class="sentinel-brand-name">{_esc(config.APP_NAME)}</span>
        </div>
        <div class="sentinel-brand-meta">v{_esc(config.APP_VERSION)} · Local workbench</div>
        <div class="sentinel-nav-heading">Navigation</div>
        """
    )
    selected_page = st.radio(
        "Navigation",
        options=NAV_OPTIONS,
        label_visibility="collapsed",
    )
    st.html(
        """
        <div class="sentinel-advisory">
            <div class="sentinel-advisory-title">Advisory notice</div>
            <p class="sentinel-advisory-body">Automated indicators highlight structural patterns and do not guarantee safety or maliciousness</p>
        </div>
        """
    )
    return selected_page


def _page_header(page: str, title: str, subtitle: str, is_overview: bool = False) -> str:
    index, section_meta = NAV_META[page]
    title_cls = "sentinel-page-title sentinel-page-title--overview" if is_overview else "sentinel-page-title"
    return f"""
    <header class="sentinel-page-header">
        <div class="sentinel-eyebrow">
            <span class="sentinel-watch-dot" aria-hidden="true"></span>
            <span class="sentinel-index-tag">{_esc(index)}</span>
            <span class="sentinel-section-meta">{_esc(section_meta)}</span>
        </div>
        <h1 class="{title_cls}">{_esc(title)}</h1>
        <p class="sentinel-page-subtitle">{_esc(subtitle)}</p>
    </header>
    """


def _render_overview() -> None:
    indicator_count = len(config.URL_HEURISTIC_WEIGHTS)
    max_url = f"{config.MAX_URL_LENGTH:,}"
    max_msg = f"{config.MAX_MESSAGE_LENGTH:,}"

    header = _page_header(
        "Overview",
        "Security evaluation and network threat intelligence",
        "Defensive inspection shell for static URL syntax checks, message classification, and phishing literacy",
        is_overview=True,
    )

    pipeline_track = """
    <div class="sentinel-pipeline-track" aria-hidden="true">
        <div class="sentinel-track-node"><span class="sentinel-track-dot sentinel-track-dot--amber"></span></div>
        <div class="sentinel-track-node"><span class="sentinel-track-dot"></span></div>
        <div class="sentinel-track-node"><span class="sentinel-track-dot sentinel-track-dot--positive"></span></div>
        <div class="sentinel-track-node"><span class="sentinel-track-dot sentinel-track-dot--positive"></span></div>
    </div>
    """

    st.html(
        f"""
        <div class="sentinel-main-view">
            {header}
            <section class="sentinel-stat-grid" aria-label="Configured workspace boundaries">
                <div class="sentinel-stat-card">
                    <div class="sentinel-stat-label">Static URL indicators</div>
                    <div class="sentinel-stat-value">{indicator_count}</div>
                    <div class="sentinel-stat-source">Weighted rules in config.py</div>
                </div>
                <div class="sentinel-stat-card">
                    <div class="sentinel-stat-label">Maximum URL length</div>
                    <div class="sentinel-stat-value">{_esc(max_url)}</div>
                    <div class="sentinel-stat-source">Characters enforced before parsing</div>
                </div>
                <div class="sentinel-stat-card">
                    <div class="sentinel-stat-label">Maximum message length</div>
                    <div class="sentinel-stat-value">{_esc(max_msg)}</div>
                    <div class="sentinel-stat-source">Characters configured for text input</div>
                </div>
            </section>
            <section class="sentinel-split-2-1">
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Inspection pipeline</h2>
                        <span class="sentinel-chip sentinel-chip--amber">No network execution</span>
                    </div>
                    {pipeline_track}
                    <div class="sentinel-pipeline-grid">
                        <div class="sentinel-stage-card sentinel-stage-card--active">
                            <div class="sentinel-stage-top">
                                <span class="sentinel-stage-idx">01</span>
                                <span class="sentinel-dot sentinel-dot--amber" aria-hidden="true"></span>
                            </div>
                            <h3 class="sentinel-stage-title">Syntax parser</h3>
                            <div class="sentinel-stage-ref">url_analyzer.py</div>
                            <p class="sentinel-stage-desc">Normalizes scheme and host locally without DNS or HTTP fetches</p>
                        </div>
                        <div class="sentinel-stage-card">
                            <div class="sentinel-stage-top">
                                <span class="sentinel-stage-idx">02</span>
                                <span class="sentinel-dot sentinel-dot--muted" aria-hidden="true"></span>
                            </div>
                            <h3 class="sentinel-stage-title">Indicator scorer</h3>
                            <div class="sentinel-stage-ref">{indicator_count} structural rules</div>
                            <p class="sentinel-stage-desc">Sums configured rule weights across 0–100 score bands</p>
                        </div>
                        <div class="sentinel-stage-card">
                            <div class="sentinel-stage-top">
                                <span class="sentinel-stage-idx">03</span>
                                <span class="sentinel-dot sentinel-dot--positive" aria-hidden="true"></span>
                            </div>
                            <h3 class="sentinel-stage-title">Privacy hash</h3>
                            <div class="sentinel-stage-ref">utils/helpers.py</div>
                            <p class="sentinel-stage-desc">Derives SHA-256 digest rather than storing raw user input</p>
                        </div>
                        <div class="sentinel-stage-card">
                            <div class="sentinel-stage-top">
                                <span class="sentinel-stage-idx">04</span>
                                <span class="sentinel-dot sentinel-dot--positive" aria-hidden="true"></span>
                            </div>
                            <h3 class="sentinel-stage-title">Advisory output</h3>
                            <div class="sentinel-stage-ref">Explainable ledger</div>
                            <p class="sentinel-stage-desc">Lists matched evidence and defensive guidance for review</p>
                        </div>
                    </div>
                </div>
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Module readiness</h2>
                        <span class="sentinel-panel-meta">4 tracked</span>
                    </div>
                    <table class="sentinel-ledger">
                        <thead>
                            <tr>
                                <th>Component</th>
                                <th class="num">State</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    URL analyzer
                                    <span class="sentinel-ledger-sub">modules/url_analyzer.py</span>
                                </td>
                                <td class="num">
                                    <span class="sentinel-status"><span class="sentinel-dot sentinel-dot--positive"></span>Implemented</span>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    Validation and hashing
                                    <span class="sentinel-ledger-sub">utils/helpers.py</span>
                                </td>
                                <td class="num">
                                    <span class="sentinel-status"><span class="sentinel-dot sentinel-dot--positive"></span>Implemented</span>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    Phishing ML model
                                    <span class="sentinel-ledger-sub">models/phishing_model.pkl</span>
                                </td>
                                <td class="num">
                                    <span class="sentinel-status"><span class="sentinel-dot sentinel-dot--muted"></span>Scaffolded</span>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    SQLite scan store
                                    <span class="sentinel-ledger-sub">database/sentinel.db</span>
                                </td>
                                <td class="num">
                                    <span class="sentinel-status"><span class="sentinel-dot sentinel-dot--muted"></span>Scaffolded</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
        """
    )


def _render_url_scanner() -> None:
    header = _page_header(
        "URL Scanner",
        "URL Scanner",
        "Static syntax inspection without network requests, DNS lookups, or browser execution",
    )

    band_descriptions = {
        "Low": "No structural signals or minor traits only; does not guarantee a site is safe",
        "Medium": "Multiple structural warning traits; verify the domain independently before visiting",
        "High": "Strong structural signals such as IP literals, @ authority, or punycode labels",
    }
    band_dots = {
        "Low": "sentinel-dot--positive",
        "Medium": "sentinel-dot--amber",
        "High": "sentinel-dot--negative",
    }

    band_cards = []
    for band_name, (low, high) in config.URL_RISK_BANDS.items():
        dot_cls = band_dots.get(band_name, "sentinel-dot--muted")
        desc = band_descriptions.get(band_name, "Configured score range")
        band_cards.append(
            f"""
            <div class="sentinel-band-item">
                <div class="sentinel-band-head">
                    <span class="sentinel-band-name"><span class="sentinel-dot {dot_cls}"></span>{_esc(band_name)}</span>
                    <span class="sentinel-band-range">{low}–{high}</span>
                </div>
                <p class="sentinel-band-desc">{_esc(desc)}</p>
            </div>
            """
        )

    indicator_labels: dict[str, tuple[str, str]] = {
        "ip_literal_host": ("Raw IP address host", "IPv4 or IPv6 literal used instead of domain"),
        "userinfo_at_symbol": ("Authority @ symbol", "Text before @ treated as userinfo in URL"),
        "punycode_domain": ("Punycode domain label", "Hostname contains xn-- internationalized label"),
        "insecure_http": ("Unencrypted HTTP scheme", "Explicit http:// scheme without TLS"),
        "non_standard_port": ("Non-standard network port", "Port other than 80 or 443 specified"),
        "double_slash_in_path": ("Double slash in path", "Repeated // sequence after authority"),
        "url_shortener": ("Known URL shortener", f"{len(config.URL_SHORTENER_DOMAINS)} configured shortener domains"),
        "excessive_url_length": ("Excessive URL length", f"Length above {config.URL_LONG_LENGTH_THRESHOLD} characters"),
        "excessive_subdomains": ("Deeply nested subdomains", f"Subdomain depth of {config.URL_SUBDOMAIN_THRESHOLD} or more"),
        "suspicious_tld": ("Higher-abuse TLD", f"{len(config.SUSPICIOUS_TLDS)} configured top-level domains"),
        "many_hyphens_in_host": ("Multiple hyphens in host", f"{config.URL_HYPHEN_THRESHOLD} or more hyphens in hostname"),
        "suspicious_keywords": ("Sensitive action keywords", f"{len(config.SUSPICIOUS_URL_KEYWORDS)} configured credential terms"),
        "encoded_characters": ("Heavy percent-encoding", f"{config.URL_PERCENT_ENCODING_THRESHOLD} or more % sequences"),
    }

    weight_rows = []
    for key, weight in config.URL_HEURISTIC_WEIGHTS.items():
        label, note = indicator_labels.get(key, (key, "Configured rule"))
        weight_rows.append(
            f"""
            <tr>
                <td>
                    {_esc(label)}
                    <span class="sentinel-ledger-sub">{_esc(key)} · {_esc(note)}</span>
                </td>
                <td class="num">{weight}</td>
            </tr>
            """
        )

    st.html(
        f"""
        <div class="sentinel-main-view">
            {header}
            <div class="sentinel-notice-bar">
                <span class="sentinel-dot sentinel-dot--amber sentinel-notice-dot" aria-hidden="true"></span>
                <p class="sentinel-notice-text">Static analyzer logic is implemented in <span class="sentinel-code">modules/url_analyzer.py</span>. Interactive scan submission is not enabled in this shell view; configured bands and indicator weights from <span class="sentinel-code">config.py</span> are shown below.</p>
            </div>
            <section class="sentinel-panel">
                <div class="sentinel-panel-header">
                    <h2 class="sentinel-panel-title">Configured risk bands</h2>
                    <span class="sentinel-panel-meta">0–100 capped sum</span>
                </div>
                <div class="sentinel-band-bar" aria-hidden="true">
                    <div class="sentinel-band-seg--low" style="width: 25%;"></div>
                    <div class="sentinel-band-seg--medium" style="width: 35%;"></div>
                    <div class="sentinel-band-seg--high" style="width: 40%;"></div>
                </div>
                <div class="sentinel-band-grid">
                    {"".join(band_cards)}
                </div>
            </section>
            <section class="sentinel-panel">
                <div class="sentinel-panel-header">
                    <h2 class="sentinel-panel-title">Heuristic indicator weights</h2>
                    <span class="sentinel-panel-meta">{len(config.URL_HEURISTIC_WEIGHTS)} rules</span>
                </div>
                <table class="sentinel-ledger">
                    <thead>
                        <tr>
                            <th>Indicator</th>
                            <th class="num">Weight</th>
                        </tr>
                    </thead>
                    <tbody>
                        {"".join(weight_rows)}
                    </tbody>
                </table>
            </section>
        </div>
        """
    )


def _render_message_detector() -> None:
    header = _page_header(
        "AI Message Detector",
        "AI Message Detector",
        "Planned TF-IDF and Logistic Regression evaluation for phishing-like message text",
    )
    max_msg = f"{config.MAX_MESSAGE_LENGTH:,}"
    st.html(
        f"""
        <div class="sentinel-main-view">
            {header}
            <div class="sentinel-notice-bar">
                <span class="sentinel-dot sentinel-dot--muted sentinel-notice-dot" aria-hidden="true"></span>
                <p class="sentinel-notice-text">Message model training and interactive scoring are scaffolded for an upcoming phase. Input limits and artifact paths are defined in <span class="sentinel-code">config.py</span>.</p>
            </div>
            <section class="sentinel-split-2-1">
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Planned evaluation contract</h2>
                        <span class="sentinel-chip">Scaffolded</span>
                    </div>
                    <table class="sentinel-ledger">
                        <thead>
                            <tr>
                                <th>Parameter</th>
                                <th class="num">Value</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Training corpus path</td>
                                <td class="num">data/messages.csv</td>
                            </tr>
                            <tr>
                                <td>Serialized model artifact</td>
                                <td class="num">models/phishing_model.pkl</td>
                            </tr>
                            <tr>
                                <td>Maximum input length</td>
                                <td class="num">{_esc(max_msg)} chars</td>
                            </tr>
                            <tr>
                                <td>Planned pipeline</td>
                                <td class="num">TF-IDF + Logistic Regression</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Advisory boundaries</h2>
                        <span class="sentinel-dot sentinel-dot--amber" aria-hidden="true"></span>
                    </div>
                    <p class="sentinel-lesson-body">Text classification evaluates linguistic cues such as urgency, credential requests, and spoofing phrasing against a labelled training dataset.</p>
                    <p class="sentinel-lesson-body">Predictions remain advisory indicators only and cannot confirm sender identity or verify message authenticity on their own.</p>
                </div>
            </section>
        </div>
        """
    )


def _render_threat_analytics() -> None:
    header = _page_header(
        "Threat Analytics",
        "Threat Analytics",
        "Aggregated indicator frequency and score band distributions across recorded evaluations",
    )
    st.html(
        """
        <div class="sentinel-main-view">
            {header}
            <div class="sentinel-notice-bar">
                <span class="sentinel-dot sentinel-dot--muted sentinel-notice-dot" aria-hidden="true"></span>
                <p class="sentinel-notice-text">Analytics charts are scaffolded and will read directly from <span class="sentinel-code">database/sentinel.db</span> once scan persistence is enabled. No synthetic metrics or placeholder charts are rendered here.</p>
            </div>
            <section class="sentinel-panel">
                <div class="sentinel-panel-header">
                    <h2 class="sentinel-panel-title">Planned analytical readouts</h2>
                    <span class="sentinel-panel-meta">3 views · database/sentinel.db</span>
                </div>
                <table class="sentinel-ledger">
                    <thead>
                        <tr>
                            <th>Readout</th>
                            <th class="num">Source contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>
                                Score band distribution
                                <span class="sentinel-ledger-sub">Counts grouped across Low, Medium, and High bands</span>
                            </td>
                            <td class="num">URL_RISK_BANDS</td>
                        </tr>
                        <tr>
                            <td>
                                Triggered indicator frequency
                                <span class="sentinel-ledger-sub">Ranked occurrences across the 13 static URL rules</span>
                            </td>
                            <td class="num">URL_HEURISTIC_WEIGHTS</td>
                        </tr>
                        <tr>
                            <td>
                                Evaluation timeline
                                <span class="sentinel-ledger-sub">UTC second-precision timestamps per logged scan</span>
                            </td>
                            <td class="num">utc_timestamp_iso</td>
                        </tr>
                    </tbody>
                </table>
            </section>
        </div>
        """.format(header=header)
    )


def _render_cyber_academy() -> None:
    header = _page_header(
        "Cyber Academy",
        "Cyber Academy",
        "Guided defensive lessons explaining why structural URL and message signals trigger alerts",
    )
    w = config.URL_HEURISTIC_WEIGHTS
    st.html(
        f"""
        <div class="sentinel-main-view">
            {header}
            <section class="sentinel-lesson-grid">
                <article class="sentinel-lesson-card">
                    <div class="sentinel-lesson-head">
                        <h2 class="sentinel-lesson-title">01 · Domain authority and @ spoofing</h2>
                        <span class="sentinel-chip">Weight {w["userinfo_at_symbol"]}</span>
                    </div>
                    <p class="sentinel-lesson-body">In a URL such as <span class="sentinel-code">https://trusted.example@other-host.test</span>, browsers treat the segment before <span class="sentinel-code">@</span> as userinfo and connect to the host that follows.</p>
                    <p class="sentinel-lesson-body">Rule <span class="sentinel-code">userinfo_at_symbol</span> flags <span class="sentinel-code">@</span> inside the URL authority section before any link is opened.</p>
                </article>
                <article class="sentinel-lesson-card">
                    <div class="sentinel-lesson-head">
                        <h2 class="sentinel-lesson-title">02 · Punycode and homograph labels</h2>
                        <span class="sentinel-chip">Weight {w["punycode_domain"]}</span>
                    </div>
                    <p class="sentinel-lesson-body">Internationalized domain names encode non-ASCII characters using <span class="sentinel-code">xn--</span> punycode prefixes. Legitimate regional domains use this standard, while impersonation campaigns abuse lookalike glyphs.</p>
                    <p class="sentinel-lesson-body">Rule <span class="sentinel-code">punycode_domain</span> surfaces <span class="sentinel-code">xn--</span> labels so analysts inspect the underlying domain text.</p>
                </article>
                <article class="sentinel-lesson-card">
                    <div class="sentinel-lesson-head">
                        <h2 class="sentinel-lesson-title">03 · IP literals and non-standard ports</h2>
                        <span class="sentinel-chip">Weight {w["ip_literal_host"]} / {w["non_standard_port"]}</span>
                    </div>
                    <p class="sentinel-lesson-body">Public organizations normally serve web portals from registered domains over port <span class="sentinel-code">80</span> or <span class="sentinel-code">443</span> rather than raw IPv4/IPv6 addresses or uncommon ports.</p>
                    <p class="sentinel-lesson-body">Rules <span class="sentinel-code">ip_literal_host</span> and <span class="sentinel-code">non_standard_port</span> highlight links that bypass standard domain hosting.</p>
                </article>
                <article class="sentinel-lesson-card">
                    <div class="sentinel-lesson-head">
                        <h2 class="sentinel-lesson-title">04 · Shorteners, redirects, and keywords</h2>
                        <span class="sentinel-chip">Weight {w["url_shortener"]} / {w["suspicious_keywords"]}</span>
                    </div>
                    <p class="sentinel-lesson-body">Shortened links conceal the final host until resolved, while words such as <span class="sentinel-code">login</span> or <span class="sentinel-code">verify</span> also appear on genuine account portals.</p>
                    <p class="sentinel-lesson-body">Always read the registered domain right-to-left before the first slash and confirm unexpected requests through official bookmarks.</p>
                </article>
            </section>
        </div>
        """
    )


def _render_scan_history() -> None:
    header = _page_header(
        "Scan History",
        "Scan History",
        "Privacy-preserving evaluation log using SHA-256 input references in local SQLite",
    )
    st.html(
        f"""
        <div class="sentinel-main-view">
            {header}
            <div class="sentinel-notice-bar">
                <span class="sentinel-dot sentinel-dot--positive sentinel-notice-dot" aria-hidden="true"></span>
                <p class="sentinel-notice-text">Hashing and timestamp helpers are implemented in <span class="sentinel-code">utils/helpers.py</span>. Local SQLite persistence at <span class="sentinel-code">database/sentinel.db</span> is scaffolded for an upcoming phase.</p>
            </div>
            <section class="sentinel-split-2-1">
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Privacy-by-hash primitives</h2>
                        <span class="sentinel-panel-meta">utils/helpers.py</span>
                    </div>
                    <table class="sentinel-ledger">
                        <thead>
                            <tr>
                                <th>Helper</th>
                                <th class="num">Behavior</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    hash_input_sha256
                                    <span class="sentinel-ledger-sub">One-way UTF-8 SHA-256 digest</span>
                                </td>
                                <td class="num">64 hex chars</td>
                            </tr>
                            <tr>
                                <td>
                                    short_hash_reference
                                    <span class="sentinel-ledger-sub">Compact reference prefix for ledger rows</span>
                                </td>
                                <td class="num">12 hex chars</td>
                            </tr>
                            <tr>
                                <td>
                                    utc_timestamp_iso
                                    <span class="sentinel-ledger-sub">Normalized UTC timestamp string</span>
                                </td>
                                <td class="num">ISO-8601 seconds</td>
                            </tr>
                            <tr>
                                <td>
                                    validate_text_input
                                    <span class="sentinel-ledger-sub">Trimmed bounds check before evaluation</span>
                                </td>
                                <td class="num">Max {config.MAX_MESSAGE_LENGTH:,}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Storage policy</h2>
                        <span class="sentinel-dot sentinel-dot--positive" aria-hidden="true"></span>
                    </div>
                    <p class="sentinel-lesson-body">Raw submitted URLs and message bodies are hashed before logging so scan counts and duplicate references can be tracked locally without retaining plaintext user input.</p>
                    <p class="sentinel-lesson-body">Database files remain local and are excluded from version control via <span class="sentinel-code">.gitignore</span>.</p>
                </div>
            </section>
        </div>
        """
    )


def _render_about_project() -> None:
    header = _page_header(
        "About Project",
        "About Project",
        "Architecture, mission, and defensive scope for SENTINEL AI",
    )
    mission_sentence = _format_mission_sentence(config.APP_MISSION)
    tree_text = "\n".join(
        [
            "SENTINEL_1.0/",
            "├── app.py                Main Streamlit workbench shell",
            "├── config.py             Centralized paths, limits, and heuristic weights",
            "├── modules/              URL, text, risk, explainability, and academy logic",
            "├── utils/                Input validation, SHA-256 hashing, and UTC formatting",
            "├── data/                 Labelled message evaluation dataset",
            "├── models/               Saved ML pipeline artifacts (.pkl)",
            "├── database/             Local SQLite persistence layer",
            "├── tests/                Automated pytest verification suite",
            "└── assets/               Static project assets",
        ]
    )

    st.html(
        f"""
        <div class="sentinel-main-view">
            {header}
            <section class="sentinel-panel">
                <div class="sentinel-panel-header">
                    <h2 class="sentinel-panel-title">{_esc(config.APP_FULL_TITLE)}</h2>
                    <span class="sentinel-chip">v{_esc(config.APP_VERSION)}</span>
                </div>
                <p class="sentinel-lesson-body">Mission: {_esc(mission_sentence)}</p>
            </section>
            <section class="sentinel-split-2-1">
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Workspace structure</h2>
                        <span class="sentinel-panel-meta">README.md</span>
                    </div>
                    <pre class="sentinel-mono-block">{_esc(tree_text)}</pre>
                </div>
                <div class="sentinel-panel">
                    <div class="sentinel-panel-header">
                        <h2 class="sentinel-panel-title">Defensive scope</h2>
                        <span class="sentinel-dot sentinel-dot--amber" aria-hidden="true"></span>
                    </div>
                    <p class="sentinel-lesson-body">SENTINEL AI is an educational and defensive awareness workbench. Static URL heuristics and machine-learning cues are advisory only and never guarantee that a URL or message is safe or malicious.</p>
                    <p class="sentinel-lesson-body">The static analyzer never opens, fetches, or executes submitted URLs.</p>
                </div>
            </section>
        </div>
        """
    )


_PAGE_RENDERERS = {
    "Overview": _render_overview,
    "URL Scanner": _render_url_scanner,
    "AI Message Detector": _render_message_detector,
    "Threat Analytics": _render_threat_analytics,
    "Cyber Academy": _render_cyber_academy,
    "Scan History": _render_scan_history,
    "About Project": _render_about_project,
}


def main() -> None:
    st.html(_WORKBENCH_CSS)
    with st.sidebar:
        current_page = _render_sidebar()
    renderer = _PAGE_RENDERERS.get(current_page, _render_overview)
    renderer()


if __name__ == "__main__":
    main()
