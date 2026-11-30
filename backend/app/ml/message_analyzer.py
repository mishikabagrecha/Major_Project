"""
Safe Message and Email Scanner

Performs in-memory semantic and indicator analysis of SMS, WhatsApp, and Email messages.
CRITICAL SAFETY & PRIVACY RULES:
1. Never connects to or opens URLs found in messages.
2. Never executes code or downloads attachments.
3. Protects user privacy: message content is analyzed in-memory and NEVER logged to persistent server logs.
"""

from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import re
from backend.app.ml.url_analyzer import analyze_url_safely


def analyze_message_safely(
    content: str,
    message_type: str = "auto",
    sender_info: Optional[str] = None,
    subject: Optional[str] = None
) -> Dict[str, Any]:
    """
    Safely inspects SMS, WhatsApp, or Email message content for deception, urgency,
    credential harvesting, financial fraud, and embedded malicious links.
    """
    now = datetime.now(timezone.utc)
    raw_content = (content or "").strip()
    raw_sender = (sender_info or "").strip()
    raw_subject = (subject or "").strip()

    combined_text = f"{raw_subject}. {raw_sender}. {raw_content}"
    lower_text = combined_text.lower()

    if len(raw_content) < 5:
        return {
            "valid_input": False,
            "risk_level": "low",
            "findings": ["Message text is too short to analyze."],
            "reasons": ["A minimum of 5 characters is required for message analysis."],
            "threats_detected": [],
            "urls_analyzed": [],
            "recommended_steps": ["Please paste the complete message text, including any links or sender details."],
            "data_source": "CyberShield Heuristic Scanner",
            "last_checked": now.isoformat(),
            "privacy_notice": "In-memory processing active: content was not stored in server logs."
        }

    findings: List[str] = []
    reasons: List[str] = []
    threats_detected: List[str] = []
    suspicious_score = 0

    # 1. Extract and analyze all embedded URLs safely
    url_pattern = r'https?://[^\s<>"\')]+|www\.[^\s<>"\')]+|\b[a-zA-Z0-9_\-]+\.(?:top|xyz|click|buzz|club|online|site|tk|info|cc|live)(?:/[^\s<>"\']*)?'
    found_urls = re.findall(url_pattern, combined_text, re.IGNORECASE)
    urls_analyzed = []
    has_elevated_url = False

    for u in set(found_urls[:5]):
        u_res = analyze_url_safely(u)
        urls_analyzed.append(u_res)
        if u_res.get("risk_assessment") in ("elevated_risk", "suspicious"):
            has_elevated_url = True
            findings.append(f"Embedded suspicious URL detected: '{u}' ({'; '.join(u_res['findings'][:2])})")
            reasons.append(f"The link '{u}' uses deceptive structures characteristic of credential phishing or malware distribution.")
            threats_detected.append("suspicious_url")
            suspicious_score += 4

    # 2. Urgency and Psychological Pressure Tactics
    urgency_patterns = [
        (r'\b(?:within|in)\s+(?:1|2|3|24|48)\s*hours?\b', "Strict artificial time deadline", 3),
        (r'\b(?:immediate\s+action\s+required|urgent|act\s+now|action\s+required)\b', "Coercive urgency language", 2),
        (r'\b(?:account\s+will\s+be\s+(?:suspended|deleted|terminated|locked|closed))\b', "Threat of administrative account termination", 3),
        (r'\b(?:legal\s+action|lawsuit|warrant|police|arrest|court)\b', "Legal threat / intimidation tactics", 3),
        (r'\b(?:last\s+warning|final\s+notice)\b', "Final warning pressure tactic", 2),
    ]
    for pattern, desc, score in urgency_patterns:
        if re.search(pattern, lower_text):
            findings.append(f"Psychological urgency tactic: {desc}")
            reasons.append(f"Attackers use artificial deadlines to cause panic so victims act before verifying authenticity.")
            threats_detected.append("urgency_coercion")
            suspicious_score += score
            break

    # 3. OTP and Credential Harvesting Language
    otp_patterns = [
        (r'\b(?:otp|one-time\s+password|verification\s+code|security\s+code|2fa\s+code|sms\s+code)\b', "Explicit request for One-Time Password (OTP) or 2FA code", 4),
        (r'\b(?:enter\s+your\s+password|confirm\s+your\s+password|verify\s+your\s+credentials|login\s+to\s+verify)\b', "Prompt to enter password or login credentials", 3),
        (r'\b(?:share\s+the\s+code|send\s+me\s+the\s+code|tell\s+me\s+the\s+pin)\b', "Direct solicitation to share private authentication code", 4),
    ]
    for pattern, desc, score in otp_patterns:
        if re.search(pattern, lower_text):
            findings.append(f"Credential solicitation: {desc}")
            reasons.append("Legitimate organizations, banks, and IT staff will NEVER ask you to disclose an OTP, PIN, or password.")
            threats_detected.append("credential_harvesting")
            suspicious_score += score

    # 4. Financial Scams & Payment Demands
    financial_patterns = [
        (r'\b(?:gift\s+cards?|apple\s+card|google\s+play\s+card|steam\s+card)\b', "Demand for untraceable gift card purchases", 4),
        (r'\b(?:wire\s+transfer|routing\s+number|swift\s+code|bank\s+transfer)\b', "Unusual bank wire transfer request", 3),
        (r'\b(?:bitcoin|cryptocurrency|crypto\s+wallet|btc|usdt)\b', "Cryptocurrency payment requirement", 4),
        (r'\b(?:handling\s+fee|customs\s+fee|clearance\s+fee|delivery\s+fee)\b', "Advance-fee or small parcel release fee demand", 3),
        (r'\b(?:zelle|venmo|cash\s*app|paypal\s+friends)\b', "Peer-to-peer money transfer request", 2),
    ]
    for pattern, desc, score in financial_patterns:
        if re.search(pattern, lower_text):
            findings.append(f"Financial transaction solicitation: {desc}")
            reasons.append("Requests for payment via gift cards, wire transfers, or P2P apps are extremely common in advance-fee and executive impersonation scams.")
            threats_detected.append("financial_scam")
            suspicious_score += score

    # 5. Impersonation & Spoofing Language
    impersonation_keywords = [
        ("university it", "Campus IT Department"),
        ("help desk", "IT Help Desk"),
        ("microsoft 365", "Microsoft 365 Support"),
        ("duo security", "Duo Multi-Factor Authentication"),
        ("internal revenue", "Tax Authority / IRS"),
        ("postal service", "Postal / Courier Delivery Service"),
        ("package delivery", "Package Courier"),
        ("paypal", "PayPal Security"),
        ("bank fraud", "Bank Fraud Prevention"),
        ("dean", "University Leadership / Dean"),
    ]
    for kw, label in impersonation_keywords:
        if kw in lower_text:
            findings.append(f"Organizational pretext: Message claims to originate from {label}")
            reasons.append(f"Impersonating trusted authorities ({label}) lowers suspicion and exploits professional hierarchy.")
            threats_detected.append("impersonation")
            suspicious_score += 1
            break

    # 6. Sender Anomaly Checks (if sender provided)
    if raw_sender:
        sender_lower = raw_sender.lower()
        # Freemail domain used for institutional claim
        freemail_domains = ["@gmail.com", "@yahoo.com", "@hotmail.com", "@outlook.com", "@aol.com"]
        is_freemail = any(d in sender_lower for d in freemail_domains)
        claims_authority = any(k in lower_text for k in ("university", "campus", "it support", "microsoft", "paypal", "chase", "bank", "dean", "professor"))
        
        if is_freemail and claims_authority:
            findings.append(f"Sender address anomaly: Sender uses public webmail ({raw_sender}) while claiming official institutional authority")
            reasons.append("Official institutional communications always come from verified organizational domain names (e.g. @university.edu), never from free public email providers.")
            threats_detected.append("sender_spoofing")
            suspicious_score += 4

    # 7. Risk Level Assessment
    if suspicious_score >= 6 or has_elevated_url:
        risk_level = "critical" if any(t in threats_detected for t in ("credential_harvesting", "financial_scam")) and has_elevated_url else "high"
    elif suspicious_score >= 3:
        risk_level = "high"
    elif suspicious_score >= 1:
        risk_level = "medium"
    else:
        risk_level = "low"
        findings.append("No obvious deceptive urgency, credential theft, or scam patterns identified in this text.")
        reasons.append("The message does not contain high-confidence automated phishing markers.")

    # 8. Actionable Recommended Steps
    recommended_steps: List[str] = []
    if risk_level in ("critical", "high"):
        recommended_steps.append("Do NOT click any links, open attachments, or reply to the sender.")
        if "credential_harvesting" in threats_detected:
            recommended_steps.append("Never share your OTP, PIN, or password with anyone. We will never ask for them.")
            recommended_steps.append("If you already shared your password or OTP, immediately sign out all sessions and change your password.")
        if "financial_scam" in threats_detected:
            recommended_steps.append("Do not send money or purchase gift cards. If bank details were disclosed, call Cyber Fraud Helpline 1930 immediately.")
        recommended_steps.append("Report this message as spam/phishing in your messaging client and notify the IT Security Team.")
    elif risk_level == "medium":
        recommended_steps.append("Verify the sender's identity using an independent communication channel (e.g. official phone directory).")
        recommended_steps.append("Do not provide personal information without independently confirming the request.")
    else:
        recommended_steps.append("Even low-risk messages can occasionally be deceptive; continue practicing caution before disclosing credentials.")

    return {
        "valid_input": True,
        "message_type": message_type,
        "risk_level": risk_level,
        "suspicious_score": suspicious_score,
        "threats_detected": list(set(threats_detected)),
        "findings": findings,
        "reasons": reasons,
        "urls_analyzed": urls_analyzed,
        "recommended_steps": recommended_steps,
        "data_source": "CyberShield Heuristic & Indicator Inspection Engine",
        "last_checked": now.isoformat(),
        "privacy_notice": "In-memory processing active: submitted text was evaluated safely and was not retained in audit logs."
    }
