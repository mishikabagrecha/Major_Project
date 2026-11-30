import pytest
import pytest_asyncio


@pytest_asyncio.fixture
async def alice_token(client):
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@university.edu", "password": "password123"}
    )
    return res.json()["access_token"]


@pytest_asyncio.fixture
async def bob_token(client):
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": "bob.analyst@cyberdefense.org", "password": "analyst123"}
    )
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_create_incident(client, alice_token):
    res = await client.post(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {alice_token}"},
        json={
            "title": "Suspicious USB drive found near library printer",
            "category": "malware",
            "severity": "medium",
            "description": "Found a black flash drive labeled 'Final Exam 2026' left plugged into a shared printer.",
            "affected_systems": "Library Shared Workstation #4"
        }
    )
    assert res.status_code == 201
    data = res.json()
    assert data["incident_number"].startswith("INC-")
    assert data["status"] == "new"
    assert data["category"] == "malware"


@pytest.mark.asyncio
async def test_list_incidents_as_student(client, alice_token):
    res = await client.get(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {alice_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert "items" in data
    assert data["total"] >= 1
    # Check that all items returned were reported by Alice
    for item in data["items"]:
        assert item["reporter_name"] == "Alice Chen"


@pytest.mark.asyncio
async def test_list_incidents_as_analyst(client, bob_token):
    res = await client.get(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {bob_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    # Analyst sees all incidents in the system
    assert data["total"] >= 5


@pytest.mark.asyncio
async def test_student_cannot_update_status(client, alice_token, bob_token):
    # Get an incident ID
    list_res = await client.get(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {alice_token}"}
    )
    inc_id = list_res.json()["items"][0]["id"]

    # Student attempts to change status to 'resolved'
    res = await client.patch(
        f"/api/v1/incidents/{inc_id}/status",
        headers={"Authorization": f"Bearer {alice_token}"},
        json={"status": "resolved", "comment": "I fixed it myself"}
    )
    assert res.status_code == 403
    assert "restricted to Security Operations Analysts" in res.json()["detail"]


@pytest.mark.asyncio
async def test_analyst_updates_status(client, bob_token):
    list_res = await client.get(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {bob_token}"}
    )
    inc_id = list_res.json()["items"][0]["id"]

    res = await client.patch(
        f"/api/v1/incidents/{inc_id}/status",
        headers={"Authorization": f"Bearer {bob_token}"},
        json={"status": "resolved", "comment": "Remediation verified by Bob Martinez"}
    )
    assert res.status_code == 200
    assert res.json()["status"] == "resolved"


@pytest.mark.asyncio
async def test_invalid_incident_input(client, alice_token):
    # Description too short (< 10 chars)
    res = await client.post(
        "/api/v1/incidents",
        headers={"Authorization": f"Bearer {alice_token}"},
        json={
            "title": "Hi",  # too short
            "category": "phishing",
            "description": "Short"
        }
    )
    assert res.status_code == 422
