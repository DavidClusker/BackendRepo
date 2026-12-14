def create_collection(client):
    response = client.post(
        "/api/collections",
        json={"name": "Nature Sounds"}
    )

    assert response.status_code == 201
    return response.json()["id"]


def sample_sound():
    return {
        "freesound_id": 12345,
        "name": "Rain in the Forest",
        "username": "test_creator",
        "duration": 30.5,
        "preview_url": "https://example.com/rain.mp3",
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "source_url": "https://freesound.org/s/12345/"
    }


def test_add_sound_to_collection(client):
    collection_id = create_collection(client)

    response = client.post(
        f"/api/collections/{collection_id}/sounds",
        json=sample_sound()
    )

    assert response.status_code == 201

    data = response.json()

    assert data["freesound_id"] == 12345
    assert data["name"] == "Rain in the Forest"
    assert data["collection_id"] == collection_id
    assert "id" in data


def test_get_collection_sounds(client):
    collection_id = create_collection(client)

    created = client.post(
        f"/api/collections/{collection_id}/sounds",
        json=sample_sound()
    )

    assert created.status_code == 201

    response = client.get(
        f"/api/collections/{collection_id}/sounds"
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["freesound_id"] == 12345


def test_duplicate_sound(client):
    collection_id = create_collection(client)

    first = client.post(
        f"/api/collections/{collection_id}/sounds",
        json=sample_sound()
    )

    assert first.status_code == 201

    response = client.post(
        f"/api/collections/{collection_id}/sounds",
        json=sample_sound()
    )

    assert response.status_code == 409


def test_remove_sound_from_collection(client):
    collection_id = create_collection(client)

    created = client.post(
        f"/api/collections/{collection_id}/sounds",
        json=sample_sound()
    )

    assert created.status_code == 201

    sound_id = created.json()["id"]

    response = client.delete(
        f"/api/collections/{collection_id}/sounds/{sound_id}"
    )

    assert response.status_code == 200

    retrieved = client.get(
        f"/api/collections/{collection_id}/sounds"
    )

    assert retrieved.status_code == 200
    assert retrieved.json() == []


def test_add_sound_to_nonexistent_collection(client):
    response = client.post(
        "/api/collections/99999/sounds",
        json=sample_sound()
    )

    assert response.status_code == 404


def test_invalid_sound_data(client):
    collection_id = create_collection(client)

    sound = sample_sound()
    sound["name"] = ""
    sound["freesound_id"] = -1

    response = client.post(
        f"/api/collections/{collection_id}/sounds",
        json=sound
    )

    assert response.status_code == 422


def test_remove_nonexistent_sound(client):
    collection_id = create_collection(client)

    response = client.delete(
        f"/api/collections/{collection_id}/sounds/99999"
    )

    assert response.status_code == 404