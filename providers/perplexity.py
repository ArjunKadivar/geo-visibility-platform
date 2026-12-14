"""
Perplexity provider — Sonar models return citations natively on every
response, no grounding config needed. This is the most reliable citation
source of the group.

Cost note: billed per-request based on search context size (low/medium/high)
in addition to tokens — check current pricing before running at scale,
since search-context fees can dominate the bill.
"""
import os
import httpx
from tenacity import retry, stop_after_attempt, wait_exponential
from .base import ProviderResult, Citation

API_URL = "https://api.perplexity.ai/chat/completions"


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=20))
async def query(prompt: str) -> ProviderResult:
    api_key = os.environ.get("PERPLEXITY_API_KEY")
    if not api_key:
        return ProviderResult(provider="perplexity", text="", error="PERPLEXITY_API_KEY not set")

    async with httpx.AsyncClient(timeout=30) as http_client:
        try:
            resp = await http_client.post(
                API_URL,
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": "sonar-pro",
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            citations = [
                Citation(url=url) for url in data.get("citations", [])
            ]
            return ProviderResult(provider="perplexity", text=text, citations=citations)
        except Exception as e:
            return ProviderResult(provider="perplexity", text="", error=str(e))
