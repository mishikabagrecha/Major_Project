import pytest


@pytest.mark.asyncio
async def test_register_success(client):
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "test.user@university.edu",
            "password": "Password123!",
            "full_name": "Test User",
            "role": "student",
            "department": "Engineering"
        }
    )
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["user"]["email"] == "test.user@university.edu"
    assert data["user"]["role"] == "student"


@pytest.mark.asyncio
async def test_register_duplicate_email(client):
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "alice@university.edu",  # seeded user
            "password": "Password123!",
            "full_name": "Alice Duplicate",
            "role": "student"
        }
    )
    assert res.status_code == 400
    assert "already exists" in res.json()["detail"]


@pytest.mark.asyncio
async def test_login_success(client):
    res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "alice@university.edu",
            "password": "password123"
        }
    )
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["user"]["email"] == "alice@university.edu"


@pytest.mark.asyncio
async def test_login_invalid_password(client):
    res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "alice@university.edu",
            "password": "wrongpassword"
        }
    )
    assert res.status_code == 401
    assert "Invalid email credentials" in res.json()["detail"]


@pytest.mark.asyncio
async def test_get_me_authenticated(client):
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@university.edu", "password": "password123"}
    )
    token = login_res.json()["access_token"]

    res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    assert res.json()["email"] == "alice@university.edu"


@pytest.mark.asyncio
async def test_get_me_unauthorized(client):
    res = await client.get("/api/v1/auth/me")
    assert res.status_code == 401
