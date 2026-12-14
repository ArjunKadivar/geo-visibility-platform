"use client";

const CATEGORY_COLORS: Record<string, string> = {
  Owned: "bg-accent",
  "Earned Media": "bg-blue-300",
  Social: "bg-purple-400",
  Institution: "bg-teal-400",
  Other: "bg-gray-300",
};

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

export default function CitationCategoriesBar({
  categories,
}: {
  categories: Record<string, number>;
}) {
  const entries = Object.entries(categories).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    return (
      <div className="rounded-lg border border-hairline p-6 text-sm text-ink2">
        No citations found yet to categorize.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline p-5">
      <p className="mb-4 text-sm text-ink2">Citation share by category</p>

      <div className="mb-3 flex h-8 w-full overflow-hidden rounded-md">
        {entries.map(([category, value]) => (
          <div
            key={category}
            className={`flex items-center justify-center text-xs font-medium text-ink ${CATEGORY_COLORS[category] || "bg-gray-200"}`}
            style={{ width: `${value * 100}%` }}
            title={`${category}: ${pct(value)}`}
          >
            {value > 0.06 && pct(value)}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        {entries.map(([category, value]) => (
          <div key={category} className="flex items-center gap-1.5 text-xs text-ink2">
            <span
              className={`h-2 w-2 rounded-full ${CATEGORY_COLORS[category] || "bg-gray-200"}`}
            />
            {category}
          </div>
        ))}
      </div>
    </div>
  );
}
