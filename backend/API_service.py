import os
import requests

from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv()

FREESOUND_URL = "https://freesound.org/apiv2/search/text/"


def search_sounds(query: str, page: int = 1):
    api_key = os.getenv("FREESOUND_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Freesound API key is not configured"
        )

    headers = {
        "Authorization": f"Token {api_key}"
    }

    params = {
        "query": query,
        "page": page,
        "page_size": 12,
        "fields": (
            "id,name,description,duration,"
            "username,license,previews,"
            "tags,num_downloads,url"
        )
    }

    try:
        response = requests.get(
            FREESOUND_URL,
            headers=headers,
            params=params,
            timeout=10
        )

        response.raise_for_status()
        return response.json()

    except requests.exceptions.Timeout:
        raise HTTPException(
            status_code=504,
            detail="Freesound request timed out"
        )

    except requests.exceptions.RequestException:
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve sounds from Freesound"
        )
