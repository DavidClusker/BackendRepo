def test_search_requires_query(client):
    response = client.get("/api/sounds/search")

    assert response.status_code == 422


def test_search_rejects_empty_query(client):
    response = client.get(
        "/api/sounds/search",
        params={"query": ""}
    )

    assert response.status_code == 422


def test_search_rejects_whitespace_query(client):
    response = client.get(
        "/api/sounds/search",
        params={"query": "   "}
    )

    assert response.status_code == 422


def test_search_rejects_invalid_page(client):
    response = client.get(
        "/api/sounds/search",
        params={"query": "rain", "page": 0}
    )

    assert response.status_code == 422
