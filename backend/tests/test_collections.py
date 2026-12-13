def test_get_collections(client):
    response = client.get("/api/collections")

    assert response.status_code == 200
    assert response.json() == []


def test_empty_collection_name(client):
    response = client.post(
        "/api/collections",
        json={
            "name": "",
            "description": "Test sound collection"
        }
    )

    assert response.status_code == 422


def test_whitespace_collection_name(client):
    response = client.post(
        "/api/collections",
        json={
            "name": "   ",
            "description": "Test sound collection"
        }
    )

    assert response.status_code == 422


def test_create_collection(client):
    response = client.post(
        "/api/collections",
        json={
            "name": "Horror Sounds",
            "description": "Sounds for horror films"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["name"] == "Horror Sounds"
    assert data["description"] == "Sounds for horror films"
    assert "id" in data


def test_read_single_collection(client):
    created = client.post(
        "/api/collections",
        json={"name": "Nature Sounds"}
    )

    collection_id = created.json()["id"]

    response = client.get(
        f"/api/collections/{collection_id}"
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Nature Sounds"


def test_update_collection(client):
    created = client.post(
        "/api/collections",
        json={"name": "Original Name"}
    )

    collection_id = created.json()["id"]

    response = client.put(
        f"/api/collections/{collection_id}",
        json={
            "name": "Updated Collection",
            "description": "Updated description"
        }
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Collection"

    retrieved = client.get(
        f"/api/collections/{collection_id}"
    )

    assert retrieved.json()["name"] == "Updated Collection"


def test_delete_collection(client):
    created = client.post(
        "/api/collections",
        json={"name": "Temporary Collection"}
    )

    collection_id = created.json()["id"]

    response = client.delete(
        f"/api/collections/{collection_id}"
    )

    assert response.status_code == 200

    response = client.get(
        f"/api/collections/{collection_id}"
    )

    assert response.status_code == 404


def test_collection_not_found(client):
    response = client.get("/api/collections/99999")

    assert response.status_code == 404


def test_collection_name_too_long(client):
    response = client.post(
        "/api/collections",
        json={"name": "a" * 101}
    )

    assert response.status_code == 422


def test_collection_name_trimmed(client):
    response = client.post(
        "/api/collections",
        json={"name": "  Sci-Fi Sounds  "}
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Sci-Fi Sounds"
