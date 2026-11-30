"""
Explicit Severity Policy Engine

Evaluates operational severity based on observable evidence, predicted class, and business/system impact.
Explicitly distinguishes model prediction confidence from threat severity and identifies missing information.
"""

from typing import List, Dict, Any, Tuple


def evaluate_severity_and_uncertainty(
    predicted_category: str,
    confidence_score: float,
    indicators: List[Dict[str, Any]],
    raw_text: str,
    has_evidence_files: bool = False
) -> Dict[str, Any]:
    """
    Applies the documented severity policy to derive operational severity,
    severity rationale, and identify missing evidentiary information.
    """
    text_len = len((raw_text or "").strip())
    missing_info: List[str] = []

    # 1. Evaluate Insufficient Evidence
    is_insufficient = False
    if text_len < 25 or confidence_score < 0.40:
        is_insufficient = True
        missing_info.append("Detailed description of incident circumstances (input was fewer than 25 characters or highly ambiguous).")
        missing_info.append("Specific indicators such as exact sender addresses, URLs, or error messages.")
        return {
            "operational_severity": "low",
            "is_insufficient_evidence": True,
            "severity_rationale": "Insufficient evidence provided in description. Assessment deferred to SOC analyst manual review.",
            "missing_information": missing_info,
            "requires_analyst_review": True
        }

    # 2. Identify missing contextual evidence
    lower_text = raw_text.lower()
    if predicted_category == "phishing":
        if "header" not in lower_text and not any(ind["type"] == "header" for ind in indicators):
            missing_info.append("Full email headers (.eml / .msg file) to confirm origin server IP and SPF/DKIM verification.")
        if "entered" not in lower_text and "clicked" not in lower_text:
            missing_info.append("Confirmation of whether any credentials, MFA codes, or personal data were entered.")

    elif predicted_category == "financial_fraud":
        if "authorized" not in lower_text and "sent" not in lower_text and "paid" not in lower_text:
            missing_info.append("Status of funds: Whether payment or transfer was executed or intercepted before release.")
        missing_info.append("Direct confirmation with vendor/sender via independent out-of-band telephone verification.")

    elif predicted_category == "malware":
        if not has_evidence_files:
            missing_info.append("File sample or SHA-256 hash of suspected payload for sandbox detonation.")
        if "isolated" not in lower_text and "disconnected" not in lower_text:
            missing_info.append("Host isolation status: Whether network cable or Wi-Fi interface was disconnected.")

    elif predicted_category == "unauthorized_access":
        missing_info.append("Identity provider audit logs (IP, timestamp, user-agent, MFA device ID).")
        missing_info.append("Active session revocation status across connected devices.")

    # 3. Determine Operational Severity based on Observable Indicators
    has_critical_indicator = any(ind.get("severity") == "critical" for ind in indicators)
    has_high_indicator = any(ind.get("severity") == "high" for ind in indicators)

    if has_critical_indicator:
        severity = "critical"
        rationale = "Critical indicators observed (e.g. active ransomware encryption, credential dumper execution, or executable payload)."
    elif predicted_category in ("malware", "financial_fraud") and has_high_indicator:
        severity = "high"
        rationale = f"Elevated threat indicators identified in {predicted_category.replace('_', ' ')} incident with potential immediate financial or system disruption."
    elif predicted_category == "unauthorized_access":
        if "impossible travel" in lower_text or "foreign" in lower_text:
            severity = "high"
            rationale = "Geographical anomaly indicates active credential compromise and unauthorized access."
        else:
            severity = "medium"
            rationale = "Anomalous authentication pattern reported; containment required pending session review."
    elif predicted_category == "phishing":
        if any(ind.get("type") == "url" for ind in indicators):
            severity = "high"
            rationale = "Deceptive phishing link embedded in communication posing immediate risk of credential capture."
        else:
            severity = "medium"
            rationale = "Suspicious communication received; no confirmed credential submission reported."
    elif predicted_category == "other":
        severity = "low"
        rationale = "Content classified as non-security related IT inquiry or benign operational issue."
    else:
        severity = "medium"
        rationale = "Standard incident priority assigned based on initial NLP categorization."

    return {
        "operational_severity": severity,
        "is_insufficient_evidence": False,
        "severity_rationale": rationale,
        "missing_information": missing_info,
        "requires_analyst_review": severity in ("critical", "high") or confidence_score < 0.65
    }
