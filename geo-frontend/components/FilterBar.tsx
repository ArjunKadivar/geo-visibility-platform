"use client";

import { Bookmark, SlidersHorizontal, Download, Settings } from "lucide-react";

function download(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function FilterBar({
  exportData,
  exportFilename,
}: {
  exportData: unknown;
  exportFilename: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <button
          title="Save view — coming soon"
          disabled
          className="flex cursor-not-allowed items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5 text-xs text-ink2/60"
        >
          <Bookmark size={13} /> Save view
        </button>
        <button
          title="Topic filtering — coming soon"
          disabled
          className="flex cursor-not-allowed items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5 text-xs text-ink2/60"
        >
          <SlidersHorizontal size={13} /> Topics
        </button>
        <button
          title="Platform filtering — coming soon"
          disabled
          className="flex cursor-not-allowed items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5 text-xs text-ink2/60"
        >
          Platforms
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => download(exportFilename, exportData)}
          className="flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5 text-xs hover:bg-panel"
        >
          <Download size={13} /> Export
        </button>
        <button
          title="View settings — coming soon"
          disabled
          className="cursor-not-allowed rounded-md border border-hairline p-1.5 text-ink2/60"
        >
          <Settings size={14} />
        </button>
      </div>
    </div>
  );
}
