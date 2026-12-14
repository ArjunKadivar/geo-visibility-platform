"use client";

import { useState } from "react";
import type { RankRow } from "./RankBarPanel";

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

export default function RankDrawer({
  title,
  rows,
  onClose,
}: {
  title: string;
  rows: RankRow[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = rows.filter((r) =>
    r.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div
        className="flex h-full w-full flex-col bg-ink p-5 sm:w-1/2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-medium">{title}</p>
          <button
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-ink2 hover:text-paper"
          >
            Close
          </button>
        </div>

        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          className="mb-4 w-full rounded-md border border-hairline bg-panel px-3 py-2 text-sm outline-none focus:border-signal"
        />

        <div className="flex-1 overflow-y-auto">
          <ol className="flex flex-col gap-3">
            {filtered.map((row, i) => (
              <li key={row.name} className="flex items-center gap-3">
                <span className="w-6 text-xs text-ink2">{i + 1}.</span>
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
            {filtered.length === 0 && (
              <p className="text-sm text-ink2">No matches.</p>
            )}
          </ol>
        </div>
      </div>
    </div>
  );
}
