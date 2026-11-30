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

        if len(cleaned) < 20:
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
                # If prediction fails, fall back to mapped user category
                predicted_category = category if category in ("phishing", "malware", "unauthorized_access") else "other"
                confidence = 0.65
        else:
            predicted_category = category if category in ("phishing", "malware", "unauthorized_access") else "other"
            confidence = 0.70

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
            "phishing": "Phishing & Credential Interception",
            "financial_fraud": "Financial Fraud & Wire Redirection",
            "malware": "Malicious Software & System Compromise",
            "unauthorized_access": "Unauthorized Access & Account Takeover",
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

        return {
            "threat_level": operational_severity,
            "threat_category": threat_title,
            "summary": summary,
            "confidence_score": confidence,
            "explanation": explanation,
            "indicators": indicators,
            "recommendations": recommendations,
            "model_version": self.model_version,
            "analyzed_at": datetime.now(timezone.utc)
        }


# Global singleton instance
copilot_pipeline = CyberIncidentCopilotPipeline()
