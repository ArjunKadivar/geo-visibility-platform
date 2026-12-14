"""
Grok provider — xAI's API surface for live-search tooling has changed
shape multiple times; check https://docs.x.ai for the current tool name
and response format before relying on this in production. Structure
below follows the OpenAI-compatible chat completions pattern xAI exposes,
adjust as needed.
"""
import os
import httpx
from tenacity import retry, stop_after_attempt, wait_exponential
from .base import ProviderResult, Citation

API_URL = "https://api.x.ai/v1/chat/completions"


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=20))
async def query(prompt: str) -> ProviderResult:
    api_key = os.environ.get("XAI_API_KEY")
    if not api_key:
        return ProviderResult(provider="grok", text="", error="XAI_API_KEY not set")

    async with httpx.AsyncClient(timeout=30) as http_client:
        try:
            resp = await http_client.post(
                API_URL,
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": "grok-4",  # verify current model name/live-search support
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            # Adjust once you confirm Grok's actual citation field name/shape
            citations = [
                Citation(url=c.get("url", ""), title=c.get("title", ""))
                for c in data.get("citations", [])
            ]
            return ProviderResult(provider="grok", text=text, citations=citations)
        except Exception as e:
            return ProviderResult(provider="grok", text="", error=str(e))
