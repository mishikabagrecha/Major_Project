import pytest
import pytest_asyncio
from backend.app.ml.pipeline import copilot_pipeline
from backend.app.ml.url_analyzer import analyze_url_safely
from backend.app.ml.indicator_extractor import extract_observable_indicators
from backend.app.ml.severity_policy import evaluate_severity_and_uncertainty


# ─── URL Analyzer Tests ────────────────────────────────────────────────────────

def test_url_analyzer_clean_url():
    res = analyze_url_safely("https://canvas.university.edu/courses/101")
    assert res["valid_syntax"] is True
    assert res["risk_assessment"] == "low_risk_lexical"
    assert res["reputation_checked"] is False


def test_url_analyzer_ip_host():
    res = analyze_url_safely("http://192.168.1.50/login")
    assert res["valid_syntax"] is True
    assert res["risk_assessment"] in ("suspicious", "elevated_risk")
    assert any("Direct IPv4 address" in f for f in res["findings"])


def test_url_analyzer_brand_impersonation_subdomain():
    res = analyze_url_safely("https://microsoft.com.auth-verify-session.xyz/login")
    assert res["valid_syntax"] is True
    assert res["risk_assessment"] == "elevated_risk"
    assert any("high-abuse TLD" in f for f in res["findings"])
    assert any("microsoft" in f.lower() for f in res["findings"])


def test_url_analyzer_invalid_syntax():
    res = analyze_url_safely("")
    assert res["valid_syntax"] is False


# ─── Observable Indicator Extraction Tests ──────────────────────────────────────

def test_indicator_extractor_finds_real_indicators():
    text = (
        "Received email from evil-sender@malicious-domain.xyz containing link "
        "http://verify-portal.top/login. Workstation 10.0.4.12 had all files renamed to .crypt_locked."
    )
    indicators = extract_observable_indicators(text=text)
    types = [ind["type"] for ind in indicators]

    # Must extract URL, IP, email, and ransomware extension
    assert "url" in types
    assert "ip" in types
    assert "header" in types
    assert "artifact" in types

    # Check evidence source is marked as genuine submitted text
    for ind in indicators:
        assert ind["evidence_source"] == "Submitted text"


def test_indicator_extractor_no_false_indicators():
    # Innocent text should not fabricate malware or crypto indicators
    text = "The projector in Room 204 has a loose HDMI cable and no audio."
    indicators = extract_observable_indicators(text=text)
    assert len(indicators) == 0


# ─── Severity Policy & Uncertainty Tests ──────────────────────────────────────

def test_severity_policy_insufficient_evidence():
    res = evaluate_severity_and_uncertainty(
        predicted_category="other",
        confidence_score=0.25,
        indicators=[],
        raw_text="Help"  # under 25 chars
    )
    assert res["is_insufficient_evidence"] is True
    assert res["operational_severity"] == "low"
    assert len(res["missing_information"]) > 0


def test_severity_policy_critical_elevation():
    # If a critical observable indicator exists (e.g. ransomware encryption)
    indicators = [{"type": "artifact", "severity": "critical", "description": ".crypt_locked files"}]
    res = evaluate_severity_and_uncertainty(
        predicted_category="malware",
        confidence_score=0.90,
        indicators=indicators,
        raw_text="Workstation files were renamed to .crypt_locked with ransom note README.txt"
    )
    assert res["is_insufficient_evidence"] is False
    assert res["operational_severity"] == "critical"
    assert "Critical indicators observed" in res["severity_rationale"]


# ─── End-to-End Pipeline Classification Tests ─────────────────────────────────

def test_pipeline_phishing_classification():
    result = copilot_pipeline.analyze_incident(
        title="Urgent account expiration warning",
        category="phishing",
        severity="high",
        description="Received an email from fake-admin@portal-verify.xyz asking me to click verify-login.top within 2 hours or my campus account is deleted."
    )
    assert "Phishing" in result["threat_category"]
    assert result["confidence_score"] > 0.40
    assert len(result["indicators"]) >= 2
    assert len(result["recommendations"]) >= 3
    assert result["model_version"] == "CyberShield-NLP-TFIDF-v1.0"


def test_pipeline_financial_fraud_classification():
    result = copilot_pipeline.analyze_incident(
        title="Vendor banking detail change request",
        category="financial_fraud",
        severity="high",
        description="Supplier sent an urgent revised invoice stating their bank routing number has changed and all pending wire transfers must be paid to new account."
    )
    assert "Financial Fraud" in result["threat_category"]
    assert result["threat_level"] in ("high", "critical")
    assert any("financial institution" in r["action"].lower() or "wire" in r["action"].lower() for r in result["recommendations"])


def test_pipeline_malware_classification():
    result = copilot_pipeline.analyze_incident(
        title="Encrypted files on lab computer",
        category="malware",
        severity="critical",
        description="Workstation in Room 302 has all files renamed with .crypt_locked extension and README_DECRYPT.txt on desktop demanding bitcoin payment."
    )
    assert "Malicious Software" in result["threat_category"]
    assert result["threat_level"] == "critical"
    assert any("disconnect" in r["action"].lower() for r in result["recommendations"])


def test_pipeline_unauthorized_access_classification():
    result = copilot_pipeline.analyze_incident(
        title="Impossible travel alert logged in Azure AD",
        category="unauthorized_access",
        severity="high",
        description="Security logs recorded successful login from Bucharest, Romania while user was on campus in California at the same time."
    )
    assert "Unauthorized Access" in result["threat_category"]
    assert any("password" in r["action"].lower() or "session" in r["action"].lower() for r in result["recommendations"])


def test_pipeline_insufficient_evidence_input():
    result = copilot_pipeline.analyze_incident(
        title="Test",
        category="other",
        severity="low",
        description="Short"
    )
    assert "insufficient detail" in result["summary"].lower()
    assert result["threat_level"] == "low"


# ─── API Integration Test ─────────────────────────────────────────────────────

@pytest_asyncio.fixture
async def alice_token(client):
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@university.edu", "password": "password123"}
    )
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_api_analyze_runs_real_nlp_copilot(client, alice_token):
    # 1. Create incident
    create_res = await client.post(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {alice_token}"},
        json={
            "title": "Phishing link asking for campus portal SSO password",
            "category": "phishing",
            "severity": "high",
            "description": "Received suspicious email claiming Duo MFA was revoked, visit http://duo-portal-login.xyz to verify.",
            "affected_systems": "Campus Identity Provider"
        }
    )
    assert create_res.status_code == 201
    inc_id = create_res.json()["id"]

    # 2. Call analyze endpoint
    analyze_res = await client.post(
        f"/api/v1/incidents/{inc_id}/analyze",
        headers={"Authorization": f"Bearer {alice_token}"}
    )
    assert analyze_res.status_code == 200
    data = analyze_res.json()
    assert data["model_version"] == "CyberShield-NLP-TFIDF-v1.0"
    assert data["confidence_score"] > 0.40
    assert len(data["indicators"]) >= 1
    assert "http://duo-portal-login.xyz" in str(data["indicators"])
