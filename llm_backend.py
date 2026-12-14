"""
Shared LLM backend for all the internal "utility" LLM calls in this project:
brand profiling (site_profile.py), query generation (query_generator.py),
and response classification (response_parser.py).

These are NOT the providers you're measuring visibility against — those
live in providers/ and each need their own key. This is just the one
cheap model the tool uses internally to do its own work.

Backend selection: prefers OpenAI (gpt-4o-mini) if OPENAI_API_KEY is set,
otherwise falls back to Gemini (gemini-3.5-flash) if GEMINI_API_KEY is
set. So a Gemini-only setup works end to end with no OpenAI key at all.
"""
import os

_backend = None
_client = None

OPENAI_MODEL = "gpt-6-luna"
# Google retires "flash" model IDs fast and blocks old ones for new API
# keys ahead of the official shutdown (404 "no longer available to new
# users"). If Gemini calls start failing, check the current stable ID at
# https://ai.google.dev/gemini-api/docs/changelog
GEMINI_MODEL = "gemini-3.5-flash"


def get_backend():
    """Pick and cache a backend based on whichever API key is available."""
    global _backend, _client
    if _backend is not None:
        return _backend, _client

    if os.environ.get("OPENAI_API_KEY"):
        from openai import OpenAI
        _client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
        _backend = "openai"
    elif os.environ.get("GEMINI_API_KEY"):
        from google import genai
        _client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
        _backend = "gemini"
    else:
        raise RuntimeError(
            "No LLM backend available. Set OPENAI_API_KEY or GEMINI_API_KEY "
            "in your .env — the tool needs one cheap model internally for "
            "brand profiling, query generation, and response classification."
        )
    return _backend, _client


def complete(prompt: str, temperature: float = 0.3) -> str:
    """Send a prompt to whichever backend is available, return raw text."""
    backend, client = get_backend()

    if backend == "openai":
        response = client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
        )
        raw = response.choices[0].message.content or ""
    else:
        from google.genai import types
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=temperature),
        )
        raw = response.text or ""

    raw = raw.strip()
    raw = raw.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    return raw
