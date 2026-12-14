"""
Combines the two query sources into one final regression suite:

- Synthetic queries (query_generator.py) — LLM-imagined, cover categories
  a keyword-based tool can't reach (transactional, problem-based-without-
  brand-name, direct comparisons)
- Real queries (real_queries.py) — actual search demand via SERPApi,
  grounds the suite in what people really type

Near-duplicates get filtered so you're not paying to run the same
question through 5 providers twice under slightly different wording.
"""
from difflib import SequenceMatcher


def is_near_duplicate(text: str, existing_texts: list[str], threshold: float = 0.82) -> bool:
    text_lower = text.lower().strip()
    for existing in existing_texts:
        if SequenceMatcher(None, text_lower, existing.lower().strip()).ratio() >= threshold:
            return True
    return False


def merge_query_sources(synthetic_queries: list[dict], real_queries: list[dict],
                         max_total: int = 40) -> list[dict]:
    """
    Tags every query with source="synthetic"|"real_paa"|"real_related" and
    dedupes near-identical phrasings, preferring to keep the REAL query
    when a synthetic one closely matches it (real search behavior is the
    more valuable signal when both exist).
    """
    merged = []
    seen_texts = []

    # Real queries go in first so they win dedup ties against synthetic ones.
    for q in real_queries:
        if not is_near_duplicate(q["text"], seen_texts):
            merged.append({
                "text": q["text"],
                "category": q["category"],
                "source": q["category"],  # real_paa | real_related
            })
            seen_texts.append(q["text"])

    for q in synthetic_queries:
        if not is_near_duplicate(q["text"], seen_texts):
            merged.append({
                "text": q["text"],
                "category": q["category"],
                "source": "synthetic",
            })
            seen_texts.append(q["text"])

    return merged[:max_total]


if __name__ == "__main__":
    import json
    import sys
    synthetic = json.load(open(sys.argv[1]))
    real = json.load(open(sys.argv[2]))
    merged = merge_query_sources(synthetic, real)
    print(f"Merged {len(synthetic)} synthetic + {len(real)} real -> {len(merged)} final "
          f"(after dedup)")
    print(json.dumps(merged, indent=2))
