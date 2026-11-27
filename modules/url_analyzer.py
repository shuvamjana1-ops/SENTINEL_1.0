"""Static URL Threat Analyzer for SENTINEL AI.

This module inspects URL syntax and structural patterns *without* making any
network requests, DNS lookups, or browser calls. It never opens or fetches
submitted URLs.

Important limitation:
    The score produced here is a transparent prototype heuristic based on
    structural indicators—not a verified probability of maliciousness.
    A URL with zero indicators is NOT guaranteed to be safe, and HTTPS alone
    does NOT prove a website is trustworthy.
"""

from __future__ import annotations

import ipaddress
import re
from dataclasses import asdict, dataclass, field
from typing import Any
from urllib.parse import urlparse

import config

_CONTROL_OR_WHITESPACE_RE = re.compile(r"[\s\x00-\x1f\x7f]")
_ALLOWED_SCHEMES = {"http", "https"}


@dataclass(frozen=True)
class UrlIndicator:
    """Represents a single structural URL indicator triggered during analysis."""

    id: str
    name: str
    severity: str
    weight: int
    evidence: str
    explanation: str


@dataclass(frozen=True)
class UrlFeatures:
    """Structured features extracted statically from a parsed URL."""

    original_input: str
    normalized_url: str
    scheme: str
    scheme_assumed: bool
    hostname: str
    port: int | None
    path: str
    query: str
    url_length: int
    hostname_length: int
    path_length: int
    query_length: int
    dot_count: int
    subdomain_count: int
    hyphen_count_in_host: int
    digit_count_in_host: int
    percent_encoding_count: int
    is_ip_literal: bool
    has_userinfo: bool
    has_punycode: bool
    tld: str
    has_suspicious_tld: bool
    is_url_shortener: bool
    has_double_slash_in_path: bool
    has_non_standard_port: bool
    suspicious_keywords: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class UrlAnalysisResult:
    """Complete output returned by the static URL threat analyzer."""

    is_valid: bool
    error_message: str | None
    features: UrlFeatures | None
    indicators: list[UrlIndicator]
    heuristic_score: int
    risk_band: str
    classification_label: str
    summary: str
    limitations_note: str
    recommendations: list[str]

    def to_dict(self) -> dict[str, Any]:
        """Convert the analysis result into a plain dictionary."""
        return {
            "is_valid": self.is_valid,
            "error_message": self.error_message,
            "features": asdict(self.features) if self.features else None,
            "indicators": [asdict(ind) for ind in self.indicators],
            "heuristic_score": self.heuristic_score,
            "risk_band": self.risk_band,
            "classification_label": self.classification_label,
            "summary": self.summary,
            "limitations_note": self.limitations_note,
            "recommendations": list(self.recommendations),
        }


def _invalid_result(error_message: str) -> UrlAnalysisResult:
    """Build a consistent error response for invalid URL inputs."""
    return UrlAnalysisResult(
        is_valid=False,
        error_message=error_message,
        features=None,
        indicators=[],
        heuristic_score=0,
        risk_band="Invalid",
        classification_label="Invalid URL Input",
        summary=error_message,
        limitations_note=(
            "Static URL analysis requires a valid HTTP or HTTPS web address."
        ),
        recommendations=[
            "Check that you pasted a complete web URL (for example, https://example.com).",
            "Do not open unfamiliar links directly in your browser.",
        ],
    )


def validate_and_normalize_url(raw_url: str | None) -> tuple[bool, str, bool, str]:
    """Validate URL syntax and normalize safely without performing network I/O.

    Args:
        raw_url: Raw URL string submitted by the user.

    Returns:
        Tuple of ``(is_valid, normalized_url, scheme_assumed, error_message)``.
    """
    if raw_url is None or not isinstance(raw_url, str):
        return False, "", False, "URL input must be a text string."

    trimmed = raw_url.strip()
    if not trimmed:
        return False, "", False, "Please enter a URL to analyze."

    if len(trimmed) > config.MAX_URL_LENGTH:
        return (
            False,
            "",
            False,
            f"URL exceeds the maximum allowed length of {config.MAX_URL_LENGTH} characters.",
        )

    if _CONTROL_OR_WHITESPACE_RE.search(trimmed):
        return (
            False,
            "",
            False,
            "Invalid URL: URLs cannot contain spaces or control characters.",
        )

    scheme_assumed = False
    candidate = trimmed

    # Detect explicit scheme (including non-HTTP schemes like javascript: or ftp:)
    if "://" in trimmed:
        parsed_initial = urlparse(trimmed)
        scheme_lower = parsed_initial.scheme.lower()
        if scheme_lower not in _ALLOWED_SCHEMES:
            return (
                False,
                "",
                False,
                f"Unsupported URL scheme '{scheme_lower}'. Only http and https are analyzed.",
            )
    else:
        # Catch scheme-like prefixes without '://' such as 'javascript:alert(1)' or 'data:text/html,...'
        scheme_probe = urlparse(trimmed)
        if scheme_probe.scheme and not _looks_like_host_with_port(trimmed):
            return (
                False,
                "",
                False,
                f"Unsupported or malformed URL scheme '{scheme_probe.scheme}'. Use http:// or https://.",
            )

        # Bare domain/IP without scheme: assume https:// for parsing only,
        # and record scheme_assumed=True so we do not falsely flag insecure HTTP.
        candidate = f"https://{trimmed}"
        scheme_assumed = True

    try:
        parsed = urlparse(candidate)
        _ = parsed.port  # Triggers ValueError on invalid ports (e.g. :abc or :99999)
    except ValueError as exc:
        return False, "", False, f"Malformed URL port or structure: {exc}"

    if parsed.scheme.lower() not in _ALLOWED_SCHEMES:
        return False, "", False, "Only http and https URLs are supported."

    hostname = parsed.hostname
    if not hostname:
        return False, "", False, "Invalid URL: missing hostname (domain or IP address)."

    # Reject plain single-word inputs like 'hello' when no scheme was provided
    # unless it is 'localhost' or a valid IP literal.
    if scheme_assumed and "." not in hostname and hostname.lower() != "localhost":
        if not _is_ip_address(hostname):
            return (
                False,
                "",
                False,
                "Invalid URL: please include a domain extension (e.g., https://example.com).",
            )

    if ".." in hostname or hostname.startswith(".") or hostname.endswith("."):
        return False, "", False, "Invalid URL: malformed domain dots in hostname."

    return True, candidate, scheme_assumed, ""


def _looks_like_host_with_port(value: str) -> bool:
    """Return True if a string without '://' looks like 'host:port(/path)'."""
    host_part = value.split("/", 1)[0]
    if ":" not in host_part:
        return False
    host, maybe_port = host_part.rsplit(":", 1)
    return bool(host) and maybe_port.isdigit() and ("." in host or host.lower() == "localhost")


def _is_ip_address(hostname: str) -> bool:
    """Return True if hostname is an IPv4 or IPv6 literal."""
    try:
        ipaddress.ip_address(hostname)
        return True
    except ValueError:
        return False


def _extract_tld(hostname: str, is_ip: bool) -> str:
    """Extract the top-level domain label when hostname is a domain name."""
    if is_ip or "." not in hostname:
        return ""
    return hostname.rsplit(".", 1)[-1].lower()


def _count_subdomains(hostname: str, is_ip: bool) -> int:
    """Estimate subdomain depth (e.g., a.b.example.com -> 2 subdomains)."""
    if is_ip or "." not in hostname:
        return 0
    labels = [label for label in hostname.split(".") if label]
    # Subtract apex domain + TLD (2 labels)
    return max(0, len(labels) - 2)


def extract_url_features(
    raw_url: str,
    normalized_url: str,
    scheme_assumed: bool,
) -> UrlFeatures:
    """Extract static structural features from a validated URL."""
    parsed = urlparse(normalized_url)
    hostname = (parsed.hostname or "").lower()
    is_ip = _is_ip_address(hostname)
    tld = _extract_tld(hostname, is_ip)

    # Check userinfo ('@' inside netloc, e.g., https://google.com@evil.example)
    has_userinfo = "@" in parsed.netloc

    # Check punycode labels (IDN homograph indicator)
    has_punycode = any(label.startswith("xn--") for label in hostname.split("."))

    # Check URL shortener domain match (exact or www. prefix)
    clean_host = hostname[4:] if hostname.startswith("www.") else hostname
    is_shortener = clean_host in config.URL_SHORTENER_DOMAINS

    # Check non-standard port
    port = parsed.port
    has_non_standard_port = port is not None and port not in (80, 443)

    # Check double slash inside path (e.g., https://example.com//redirect)
    has_double_slash_in_path = "//" in parsed.path

    # Suspicious keyword scan across full lowercase URL (excluding scheme)
    target_for_keywords = f"{hostname}{parsed.path}?{parsed.query}".lower()
    keywords_found = [
        kw for kw in config.SUSPICIOUS_URL_KEYWORDS if kw in target_for_keywords
    ]

    return UrlFeatures(
        original_input=raw_url.strip(),
        normalized_url=normalized_url,
        scheme=parsed.scheme.lower(),
        scheme_assumed=scheme_assumed,
        hostname=hostname,
        port=port,
        path=parsed.path or "/",
        query=parsed.query,
        url_length=len(normalized_url),
        hostname_length=len(hostname),
        path_length=len(parsed.path),
        query_length=len(parsed.query),
        dot_count=normalized_url.count("."),
        subdomain_count=_count_subdomains(hostname, is_ip),
        hyphen_count_in_host=hostname.count("-"),
        digit_count_in_host=sum(ch.isdigit() for ch in hostname),
        percent_encoding_count=normalized_url.count("%"),
        is_ip_literal=is_ip,
        has_userinfo=has_userinfo,
        has_punycode=has_punycode,
        tld=tld,
        has_suspicious_tld=tld in config.SUSPICIOUS_TLDS,
        is_url_shortener=is_shortener,
        has_double_slash_in_path=has_double_slash_in_path,
        has_non_standard_port=has_non_standard_port,
        suspicious_keywords=keywords_found,
    )


def _evaluate_indicators(features: UrlFeatures) -> list[UrlIndicator]:
    """Evaluate configured structural rules against extracted URL features."""
    weights = config.URL_HEURISTIC_WEIGHTS
    indicators: list[UrlIndicator] = []

    if features.is_ip_literal:
        indicators.append(
            UrlIndicator(
                id="ip_literal_host",
                name="Raw IP Address Host",
                severity="high",
                weight=weights["ip_literal_host"],
                evidence=f"Hostname is an IP address ({features.hostname})",
                explanation=(
                    "Legitimate public websites almost always use a registered domain name. "
                    "Attackers sometimes host phishing pages on raw IP addresses to evade domain filters."
                ),
            )
        )

    if features.has_userinfo:
        indicators.append(
            UrlIndicator(
                id="userinfo_at_symbol",
                name="'@' Symbol in Domain Authority",
                severity="high",
                weight=weights["userinfo_at_symbol"],
                evidence="Found '@' inside the URL authority section",
                explanation=(
                    "In a URL like https://trusted.com@other-site.example, browsers treat the text "
                    "before '@' as a username and actually connect to the domain after '@'."
                ),
            )
        )

    if features.has_punycode:
        indicators.append(
            UrlIndicator(
                id="punycode_domain",
                name="Punycode (xn--) Internationalized Domain",
                severity="high",
                weight=weights["punycode_domain"],
                evidence=f"Hostname contains 'xn--' label ({features.hostname})",
                explanation=(
                    "Punycode encodes non-ASCII characters in domains. While used legitimately for "
                    "international languages, attackers also abuse look-alike characters (homograph attacks)."
                ),
            )
        )

    if features.scheme == "http" and not features.scheme_assumed:
        indicators.append(
            UrlIndicator(
                id="insecure_http",
                name="Unencrypted HTTP Protocol",
                severity="medium",
                weight=weights["insecure_http"],
                evidence="Scheme is 'http://' instead of 'https://'",
                explanation=(
                    "Traffic over plain HTTP is not encrypted in transit, leaving data vulnerable "
                    "to eavesdropping or tampering. (Note: HTTPS alone still does not prove a site is safe.)"
                ),
            )
        )

    if features.has_non_standard_port:
        indicators.append(
            UrlIndicator(
                id="non_standard_port",
                name="Non-Standard Network Port",
                severity="medium",
                weight=weights["non_standard_port"],
                evidence=f"Port :{features.port} specified",
                explanation=(
                    "Standard web traffic uses ports 80 (HTTP) or 443 (HTTPS). Unusual ports in "
                    "user-facing links can indicate temporary or unauthorized hosting."
                ),
            )
        )

    if features.has_double_slash_in_path:
        indicators.append(
            UrlIndicator(
                id="double_slash_in_path",
                name="Double Slash ('//') in URL Path",
                severity="medium",
                weight=weights["double_slash_in_path"],
                evidence=f"Path contains '//' ({features.path})",
                explanation=(
                    "A '//' after the domain is sometimes used in open-redirect tricks or to disguise "
                    "a redirect target inside a seemingly familiar link."
                ),
            )
        )

    if features.is_url_shortener:
        indicators.append(
            UrlIndicator(
                id="url_shortener",
                name="URL Shortening Service",
                severity="medium",
                weight=weights["url_shortener"],
                evidence=f"Domain '{features.hostname}' is a known URL shortener",
                explanation=(
                    "URL shorteners hide the true destination domain until you click. Legitimate users "
                    "share them too, so inspect the destination carefully before trusting shortened links."
                ),
            )
        )

    if features.url_length > config.URL_LONG_LENGTH_THRESHOLD:
        indicators.append(
            UrlIndicator(
                id="excessive_url_length",
                name="Unusually Long URL",
                severity="low",
                weight=weights["excessive_url_length"],
                evidence=(
                    f"URL length is {features.url_length} characters "
                    f"(threshold: {config.URL_LONG_LENGTH_THRESHOLD})"
                ),
                explanation=(
                    "Long URLs with heavy tracking or redirect parameters can obscure the real domain "
                    "name in email clients or mobile browsers."
                ),
            )
        )

    if features.subdomain_count >= config.URL_SUBDOMAIN_THRESHOLD:
        indicators.append(
            UrlIndicator(
                id="excessive_subdomains",
                name="Deeply Nested Subdomains",
                severity="medium",
                weight=weights["excessive_subdomains"],
                evidence=f"Detected {features.subdomain_count} subdomain levels in '{features.hostname}'",
                explanation=(
                    "Phishing links sometimes place trusted brand names as subdomains (for example, "
                    "login.bank.example-phish.com), whereas the real owner is the rightmost registered domain."
                ),
            )
        )

    if features.has_suspicious_tld:
        indicators.append(
            UrlIndicator(
                id="suspicious_tld",
                name="Higher-Abuse Top-Level Domain (TLD)",
                severity="low",
                weight=weights["suspicious_tld"],
                evidence=f"Uses '.{features.tld}' TLD",
                explanation=(
                    "Certain low-cost or permissive TLDs appear more frequently in spam/phishing campaigns. "
                    "Legitimate sites use them too, so treat this as supporting context only."
                ),
            )
        )

    if features.hyphen_count_in_host >= config.URL_HYPHEN_THRESHOLD:
        indicators.append(
            UrlIndicator(
                id="many_hyphens_in_host",
                name="Multiple Hyphens in Hostname",
                severity="low",
                weight=weights["many_hyphens_in_host"],
                evidence=f"Hostname contains {features.hyphen_count_in_host} hyphens",
                explanation=(
                    "Look-alike domains often string multiple words together with hyphens "
                    "(such as secure-account-login-verify.example)."
                ),
            )
        )

    if features.suspicious_keywords:
        indicators.append(
            UrlIndicator(
                id="suspicious_keywords",
                name="Sensitive Account / Action Keywords",
                severity="low",
                weight=weights["suspicious_keywords"],
                evidence=f"Matched keywords: {', '.join(features.suspicious_keywords)}",
                explanation=(
                    "Words like 'login', 'verify', or 'account' are common on legitimate portals too, "
                    "so a keyword match alone is NEVER proof of phishing—combine it with domain verification."
                ),
            )
        )

    if features.percent_encoding_count >= config.URL_PERCENT_ENCODING_THRESHOLD:
        indicators.append(
            UrlIndicator(
                id="encoded_characters",
                name="Heavy Percent-Encoding in URL",
                severity="low",
                weight=weights["encoded_characters"],
                evidence=f"Found {features.percent_encoding_count} '%' encoded sequences",
                explanation=(
                    "Excessive '%XX' URL encoding can be used to hide text or redirect parameters from casual inspection."
                ),
            )
        )

    return indicators


def _determine_risk_band(score: int) -> str:
    """Map numeric heuristic score (0-100) to a configured prototype risk band."""
    for band_name, (low, high) in config.URL_RISK_BANDS.items():
        if low <= score <= high:
            return band_name
    return "High" if score > 100 else "Low"


def _build_recommendations(indicators: list[UrlIndicator], features: UrlFeatures) -> list[str]:
    """Generate beginner-friendly, defensive safety recommendations."""
    recommendations = [
        f"Verify the registered domain name carefully: read right-to-left before the first '/' ({features.hostname}).",
        "Never enter passwords or OTPs after clicking a link in an unexpected email or SMS—navigate manually via an official bookmark.",
    ]
    indicator_ids = {ind.id for ind in indicators}
    if "insecure_http" in indicator_ids:
        recommendations.append(
            "Avoid submitting sensitive information over unencrypted http:// connections."
        )
    if "url_shortener" in indicator_ids:
        recommendations.append(
            "Use a trusted link-expander or verify the sender out-of-band before visiting shortened URLs."
        )
    if not indicators:
        recommendations.append(
            "Even when no structural indicators appear, confirm the sender's identity if the link arrived unexpectedly."
        )
    return recommendations


def analyze_url(raw_url: str | None) -> UrlAnalysisResult:
    """Perform safe, static structural analysis on a user-submitted URL.

    Never opens, fetches, or executes the target URL.
    """
    is_valid, normalized_url, scheme_assumed, error_msg = validate_and_normalize_url(raw_url)
    if not is_valid:
        return _invalid_result(error_msg)

    assert raw_url is not None
    features = extract_url_features(raw_url, normalized_url, scheme_assumed)
    indicators = _evaluate_indicators(features)

    raw_score = sum(ind.weight for ind in indicators)
    heuristic_score = min(100, raw_score)
    risk_band = _determine_risk_band(heuristic_score)

    if not indicators:
        classification_label = "Low Heuristic Risk (No Structural Indicators Found)"
        summary = (
            "No common structural warning indicators were triggered in this URL. "
            "However, this does NOT guarantee the website is safe—deceptive sites can "
            "still use clean-looking HTTPS domains."
        )
    elif risk_band == "Low":
        classification_label = "Low Heuristic Risk (Minor Indicators)"
        summary = (
            f"Detected {len(indicators)} minor structural indicator(s) "
            f"(prototype heuristic score: {heuristic_score}/100). Verify the domain matches the intended organization."
        )
    elif risk_band == "Medium":
        classification_label = "Medium Heuristic Risk (Suspicious Patterns)"
        summary = (
            f"Detected {len(indicators)} structural warning indicator(s) "
            f"(prototype heuristic score: {heuristic_score}/100). Treat this link cautiously until verified independently."
        )
    else:
        classification_label = "High Heuristic Risk (Multiple Strong Indicators)"
        summary = (
            f"Detected {len(indicators)} structural warning indicator(s) "
            f"(prototype heuristic score: {heuristic_score}/100). Avoid visiting or entering credentials unless verified through official channels."
        )

    limitations_note = (
        "Prototype Heuristic Notice: This score measures structural URL traits only. "
        "It is not a live threat-intelligence verdict or a verified probability of maliciousness. "
        "SENTINEL AI never visits or downloads submitted URLs."
    )

    return UrlAnalysisResult(
        is_valid=True,
        error_message=None,
        features=features,
        indicators=indicators,
        heuristic_score=heuristic_score,
        risk_band=risk_band,
        classification_label=classification_label,
        summary=summary,
        limitations_note=limitations_note,
        recommendations=_build_recommendations(indicators, features),
    )
