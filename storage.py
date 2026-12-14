"""
File-based storage. No database — everything lives under data/<brand_slug>/:

data/
  acme-inc/
    profile.json       # brand profile + query list
    runs/
      2026-07-08T10-00-00.jsonl   # one file per pipeline run, one JSON line per (query, provider) result
    scores.jsonl        # one line appended per scoring run

This is plenty for a single-user/small-scale tracker. If you outgrow it
(many brands, concurrent writers, need for queries/joins) that's the
signal to bring a real database back in — but you don't need one to
get this working end to end.
"""
import json
import re
from pathlib import Path
from datetime import datetime, timezone

DATA_DIR = Path(__file__).parent / "data"


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def brand_dir(brand_slug: str) -> Path:
    d = DATA_DIR / brand_slug
    (d / "runs").mkdir(parents=True, exist_ok=True)
    return d


def save_profile(brand_slug: str, profile: dict, queries: list[dict]) -> None:
    d = brand_dir(brand_slug)
    payload = {"profile": profile, "queries": queries}
    (d / "profile.json").write_text(json.dumps(payload, indent=2))


def load_profile(brand_slug: str) -> dict:
    path = brand_dir(brand_slug) / "profile.json"
    if not path.exists():
        raise FileNotFoundError(
            f"No profile found for '{brand_slug}'. Run onboard_brand.py first."
        )
    return json.loads(path.read_text())


def list_brands() -> list[str]:
    if not DATA_DIR.exists():
        return []
    return [p.name for p in DATA_DIR.iterdir() if p.is_dir()]


def new_run_file(brand_slug: str) -> Path:
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H-%M-%S")
    return brand_dir(brand_slug) / "runs" / f"{timestamp}.jsonl"


def append_run_record(run_file: Path, record: dict) -> None:
    with open(run_file, "a") as f:
        f.write(json.dumps(record) + "\n")


def load_all_runs(brand_slug: str, since: datetime | None = None) -> list[dict]:
    """Load every (query, provider) result across all run files, optionally
    filtered to those recorded on/after `since`."""
    records = []
    for run_file in sorted((brand_dir(brand_slug) / "runs").glob("*.jsonl")):
        with open(run_file) as f:
            for line in f:
                if not line.strip():
                    continue
                record = json.loads(line)
                if since is None:
                    records.append(record)
                else:
                    recorded_at = datetime.fromisoformat(record["recorded_at"])
                    if recorded_at >= since:
                        records.append(record)
    return records


def append_score(brand_slug: str, score_record: dict) -> None:
    path = brand_dir(brand_slug) / "scores.jsonl"
    with open(path, "a") as f:
        f.write(json.dumps(score_record) + "\n")


def load_scores(brand_slug: str) -> list[dict]:
    path = brand_dir(brand_slug) / "scores.jsonl"
    if not path.exists():
        return []
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]
