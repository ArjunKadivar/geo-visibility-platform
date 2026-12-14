"""
Main orchestration: for a given brand, fan out every query across every
provider concurrently, classify each response, and append results to a
JSONL run file (no database).

Usage:
    python pipeline.py --brand acme-inc
"""
import asyncio
import argparse
import os
from datetime import datetime, timezone
from dataclasses import asdict
from dotenv import load_dotenv
load_dotenv()

import storage
from response_parser import classify_response, match_citations_to_brand
from providers import gemini, perplexity, openai_provider, claude_provider, grok_provider

# Only providers whose API key is actually set get run — others are
# skipped with a warning instead of crashing the whole pipeline.
ALL_PROVIDERS = {
    "gemini": ("GEMINI_API_KEY", gemini.query),
    "perplexity": ("PERPLEXITY_API_KEY", perplexity.query),
    "openai": ("OPENAI_API_KEY", openai_provider.query),
    "claude": ("ANTHROPIC_API_KEY", claude_provider.query),
    "grok": ("XAI_API_KEY", grok_provider.query),
}


def get_active_providers() -> dict:
    active = {}
    skipped = []
    for name, (env_var, fn) in ALL_PROVIDERS.items():
        if os.environ.get(env_var):
            active[name] = fn
        else:
            skipped.append(name)
    if skipped:
        print(f"Skipping providers with no API key set: {', '.join(skipped)}")
    if not active:
        raise RuntimeError(
            "No provider API keys found. Set at least one of: "
            + ", ".join(env_var for env_var, _ in ALL_PROVIDERS.values())
        )
    return active


PROVIDERS = get_active_providers()

# Cap concurrent in-flight requests per provider so a full query set
# (e.g. 26 queries x 5 providers = 130 calls) doesn't blow through rate limits.
SEMAPHORE_LIMIT = 5


async def run_single(query_text: str, query_meta: dict, provider_name: str,
                      provider_fn, semaphore: asyncio.Semaphore) -> dict:
    async with semaphore:
        result = await provider_fn(query_text)
        return {"query": query_meta, "provider": provider_name, "result": result}


async def run_all(queries: list[dict]) -> list[dict]:
    semaphores = {name: asyncio.Semaphore(SEMAPHORE_LIMIT) for name in PROVIDERS}
    tasks = [
        run_single(q["text"], q, name, fn, semaphores[name])
        for q in queries
        for name, fn in PROVIDERS.items()
    ]
    return await asyncio.gather(*tasks)


def classify_and_record(run_file, profile: dict, raw_results: list[dict]) -> None:
    aliases = profile.get("aliases", [])
    competitors = profile.get("likely_competitors", [])
    brand_name = profile["brand_name"]
    brand_url = profile["url"]

    for item in raw_results:
        result = item["result"]
        record = {
            "query_text": item["query"]["text"],
            "query_category": item["query"]["category"],
            "provider": item["provider"],
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        }

        if result.error:
            record["error"] = result.error
            storage.append_run_record(run_file, record)
            continue

        classification = classify_response(
            response_text=result.text,
            brand_name=brand_name,
            aliases=aliases,
            competitors=competitors,
        )

        citation_urls = [c.url for c in result.citations]
        brand_flags = match_citations_to_brand(citation_urls, brand_url)

        record.update({
            "mentioned": classification["mentioned"],
            "position": classification["position"],
            "sentiment": classification["sentiment"],
            "competitors_mentioned": classification["competitors_mentioned"],
            "cited_as_source": any(brand_flags),
            "citations": [asdict(c) for c in result.citations],
            "response": result.text[:3000],
        })
        storage.append_run_record(run_file, record)


def main(brand_slug: str):
    data = storage.load_profile(brand_slug)
    profile = data["profile"]
    queries = data["queries"]

    print(f"Running {len(queries)} queries x {len(PROVIDERS)} providers "
          f"= {len(queries) * len(PROVIDERS)} calls for {profile['brand_name']}...")

    raw_results = asyncio.run(run_all(queries))

    run_file = storage.new_run_file(brand_slug)
    classify_and_record(run_file, profile, raw_results)

    print(f"Done. Results saved to {run_file}")
    print(f"Run next:\n  python scorer.py --brand {brand_slug}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--brand", type=str, required=True, help="brand slug, e.g. acme-inc")
    args = parser.parse_args()
    main(args.brand)
