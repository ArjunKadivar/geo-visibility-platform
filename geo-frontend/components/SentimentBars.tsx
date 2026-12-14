"use client";

import { providerLabel } from "@/lib/labels";

export default function SentimentBars({
  scores,
}: {
  scores: Record<string, { sentiment_score: number; total_queries: number }>;
}) {
  const entries = Object.entries(scores);

  if (entries.length === 0) {
    return (
      <div className="rounded-lg border border-hairline p-6 text-sm text-ink2">
        No sentiment data yet — run the pipeline first.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline p-5">
      <p className="mb-6 text-sm text-ink2">
        Sentiment per engine, when your brand is mentioned (-1 to +1)
      </p>
      <div className="flex h-48 items-center gap-6">
        {entries.map(([provider, s]) => {
          const heightPct = Math.abs(s.sentiment_score) * 45; // half the chart height max
          const positive = s.sentiment_score >= 0;
          return (
            <div key={provider} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-full w-full flex-col items-center justify-center">
                <div className="relative h-full w-10">
                  <div className="absolute left-1/2 top-1/2 h-px w-full -translate-x-1/2 bg-hairline" />
                  <div
                    className={`absolute left-1/2 w-full -translate-x-1/2 rounded-sm ${
                      positive ? "bg-good" : "bg-alert"
                    }`}
                    style={{
                      height: `${heightPct}%`,
                      top: positive ? `${50 - heightPct}%` : "50%",
                    }}
                  />
                </div>
              </div>
              <span className="text-xs tabular-nums font-medium">
                {s.sentiment_score > 0 ? "+" : ""}
                {s.sentiment_score.toFixed(2)}
              </span>
              <span className="text-xs text-ink2">{providerLabel(provider)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
