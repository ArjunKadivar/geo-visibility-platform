"use client";

import { useState } from "react";
import RankDrawer from "./RankDrawer";

export type RankRow = {
  name: string;
  value: number; // 0-1 fraction
  isOwned?: boolean;
};

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

const VISIBLE_RANK_ROWS = 5;

export default function RankBarPanel({
  title,
  headline,
  rows,
  emptyLabel,
}: {
  title: string;
  headline: string;
  rows: RankRow[];
  emptyLabel: string;
}) {
  const [expanded, setExpanded] = useState(false);

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-hairline p-6 text-sm text-ink2">
        {emptyLabel}
      </div>
    );
  }

  const max = Math.max(...rows.map((r) => r.value), 0.0001);
  const chartRows = rows.slice(0, 6);
  const listRows = rows.slice(0, VISIBLE_RANK_ROWS);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="rounded-lg border border-hairline p-5">
        <p className="mb-1 text-sm text-ink2">{title}</p>
        <p className="mb-6 text-3xl font-semibold tabular-nums">{headline}</p>

        <div className="flex h-40 items-end gap-4">
          {chartRows.map((row) => (
            <div key={row.name} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs tabular-nums text-ink2">{pct(row.value)}</span>
              <div
                className={`w-full rounded-t-sm ${
                  row.isOwned ? "bg-signal" : "bg-hairline"
                }`}
                style={{ height: `${Math.max((row.value / max) * 100, 4)}%` }}
              />
              <span className="line-clamp-1 text-center text-xs text-ink2" title={row.name}>
                {row.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-hairline p-5">
        <p className="mb-4 text-sm text-ink2">{title} rank</p>
        <ol className="flex flex-col gap-3">
          {listRows.map((row, i) => (
            <li key={row.name} className="flex items-center gap-3">
              <span className="w-4 text-xs text-ink2">{i + 1}.</span>
              <span className="flex-1 truncate text-sm">
                {row.name}
                {row.isOwned && (
                  <span className="ml-2 rounded-full bg-signal/15 px-1.5 py-0.5 text-[10px] font-medium text-signal">
                    Owned
                  </span>
                )}
              </span>
              <span className="text-sm tabular-nums">{pct(row.value)}</span>
            </li>
          ))}
        </ol>

        {rows.length > VISIBLE_RANK_ROWS && (
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setExpanded(true)}
              className="rounded-md border border-hairline px-3 py-1.5 text-sm font-medium tracking-tight hover:bg-panel"
            >
              Expand
            </button>
          </div>
        )}
      </div>

      {expanded && (
        <RankDrawer title={`${title} rank`} rows={rows} onClose={() => setExpanded(false)} />
      )}
    </div>
  );
}
