"""
CyberShield AI Incident Copilot Pipeline

Coordinates NLP classification, observable indicator extraction, safe URL analysis,
severity policy evaluation, and recommendation generation into an explainable assessment.
"""

import os
from datetime import datetime, timezone
from typing import Dict, Any, List
import joblib

from backend.app.ml.train import clean_text
from backend.app.ml.indicator_extractor import extract_observable_indicators
from backend.app.ml.severity_policy import evaluate_severity_and_uncertainty
from backend.app.ml.recommendation_library import get_recommendations_for_incident

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "incident_classifier.joblib")


class CyberIncidentCopilotPipeline:
    def __init__(self):
        self.model = None
        self.model_version = "CyberShield-NLP-TFIDF-v1.0"
        self._load_model()

    def _load_model(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
            except Exception as e:
                print(f"Warning: Failed to load trained ML model ({e}). Using rule-based fallback.")
                self.model = None
        else:
            self.model = None

    def analyze_incident(
        self,
        title: str,
        category: str,
        severity: str,
        description: str,
        affected_systems: str = "",
        evidence_filenames: List[str] = None
    ) -> Dict[str, Any]:
        """
        Executes full end-to-end incident analysis.
        """
        evidence_filenames = evidence_filenames or []
        combined_text = f"{title or ''}. {description or ''}"
        cleaned = clean_text(combined_text)

        # 1. Observable Indicators
        indicators = extract_observable_indicators(
            text=combined_text,
            affected_systems=affected_systems,
            evidence_names=evidence_filenames
        )

        # 2. NLP Classification & Confidence
        predicted_category = "other"
        confidence = 0.50
        is_rule_based = False
        lower_cleaned = cleaned.lower()

        # Specific scenario heuristic overrides
        if any(k in lower_cleaned for k in ("shared otp", "gave otp", "asked for otp", "otp code", "one-time password", "verification code", "shared password", "gave password")):
            predicted_category = "credential_theft"
            confidence = 0.90
            is_rule_based = True
        elif any(k in lower_cleaned for k in ("public drive", "public link", "data leak", "data exposure", "student records exposed", "ssn exposed")):
            predicted_category = "data_exposure"
            confidence = 0.88
            is_rule_based = True
        elif any(k in lower_cleaned for k in ("locked out", "account hacked", "hacked account", "account taken over", "unauthorized rule")):
            predicted_category = "account_compromise"
            confidence = 0.87
            is_rule_based = True
        elif any(k in lower_cleaned for k in ("suspicious link", "suspicious message", "smishing", "received sms", "whatsapp link")):
            predicted_category = "suspicious_link"
            confidence = 0.82
            is_rule_based = True
        elif len(cleaned) < 20:
            predicted_category = "other"
            confidence = 0.30
        elif self.model is not None:
            try:
                probs = self.model.predict_proba([cleaned])[0]
                classes = list(self.model.classes_)
                top_idx = int(probs.argmax())
                predicted_category = classes[top_idx]
                confidence = round(float(probs[top_idx]), 4)
            except Exception:
                predicted_category = category if category in ("phishing", "malware", "unauthorized_access", "financial_fraud") else "other"
                confidence = 0.65
                is_rule_based = True
        else:
            predicted_category = category if category in ("phishing", "malware", "unauthorized_access", "financial_fraud") else "other"
            confidence = 0.70
            is_rule_based = True

        # 3. Severity & Uncertainty Policy
        severity_result = evaluate_severity_and_uncertainty(
            predicted_category=predicted_category,
            confidence_score=confidence,
            indicators=indicators,
            raw_text=description,
            has_evidence_files=bool(evidence_filenames)
        )

        operational_severity = severity_result["operational_severity"]
        is_insufficient = severity_result["is_insufficient_evidence"]
        severity_rationale = severity_result["severity_rationale"]
        missing_info = severity_result["missing_information"]

        # 4. Human-Readable Category Title
        category_titles = {
            "phishing": "Phishing & Impersonation",
            "credential_theft": "OTP & Credential Theft",
            "account_compromise": "Account Compromise & Unauthorized Access",
            "financial_fraud": "Financial Fraud & Wire Redirection",
            "malware": "Malicious Software & System Compromise",
            "unauthorized_access": "Unauthorized Access & Account Takeover",
            "data_exposure": "Data Exposure & Information Leak",
            "suspicious_link": "Suspicious Links & Messages",
            "other": "General IT Inquiry / Operational Incident"
        }
        threat_title = category_titles.get(predicted_category, "Cybersecurity Incident")

        # 5. Formulate Plain-Language Explanation & Explainability
        if is_insufficient:
            summary = (
                f"Incident description contains insufficient detail to verify threat category with high statistical certainty. "
                f"Operational severity is temporarily set to '{operational_severity.upper()}' and routed to human analyst review."
            )
        else:
            summary = (
                f"Incident classified as {threat_title} with {confidence*100:.1f}% statistical confidence based on NLP language modeling. "
                f"Assigned operational severity: {operational_severity.upper()}."
            )

        explanation_parts = [
            f"Classification Rationale: The reported description matches linguistic and behavioral indicators characteristic of {predicted_category.replace('_', ' ')}.",
            f"Severity Rationale: {severity_rationale}",
        ]
        if missing_info:
            explanation_parts.append(
                f"Missing Context / Uncertainty Notice: To raise evidentiary certainty, the following details should be collected: {'; '.join(missing_info)}"
            )
        explanation = "\n\n".join(explanation_parts)

        # 6. Actionable Guided Recommendations
        recommendations = get_recommendations_for_incident(
            category=predicted_category,
            severity=operational_severity,
            indicators=indicators,
            is_insufficient_evidence=is_insufficient
        )

        # 7. Follow-Up Questions Tailored to Context
        follow_ups = self._generate_follow_up_questions(predicted_category, description)

        safe_guidance_notice = (
            "Safety Advisory: Automated analysis provides preliminary risk triage. It cannot certify an endpoint is completely clean without dedicated forensic logs. Never share passwords or OTPs."
        )

        model_ver = "CyberShield-RuleBased-Fallback-v1.0" if is_rule_based else self.model_version

        return {
            "threat_level": operational_severity,
            "threat_category": threat_title,
            "summary": summary,
            "confidence_score": confidence,
            "explanation": explanation,
            "indicators": indicators,
            "recommendations": recommendations,
            "follow_up_questions": follow_ups,
            "is_rule_based_fallback": is_rule_based,
            "safe_guidance_notice": safe_guidance_notice,
            "model_version": model_ver,
            "analyzed_at": datetime.now(timezone.utc)
        }

    def _generate_follow_up_questions(self, category: str, text: str) -> List[str]:
        lower = text.lower()
        questions = []
        if category in ("phishing", "suspicious_link"):
            if "clicked" not in lower and "opened" not in lower:
                questions.append("Did you click on the link or open an attachment?")
            if "entered" not in lower and "password" not in lower:
                questions.append("Did the page ask for your password, phone number, or student ID?")
            questions.append("Do you have the exact sender address or website URL?")
        elif category == "credential_theft":
            questions.append("Did you share a bank SMS OTP, 2FA code, or your account password?")
            questions.append("Which bank, email, or institutional account was targeted?")
            questions.append("Have you already changed your password or called your bank?")
        elif category in ("account_compromise", "unauthorized_access"):
            questions.append("Are you currently locked out of your account, or can you still sign in?")
            questions.append("Did you receive an alert showing login from another city or country?")
            questions.append("Were any new email forwarding rules or recovery phone numbers added?")
        elif category == "financial_fraud":
            questions.append("Has any money, wire transfer, or gift card code already been sent?")
            questions.append("Which bank or payment app was involved?")
            questions.append("Do you have a transaction reference number or payment receipt?")
        elif category == "malware":
            questions.append("Is your computer disconnected from Wi-Fi and Ethernet cables right now?")
            questions.append("Do your files have strange extensions like .locked or .crypt?")
            questions.append("Did you see a ransom note on your desktop?")
        elif category == "data_exposure":
            questions.append("What type of information was in the shared files (passwords, student IDs, personal records)?")
            questions.append("Can you change the link permissions to 'Restricted' right now?")
            questions.append("Was the link accessible to anyone on the public internet?")
        else:
            questions.append("What device and operating system are you currently using?")
            questions.append("When did you first notice this suspicious behavior?")
            questions.append("Did you receive any specific error message or popup notification?")

        return questions[:3]


# Global singleton instance
copilot_pipeline = CyberIncidentCopilotPipeline()
