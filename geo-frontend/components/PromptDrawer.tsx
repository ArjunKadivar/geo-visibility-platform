"use client";

import { useState } from "react";
import type { PromptDetail } from "@/lib/types";
import { categoryLabel } from "@/lib/labels";

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

function fmtDate(d: string | null) {
  if (!d) return "—";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function PromptDrawer({
  prompt,
  onClose,
}: {
  prompt: PromptDetail;
  onClose: () => void;
}) {
  const [top, setTop] = useState<"visibility" | "citation">("visibility");
  const [bottom, setBottom] = useState<"executions" | "citations">("executions");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  const isVis = top === "visibility";
  const rows = isVis
    ? prompt.ranking.map((r) => ({ name: r.entity, value: r.score, owned: r.owned }))
    : prompt.citations.map((c) => ({ name: c.domain, value: c.share, owned: c.owned }));
  const headline = isVis ? pct(prompt.visibility_score) : pct(prompt.citation_share);
  const headlineRank = isVis ? prompt.visibility_rank : prompt.citation_rank;
  const max = Math.max(...rows.map((r) => r.value), 0.0001);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div
        className="flex h-full w-full flex-col overflow-y-auto bg-ink p-6 lg:w-[80%]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <p className="text-sm font-medium">Prompt analysis</p>
          <button onClick={onClose} className="rounded-md px-2 py-1 text-sm text-ink2 hover:text-paper">
            Close
          </button>
        </div>

        <p className="text-sm text-ink2">Prompt · {categoryLabel(prompt.category)}</p>
        <h2 className="mb-6 text-xl font-medium">{prompt.prompt}</h2>

        <div className="mb-4 flex gap-1">
          {(["visibility", "citation"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTop(t)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                top === t ? "bg-panel font-medium" : "text-ink2"
              }`}
            >
              {t === "visibility" ? "Visibility score" : "Citation share"}
            </button>
          ))}
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-hairline p-5">
            <p className="mb-1 text-sm text-ink2">{isVis ? "Visibility score" : "Citation share"}</p>
            <p className="mb-6 text-3xl font-semibold tabular-nums">{headline}</p>
            {rows.length === 0 ? (
              <p className="text-sm text-ink2">No data for this prompt yet.</p>
            ) : (
              <div className="flex h-44 items-end gap-3">
                {rows.slice(0, 6).map((r) => (
                  <div key={r.name} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-xs tabular-nums text-ink2">{pct(r.value)}</span>
                    <div
                      className={`w-full rounded-t-sm ${r.owned ? "bg-signal" : "bg-hairline"}`}
                      style={{ height: `${Math.max((r.value / max) * 100, 4)}%` }}
                    />
                    <span className="line-clamp-1 text-center text-xs text-ink2" title={r.name}>
                      {r.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-hairline p-5">
            <p className="mb-1 text-sm text-ink2">
              {isVis ? "Visibility score rank" : "Citation share rank"}
            </p>
            <p className="mb-4 text-xl font-semibold">{headlineRank ? `#${headlineRank}` : "—"}</p>
            <ol className="flex max-h-56 flex-col gap-3 overflow-y-auto">
              {rows.map((r, i) => (
                <li key={r.name} className="flex items-center gap-3">
                  <span className="w-5 text-xs text-ink2">{i + 1}.</span>
                  <span className="flex-1 truncate text-sm">
                    {r.name}
                    {r.owned && (
                      <span className="ml-2 rounded-full bg-signal/15 px-1.5 py-0.5 text-[10px] font-medium text-signal">
                        Owned
                      </span>
                    )}
                  </span>
                  <span className="text-sm tabular-nums">{pct(r.value)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between">
          <div className="flex gap-1">
            {(["executions", "citations"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setBottom(t)}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  bottom === t ? "bg-panel font-medium" : "text-ink2"
                }`}
              >
                {t === "executions" ? "Executions" : "Citations"}
              </button>
            ))}
          </div>
          <p className="text-sm text-ink2">{prompt.execution_count} executions</p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-hairline">
          {bottom === "executions" ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-ink2">
                  <th className="px-4 py-2 font-normal">Date</th>
                  <th className="px-4 py-2 font-normal">Mentioned in response</th>
                  <th className="px-4 py-2 font-normal">Position</th>
                  <th className="px-4 py-2 font-normal">All mentions</th>
                  <th className="px-4 py-2 font-normal">Response</th>
                  <th className="px-4 py-2 font-normal">Platform</th>
                </tr>
              </thead>
              <tbody>
                {prompt.executions.map((e, i) => (
                  <tr
                    key={i}
                    onClick={() => setExpandedRow(expandedRow === i ? null : i)}
                    className="cursor-pointer border-b border-hairline align-top last:border-0 hover:bg-panel/60"
                  >
                    <td className="whitespace-nowrap px-4 py-3">{fmtDate(e.date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={e.mentioned ? "text-signal" : "text-alert"}>
                        {e.mentioned ? "Mentioned" : "Not mentioned"}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{e.position ? `#${e.position}` : "—"}</td>
                    <td className="px-4 py-3 text-ink2">
                      {e.mentions.length ? e.mentions.join(", ") : "—"}
                    </td>
                    <td className="max-w-lg px-4 py-3 text-ink2">
                      {e.response ? (
                        <p className={expandedRow === i ? "whitespace-pre-wrap" : "line-clamp-2"}>
                          {e.response}
                        </p>
                      ) : (
                        <span className="text-ink2/60">Not stored — re-run the pipeline</span>
                      )}
                    </td>
                    <td className="px-4 py-3 capitalize">{e.provider}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-ink2">
                  <th className="px-4 py-2 font-normal">Website</th>
                  <th className="px-4 py-2 text-right font-normal">Citations</th>
                  <th className="px-4 py-2 text-right font-normal">Citation share</th>
                </tr>
              </thead>
              <tbody>
                {prompt.citations.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-ink2">
                      No citations for this prompt.
                    </td>
                  </tr>
                )}
                {prompt.citations.map((c) => (
                  <tr key={c.domain} className="border-b border-hairline last:border-0">
                    <td className="px-4 py-3">
                      {c.domain}
                      {c.owned && (
                        <span className="ml-2 rounded-full bg-signal/15 px-1.5 py-0.5 text-[10px] font-medium text-signal">
                          Owned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.count}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{pct(c.share)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
