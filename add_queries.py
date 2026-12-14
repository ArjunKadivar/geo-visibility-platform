"""
Add more queries to an already-onboarded brand — either your own custom
queries, more AI-generated ones, or both. Doesn't re-scrape the site or
touch existing queries; just appends and de-dupes.

Usage:
    python add_queries.py --brand nike --custom-queries more_queries.txt
    python add_queries.py --brand nike --ai-count 10
    python add_queries.py --brand nike --custom-queries more_queries.txt --ai-count 10
"""
import argparse
from dotenv import load_dotenv
load_dotenv()

from query_generator import generate_queries
from onboard_brand import load_custom_queries
import storage


def main(brand_slug: str, custom_queries_path: str | None, ai_count: int):
    data = storage.load_profile(brand_slug)
    profile = data["profile"]
    existing_queries = data["queries"]

    new_queries = []

    if custom_queries_path:
        custom = load_custom_queries(custom_queries_path)
        print(f"Loaded {len(custom)} custom queries from {custom_queries_path}")
        new_queries.extend(custom)

    if ai_count > 0:
        print(f"Generating {ai_count} more AI queries...")
        ai_queries = generate_queries(profile, count=ai_count)
        print(f"Generated {len(ai_queries)} AI queries")
        new_queries.extend(ai_queries)

    if not new_queries:
        print("Nothing to add — pass --custom-queries and/or --ai-count.")
        return

    seen = {q["text"].strip().lower() for q in existing_queries}
    added = []
    for q in new_queries:
        key = q["text"].strip().lower()
        if key not in seen:
            seen.add(key)
            added.append(q)

    all_queries = existing_queries + added
    storage.save_profile(brand_slug, profile, all_queries)

    print(f"Added {len(added)} new queries ({len(new_queries) - len(added)} duplicates skipped)")
    print(f"Total query set is now {len(all_queries)} queries")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--brand", type=str, required=True, help="brand slug, e.g. nike")
    parser.add_argument("--custom-queries", type=str, default=None,
                         help="Path to a .txt file with one query per line")
    parser.add_argument("--ai-count", type=int, default=0,
                         help="Number of additional AI-generated queries (default: 0)")
    args = parser.parse_args()
    main(args.brand, args.custom_queries, args.ai_count)
