import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { DATA_DIR } from "@/lib/paths";
import type { BrandData, ScoreSnapshot, Recommendations, CompetitorAnalysis } from "@/lib/types";

export async function GET(
  _req: Request,
  { params }: { params: { slug: string } }
) {
  const brandDir = path.join(DATA_DIR, params.slug);
  const profilePath = path.join(brandDir, "profile.json");

  if (!fs.existsSync(profilePath)) {
    return NextResponse.json({ error: "Brand not found" }, { status: 404 });
  }

  const profileData = JSON.parse(fs.readFileSync(profilePath, "utf-8"));

  let latestScore: ScoreSnapshot | null = null;
  const scoresPath = path.join(brandDir, "scores.jsonl");
  if (fs.existsSync(scoresPath)) {
    const lines = fs
      .readFileSync(scoresPath, "utf-8")
      .split("\n")
      .filter((l) => l.trim().length > 0);
    if (lines.length > 0) {
      latestScore = JSON.parse(lines[lines.length - 1]);
    }
  }

  let recommendations: Recommendations | null = null;
  const recPath = path.join(brandDir, "recommendations.json");
  if (fs.existsSync(recPath)) {
    recommendations = JSON.parse(fs.readFileSync(recPath, "utf-8"));
  }

  let competitorAnalysis: CompetitorAnalysis | null = null;
  const compPath = path.join(brandDir, "competitor_analysis.json");
  if (fs.existsSync(compPath)) {
    competitorAnalysis = JSON.parse(fs.readFileSync(compPath, "utf-8"));
  }

  const body: BrandData = {
    profile: profileData.profile,
    queryCount: (profileData.queries || []).length,
    latestScore,
    recommendations,
    competitorAnalysis,
  };

  return NextResponse.json(body);
}
