"use client";

import { useState } from "react";
import type { TopicInsight } from "@/lib/types";
import { categoryLabel } from "@/lib/labels";

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

function cellBg(value: number) {
  // simple 5-step blue intensity scale, matching the heatmap pattern
  if (value === 0) return "bg-transparent";
  if (value < 0.25) return "bg-accent/10";
  if (value < 0.5) return "bg-accent/25";
  if (value < 0.75) return "bg-accent/45";
  return "bg-accent/70 text-white";
}

export default function VisibilityMatrix({
  topics,
  brandName,
  competitors,
  onTopicClick,
}: {
  topics: TopicInsight[];
  brandName: string;
  competitors: string[];
  onTopicClick: (category: string) => void;
}) {
  const [view, setView] = useState<"matrix" | "table">("matrix");
  const columns = [brandName, ...competitors];

  if (topics.length === 0) {
    return (
      <div className="rounded-lg border border-hairline p-6 text-sm text-ink2">
        No topic-level data yet.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
        <p className="text-sm text-ink2">Visibility by topic</p>
        <div className="flex gap-1 rounded-md bg-panel p-0.5">
          <button
            onClick={() => setView("matrix")}
            className={`rounded px-2.5 py-1 text-xs ${
              view === "matrix" ? "bg-paper shadow-sm" : "text-ink2"
            }`}
          >
            Matrix
          </button>
          <button
            onClick={() => setView("table")}
            className={`rounded px-2.5 py-1 text-xs ${
              view === "table" ? "bg-paper shadow-sm" : "text-ink2"
            }`}
          >
            Table
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-hairline text-left text-ink2">
              <th className="px-4 py-2 font-normal">Topic</th>
              {columns.map((col) => (
                <th key={col} className="px-4 py-2 text-right font-normal">
                  {col}
                  {col === brandName && (
                    <span className="ml-1 rounded-full bg-accent/15 px-1.5 py-0.5 text-[9px] font-medium text-accent">
                      Owned
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topics.map((topic) => (
              <tr
                key={topic.category}
                onClick={() => onTopicClick(topic.category)}
                title={`View ${categoryLabel(topic.category)} prompts`}
                className="cursor-pointer border-b border-hairline last:border-0 hover:bg-panel/60"
              >
                <td className="px-4 py-3">
                  <span>{categoryLabel(topic.category)}</span>
                  <span className="ml-2 text-xs text-ink2">{topic.prompt_count} prompts</span>
                  {topic.visibility_rank === 1 && (
                    <span className="ml-2 rounded-full bg-good/15 px-1.5 py-0.5 text-[10px] font-medium text-good">
                      Leader
                    </span>
                  )}
                </td>
                {columns.map((col) => {
                  const value =
                    col === brandName
                      ? topic.visibility_score
                      : topic.competitor_visibility[col] ?? 0;
                  return (
                    <td
                      key={col}
                      className={`px-4 py-3 text-right tabular-nums ${
                        view === "matrix" ? cellBg(value) : ""
                      }`}
                    >
                      {pct(value)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
