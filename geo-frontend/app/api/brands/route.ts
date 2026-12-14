import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { DATA_DIR } from "@/lib/paths";
import type { BrandSummary } from "@/lib/types";

export async function GET() {
  if (!fs.existsSync(DATA_DIR)) {
    return NextResponse.json({ brands: [] as BrandSummary[] });
  }

  const slugs = fs
    .readdirSync(DATA_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const brands: BrandSummary[] = [];
  for (const slug of slugs) {
    const profilePath = path.join(DATA_DIR, slug, "profile.json");
    if (!fs.existsSync(profilePath)) continue;
    try {
      const data = JSON.parse(fs.readFileSync(profilePath, "utf-8"));
      const profile = data.profile;
      brands.push({
        slug,
        name: profile.brand_name,
        url: profile.url,
        industry: profile.industry,
      });
    } catch {
      // skip brands with a malformed profile.json rather than failing the whole list
      continue;
    }
  }

  return NextResponse.json({ brands });
}
