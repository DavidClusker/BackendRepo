from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_get_collections():
    response = client.get("/api/collections")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_empty_collection_name():
    response = client.post(
        "/api/collections",
        json={
            "name": "",
            "description": "Test sound collection"
        }
    )

    assert response.status_code == 422


def test_whitespace_collection_name():
    response = client.post(
        "/api/collections",
        json={
            "name": "   ",
            "description": "Test sound collection"
        }
    )

    assert response.status_code == 422
