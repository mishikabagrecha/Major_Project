import pytest
import pytest_asyncio


@pytest_asyncio.fixture
async def alice_token(client):
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@university.edu", "password": "password123"}
    )
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_trigger_and_get_analysis(client, alice_token):
    # 1. Create a fresh incident
    create_res = await client.post(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {alice_token}"},
        json={
            "title": "Phishing email mimicking campus payroll portal",
            "category": "phishing",
            "severity": "high",
            "description": "Received an email from fake-payroll@univ-portal.xyz asking for direct deposit banking details.",
            "affected_systems": "Payroll and Identity System"
        }
    )
    assert create_res.status_code == 201
    inc_id = create_res.json()["id"]

    # 2. Trigger analysis
    analyze_res = await client.post(
        f"/api/v1/incidents/{inc_id}/analyze",
        headers={"Authorization": f"Bearer {alice_token}"}
    )
    assert analyze_res.status_code == 200
    analysis = analyze_res.json()
    assert analysis["threat_level"] in ("critical", "high")
    assert analysis["confidence_score"] > 0.40
    assert len(analysis["indicators"]) >= 2
    assert len(analysis["recommendations"]) >= 3

    # 3. Check interactive recommendation toggle
    rec_id = analysis["recommendations"][0]["id"]
    toggle_res = await client.patch(
        f"/api/v1/incidents/{inc_id}/recommendations/{rec_id}",
        headers={"Authorization": f"Bearer {alice_token}"},
        json={"is_completed": True}
    )
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_completed"] is True
