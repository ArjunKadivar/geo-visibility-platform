"use client";

import { useState } from "react";
import Button from "./Button";

export type ActionName = "pipeline" | "scorer" | "recommender" | "competitors";

type RunState = {
  running: ActionName | null;
  ok: boolean | null;
  message: string | null;
  log: string | null;
};

const LABELS: Record<ActionName, { idle: string; running: string }> = {
  pipeline: { idle: "Run pipeline", running: "Running…" },
  scorer: { idle: "Recompute scores", running: "Scoring…" },
  recommender: { idle: "Find gaps", running: "Analyzing…" },
  competitors: { idle: "Analyze competitors", running: "Analyzing…" },
};

const SUCCESS: Record<ActionName, string> = {
  pipeline: "Pipeline finished. Recompute scores and analyze competitors to update the charts.",
  scorer: "Scores updated.",
  recommender: "Gap analysis ready. See the Gaps tab.",
  competitors: "Competitor analysis updated.",
};

// Only these keep a log, since scoring errors (e.g. a provider failing) show up there.
const KEEPS_LOG: ActionName[] = ["pipeline", "scorer"];

export default function RunActions({
  brand,
  onFinished,
}: {
  brand: string;
  onFinished: (action: ActionName) => void;
}) {
  const [state, setState] = useState<RunState>({
    running: null,
    ok: null,
    message: null,
    log: null,
  });
  const [withBriefs, setWithBriefs] = useState(false);
  const [showLog, setShowLog] = useState(false);

  async function run(action: ActionName) {
    setState({ running: action, ok: null, message: null, log: null });
    setShowLog(false);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          brand,
          briefs: action === "recommender" ? withBriefs : undefined,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setState({
          running: null,
          ok: true,
          message: SUCCESS[action],
          log: KEEPS_LOG.includes(action) ? data.stdout : null,
        });
        onFinished(action);
      } else {
        setState({
          running: null,
          ok: false,
          message: "Something went wrong.",
          log: data.error || data.stderr || "Unknown error",
        });
        setShowLog(true);
      }
    } catch (err) {
      setState({ running: null, ok: false, message: "Something went wrong.", log: String(err) });
      setShowLog(true);
    }
  }

  const busy = state.running !== null;

  return (
    <div className="rounded-lg border border-hairline bg-panel p-4">
      <p className="mb-3 text-sm font-medium">Run the pipeline</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={() => run("pipeline")} disabled={busy}>
          {state.running === "pipeline" ? LABELS.pipeline.running : LABELS.pipeline.idle}
        </Button>
        <Button variant="secondary" onClick={() => run("scorer")} disabled={busy}>
          {state.running === "scorer" ? LABELS.scorer.running : LABELS.scorer.idle}
        </Button>
        <Button variant="secondary" onClick={() => run("competitors")} disabled={busy}>
          {state.running === "competitors" ? LABELS.competitors.running : LABELS.competitors.idle}
        </Button>
        <Button variant="secondary" onClick={() => run("recommender")} disabled={busy}>
          {state.running === "recommender" ? LABELS.recommender.running : LABELS.recommender.idle}
        </Button>
        <label className="flex items-center gap-1.5 text-xs text-ink2">
          <input
            type="checkbox"
            checked={withBriefs}
            onChange={(e) => setWithBriefs(e.target.checked)}
            className="accent-signal"
          />
          also write briefs
        </label>
      </div>

      {state.message && (
        <div className="mt-3 flex items-center gap-3 text-sm">
          <span className={state.ok ? "text-signal" : "text-alert"}>{state.message}</span>
          {state.log && state.ok && (
            <button
              onClick={() => setShowLog((v) => !v)}
              className="text-xs text-ink2 underline-offset-2 hover:text-paper hover:underline"
            >
              {showLog ? "Hide details" : "Show details"}
            </button>
          )}
        </div>
      )}

      {state.log && showLog && (
        <pre
          className={`mt-2 max-h-56 overflow-auto rounded-md border border-hairline bg-ink p-3 text-xs ${
            state.ok ? "text-ink2" : "text-alert"
          }`}
        >
          {state.log}
        </pre>
      )}

      <p className="mt-3 text-xs text-ink2">
        Running the pipeline calls live AI provider APIs and can take a few minutes,
        especially if a provider is rate-limited.
      </p>
    </div>
  );
}
