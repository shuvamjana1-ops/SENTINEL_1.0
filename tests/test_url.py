"""Unit tests for the static URL Threat Analyzer and shared helpers."""

import config
from modules.url_analyzer import analyze_url
from utils.helpers import hash_input_sha256, short_hash_reference, validate_text_input


def test_valid_https_url_parses_cleanly_without_claiming_guaranteed_safety():
    result = analyze_url("https://www.python.org/downloads/")

    assert result.is_valid is True
    assert result.error_message is None
    assert result.features is not None
    assert result.features.scheme == "https"
    assert result.features.hostname == "www.python.org"
    assert result.heuristic_score == 0
    assert result.risk_band == "Low"
    # Must not automatically claim the site is guaranteed safe
    assert "safe" not in result.classification_label.lower()
    assert "does not guarantee" in result.summary.lower()


def test_http_scheme_triggers_insecure_http_indicator():
    result = analyze_url("http://example.org/welcome")

    assert result.is_valid is True
    indicator_ids = {ind.id for ind in result.indicators}
    assert "insecure_http" in indicator_ids
    assert result.heuristic_score >= config.URL_HEURISTIC_WEIGHTS["insecure_http"]


def test_bare_domain_assumes_https_and_does_not_trigger_insecure_http():
    result = analyze_url("example.org/about")

    assert result.is_valid is True
    assert result.features is not None
    assert result.features.scheme_assumed is True
    indicator_ids = {ind.id for ind in result.indicators}
    assert "insecure_http" not in indicator_ids


def test_ipv4_and_ipv6_literal_hosts_are_identified():
    ipv4_result = analyze_url("http://192.168.1.50/login")
    assert ipv4_result.is_valid is True
    assert ipv4_result.features is not None
    assert ipv4_result.features.is_ip_literal is True
    assert "ip_literal_host" in {ind.id for ind in ipv4_result.indicators}

    ipv6_result = analyze_url("https://[2001:db8::1]/portal")
    assert ipv6_result.is_valid is True
    assert ipv6_result.features is not None
    assert ipv6_result.features.is_ip_literal is True
    assert "ip_literal_host" in {ind.id for ind in ipv6_result.indicators}


def test_userinfo_punycode_and_shortener_indicators():
    at_result = analyze_url("https://trusted.example.com@evil-login.tk/verify")
    assert at_result.is_valid is True
    at_ids = {ind.id for ind in at_result.indicators}
    assert {"userinfo_at_symbol", "suspicious_tld", "suspicious_keywords"}.issubset(at_ids)
    assert at_result.risk_band in ("Medium", "High")

    puny_result = analyze_url("https://xn--pple-43d.com/signin")
    assert puny_result.is_valid is True
    assert "punycode_domain" in {ind.id for ind in puny_result.indicators}

    short_result = analyze_url("https://bit.ly/3xyzDemo")
    assert short_result.is_valid is True
    assert "url_shortener" in {ind.id for ind in short_result.indicators}


def test_empty_and_malformed_inputs_are_handled_gracefully():
    for bad_input in [
        None,
        "",
        "   ",
        "not a valid url",
        "justoneword",
        "http://",
        "javascript:alert(1)",
        "ftp://files.example.com/archive.zip",
        "https://example.com:notaport/test",
        "https://bad..domain.com/test",
        "https://example.com/" + ("a" * (config.MAX_URL_LENGTH + 50)),
    ]:
        result = analyze_url(bad_input)  # type: ignore[arg-type]
        assert result.is_valid is False
        assert result.error_message
        assert result.risk_band == "Invalid"


def test_to_dict_returns_serializable_structure():
    result = analyze_url("http://198.51.100.10/login?verify=1")
    data = result.to_dict()

    assert data["is_valid"] is True
    assert isinstance(data["indicators"], list)
    assert isinstance(data["features"], dict)
    assert isinstance(data["recommendations"], list)


def test_helpers_validation_and_hashing():
    ok, cleaned, err = validate_text_input("  hello world  ", max_length=50, field_name="Message")
    assert ok is True
    assert cleaned == "hello world"
    assert err == ""

    bad_empty = validate_text_input("   ", max_length=50, field_name="Message")
    assert bad_empty[0] is False

    bad_long = validate_text_input("x" * 100, max_length=50, field_name="Message")
    assert bad_long[0] is False

    digest = hash_input_sha256("https://example.com")
    assert len(digest) == 64
    assert short_hash_reference("https://example.com", length=12) == digest[:12]
