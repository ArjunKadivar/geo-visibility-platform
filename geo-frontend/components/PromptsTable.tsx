"use client";

import { useEffect, useState } from "react";
import type { TopicInsight, PromptDetail } from "@/lib/types";
import { categoryLabel } from "@/lib/labels";

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

function rank(n: number | null) {
  return n ? `#${n}` : "—";
}

const COLS = [
  "Visibility score",
  "Visibility rank",
  "Share of voice",
  "Share of voice rank",
  "Avg. position",
  "Citation share",
  "Citation rank",
];

type Metrics = {
  visibility_score: number;
  visibility_rank: number | null;
  share_of_voice: number;
  share_of_voice_rank: number | null;
  avg_position: number | null;
  citation_share: number;
  citation_rank: number | null;
};

function MetricCells({ m }: { m: Metrics }) {
  return (
    <>
      <td className="px-4 py-3 text-right tabular-nums">{pct(m.visibility_score)}</td>
      <td className="px-4 py-3 text-right tabular-nums text-ink2">{rank(m.visibility_rank)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{pct(m.share_of_voice)}</td>
      <td className="px-4 py-3 text-right tabular-nums text-ink2">{rank(m.share_of_voice_rank)}</td>
      <td className="px-4 py-3 text-right tabular-nums">
        {m.avg_position !== null ? m.avg_position.toFixed(1) : "—"}
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{pct(m.citation_share)}</td>
      <td className="px-4 py-3 text-right tabular-nums text-ink2">{rank(m.citation_rank)}</td>
    </>
  );
}

export default function PromptsTable({
  topics,
  prompts,
  onSelectPrompt,
  initialOpenCategory,
}: {
  topics: TopicInsight[];
  prompts: PromptDetail[];
  onSelectPrompt: (p: PromptDetail) => void;
  initialOpenCategory?: string | null;
}) {
  const [view, setView] = useState<"tracked" | "fanouts">("tracked");
  const [open, setOpen] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!initialOpenCategory) return;
    setView("tracked");
    setOpen((prev) => new Set(prev).add(initialOpenCategory));
  }, [initialOpenCategory]);
  const sorted = [...topics].sort((a, b) => b.visibility_score - a.visibility_score);

  function toggle(category: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }

  return (
    <div className="rounded-lg border border-hairline">
      <div className="flex items-center gap-1 border-b border-hairline px-4 py-2.5">
        <button
          onClick={() => setView("tracked")}
          className={`rounded-md px-3 py-1.5 text-sm ${
            view === "tracked" ? "bg-panel font-medium" : "text-ink2"
          }`}
        >
          Tracked prompts
        </button>
        <button
          title="Coming soon"
          disabled
          className="cursor-not-allowed rounded-md px-3 py-1.5 text-sm text-ink2/50"
        >
          Query fanouts
        </button>
      </div>

      {view === "tracked" ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-ink2">
                <th className="px-4 py-2 font-normal">Prompts by topic</th>
                {COLS.map((c) => (
                  <th key={c} className="px-4 py-2 text-right font-normal">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((t) => {
                const isOpen = open.has(t.category);
                const topicPrompts = prompts.filter((p) => p.category === t.category);
                return (
                  <TopicRows
                    key={t.category}
                    topic={t}
                    isOpen={isOpen}
                    prompts={topicPrompts}
                    onToggle={() => toggle(t.category)}
                    onSelectPrompt={onSelectPrompt}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-4 py-8 text-center text-sm text-ink2">
          Query fanouts aren't built yet.
        </p>
      )}
    </div>
  );
}

function TopicRows({
  topic,
  isOpen,
  prompts,
  onToggle,
  onSelectPrompt,
}: {
  topic: TopicInsight;
  isOpen: boolean;
  prompts: PromptDetail[];
  onToggle: () => void;
  onSelectPrompt: (p: PromptDetail) => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer border-b border-hairline hover:bg-panel/60"
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-block text-xs text-ink2 transition-transform ${
                isOpen ? "rotate-90" : ""
              }`}
            >
              ▶
            </span>
            <div>
              <p>{categoryLabel(topic.category)}</p>
              <p className="text-xs text-ink2">{topic.prompt_count} prompts</p>
            </div>
          </div>
        </td>
        <MetricCells
          m={{
            visibility_score: topic.visibility_score,
            visibility_rank: topic.visibility_rank,
            share_of_voice: topic.share_of_voice,
            share_of_voice_rank: topic.share_of_voice_rank,
            avg_position: topic.avg_position,
            citation_share: topic.citation_share,
            citation_rank: topic.citation_rank,
          }}
        />
      </tr>

      {isOpen && prompts.length === 0 && (
        <tr className="border-b border-hairline">
          <td colSpan={8} className="px-4 py-4 pl-12 text-sm text-ink2">
            Prompt-level data isn't available yet — run "Analyze competitors" again.
          </td>
        </tr>
      )}

      {isOpen &&
        prompts.map((p) => (
          <tr
            key={p.prompt}
            onClick={() => onSelectPrompt(p)}
            className="cursor-pointer border-b border-hairline bg-panel/40 hover:bg-panel"
          >
            <td className="max-w-md px-4 py-3 pl-12">
              <p className="truncate" title={p.prompt}>
                {p.prompt}
              </p>
            </td>
            <MetricCells m={p} />
          </tr>
        ))}
    </>
  );
}
