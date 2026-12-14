"""
Stage 5: Aggregate raw run records into visibility/citation/share-of-voice
scores, reading directly from the JSONL run files (no database).

Usage:
    python scorer.py --brand acme-inc
    python scorer.py --brand acme-inc --since 2026-07-01
"""
import argparse
from datetime import datetime, timezone
from collections import defaultdict

import storage

SENTIMENT_WEIGHTS = {"positive": 1.0, "neutral": 0.0, "negative": -1.0}


def compute_scores(brand_slug: str, since: datetime | None = None):
    """Returns (scores, error_summary, total_record_count).

    error_summary groups failed records by provider so callers can show
    WHY a provider is missing from scores, instead of it just silently
    not appearing — a provider with 40/40 errored calls looks identical
    to "no data at all" unless the caller surfaces this separately.
    """
    records = storage.load_all_runs(brand_slug, since=since)
    valid = [r for r in records if "error" not in r]
    errored = [r for r in records if "error" in r]

    error_summary = defaultdict(lambda: {"count": 0, "sample_error": None})
    for r in errored:
        info = error_summary[r["provider"]]
        info["count"] += 1
        if info["sample_error"] is None:
            info["sample_error"] = r["error"]

    by_provider = defaultdict(list)
    for r in valid:
        by_provider[r["provider"]].append(r)

    scores = {}
    for provider, provider_records in by_provider.items():
        total = len(provider_records)
        mentioned = [r for r in provider_records if r["mentioned"]]
        mentioned_count = len(mentioned)

        visibility_score = mentioned_count / total if total else 0.0

        positions = [r["position"] for r in mentioned if r.get("position") is not None]
        avg_position = sum(positions) / len(positions) if positions else None

        cited_count = sum(1 for r in provider_records if r.get("cited_as_source"))
        citation_rate = cited_count / total if total else 0.0

        grounded_count = sum(1 for r in provider_records if r.get("citations"))
        grounded_rate = grounded_count / total if total else 0.0
        citation_share_of_grounded = (
            cited_count / grounded_count if grounded_count else None
        )

        sentiment_values = [SENTIMENT_WEIGHTS.get(r["sentiment"], 0.0) for r in mentioned]
        sentiment_score = sum(sentiment_values) / len(sentiment_values) if sentiment_values else 0.0

        competitor_mentions = sum(len(r.get("competitors_mentioned", [])) for r in provider_records)
        total_mentions = mentioned_count + competitor_mentions
        share_of_voice = mentioned_count / total_mentions if total_mentions else 0.0

        scores[provider] = {
            "total_queries": total,
            "visibility_score": round(visibility_score, 4),
            "avg_position": round(avg_position, 2) if avg_position else None,
            "citation_rate": round(citation_rate, 4),
            "grounded_rate": round(grounded_rate, 4),
            "citation_share_of_grounded": (
                round(citation_share_of_grounded, 4) if citation_share_of_grounded is not None else None
            ),
            "share_of_voice": round(share_of_voice, 4),
            "sentiment_score": round(sentiment_score, 4),
        }

    return scores, dict(error_summary), len(records)


def main(brand_slug: str, since_str: str | None):
    since = None
    if since_str:
        since = datetime.fromisoformat(since_str)
        if since.tzinfo is None:
            since = since.replace(tzinfo=timezone.utc)

    scores, error_summary, total_records = compute_scores(brand_slug, since=since)

    if total_records == 0:
        window = f" since {since_str}" if since_str else ""
        print(f"No run records found{window} — run pipeline.py first "
              f"(or drop --since if you're filtering out your only data).")
        return

    if error_summary:
        print("Errors found in this data:")
        for provider, info in error_summary.items():
            print(f"  {provider}: {info['count']} call(s) failed — {info['sample_error']}")
        print()

    if not scores:
        print("No successful runs to score — every record in this window errored. "
              "See errors above; nothing will show up here until at least one "
              "provider call succeeds.")
        return

    for provider, s in scores.items():
        pos = f"{s['avg_position']:.1f}" if s["avg_position"] else "n/a"
        grounded_note = ""
        if s["grounded_rate"] == 0:
            grounded_note = "  [no citations returned by this provider at all — citation_rate not meaningful]"
        print(f"{provider:12} visibility={s['visibility_score']:.1%}  "
              f"avg_position={pos}  "
              f"citation_rate={s['citation_rate']:.1%}  "
              f"grounded_rate={s['grounded_rate']:.1%}  "
              f"share_of_voice={s['share_of_voice']:.1%}  "
              f"sentiment={s['sentiment_score']:+.2f}  "
              f"(n={s['total_queries']}){grounded_note}")

    failed_only = set(error_summary) - set(scores)
    if failed_only:
        print()
        for provider in failed_only:
            info = error_summary[provider]
            print(f"{provider:12} — 0 successful calls ({info['count']} failed, "
                  f"see error above) — excluded from scores entirely")

    storage.append_score(brand_slug, {
        "computed_at": datetime.utcnow().isoformat(),
        "since": since_str,
        "scores": scores,
        "errors": {p: v["count"] for p, v in error_summary.items()} if error_summary else None,
    })


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--brand", type=str, required=True)
    parser.add_argument("--since", type=str, default=None,
                         help="ISO date, e.g. 2026-07-01. Omit to score all runs to date.")
    args = parser.parse_args()
    main(args.brand, args.since)