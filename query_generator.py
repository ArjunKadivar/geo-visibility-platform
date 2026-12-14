"""
Stage 2: Generate a fixed set of realistic conversational queries.

Keep this list stable across runs (don't regenerate every time) so
week-over-week score changes reflect real visibility shifts, not
query-wording noise. That's why onboard_brand.py only generates this
once and saves it to disk.
"""
import json
from llm_backend import complete

QUERY_GEN_PROMPT = """Given this brand profile:
{profile}

Generate realistic queries a real person would type into ChatGPT, Gemini, or
Perplexity — NOT SEO keywords, actual conversational questions. Return ONLY
valid JSON (no markdown fences) as a list of objects:

[{{"text": "...", "category": "discovery|comparison|transactional|problem_based"}}]

Rules, spread roughly evenly across these 4 categories for a total of {count} queries:
- discovery: broad category questions, no brand name mentioned
- comparison: brand vs each named competitor, and general "best X" lists
- transactional: "should I use/buy/hire X for Y"
- problem_based: describe a pain point, NEVER mention the brand name

Total: {count} queries.
"""


def generate_queries(profile: dict, count: int = 26) -> list[dict]:
    prompt = QUERY_GEN_PROMPT.format(profile=json.dumps(profile), count=count)
    raw = complete(prompt, temperature=0.7)
    return json.loads(raw)


if __name__ == "__main__":
    import sys
    profile = json.load(open(sys.argv[1]))
    queries = generate_queries(profile)
    print(json.dumps(queries, indent=2))