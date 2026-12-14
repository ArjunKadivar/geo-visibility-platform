"use client";

import type { ProviderScore } from "@/lib/types";

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

export default function EngineTile({
  provider,
  score,
  failed,
  failCount,
  errorSample,
  justUpdated,
}: {
  provider: string;
  score?: ProviderScore;
  failed?: boolean;
  failCount?: number;
  errorSample?: string;
  justUpdated?: boolean;
}) {
  if (failed || !score) {
    return (
      <div
        className={`rounded-lg border border-hairline bg-panel p-4 ${
          justUpdated ? "flash-on-update" : ""
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium capitalize">{provider}</span>
          <span className="rounded-full bg-alert/15 px-2 py-0.5 text-xs text-alert">
            {failCount ? `${failCount} failed` : "no data"}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-ink2">
          {errorSample
            ? errorSample.length > 90
              ? errorSample.slice(0, 90) + "…"
              : errorSample
            : "No successful runs yet for this engine."}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-hairline bg-panel p-4 ${
        justUpdated ? "flash-on-update" : ""
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-medium capitalize">{provider}</span>
        <span className="text-xs text-ink2">n={score.total_queries}</span>
      </div>

      <div className="mb-3 font-mono text-3xl text-signal">
        {pct(score.visibility_score)}
      </div>
      <p className="mb-4 text-xs text-ink2">visibility</p>

      <dl className="grid grid-cols-2 gap-y-2 text-xs">
        <dt className="text-ink2">Avg position</dt>
        <dd className="text-right font-mono">
          {score.avg_position !== null ? score.avg_position.toFixed(1) : "—"}
        </dd>

        <dt className="text-ink2">Citation rate</dt>
        <dd className="text-right font-mono">{pct(score.citation_rate)}</dd>

        <dt className="text-ink2">Grounded rate</dt>
        <dd className="text-right font-mono">{pct(score.grounded_rate)}</dd>

        <dt className="text-ink2">Share of voice</dt>
        <dd className="text-right font-mono">{pct(score.share_of_voice)}</dd>

        <dt className="text-ink2">Sentiment</dt>
        <dd
          className={`text-right font-mono ${
            score.sentiment_score > 0
              ? "text-signal"
              : score.sentiment_score < 0
              ? "text-alert"
              : ""
          }`}
        >
          {score.sentiment_score > 0 ? "+" : ""}
          {score.sentiment_score.toFixed(2)}
        </dd>
      </dl>

      {score.grounded_rate === 0 && (
        <p className="mt-3 text-xs text-ink2">
          This engine returned no citations at all — citation rate isn't meaningful here.
        </p>
      )}
    </div>
  );
}
