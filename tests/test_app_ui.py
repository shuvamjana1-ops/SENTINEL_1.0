"""Black-box acceptance tests for the SENTINEL AI Streamlit UI shell (`app.py`)."""

from __future__ import annotations

import ast
import html
import re
from pathlib import Path

import pytest
from streamlit.testing.v1 import AppTest

import config

REPO_ROOT = Path(__file__).resolve().parent.parent
APP_PATH = REPO_ROOT / "app.py"

EXPECTED_PAGES: list[str] = [
    "Overview",
    "URL Scanner",
    "AI Message Detector",
    "Threat Analytics",
    "Cyber Academy",
    "Scan History",
    "About Project",
]

EMOJI_PATTERN = re.compile(
    r"[\U0001F1E0-\U0001F1FF\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]"
)
STYLE_BLOCK_PATTERN = re.compile(r"<style\b[^>]*>.*?</style>", re.IGNORECASE | re.DOTALL)
SVG_BLOCK_PATTERN = re.compile(r"<svg\b[^>]*>.*?</svg>", re.IGNORECASE | re.DOTALL)
HTML_TAG_PATTERN = re.compile(r"<[^>]+>")


def _strip_style_blocks(raw: str) -> str:
    return STYLE_BLOCK_PATTERN.sub(" ", raw)


def _html_to_visible_text(raw: str) -> str:
    without_style = _strip_style_blocks(raw)
    without_svg = SVG_BLOCK_PATTERN.sub(" ", without_style)
    without_tags = HTML_TAG_PATTERN.sub(" ", without_svg)
    return " ".join(html.unescape(without_tags).split())


def _element_text(el: object) -> str:
    for attr in ("value", "body"):
        val = getattr(el, attr, None)
        if isinstance(val, str):
            return val
    return ""


def _collect_main_visible_text(at: AppTest) -> str:
    """Collect visible text rendered inside the main workspace area."""
    parts: list[str] = []
    main = at.main

    for el in main.html:
        parts.append(_html_to_visible_text(_element_text(el)))

    for el in main.markdown:
        parts.append(_html_to_visible_text(_element_text(el)))

    for attr in ("title", "header", "subheader", "caption", "info", "success", "warning", "text"):
        for el in getattr(main, attr):
            parts.append(" ".join(_element_text(el).split()))

    for el in main.metric:
        label = getattr(el, "label", "") or ""
        value = getattr(el, "value", "") or ""
        parts.append(f"{label} {value}".strip())

    return " ".join(p for p in parts if p).strip()


def _collect_all_visible_text(at: AppTest) -> str:
    """Collect visible text across sidebar and main workspace (excluding <style> blocks)."""
    parts: list[str] = []

    for el in at.html:
        parts.append(_html_to_visible_text(_element_text(el)))

    for el in at.markdown:
        parts.append(_html_to_visible_text(_element_text(el)))

    for attr in ("title", "header", "subheader", "caption", "info", "success", "warning", "text"):
        for el in getattr(at, attr):
            parts.append(" ".join(_element_text(el).split()))

    for radio in at.sidebar.radio:
        parts.extend(str(opt) for opt in radio.options)

    return " ".join(p for p in parts if p).strip()


def _run_app(page: str | None = None) -> AppTest:
    at = AppTest.from_file(str(APP_PATH), default_timeout=20)
    at.run()
    assert len(at.exception) == 0, f"Unexpected app exception on initial load: {[e.value for e in at.exception]}"
    assert len(at.error) == 0, f"Unexpected st.error on initial load: {[e.value for e in at.error]}"

    if page is not None:
        assert len(at.sidebar.radio) == 1
        at.sidebar.radio[0].set_value(page).run()
        assert len(at.exception) == 0, f"Unexpected app exception on '{page}': {[e.value for e in at.exception]}"
        assert len(at.error) == 0, f"Unexpected st.error on '{page}': {[e.value for e in at.error]}"
    return at


def _extract_set_page_config_kwargs(app_path: Path) -> dict[str, object]:
    tree = ast.parse(app_path.read_text(encoding="utf-8"), filename=str(app_path))
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            func = node.func
            is_set_page_config = (
                isinstance(func, ast.Attribute) and func.attr == "set_page_config"
            ) or (isinstance(func, ast.Name) and func.id == "set_page_config")
            if is_set_page_config:
                kwargs: dict[str, object] = {}
                for kw in node.keywords:
                    if kw.arg is not None and isinstance(kw.value, ast.Constant):
                        kwargs[kw.arg] = kw.value.value
                return kwargs
    pytest.fail("Could not locate st.set_page_config(...) call in app.py")


def test_initial_load_and_sidebar_navigation_options():
    at = _run_app()

    assert len(at.sidebar.radio) == 1
    radio = at.sidebar.radio[0]
    assert list(radio.options) == EXPECTED_PAGES
    assert radio.value == "Overview"


@pytest.mark.parametrize("page", EXPECTED_PAGES)
def test_each_navigation_page_renders_without_errors(page: str):
    at = _run_app(page)

    assert len(at.sidebar.radio) == 1
    assert list(at.sidebar.radio[0].options) == EXPECTED_PAGES
    assert at.sidebar.radio[0].value == page

    main_text = _collect_main_visible_text(at)
    assert len(main_text) > 50, f"Expected substantive main content on '{page}', got: {main_text!r}"


def test_all_seven_pages_render_distinct_page_specific_content():
    main_texts: dict[str, str] = {}
    body_without_title: dict[str, str] = {}

    for page in EXPECTED_PAGES:
        at = _run_app(page)
        text = _collect_main_visible_text(at)
        main_texts[page] = text

        if page == "Overview":
            lower = text.lower()
            assert (
                "overview" in lower
                or "security evaluation" in lower
                or "inspection" in lower
            ), f"Overview page missing domain context: {text!r}"
        else:
            assert page in text, f"Expected page heading/label '{page}' in main content: {text!r}"

        stripped = " ".join(text.replace(page, "").split())
        body_without_title[page] = stripped

    assert len(set(main_texts.values())) == len(EXPECTED_PAGES), (
        "All 7 navigation pages must render distinct main-area content"
    )
    assert len(set(body_without_title.values())) == len(EXPECTED_PAGES), (
        "Pages must not reuse identical boilerplate body text with only the title changed"
    )


def test_no_emojis_in_page_icon_or_rendered_ui():
    page_config_kwargs = _extract_set_page_config_kwargs(APP_PATH)
    page_icon = page_config_kwargs.get("page_icon")
    assert isinstance(page_icon, str) and page_icon.strip(), "st.set_page_config must define a non-empty page_icon"
    assert not EMOJI_PATTERN.search(page_icon), f"Emoji found in st.set_page_config page_icon: {page_icon!r}"
    assert page_icon == ":material/shield:", f"Expected standardized Material icon ':material/shield:', got {page_icon!r}"

    for page in EXPECTED_PAGES:
        at = _run_app(page)

        for el in at.html:
            non_style_html = _strip_style_blocks(_element_text(el))
            assert not EMOJI_PATTERN.search(non_style_html), (
                f"Emoji found in at.html on '{page}': {non_style_html!r}"
            )

        for attr in ("title", "header", "subheader", "caption", "info", "success"):
            for el in getattr(at, attr):
                val = _element_text(el)
                assert not EMOJI_PATTERN.search(val), (
                    f"Emoji found in at.{attr} on '{page}': {val!r}"
                )

        for el in at.markdown:
            non_style_md = _strip_style_blocks(_element_text(el))
            assert not EMOJI_PATTERN.search(non_style_md), (
                f"Emoji found in at.markdown on '{page}': {non_style_md!r}"
            )

        for opt in at.sidebar.radio[0].options:
            assert not EMOJI_PATTERN.search(str(opt)), f"Emoji found in sidebar radio option: {opt!r}"


def test_slop_strings_absent_and_domain_truth_present():
    forbidden_substrings = (
        "phase 1 initialized",
        "phase 1 environment setup is complete",
    )

    for page in EXPECTED_PAGES:
        at = _run_app(page)
        all_text = _collect_all_visible_text(at)
        all_lower = all_text.lower()

        for slop in forbidden_substrings:
            assert slop not in all_lower, f"Starter-shell slop '{slop}' found on '{page}'"

        for info_el in at.info:
            info_text = _element_text(info_el)
            assert "advisory notice:" not in info_text.lower(), (
                f"Starter-shell st.info('Advisory Notice: ...') still present on '{page}': {info_text!r}"
            )

        assert config.APP_NAME in all_text, f"config.APP_NAME missing on '{page}'"
        assert config.APP_VERSION in all_text, f"config.APP_VERSION missing on '{page}'"
        assert "do not guarantee" in all_lower, f"Advisory disclaimer missing on '{page}'"
        assert "safety" in all_lower and "maliciousness" in all_lower, (
            f"Advisory safety/maliciousness framing missing on '{page}'"
        )


def test_overview_and_url_scanner_expose_real_config_truth():
    overview_at = _run_app("Overview")
    overview_text = _collect_main_visible_text(overview_at)
    assert str(len(config.URL_HEURISTIC_WEIGHTS)) in overview_text
    assert (
        f"{config.MAX_URL_LENGTH:,}" in overview_text or str(config.MAX_URL_LENGTH) in overview_text
    )
    assert (
        f"{config.MAX_MESSAGE_LENGTH:,}" in overview_text or str(config.MAX_MESSAGE_LENGTH) in overview_text
    )

    scanner_at = _run_app("URL Scanner")
    scanner_text = _collect_main_visible_text(scanner_at)
    scanner_lower = scanner_text.lower()

    for rule_name, weight in config.URL_HEURISTIC_WEIGHTS.items():
        assert rule_name in scanner_text or rule_name.replace("_", " ") in scanner_lower, (
            f"Heuristic rule '{rule_name}' from config.URL_HEURISTIC_WEIGHTS missing on URL Scanner"
        )
        assert str(weight) in scanner_text, (
            f"Heuristic weight '{weight}' for '{rule_name}' missing on URL Scanner"
        )

    for band_name, (min_score, max_score) in config.URL_RISK_BANDS.items():
        assert band_name in scanner_text, f"Risk band '{band_name}' missing on URL Scanner"
        assert str(min_score) in scanner_text and str(max_score) in scanner_text, (
            f"Risk band range {min_score}-{max_score} for '{band_name}' missing on URL Scanner"
        )
