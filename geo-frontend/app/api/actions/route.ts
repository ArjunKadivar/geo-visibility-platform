import { NextResponse } from "next/server";
import { spawn } from "child_process";
import { PYTHON_PROJECT_DIR, PYTHON_BIN } from "@/lib/paths";

type ActionBody = {
  action: "onboard" | "pipeline" | "scorer" | "recommender" | "competitors";
  brand?: string; // required for pipeline/scorer/recommender/competitors
  url?: string; // required for onboard
  aiCount?: number;
  maxTotal?: number;
  since?: string;
  briefs?: boolean;
};

function buildArgs(body: ActionBody): { script: string; args: string[] } | { error: string } {
  switch (body.action) {
    case "onboard": {
      if (!body.url) return { error: "url is required for onboard" };
      const args = ["--url", body.url];
      if (body.aiCount) args.push("--ai-count", String(body.aiCount));
      if (body.maxTotal) args.push("--max-total", String(body.maxTotal));
      return { script: "onboard_brand.py", args };
    }
    case "pipeline": {
      if (!body.brand) return { error: "brand is required for pipeline" };
      return { script: "pipeline.py", args: ["--brand", body.brand] };
    }
    case "scorer": {
      if (!body.brand) return { error: "brand is required for scorer" };
      const args = ["--brand", body.brand];
      if (body.since) args.push("--since", body.since);
      return { script: "scorer.py", args };
    }
    case "recommender": {
      if (!body.brand) return { error: "brand is required for recommender" };
      const args = ["--brand", body.brand];
      if (body.since) args.push("--since", body.since);
      if (body.briefs) args.push("--briefs");
      return { script: "recommender.py", args };
    }
    case "competitors": {
      if (!body.brand) return { error: "brand is required for competitors" };
      const args = ["--brand", body.brand];
      if (body.since) args.push("--since", body.since);
      return { script: "competitor_scorer.py", args };
    }
    default:
      return { error: "Unknown action" };
  }
}

// NOTE: pipeline.py in particular can take a while (rate-limited Gemini
// calls especially) — this route awaits the full run rather than
// streaming, which is fine for local/dev use but means the request can
// stay open for minutes on a large query set. If that becomes a problem,
// the fix is to switch this to a background job + polling, not a
// shorter timeout.
export async function POST(req: Request) {
  const body: ActionBody = await req.json();
  const resolved = buildArgs(body);

  if ("error" in resolved) {
    return NextResponse.json({ ok: false, error: resolved.error }, { status: 400 });
  }

  const { script, args } = resolved;

  return new Promise<NextResponse>((resolve) => {
    const proc = spawn(PYTHON_BIN, [script, ...args], {
      cwd: PYTHON_PROJECT_DIR,
      env: process.env,
    });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    proc.on("close", (code) => {
      resolve(
        NextResponse.json({
          ok: code === 0,
          exitCode: code,
          stdout,
          stderr,
        })
      );
    });

    proc.on("error", (err) => {
      resolve(
        NextResponse.json(
          {
            ok: false,
            error: `Failed to start "${PYTHON_BIN}". Is it on your PATH, or does PYTHON_BIN in .env.local need to point at your venv's python.exe? Original error: ${err.message}`,
          },
          { status: 500 }
        )
      );
    });
  });
}
