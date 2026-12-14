"""
Pulls REAL queries people actually search for, via SERPApi — as opposed to
the LLM-imagined queries in query_generator.py. Two sources per seed keyword:

- "People Also Ask" questions (genuine question-phrased queries Google
  surfaces for that search)
- "Related searches" (shorter, keyword-style queries — still real search
  behavior, just not phrased as full questions)

This grounds your query suite in actual search demand instead of purely
what an LLM guesses someone might ask.
"""
import os
import httpx
from tenacity import retry, stop_after_attempt, wait_exponential

SERPAPI_URL = "https://serpapi.com/search"


def _get_api_key() -> str | None:
    return os.environ.get("SERPAPI_KEY")


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=15))
def _fetch_serp(keyword: str, api_key: str) -> dict:
    resp = httpx.get(
        SERPAPI_URL,
        params={"engine": "google", "q": keyword, "api_key": api_key, "num": 10},
        timeout=20,
    )
    resp.raise_for_status()
    return resp.json()


def fetch_real_queries(seed_keywords: list[str], industry_fallback: str | None = None,
                        max_per_keyword: int = 5, min_total_threshold: int = 5) -> list[dict]:
    """
    Returns a list of {"text": ..., "category": "real_question"|"real_related",
    "source_keyword": ...} dicts pulled from live SERP data.

    If SERPAPI_KEY isn't set, returns an empty list with a warning rather
    than crashing — real-query enrichment is optional, not required.

    For very new/niche brands, individual seed keywords can come back with
    zero People Also Ask / related searches (no search volume yet on that
    exact phrase). If the total real-query count ends up below
    `min_total_threshold`, this falls back to searching the broader
    `industry_fallback` term instead — industries almost always have
    existing search volume even when a specific brand doesn't.
    """
    api_key = _get_api_key()
    if not api_key:
        print("SERPAPI_KEY not set — skipping real-query enrichment, "
              "using synthetic queries only.")
        return []

    real_queries = []
    empty_keywords = []

    for keyword in seed_keywords:
        try:
            data = _fetch_serp(keyword, api_key)
        except Exception as e:
            print(f"SERPApi fetch failed for '{keyword}': {e}")
            empty_keywords.append(keyword)
            continue

        before_count = len(real_queries)

        paa = data.get("related_questions", [])[:max_per_keyword]
        for item in paa:
            question = item.get("question")
            if question:
                real_queries.append({
                    "text": question,
                    "category": "real_question",
                    "source_keyword": keyword,
                })

        related = data.get("related_searches", [])[:max_per_keyword]
        for item in related:
            query_text = item.get("query")
            if query_text:
                real_queries.append({
                    "text": query_text,
                    "category": "real_related",
                    "source_keyword": keyword,
                })

        yielded = len(real_queries) - before_count
        if yielded == 0:
            empty_keywords.append(keyword)
        print(f"  '{keyword}': {yielded} real queries")

    if empty_keywords:
        print(f"No real-query data found for {len(empty_keywords)}/{len(seed_keywords)} "
              f"keyword(s): {', '.join(empty_keywords)}")

    if len(real_queries) < min_total_threshold and industry_fallback:
        print(f"Only {len(real_queries)} real queries found (below threshold "
              f"of {min_total_threshold}) — falling back to broader industry "
              f"term '{industry_fallback}'")
        try:
            data = _fetch_serp(industry_fallback, api_key)
            paa = data.get("related_questions", [])[:max_per_keyword * 2]
            for item in paa:
                question = item.get("question")
                if question:
                    real_queries.append({
                        "text": question,
                        "category": "real_question",
                        "source_keyword": f"{industry_fallback} (industry fallback)",
                    })
            related = data.get("related_searches", [])[:max_per_keyword * 2]
            for item in related:
                query_text = item.get("query")
                if query_text:
                    real_queries.append({
                        "text": query_text,
                        "category": "real_related",
                        "source_keyword": f"{industry_fallback} (industry fallback)",
                    })
            print(f"  Industry fallback added {len(real_queries)} total real queries")
        except Exception as e:
            print(f"Industry fallback search also failed: {e}")

    if not real_queries:
        print("No real-query data available at all — proceeding with 100% "
              "synthetic queries. This is fine, just means less real-search "
              "grounding for this brand.")

    return real_queries


if __name__ == "__main__":
    import sys
    import json
    keywords = sys.argv[1:] or ["best running shoes"]
    results = fetch_real_queries(keywords)
    print(json.dumps(results, indent=2))