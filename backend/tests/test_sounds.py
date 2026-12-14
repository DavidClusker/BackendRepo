import requests
from unittest.mock import patch, Mock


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


def test_successful_sound_search(client, monkeypatch):
    monkeypatch.setenv("FREESOUND_API_KEY", "test-key")

    mock_response = Mock()

    mock_response.json.return_value = {
        "count": 1,
        "next": None,
        "previous": None,
        "results": [
            {
                "id": 12345,
                "name": "Heavy Rain.wav",
                "duration": 30.5,
                "username": "test_creator",
                "license": "Creative Commons 0",
                "previews": {
                    "preview-hq-mp3":
                        "https://example.com/rain.mp3"
                }
            }
        ]
    }

    with patch(
        "API_service.requests.get",
        return_value=mock_response
    ) as mock_get:

        response = client.get(
            "/api/sounds/search",
            params={"query": "rain"}
        )

        assert response.status_code == 200
        assert response.json()["count"] == 1

        assert (
            response.json()["results"][0]["name"]
            == "Heavy Rain.wav"
        )

        mock_get.assert_called_once()

        assert mock_get.call_args.kwargs["params"]["query"] == "rain"


def test_search_pagination(client, monkeypatch):
    monkeypatch.setenv("FREESOUND_API_KEY", "test-key")

    mock_response = Mock()
    mock_response.json.return_value = {
        "count": 0,
        "results": []
    }

    with patch(
        "API_service.requests.get",
        return_value=mock_response
    ) as mock_get:

        response = client.get(
            "/api/sounds/search",
            params={"query": "rain", "page": 2}
        )

        assert response.status_code == 200

        params = mock_get.call_args.kwargs["params"]

        assert params["page"] == 2
        assert params["page_size"] == 12


def test_missing_api_key(client, monkeypatch):
    monkeypatch.delenv(
        "FREESOUND_API_KEY",
        raising=False
    )

    response = client.get(
        "/api/sounds/search",
        params={"query": "rain"}
    )

    assert response.status_code == 503


def test_freesound_timeout(client, monkeypatch):
    monkeypatch.setenv("FREESOUND_API_KEY", "test-key")

    with patch(
        "API_service.requests.get",
        side_effect=requests.exceptions.Timeout
    ):
        response = client.get(
            "/api/sounds/search",
            params={"query": "rain"}
        )

        assert response.status_code == 504


def test_freesound_connection_error(client, monkeypatch):
    monkeypatch.setenv("FREESOUND_API_KEY", "test-key")

    with patch(
        "API_service.requests.get",
        side_effect=requests.exceptions.ConnectionError
    ):
        response = client.get(
            "/api/sounds/search",
            params={"query": "rain"}
        )

        assert response.status_code == 502
