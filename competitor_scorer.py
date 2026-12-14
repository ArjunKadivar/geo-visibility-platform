"""
Stage 7: Entity-level (brand vs. named competitor) visibility analysis,
plus citation-share-by-domain analysis. This is a different metric than
scorer.py computes.

scorer.py answers "how visible is MY brand, per AI provider". This module
answers "how does my brand's visibility compare to Adidas/New Balance/etc,
aggregated across all providers, broken down by topic" — the comparison
Profound's Visibility tab actually shows. The raw signal for this was
already being captured (response_parser.py's competitors_mentioned field)
but nothing aggregated it this way until now.

Usage:
    python competitor_scorer.py --brand nike
    python competitor_scorer.py --brand nike --since 2026-09-01
"""
import argparse
import json
from collections import defaultdict
from datetime import datetime, timezone
from urllib.parse import urlparse

import storage

# Domains that are unambiguously identifiable by hostname alone. Anything
# not matched here falls into "Other" rather than being guessed at —
# there's no reliable way to tell a news site from a random blog from a
# hostname alone, so we don't pretend to.
SOCIAL_DOMAINS = {
    "reddit.com", "twitter.com", "x.com", "facebook.com", "instagram.com",
    "youtube.com", "tiktok.com", "quora.com", "linkedin.com", "pinterest.com",
}
INSTITUTION_DOMAINS = {"wikipedia.org", "who.int", "un.org"}
INSTITUTION_SUFFIXES = (".gov", ".edu")


def _domain_of(url: str) -> str:
    return urlparse(url).netloc.replace("www.", "")


def _classify_domain(domain: str, brand_domain: str) -> str:
    if domain == brand_domain:
        return "Owned"
    if domain in SOCIAL_DOMAINS:
        return "Social"
    if domain in INSTITUTION_DOMAINS or domain.endswith(INSTITUTION_SUFFIXES):
        return "Institution"
    return "Other"


def build_entity_list(brand_name: str, competitors: list[str], records: list[dict]) -> list[str]:
    """Brand + profile-listed competitors + any OTHER entity the classifier
    actually detected in competitors_mentioned, even if not in the static
    profile list — catches real competitors the LLM noticed that you
    didn't think to list at onboarding time."""
    entities = {brand_name}
    entities.update(competitors)
    for r in records:
        entities.update(r.get("competitors_mentioned", []))
    # brand first, then alphabetical — keeps output stable across runs
    others = sorted(e for e in entities if e != brand_name)
    return [brand_name] + others


def entity_mentioned(record: dict, entity: str, brand_name: str) -> bool:
    if entity == brand_name:
        return bool(record["mentioned"])
    return entity in record.get("competitors_mentioned", [])


def compute_visibility_matrix(records: list[dict], entities: list[str], brand_name: str):
    """Returns (overall_ranking, topics_dict).

    overall_ranking: [{"entity", "score", "rank", "owned"}], sorted by score desc
    topics_dict: {category: {"leader": entity, "by_entity": {entity: score}}}
    """
    total = len(records)
    overall_counts = {e: 0 for e in entities}

    by_category_records: dict[str, list[dict]] = defaultdict(list)
    for r in records:
        by_category_records[r.get("query_category", "unknown")].append(r)
        for e in entities:
            if entity_mentioned(r, e, brand_name):
                overall_counts[e] += 1

    overall_ranking = sorted(
        (
            {"entity": e, "score": (overall_counts[e] / total if total else 0.0), "owned": e == brand_name}
            for e in entities
        ),
        key=lambda x: -x["score"],
    )
    for i, row in enumerate(overall_ranking):
        row["rank"] = i + 1
        row["score"] = round(row["score"], 4)

    topics = {}
    for category, cat_records in by_category_records.items():
        cat_total = len(cat_records)
        by_entity = {}
        for e in entities:
            count = sum(1 for r in cat_records if entity_mentioned(r, e, brand_name))
            by_entity[e] = round(count / cat_total, 4) if cat_total else 0.0
        leader = max(by_entity, key=by_entity.get) if by_entity else None
        topics[category] = {"leader": leader, "by_entity": by_entity,
                            "prompt_count": len({r["query_text"] for r in cat_records})}

    return overall_ranking, topics


def compute_citation_ranking(records: list[dict], brand_url: str):
    """Returns (citation_ranking, citation_categories).

    citation_ranking: [{"domain", "count", "share", "rank", "category", "owned"}]
    citation_categories: {category: share} — fractions summing to ~1.0
    """
    brand_domain = _domain_of(brand_url)
    domain_counts = defaultdict(int)
    total_citations = 0

    for r in records:
        for citation in r.get("citations", []):
            domain = _domain_of(citation.get("url", ""))
            if not domain:
                continue
            domain_counts[domain] += 1
            total_citations += 1

    ranking = []
    category_counts = defaultdict(int)
    for domain, count in domain_counts.items():
        category = _classify_domain(domain, brand_domain)
        category_counts[category] += count
        ranking.append({
            "domain": domain,
            "count": count,
            "share": round(count / total_citations, 4) if total_citations else 0.0,
            "category": category,
            "owned": domain == brand_domain,
        })

    ranking.sort(key=lambda x: -x["count"])
    for i, row in enumerate(ranking):
        row["rank"] = i + 1

    categories = {
        cat: round(count / total_citations, 4) if total_citations else 0.0
        for cat, count in category_counts.items()
    }

    return ranking, categories


def compute_prompts_table(records: list[dict], topics: dict, citation_ranking: list[dict],
                           brand_name: str, brand_url: str) -> list[dict]:
    """Per-topic metrics for the tracked brand specifically — the table
    Profound's Prompts tab shows, one row per topic/category."""
    brand_domain = _domain_of(brand_url)
    by_category_records: dict[str, list[dict]] = defaultdict(list)
    for r in records:
        by_category_records[r.get("query_category", "unknown")].append(r)

    table = []
    for category, cat_records in by_category_records.items():
        topic_info = topics.get(category, {})
        by_entity = topic_info.get("by_entity", {})
        visibility_score = by_entity.get(brand_name, 0.0)
        visibility_rank = (
            sorted(by_entity.values(), reverse=True).index(visibility_score) + 1
            if by_entity else None
        )

        # share of voice: brand's mentions vs total mentions across all
        # entities within this topic
        total_entity_mentions = sum(
            sum(1 for r in cat_records if entity_mentioned(r, e, brand_name))
            for e in by_entity
        )
        brand_mentions = sum(1 for r in cat_records if r["mentioned"])
        share_of_voice = round(brand_mentions / total_entity_mentions, 4) if total_entity_mentions else 0.0
        sov_rank = None
        if by_entity:
            entity_sov = {}
            for e in by_entity:
                e_mentions = sum(1 for r in cat_records if entity_mentioned(r, e, brand_name))
                entity_sov[e] = e_mentions / total_entity_mentions if total_entity_mentions else 0.0
            ranked_sov = sorted(entity_sov.values(), reverse=True)
            sov_rank = ranked_sov.index(entity_sov[brand_name]) + 1

        positions = [r["position"] for r in cat_records if r["mentioned"] and r.get("position") is not None]
        avg_position = round(sum(positions) / len(positions), 1) if positions else None

        topic_citations = [
            c for r in cat_records for c in r.get("citations", [])
        ]
        topic_total_citations = len(topic_citations)
        brand_citations_in_topic = sum(
            1 for c in topic_citations if _domain_of(c.get("url", "")) == brand_domain
        )
        citation_share = (
            round(brand_citations_in_topic / topic_total_citations, 4)
            if topic_total_citations else 0.0
        )
        # rank brand's domain among all domains cited within this topic
        topic_domain_counts = defaultdict(int)
        for c in topic_citations:
            d = _domain_of(c.get("url", ""))
            if d:
                topic_domain_counts[d] += 1
        citation_rank = None
        if topic_domain_counts:
            ranked_domains = sorted(topic_domain_counts.values(), reverse=True)
            if brand_domain in topic_domain_counts:
                citation_rank = ranked_domains.index(topic_domain_counts[brand_domain]) + 1

        table.append({
            "topic": category,
            "prompt_count": len({r["query_text"] for r in cat_records}),
            "visibility_score": round(visibility_score, 4),
            "visibility_rank": visibility_rank,
            "share_of_voice": share_of_voice,
            "share_of_voice_rank": sov_rank,
            "avg_position": avg_position,
            "citation_share": citation_share,
            "citation_rank": citation_rank,
        })

    table.sort(key=lambda x: -x["visibility_score"])
    return table

def _rank_of(value: float, values: list[float]) -> int | None:
    if not values:
        return None
    return sorted(values, reverse=True).index(value) + 1


def compute_prompt_details(records: list[dict], entities: list[str], brand_name: str,
                            brand_url: str) -> list[dict]:
    """One entry per unique prompt: brand metrics, entity ranking, citations,
    and every individual execution (one per provider per pipeline run)."""
    brand_domain = _domain_of(brand_url)
    by_prompt: dict[str, list[dict]] = defaultdict(list)
    for r in records:
        by_prompt[r["query_text"]].append(r)

    prompts = []
    for text, recs in by_prompt.items():
        total = len(recs)
        counts = {e: sum(1 for r in recs if entity_mentioned(r, e, brand_name)) for e in entities}

        ranking = sorted(
            ({"entity": e, "score": round(counts[e] / total, 4), "owned": e == brand_name}
             for e in entities if counts[e] > 0 or e == brand_name),
            key=lambda x: -x["score"],
        )
        for i, row in enumerate(ranking):
            row["rank"] = i + 1

        brand_score = counts[brand_name] / total if total else 0.0
        visibility_rank = _rank_of(brand_score, [counts[e] / total for e in entities])

        total_mentions = sum(counts.values())
        share_of_voice = round(counts[brand_name] / total_mentions, 4) if total_mentions else 0.0
        sov_rank = _rank_of(counts[brand_name], list(counts.values()))

        positions = [r["position"] for r in recs if r["mentioned"] and r.get("position") is not None]
        avg_position = round(sum(positions) / len(positions), 1) if positions else None

        domain_counts = defaultdict(int)
        for r in recs:
            for c in r.get("citations", []):
                d = _domain_of(c.get("url", ""))
                if d:
                    domain_counts[d] += 1
        total_citations = sum(domain_counts.values())
        citation_share = round(domain_counts.get(brand_domain, 0) / total_citations, 4) if total_citations else 0.0
        citation_rank = (
            _rank_of(domain_counts[brand_domain], list(domain_counts.values()))
            if brand_domain in domain_counts else None
        )
        citations = sorted(
            ({"domain": d, "count": n, "share": round(n / total_citations, 4),
              "owned": d == brand_domain} for d, n in domain_counts.items()),
            key=lambda x: -x["count"],
        )

        executions = []
        for r in sorted(recs, key=lambda x: x.get("recorded_at", ""), reverse=True):
            mentions = [e for e in entities if entity_mentioned(r, e, brand_name)]
            executions.append({
                "date": r.get("recorded_at"),
                "provider": r["provider"],
                "mentioned": bool(r["mentioned"]),
                "position": r.get("position"),
                "sentiment": r.get("sentiment"),
                "mentions": mentions,
                "response": r.get("response"),
                "citation_count": len(r.get("citations", [])),
            })

        prompts.append({
            "prompt": text,
            "category": recs[0].get("query_category", "unknown"),
            "execution_count": total,
            "visibility_score": round(brand_score, 4),
            "visibility_rank": visibility_rank,
            "share_of_voice": share_of_voice,
            "share_of_voice_rank": sov_rank,
            "avg_position": avg_position,
            "citation_share": citation_share,
            "citation_rank": citation_rank,
            "ranking": ranking,
            "citations": citations,
            "executions": executions,
        })

    prompts.sort(key=lambda x: -x["visibility_score"])
    return prompts


def main(brand_slug: str, since_str: str | None):
    since = None
    if since_str:
        since = datetime.fromisoformat(since_str)
        if since.tzinfo is None:
            since = since.replace(tzinfo=timezone.utc)

    data = storage.load_profile(brand_slug)
    profile = data["profile"]
    brand_name = profile["brand_name"]
    brand_url = profile["url"]
    competitors = profile.get("likely_competitors", [])

    records = storage.load_all_runs(brand_slug, since=since)
    valid = [r for r in records if "error" not in r]

    if not valid:
        print("No successful run data to analyze yet — run pipeline.py first.")
        return

    entities = build_entity_list(brand_name, competitors, valid)
    overall_ranking, topics = compute_visibility_matrix(valid, entities, brand_name)
    citation_ranking, citation_categories = compute_citation_ranking(valid, brand_url)
    prompts_table = compute_prompts_table(valid, topics, citation_ranking, brand_name, brand_url)
    prompt_details = compute_prompt_details(valid, entities, brand_name, brand_url)

    print(f"\n=== Visibility ranking for {brand_name} (aggregated across all providers) ===")
    for row in overall_ranking[:8]:
        owned_note = " (you)" if row["owned"] else ""
        print(f"  #{row['rank']} {row['entity']}{owned_note}: {row['score']:.1%}")

    print(f"\n=== Citation share — top domains ===")
    for row in citation_ranking[:8]:
        owned_note = " (yours)" if row["owned"] else ""
        print(f"  #{row['rank']} {row['domain']}{owned_note}: {row['share']:.1%} [{row['category']}]")

    print(f"\n=== Prompts table (by topic) ===")
    for row in prompts_table:
        vis_rank = f"#{row['visibility_rank']}" if row["visibility_rank"] else "n/a"
        print(f"  {row['topic']:15} visibility={row['visibility_score']:.1%} ({vis_rank})  "
              f"share_of_voice={row['share_of_voice']:.1%}  "
              f"citation_share={row['citation_share']:.1%}")

    output = {
        "generated_at": datetime.utcnow().isoformat(),
        "since": since_str,
        "total_records": len(valid),
        "entities": entities,
        "overall_ranking": overall_ranking,
        "topics": topics,
        "citation_ranking": citation_ranking,
        "citation_categories": citation_categories,
        "prompts_table": prompts_table,
        "prompts": prompt_details,
    }

    out_path = storage.brand_dir(brand_slug) / "competitor_analysis.json"
    out_path.write_text(json.dumps(output, indent=2))
    print(f"\nSaved full analysis to {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--brand", type=str, required=True)
    parser.add_argument("--since", type=str, default=None,
                         help="ISO date, e.g. 2026-07-01. Omit to analyze all runs to date.")
    args = parser.parse_args()
    main(args.brand, args.since)