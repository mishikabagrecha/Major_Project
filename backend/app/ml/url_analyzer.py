"""
Safe Lexical URL Analyzer

Performs isolated, safe lexical analysis of submitted URLs.
CRITICAL SAFETY RULE: Never sends HTTP requests, DNS queries, or establishes network connections to untrusted URLs.
"""

from typing import Dict, Any, List
from urllib.parse import urlparse
import re
import math


HIGH_ABUSE_TLDS = {
    "xyz", "top", "click", "buzz", "work", "zip", "mov", "country",
    "tk", "ml", "ga", "cf", "gq", "kim", "loan", "party", "date"
}

SUSPICIOUS_PATH_KEYWORDS = [
    "login", "signin", "verify", "verification", "update", "secure", "security",
    "account", "banking", "invoice", "password", "credential", "mfa", "duo",
    "portal", "confirm", "auth", "authorize", "reset"
]

TARGETED_BRAND_PREFIXES = [
    "microsoft", "office365", "google", "apple", "paypal", "duo", "okta",
    "outlook", "sharepoint", "chase", "wellsfargo", "bankofamerica"
]


def calculate_entropy(text: str) -> float:
    """Calculates Shannon entropy of a string."""
    if not text:
        return 0.0
    prob = [float(text.count(c)) / len(text) for c in set(text)]
    return -sum(p * math.log2(p) for p in prob)


def analyze_url_safely(url_str: str) -> Dict[str, Any]:
    """
    Safely inspects a URL's structure and lexical properties.
    Returns categorized risk, detected indicators, and explicit safety disclaimers.
    """
    if not url_str or not isinstance(url_str, str):
        return {
            "valid_syntax": False,
            "risk_assessment": "invalid_syntax",
            "findings": ["No valid URL string provided"],
            "reputation_checked": False,
            "reputation_source": None,
            "safety_disclaimer": "URL analysis strictly lexical. URL was never resolved or visited."
        }

    raw = url_str.strip()
    if not raw.startswith(("http://", "https://")):
        raw = "http://" + raw

    try:
        parsed = urlparse(raw)
        hostname = (parsed.hostname or "").lower()
        path = (parsed.path or "").lower()
        query = (parsed.query or "").lower()
    except Exception as e:
        return {
            "valid_syntax": False,
            "risk_assessment": "invalid_syntax",
            "findings": [f"Malformed URL syntax: {str(e)}"],
            "reputation_checked": False,
            "reputation_source": None,
            "safety_disclaimer": "URL was never resolved or visited."
        }

    findings: List[str] = []
    suspicious_score = 0

    # 1. Scheme Check
    if parsed.scheme == "http":
        findings.append("Insecure plain HTTP transport (lacks TLS encryption)")
        suspicious_score += 1

    # 2. IP-based Hostname
    ip_pattern = r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$'
    if re.match(ip_pattern, hostname):
        findings.append(f"Direct IPv4 address used as destination host ({hostname}) instead of registered domain")
        suspicious_score += 3

    # 3. Embedded Authority / @ Symbol
    if "@" in parsed.netloc:
        findings.append("Embedded '@' symbol detected; likely masking destination host authority")
        suspicious_score += 3

    # 4. Punycode / IDN Homograph
    if "xn--" in hostname:
        findings.append("Internationalized Domain Name (IDN / Punycode) detected; possible homograph spoofing")
        suspicious_score += 2

    # 5. High Abuse TLD
    tld = hostname.split(".")[-1] if "." in hostname else ""
    if tld in HIGH_ABUSE_TLDS:
        findings.append(f"Domain registered under high-abuse TLD (.{tld})")
        suspicious_score += 2

    # 6. Deceptive Subdomain Brand Impersonation
    subdomains = hostname.split(".")
    if len(subdomains) > 3:
        findings.append(f"Unusually deep subdomain hierarchy ({len(subdomains)} levels)")
        suspicious_score += 1

    for brand in TARGETED_BRAND_PREFIXES:
        if brand in hostname:
            # Check if it's the actual domain or just a subdomain prefix
            registered_domain = ".".join(subdomains[-2:]) if len(subdomains) >= 2 else hostname
            if brand not in registered_domain:
                findings.append(f"Trusted brand name '{brand}' embedded in subdomain of third-party host ({registered_domain})")
                suspicious_score += 3

    # 7. Sensitive Keywords in Path or Query
    matched_keywords = [kw for kw in SUSPICIOUS_PATH_KEYWORDS if kw in path or kw in query]
    if matched_keywords:
        findings.append(f"Authentication/credential harvesting keywords in URL path: {', '.join(matched_keywords[:4])}")
        suspicious_score += 2

    # 8. High Entropy
    entropy = calculate_entropy(hostname)
    if entropy > 4.2 and len(hostname) > 15:
        findings.append(f"Elevated domain name entropy ({entropy:.2f}); possible algorithmic generation (DGA)")
        suspicious_score += 1

    # Risk Determination
    if suspicious_score >= 4:
        risk_assessment = "elevated_risk"
    elif suspicious_score >= 1:
        risk_assessment = "suspicious"
    else:
        risk_assessment = "low_risk_lexical"
        findings.append("No overt deceptive lexical patterns detected in hostname or path")

    return {
        "valid_syntax": True,
        "hostname": hostname,
        "scheme": parsed.scheme,
        "risk_assessment": risk_assessment,
        "suspicious_score": suspicious_score,
        "findings": findings,
        "reputation_checked": False,
        "reputation_source": None,
        "safety_disclaimer": "URL analysis strictly lexical. URL was never visited or connected to by CyberShield."
    }
