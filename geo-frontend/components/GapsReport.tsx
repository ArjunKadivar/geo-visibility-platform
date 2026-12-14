"use client";

import { useState } from "react";
import type { Recommendations, GapQuery } from "@/lib/types";
import { categoryLabel, providerLabel } from "@/lib/labels";

const SHOW_DEFAULT = 5;

function mergeGaps(items: GapQuery[]) {
  const map = new Map<string, { query: string; providers: Set<string>; rivals: Set<string> }>();
  for (const g of items) {
    const entry = map.get(g.query) ?? { query: g.query, providers: new Set(), rivals: new Set() };
    entry.providers.add(g.provider);
    g.competitors_mentioned.forEach((c) => entry.rivals.add(c));
    map.set(g.query, entry);
  }
  return Array.from(map.values());
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-sm font-medium">{title}</h2>
      {hint && <p className="mb-3 mt-0.5 text-sm text-ink2">{hint}</p>}
      {!hint && <div className="mb-3" />}
      {children}
    </section>
  );
}

function GapGroup({ category, items }: { category: string; items: GapQuery[] }) {
  const [all, setAll] = useState(false);
  const merged = mergeGaps(items);
  const providers = Array.from(new Set(items.map((i) => providerLabel(i.provider))));
  const shown = all ? merged : merged.slice(0, SHOW_DEFAULT);

  return (
    <div className="rounded-lg border border-hairline">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
        <p className="text-sm font-medium">
          {categoryLabel(category)}
          <span className="ml-2 text-xs font-normal text-ink2">
            {merged.length} {merged.length === 1 ? "question" : "questions"}
          </span>
        </p>
        <p className="text-xs text-ink2">{providers.join(", ")}</p>
      </div>
      <ul>
        {shown.map((m) => (
          <li
            key={m.query}
            className="flex items-start justify-between gap-6 border-b border-hairline px-4 py-3 text-sm last:border-0"
          >
            <span>{m.query}</span>
            {m.rivals.size > 0 && (
              <span className="shrink-0 text-right text-xs text-ink2">
                Mentioned instead: {Array.from(m.rivals).join(", ")}
              </span>
            )}
          </li>
        ))}
      </ul>
      {merged.length > SHOW_DEFAULT && (
        <button
          onClick={() => setAll((v) => !v)}
          className="w-full border-t border-hairline px-4 py-2.5 text-left text-xs text-ink2 hover:text-paper"
        >
          {all ? "Show fewer" : `Show ${merged.length - SHOW_DEFAULT} more`}
        </button>
      )}
    </div>
  );
}

export default function GapsReport({ data }: { data: Recommendations | null }) {
  const [allDomains, setAllDomains] = useState(false);

  if (!data) {
    return (
      <div className="rounded-lg border border-hairline p-8 text-center text-sm text-ink2">
        No gap analysis yet. Run the pipeline, then click "Find gaps".
      </div>
    );
  }

  const groups = Object.entries(data.gaps_by_category).sort((a, b) => b[1].length - a[1].length);
  const totalGaps = new Set(
    Object.values(data.gaps_by_category).flat().map((g) => g.query)
  ).size;
  const domains = Object.entries(data.citation_gaps).sort((a, b) => b[1].count - a[1].count);
  const shownDomains = allDomains ? domains : domains.slice(0, 8);

  return (
    <div>
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Questions where you're missing", value: totalGaps },
          { label: "Weak mentions", value: data.weak_mentions.length },
          { label: "Websites cited instead of yours", value: domains.length },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-hairline p-4">
            <p className="text-2xl font-semibold tabular-nums">{s.value}</p>
            <p className="mt-1 text-sm text-ink2">{s.label}</p>
          </div>
        ))}
      </div>

      <Section
        title="Where you're not mentioned"
        hint="Questions where AI answers never named your brand."
      >
        {groups.length === 0 ? (
          <p className="text-sm text-ink2">You were mentioned on every question.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map(([category, items]) => (
              <GapGroup key={category} category={category} items={items} />
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Websites cited instead of yours"
        hint="Pages the AI used as sources when your site wasn't one of them."
      >
        {domains.length === 0 ? (
          <p className="text-sm text-ink2">No citation gaps found.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-hairline">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-ink2">
                  <th className="px-4 py-2 font-normal">Website</th>
                  <th className="px-4 py-2 text-right font-normal">Times cited</th>
                  <th className="px-4 py-2 font-normal">Example question</th>
                </tr>
              </thead>
              <tbody>
                {shownDomains.map(([domain, stats]) => (
                  <tr key={domain} className="border-b border-hairline last:border-0">
                    <td className="px-4 py-3">{domain}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{stats.count}</td>
                    <td className="px-4 py-3 text-ink2">{stats.sample_queries[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {domains.length > 8 && (
              <button
                onClick={() => setAllDomains((v) => !v)}
                className="w-full border-t border-hairline px-4 py-2.5 text-left text-xs text-ink2 hover:text-paper"
              >
                {allDomains ? "Show fewer" : `Show ${domains.length - 8} more`}
              </button>
            )}
          </div>
        )}
      </Section>

      {data.weak_mentions.length > 0 && (
        <Section
          title="Weak mentions"
          hint="Your brand was named, but late in the answer or in a negative way."
        >
          <div className="overflow-hidden rounded-lg border border-hairline">
            <table className="w-full text-sm">
              <tbody>
                {data.weak_mentions.slice(0, 10).map((w, i) => (
                  <tr key={i} className="border-b border-hairline last:border-0">
                    <td className="px-4 py-3">{w.query}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-ink2">
                      {w.position ? `Position ${w.position}` : "No position"}
                      {w.sentiment === "negative" && <span className="ml-2 text-alert">Negative</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-ink2">
                      {providerLabel(w.provider)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {data.briefs.length > 0 && (
        <Section title="Content ideas" hint="Suggested pages to close the biggest gaps.">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {data.briefs.map((b, i) => (
              <div key={i} className="rounded-lg border border-hairline p-4">
                <p className="text-sm font-medium">{b.title}</p>
                <p className="mb-3 text-xs text-ink2">
                  {b.content_type} · covers {b.addresses_query_count} questions in{" "}
                  {categoryLabel(b.addresses_category)}
                </p>
                <ul className="mb-3 flex flex-col gap-1 text-sm text-ink2">
                  {b.what_to_cover.map((point, j) => (
                    <li key={j}>• {point}</li>
                  ))}
                </ul>
                <p className="text-xs text-ink2">{b.rationale}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
