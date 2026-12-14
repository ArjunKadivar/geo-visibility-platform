"""
OpenAI provider — uses a search-enabled model so results reflect live
web visibility rather than pretrained recall.

IMPORTANT CAVEAT (put this in your product's methodology page too):
this API path approximates what a ChatGPT web/app user sees, but isn't
identical — the consumer apps layer in browsing behavior, memory, and
personalization that the raw API doesn't replicate. Verify current model
names/tool availability against OpenAI's docs before shipping; this
space moves fast.
"""
import os
from openai import AsyncOpenAI
from tenacity import retry, stop_after_attempt, wait_exponential
from .base import ProviderResult, Citation

_client = None


def _get_client():
    global _client
    if _client is None:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY not set")
        _client = AsyncOpenAI(api_key=api_key)
    return _client


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=20))
async def query(prompt: str) -> ProviderResult:
    try:
        client = _get_client()
        response = await client.chat.completions.create(
            model="gpt-6-luna",  # verify current search-capable model name
            messages=[{"role": "user", "content": prompt}],
        )
        message = response.choices[0].message
        text = message.content or ""

        citations = []
        annotations = getattr(message, "annotations", None) or []
        for ann in annotations:
            url_citation = getattr(ann, "url_citation", None)
            if url_citation:
                citations.append(
                    Citation(url=url_citation.url, title=getattr(url_citation, "title", ""))
                )

        return ProviderResult(provider="openai", text=text, citations=citations)
    except Exception as e:
        return ProviderResult(provider="openai", text="", error=str(e))
