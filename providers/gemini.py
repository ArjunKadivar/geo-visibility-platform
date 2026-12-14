"""
Gemini provider — uses Grounding with Google Search so the response
reflects real-time web visibility, not just training data recall.

Verify the exact tool/response shape against current docs before
production use (https://ai.google.dev/gemini-api/docs/google-search) —
this API has changed shape multiple times across Gemini versions.
"""
import os
from google import genai
from google.genai import types
from tenacity import retry, stop_after_attempt, wait_exponential
from .base import ProviderResult, Citation

_client = None


def _get_client():
    global _client
    if _client is None:
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY not set")
        _client = genai.Client(api_key=api_key)
    return _client


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=20))
async def query(prompt: str) -> ProviderResult:
    try:
        client = _get_client()
        response = client.models.generate_content(
            model="gemini-3.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                tools=[types.Tool(google_search=types.GoogleSearch())]
            ),
        )
        text = response.text or ""
        citations = []
        try:
            grounding = response.candidates[0].grounding_metadata
            for chunk in getattr(grounding, "grounding_chunks", []) or []:
                web = getattr(chunk, "web", None)
                if web:
                    citations.append(Citation(url=web.uri, title=web.title or ""))
        except (AttributeError, IndexError):
            pass  # response wasn't grounded — no citations available

        return ProviderResult(provider="gemini", text=text, citations=citations)
    except Exception as e:
        return ProviderResult(provider="gemini", text="", error=str(e))
