"""
Stage 6: Turn raw run data into actionable recommendations for improving
visibility — the "what do I actually do about this" step that scorer.py
doesn't answer on its own.

Three kinds of analysis, all built entirely from data pipeline.py already
collected — no new API calls needed except for the optional LLM brief step:

1. VISIBILITY GAPS — queries where the brand was never mentioned at all.
   Grouped by category so patterns are visible (e.g. "invisible on all
   6 problem_based queries" is a different finding than "invisible on
   1 random comparison query").

2. CITATION GAPS — queries where the brand WAS mentioned or where
   citations exist, but a citation pointed to a competitor/other domain
   instead of the brand's own site. Surfaces exactly which domains are
   winning citations you're not.

3. WEAK MENTIONS — queries where the brand was mentioned but poorly:
   low position (3rd+) or negative sentiment. Different fix than pure
   invisibility — this is a positioning problem, not a discovery problem.

Usage:
    python recommender.py --brand nike
    python recommender.py --brand nike --since 2026-09-01
    python recommender.py --brand nike --briefs        # also generate LLM content briefs
"""
import argparse
import json
from collections import defaultdict, Counter
from datetime import datetime, timezone
from urllib.parse import urlparse

import storage
from llm_backend import complete

BRIEF_PROMPT = """You are a content strategist helping a brand improve its visibility
in AI assistant responses (ChatGPT, Gemini, Claude, Perplexity, etc.).

Brand: {brand_name}
Industry: {industry}

The brand is NOT being mentioned when AI assistants answer these real queries:
{gap_queries}

Competing domains that HAVE been cited as sources for similar queries:
{competitor_domains}

Write a concise content brief (under 250 words) covering:
1. What specific page/content the brand should create or improve
2. What it needs to cover to plausibly earn a citation on these queries
3. One concrete title suggestion

Return ONLY valid JSON (no markdown fences):
{{"title": string, "content_type": string, "what_to_cover": [string], "rationale": string}}
"""


def _domain_of(url: str) -> str:
    return urlparse(url).netloc.replace("www.", "")


def analyze_gaps(records: list[dict]) -> dict:
    """Queries where the brand was never mentioned, grouped by category."""
    gaps_by_category = defaultdict(list)
    for r in records:
        if r["mentioned"] is False:
            gaps_by_category[r.get("query_category", "unknown")].append({
                "query": r["query_text"],
                "provider": r["provider"],
                "competitors_mentioned": r.get("competitors_mentioned", []),
            })
    return dict(gaps_by_category)


def analyze_weak_mentions(records: list[dict]) -> list[dict]:
    """Mentioned, but poorly: buried position or negative sentiment."""
    weak = []
    for r in records:
        if not r["mentioned"]:
            continue
        position = r.get("position")
        sentiment = r.get("sentiment")
        is_weak = (position is not None and position >= 3) or sentiment == "negative"
        if is_weak:
            weak.append({
                "query": r["query_text"],
                "provider": r["provider"],
                "position": position,
                "sentiment": sentiment,
            })
    return weak


def analyze_citation_gaps(records: list[dict]) -> dict:
    """Which domains are winning citations the brand isn't getting.

    Returns {domain: {"count": int, "sample_queries": [str]}}, sorted by
    count descending when printed — these are the concrete competitor
    pages actually beating the brand for citation, not just named
    competitors from the brand profile.
    """
    domain_stats = defaultdict(lambda: {"count": 0, "sample_queries": []})

    for r in records:
        if r.get("cited_as_source"):
            continue  # brand WAS cited here — not a gap
        for citation in r.get("citations", []):
            domain = _domain_of(citation.get("url", ""))
            if not domain:
                continue
            stats = domain_stats[domain]
            stats["count"] += 1
            if len(stats["sample_queries"]) < 3 and r["query_text"] not in stats["sample_queries"]:
                stats["sample_queries"].append(r["query_text"])

    return dict(domain_stats)


def generate_brief(brand_name: str, industry: str, gap_queries: list[str],
                    competitor_domains: list[str]) -> dict:
    prompt = BRIEF_PROMPT.format(
        brand_name=brand_name,
        industry=industry,
        gap_queries="\n".join(f"- {q}" for q in gap_queries[:8]),
        competitor_domains=", ".join(competitor_domains[:8]) or "none identified",
    )
    raw = complete(prompt, temperature=0.4)
    return json.loads(raw)


def print_report(brand_name: str, gaps: dict, weak: list[dict], citation_gaps: dict) -> None:
    total_gaps = sum(len(v) for v in gaps.values())
    print(f"\n=== Visibility gaps for {brand_name} ({total_gaps} queries with zero mention) ===") 
    for category, queries in sorted(gaps.items(), key=lambda x: -len(x[1])):
        print(f"\n  {category} ({len(queries)} gaps):")
        for q in queries[:5]:
            comp_note = f"  [competitors mentioned instead: {', '.join(q['competitors_mentioned'])}]" \
                if q["competitors_mentioned"] else ""
            print(f"    - [{q['provider']}] {q['query']}{comp_note}")
        if len(queries) > 5:
            print(f"    ... and {len(queries) - 5} more")

    if weak:
        print(f"\n=== Weak mentions ({len(weak)} queries — mentioned but buried or negative) ===")
        for w in weak[:8]:
            pos_note = f"position {w['position']}" if w["position"] else "no position"
            print(f"    - [{w['provider']}] {pos_note}, sentiment={w['sentiment']}: {w['query']}")

    if citation_gaps:
        print(f"\n=== Citation gaps — domains winning citations you aren't ===")
        ranked = sorted(citation_gaps.items(), key=lambda x: -x[1]["count"])
        for domain, stats in ranked[:10]:
            print(f"    {domain}: cited {stats['count']}x — e.g. \"{stats['sample_queries'][0]}\"")
    else:
        print("\n=== Citation gaps ===\n    None found — either no grounded responses in this "
              "data, or every citation already points to the brand.")


def main(brand_slug: str, since_str: str | None, generate_briefs: bool, top_n_briefs: int):
    since = None
    if since_str:
        since = datetime.fromisoformat(since_str)
        if since.tzinfo is None:
            since = since.replace(tzinfo=timezone.utc)

    data = storage.load_profile(brand_slug)
    profile = data["profile"]
    brand_name = profile["brand_name"]
    industry = profile.get("industry", "unknown industry")

    records = storage.load_all_runs(brand_slug, since=since)
    valid = [r for r in records if "error" not in r]

    if not valid:
        print("No successful run data to analyze yet — run pipeline.py first, "
              "and check scorer.py's error output if calls are failing.")
        return

    gaps = analyze_gaps(valid)
    weak = analyze_weak_mentions(valid)
    citation_gaps = analyze_citation_gaps(valid)

    print_report(brand_name, gaps, weak, citation_gaps)

    recommendations = {
        "generated_at": datetime.utcnow().isoformat(),
        "since": since_str,
        "gaps_by_category": gaps,
        "weak_mentions": weak,
        "citation_gaps": citation_gaps,
        "briefs": [],
    }

    if generate_briefs:
        # Prioritize the categories with the most gaps — that's where a
        # single piece of content has the best chance of moving the needle
        # across multiple queries at once.
        ranked_categories = sorted(gaps.items(), key=lambda x: -len(x[1]))[:top_n_briefs]
        competitor_domains = [d for d, _ in sorted(citation_gaps.items(), key=lambda x: -x[1]["count"])]

        print(f"\n=== Generating {len(ranked_categories)} content brief(s) ===")
        for category, queries in ranked_categories:
            query_texts = [q["query"] for q in queries]
            try:
                brief = generate_brief(brand_name, industry, query_texts, competitor_domains)
                brief["addresses_category"] = category
                brief["addresses_query_count"] = len(queries)
                recommendations["briefs"].append(brief)
                print(f"\n  [{category}] {brief['title']}")
                print(f"    Type: {brief['content_type']}")
                print(f"    Covers: {', '.join(brief['what_to_cover'][:3])}")
            except Exception as e:
                print(f"  Brief generation failed for '{category}': {e}")

    storage.brand_dir(brand_slug)  # ensure dir exists
    out_path = storage.DATA_DIR / brand_slug / "recommendations.json"
    out_path.write_text(json.dumps(recommendations, indent=2))
    print(f"\nSaved full report to {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--brand", type=str, required=True)
    parser.add_argument("--since", type=str, default=None,
                         help="ISO date, e.g. 2026-07-01. Omit to analyze all runs to date.")
    parser.add_argument("--briefs", action="store_true",
                         help="Also generate LLM content briefs for the top gap categories")
    parser.add_argument("--top-n-briefs", type=int, default=3,
                         help="Number of gap categories to generate briefs for (default: 3)")
    args = parser.parse_args()
    main(args.brand, args.since, args.briefs, args.top_n_briefs)