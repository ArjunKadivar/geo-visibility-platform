"""
Stage 4: Turn a raw provider response into structured signals.

Uses a cheap/fast model as a classifier so you're not burning your
expensive search-enabled model budget twice. Fuzzy string matching
catches obvious cases fast; the LLM pass catches indirect references.

The classifier runs on whichever backend llm_backend.py selects
(OpenAI if available, else Gemini) — it's independent of which
providers you're actually measuring in pipeline.py.
"""
import json
from difflib import SequenceMatcher
from llm_backend import complete

CLASSIFY_PROMPT = """You are analyzing an AI model's response for brand-visibility signals.

Brand name: {brand_name}
Known aliases: {aliases}
Named competitors: {competitors}

Response text to analyze:
\"\"\"
{response_text}
\"\"\"

Return ONLY valid JSON (no markdown fences):
{{
  "mentioned": bool,
  "position": int or null,
  "sentiment": "positive" | "neutral" | "negative",
  "competitors_mentioned": [string]
}}
"""


def _fuzzy_contains(text: str, name: str, threshold: float = 0.85) -> bool:
    text_lower = text.lower()
    if name.lower() in text_lower:
        return True
    words = text_lower.split()
    name_len = len(name.split())
    for i in range(len(words) - name_len + 1):
        window = " ".join(words[i:i + name_len])
        if SequenceMatcher(None, window, name.lower()).ratio() >= threshold:
            return True
    return False


def classify_response(response_text: str, brand_name: str, aliases: list[str],
                       competitors: list[str]) -> dict:
    if not response_text.strip():
        return {"mentioned": False, "position": None, "sentiment": "neutral",
                "competitors_mentioned": []}

    prompt = CLASSIFY_PROMPT.format(
        brand_name=brand_name,
        aliases=json.dumps(aliases),
        competitors=json.dumps(competitors),
        response_text=response_text[:6000],
    )

    raw = complete(prompt, temperature=0)
    parsed = json.loads(raw)

    if not parsed["mentioned"]:
        all_names = [brand_name] + aliases
        if any(_fuzzy_contains(response_text, n) for n in all_names):
            parsed["mentioned"] = True

    return parsed


def match_citations_to_brand(citation_urls: list[str], brand_url: str) -> list[bool]:
    """Flag which citations point to the brand's own domain."""
    from urllib.parse import urlparse
    brand_domain = urlparse(brand_url).netloc.replace("www.", "")
    return [
        brand_domain in urlparse(url).netloc.replace("www.", "")
        for url in citation_urls
    ]