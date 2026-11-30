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
async def test_dashboard_summary_as_student(client, alice_token):
    res = await client.get(
        "/api/v1/dashboard/summary",
        headers={"Authorization": f"Bearer {alice_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert "metrics" in data
    assert "category_distribution" in data
    assert "status_breakdown" in data
    assert "recent_incidents" in data
    assert "activity_timeline" in data
    assert data["metrics"]["total_incidents"] >= 1


@pytest.mark.asyncio
async def test_dashboard_summary_as_analyst(client, bob_token):
    res = await client.get(
        "/api/v1/dashboard/summary",
        headers={"Authorization": f"Bearer {bob_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["metrics"]["total_incidents"] >= 5
