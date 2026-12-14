"""
Stage 1: Turn a raw URL into a structured brand profile.

Scrapes the site for basic signals, then uses a cheap LLM call to turn
that into a structured JSON profile: industry, products, aliases,
likely competitors, and seed keywords.
"""
import json
import httpx
from bs4 import BeautifulSoup
from llm_backend import complete


def scrape_site(url: str) -> dict:
    resp = httpx.get(url, timeout=15, follow_redirects=True,
                      headers={"User-Agent": "Mozilla/5.0"})
    soup = BeautifulSoup(resp.text, "html.parser")

    title = soup.title.string.strip() if soup.title else ""
    meta_desc_tag = soup.find("meta", attrs={"name": "description"})
    meta_desc = meta_desc_tag["content"].strip() if meta_desc_tag else ""
    headings = [h.get_text(strip=True) for h in soup.find_all(["h1", "h2"])][:20]

    for tag in soup(["script", "style", "nav", "footer"]):
        tag.decompose()
    visible_text = " ".join(soup.get_text(separator=" ").split())[:6000]

    return {
        "url": url,
        "title": title,
        "meta_description": meta_desc,
        "headings": headings,
        "visible_text": visible_text,
    }


BRAND_PROFILE_PROMPT = """You are analyzing a company website to build a brand profile
for an AI-visibility tracking tool. Given the scraped page data below, return ONLY
valid JSON (no markdown fences, no preamble) matching this schema:

{{
  "brand_name": string,
  "aliases": [string],
  "industry": string,
  "products_services": [string],
  "likely_competitors": [string],
  "seed_keywords": [string]
}}

Page data:
{page_data}
"""


def build_brand_profile(url: str) -> dict:
    scraped = scrape_site(url)
    prompt = BRAND_PROFILE_PROMPT.format(page_data=json.dumps(scraped)[:8000])

    raw = complete(prompt, temperature=0.3)
    profile = json.loads(raw)
    profile["url"] = url
    return profile


if __name__ == "__main__":
    import sys
    profile = build_brand_profile(sys.argv[1])
    print(json.dumps(profile, indent=2))