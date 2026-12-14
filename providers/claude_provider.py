"""
Claude provider — uses the web_search tool so responses reflect
current web content with citations.
"""
import os
from anthropic import AsyncAnthropic
from tenacity import retry, stop_after_attempt, wait_exponential
from .base import ProviderResult, Citation

_client = None


def _get_client():
    global _client
    if _client is None:
        api_key = os.environ.get("ANTHROPIC_API_KEY")
        if not api_key:
            raise RuntimeError("ANTHROPIC_API_KEY not set")
        _client = AsyncAnthropic(api_key=api_key)
    return _client


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=20))
async def query(prompt: str) -> ProviderResult:
    try:
        client = _get_client()
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            tools=[{"type": "web_search_20250305", "name": "web_search"}],
            messages=[{"role": "user", "content": prompt}],
        )

        text_parts = []
        citations = []
        for block in response.content:
            if block.type == "text":
                text_parts.append(block.text)
                for cite in getattr(block, "citations", None) or []:
                    if getattr(cite, "url", None):
                        citations.append(Citation(url=cite.url, title=getattr(cite, "title", "")))

        return ProviderResult(provider="claude", text="".join(text_parts), citations=citations)
    except Exception as e:
        return ProviderResult(provider="claude", text="", error=str(e))
