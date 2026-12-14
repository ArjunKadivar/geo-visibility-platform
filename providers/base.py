"""
Every provider module exposes a single async function:

    async def query(prompt: str) -> ProviderResult

so pipeline.py can fan out across providers without caring about each
API's quirks. Citation formats differ wildly between providers (Gemini's
groundingSupports, Perplexity's flat url list, etc.) — normalize them here.
"""
from dataclasses import dataclass, field


@dataclass
class Citation:
    url: str
    title: str = ""


@dataclass
class ProviderResult:
    provider: str
    text: str
    citations: list[Citation] = field(default_factory=list)
    error: str | None = None
