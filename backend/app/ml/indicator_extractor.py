"""
Observable Indicator Extractor

Extracts concrete, observable indicators directly present within user-reported incident text
and metadata. Strictly avoids fabricating non-existent indicators.
"""

from typing import List, Dict, Any
import re
from backend.app.ml.url_analyzer import analyze_url_safely


def extract_observable_indicators(
    text: str,
    affected_systems: str = "",
    evidence_names: List[str] = None
) -> List[Dict[str, Any]]:
    """
    Scans the actual input text and returns verified observable indicators.
    """
    indicators: List[Dict[str, Any]] = []
    combined_text = f"{text or ''} {affected_systems or ''}"
    evidence_names = evidence_names or []

    # 1. Extract URLs
    url_pattern = r'https?://[^\s<>"\')]+|www\.[^\s<>"\')]+|\b[a-zA-Z0-9_\-]+\.(?:top|xyz|click|buzz|club|online|site|tk|info|cc|live)(?:/[^\s<>"\']*)?'
    found_urls = re.findall(url_pattern, combined_text, re.IGNORECASE)
    for u in found_urls[:3]:
        url_analysis = analyze_url_safely(u)
        sev = "critical" if url_analysis["risk_assessment"] == "elevated_risk" else "high" if url_analysis["risk_assessment"] == "suspicious" else "medium"
        findings_str = "; ".join(url_analysis["findings"][:2])
        indicators.append({
            "description": f"Embedded URL '{u}': {findings_str}",
            "type": "url",
            "severity": sev,
            "evidence_source": "Submitted text"
        })

    # 2. Extract IPv4 addresses
    ip_pattern = r'\b(?:\d{1,3}\.){3}\d{1,3}\b'
    found_ips = [ip for ip in re.findall(ip_pattern, combined_text) if not ip.startswith("127.") and not ip.startswith("0.")]
    for ip in found_ips[:2]:
        indicators.append({
            "description": f"Observed IPv4 address: {ip}",
            "type": "ip",
            "severity": "high",
            "evidence_source": "Submitted text"
        })

    # 3. Extract Email Addresses
    email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    found_emails = re.findall(email_pattern, combined_text)
    for em in found_emails[:2]:
        indicators.append({
            "description": f"Referenced email address/sender: {em}",
            "type": "header",
            "severity": "medium",
            "evidence_source": "Submitted text"
        })

    # 4. Ransomware / Encryption file markers
    ransom_ext_pattern = r'(\.[a-zA-Z0-9_\-]*(?:_locked|_crypt|locked|crypto|enc|encrypted))\b'
    found_exts = re.findall(ransom_ext_pattern, combined_text, re.IGNORECASE)
    for ext in set(found_exts):
        indicators.append({
            "description": f"Anomalous file extension indicating mass encryption: {ext}",
            "type": "artifact",
            "severity": "critical",
            "evidence_source": "Submitted text"
        })

    if re.search(r'readme_.*\.txt|decrypt_instruction|how_to_recover', combined_text, re.IGNORECASE):
        indicators.append({
            "description": "Ransom note artifact referenced in incident text",
            "type": "artifact",
            "severity": "critical",
            "evidence_source": "Submitted text"
        })

    # 5. Financial Wire & Gift Card Requests
    financial_keywords = [
        ("gift card", "high", "Request for unrecoverable gift card purchase"),
        ("wire transfer", "high", "Request to authorize or redirect wire transfer"),
        ("routing number", "high", "Discrepancy or modification in bank routing number"),
        ("bitcoin", "high", "Demand for cryptocurrency/Bitcoin payment"),
        ("direct deposit", "high", "Unauthorized alteration of payroll direct deposit details"),
        ("zelle", "medium", "Peer-to-peer payment transfer request"),
    ]
    for kw, sev, desc in financial_keywords:
        if kw in combined_text.lower():
            indicators.append({
                "description": desc,
                "type": "behavioral",
                "severity": sev,
                "evidence_source": "Submitted text"
            })

    # 6. Psychological Coercion & Urgency Tactics
    urgency_keywords = [
        ("2 hours", "critical", "Strict artificial deadline for account suspension/deletion"),
        ("terminate in 2 hours", "critical", "Strict artificial deadline for account suspension"),
        ("immediate action required", "high", "Coercive urgency language"),
        ("password will expire", "medium", "Deceptive password expiration notification"),
        ("account suspended", "high", "Pretext of sudden administrative account suspension"),
        ("account is deleted", "high", "Threat of permanent account termination"),
        ("duo revoked", "high", "Claim of MFA credential invalidation"),
    ]
    for kw, sev, desc in urgency_keywords:
        if kw in combined_text.lower():
            indicators.append({
                "description": desc,
                "type": "behavioral",
                "severity": sev,
                "evidence_source": "Submitted text"
            })

    # 7. Authentication & Lateral Movement Markers
    auth_markers = [
        ("impossible travel", "high", "Impossible travel authentication logged across disparate geographical regions"),
        ("mfa fatigue", "high", "Repeated high-frequency multi-factor authentication push prompts"),
        ("brute force", "high", "High-volume repeated password attempt pattern observed"),
        ("powershell", "high", "Command-line script execution (PowerShell) referenced on endpoint"),
        ("mimikatz", "critical", "Known credential-dumping tool execution (Mimikatz) detected"),
        ("locked out", "high", "User locked out of account; possible unauthorized password reset"),
        ("forwarding rule", "high", "Unauthorized email forwarding or delete rule identified in mailbox"),
    ]
    for kw, sev, desc in auth_markers:
        if kw in combined_text.lower():
            indicators.append({
                "description": desc,
                "type": "behavioral",
                "severity": sev,
                "evidence_source": "Submitted text"
            })

    # 8. OTP & Credential Interception Markers
    otp_markers = [
        ("shared otp", "critical", "Direct disclosure of One-Time Password (OTP) to unauthorized third party"),
        ("gave otp", "critical", "Direct disclosure of One-Time Password (OTP) to unauthorized third party"),
        ("shared password", "critical", "Direct disclosure of primary account password to external party"),
        ("gave password", "critical", "Direct disclosure of primary account password to external party"),
        ("entered password", "high", "Account password submitted on unverified destination form"),
        ("entered credentials", "high", "Account credentials submitted on unverified destination form"),
        ("verification code", "high", "Reference to One-Time SMS/Authenticator verification code"),
        ("2fa code", "high", "Reference to Two-Factor Authentication push code or token"),
    ]
    for kw, sev, desc in otp_markers:
        if kw in combined_text.lower():
            indicators.append({
                "description": desc,
                "type": "behavioral",
                "severity": sev,
                "evidence_source": "Submitted text"
            })

    # 9. Data Exposure & Information Leak Markers
    data_exposure_markers = [
        ("public link", "high", "Publicly accessible file sharing link identified"),
        ("public drive", "high", "Cloud storage drive exposed without access control restrictions"),
        ("anyone with the link", "high", "Unrestricted 'anyone with link' sharing configuration"),
        ("student records", "high", "Confidential student records or academic transcripts referenced"),
        ("ssn", "critical", "Social Security Number (SSN) / national ID exposure referenced"),
        ("credit card", "critical", "Payment card numbers or CVV codes referenced in exposure"),
        ("data leak", "high", "Potential unauthorized disclosure of sensitive data"),
        ("data exposure", "high", "Potential unauthorized disclosure of sensitive data"),
    ]
    for kw, sev, desc in data_exposure_markers:
        if kw in combined_text.lower():
            indicators.append({
                "description": desc,
                "type": "behavioral",
                "severity": sev,
                "evidence_source": "Submitted text"
            })

    # 10. Evidence File Attachment Indicators
    for fname in evidence_names:
        lower_fname = fname.lower()
        if lower_fname.endswith((".exe", ".vbs", ".bat", ".ps1", ".scr", ".dll")):
            indicators.append({
                "description": f"Executable file attachment: {fname}",
                "type": "artifact",
                "severity": "critical",
                "evidence_source": "Attached evidence"
            })
        elif lower_fname.endswith((".pcap", ".log")):
            indicators.append({
                "description": f"Network capture / forensic log file attached: {fname}",
                "type": "artifact",
                "severity": "low",
                "evidence_source": "Attached evidence"
            })

    return indicators
