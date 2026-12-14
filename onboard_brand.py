"""
Entry point: give it a URL, it scrapes the site, builds a brand profile,
generates the query regression suite, and saves everything to a local
JSON file under data/<brand-slug>/profile.json.

You can also supply your own queries (one per line, in a plain .txt file)
to merge alongside the AI-generated ones — useful for queries you know
matter for your business that the LLM might not think to generate.

Usage:
    python onboard_brand.py --url https://example.com
    python onboard_brand.py --url https://example.com --custom-queries my_queries.txt
    python onboard_brand.py --url https://example.com --custom-queries my_queries.txt --ai-count 15
"""
import argparse
from dotenv import load_dotenv
load_dotenv()

from site_profile import build_brand_profile
from query_generator import generate_queries
from real_queries import fetch_real_queries
from query_merger import merge_query_sources, is_near_duplicate
import storage


def load_custom_queries(path: str) -> list[dict]:
    """Read one query per line from a plain text file. Blank lines and
    lines starting with # (comments) are skipped."""
    queries = []
    with open(path) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            queries.append({"text": line, "category": "custom", "source": "custom"})
    return queries


def main(url: str, custom_queries_path: str | None, ai_count: int, max_total: int):
    print(f"Scraping and profiling {url}...")
    profile = build_brand_profile(url)
    print(f"Brand identified: {profile['brand_name']} ({profile['industry']})")

    print(f"Generating {ai_count} synthetic queries...")
    ai_queries = generate_queries(profile, count=ai_count)
    print(f"Generated {len(ai_queries)} synthetic queries")

    seed_keywords = profile.get("seed_keywords", [])
    industry = profile.get("industry")
    print(f"Fetching real search queries for {len(seed_keywords)} seed keywords via SERPApi...")
    real_queries = fetch_real_queries(seed_keywords, industry_fallback=industry)
    print(f"Fetched {len(real_queries)} real queries (People Also Ask + related searches)")

    merged = merge_query_sources(ai_queries, real_queries, max_total=max_total)
    real_count = sum(1 for q in merged if q["source"] != "synthetic")
    synthetic_count = len(merged) - real_count
    print(f"Merged suite: {len(merged)} queries "
          f"({real_count} real + {synthetic_count} synthetic, after dedup)")

    if custom_queries_path:
        custom_queries = load_custom_queries(custom_queries_path)
        print(f"Loaded {len(custom_queries)} custom queries from {custom_queries_path}")
        existing_texts = [q["text"] for q in merged]
        added = 0
        for q in custom_queries:
            if not is_near_duplicate(q["text"], existing_texts):
                merged.append(q)
                existing_texts.append(q["text"])
                added += 1
        print(f"Added {added} custom queries after dedup (final total: {len(merged)})")

    slug = storage.slugify(profile["brand_name"])
    storage.save_profile(slug, profile, merged)

    print(f"Saved to data/{slug}/profile.json")
    print(f"Run next:\n  python pipeline.py --brand {slug}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", type=str, required=True)
    parser.add_argument("--custom-queries", type=str, default=None,
                         help="Path to a .txt file with one query per line")
    parser.add_argument("--ai-count", type=int, default=26,
                         help="Number of synthetic AI-generated queries before merging with real ones (default: 26)")
    parser.add_argument("--max-total", type=int, default=40,
                         help="Max queries in the final merged suite, after dedup (default: 40)")
    args = parser.parse_args()
    main(args.url, args.custom_queries, args.ai_count, args.max_total)

