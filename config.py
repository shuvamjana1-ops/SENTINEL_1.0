"""Centralized configuration for SENTINEL AI.

Keeping file paths, limits, and constants in one place avoids scattering
hardcoded values across modules and makes the project easier to maintain.
"""

from pathlib import Path

# Base project directory (resolves to the SENTINEL_1.0 root folder)
BASE_DIR: Path = Path(__file__).resolve().parent

# Subdirectories
DATA_DIR: Path = BASE_DIR / "data"
MODELS_DIR: Path = BASE_DIR / "models"
DATABASE_DIR: Path = BASE_DIR / "database"
ASSETS_DIR: Path = BASE_DIR / "assets"

# File paths
DATASET_PATH: Path = DATA_DIR / "messages.csv"
MODEL_PATH: Path = MODELS_DIR / "phishing_model.pkl"
DATABASE_PATH: Path = DATABASE_DIR / "sentinel.db"

# Application metadata
APP_NAME: str = "SENTINEL AI"
APP_FULL_TITLE: str = (
    "SENTINEL AI — Security Evaluation and Network Threat Intelligence Learning Engine"
)
APP_MISSION: str = "DETECT. EXPLAIN. EDUCATE. PROTECT."
APP_VERSION: str = "0.1.0"

# Safety & input validation limits
MAX_URL_LENGTH: int = 2048
MAX_MESSAGE_LENGTH: int = 10000

# ---------------------------------------------------------------------------
# URL Heuristic Indicator Configuration (Prototype / Educational Weights)
# ---------------------------------------------------------------------------
# Note: These weights form a transparent structural heuristic, NOT a verified
# probability of maliciousness. Thresholds and weights can be tuned here.

URL_HEURISTIC_WEIGHTS: dict[str, int] = {
    "ip_literal_host": 35,
    "userinfo_at_symbol": 30,
    "punycode_domain": 25,
    "insecure_http": 15,
    "non_standard_port": 15,
    "double_slash_in_path": 15,
    "url_shortener": 15,
    "excessive_url_length": 15,
    "excessive_subdomains": 15,
    "suspicious_tld": 15,
    "many_hyphens_in_host": 10,
    "suspicious_keywords": 10,
    "encoded_characters": 10,
}

URL_LONG_LENGTH_THRESHOLD: int = 75
URL_SUBDOMAIN_THRESHOLD: int = 3
URL_HYPHEN_THRESHOLD: int = 3
URL_PERCENT_ENCODING_THRESHOLD: int = 3

# Prototype heuristic score bands: (min_score_inclusive, label)
URL_RISK_BANDS: dict[str, tuple[int, int]] = {
    "Low": (0, 24),
    "Medium": (25, 59),
    "High": (60, 100),
}

SUSPICIOUS_TLDS: tuple[str, ...] = (
    "tk",
    "ml",
    "ga",
    "cf",
    "gq",
    "xyz",
    "top",
    "click",
    "work",
    "zip",
    "mov",
    "ru",
    "su",
)

URL_SHORTENER_DOMAINS: tuple[str, ...] = (
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "is.gd",
    "buff.ly",
    "rb.gy",
    "cutt.ly",
    "shorturl.at",
)

SUSPICIOUS_URL_KEYWORDS: tuple[str, ...] = (
    "login",
    "signin",
    "verify",
    "verification",
    "update",
    "secure",
    "security",
    "account",
    "banking",
    "confirm",
    "password",
    "credential",
    "wallet",
    "urgent",
    "suspended",
    "unlock",
    "webscr",
)

