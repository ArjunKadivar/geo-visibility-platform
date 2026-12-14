"use client";

import { useEffect, useState, useCallback } from "react";
import RunActions from "@/components/RunActions";
import StatusPill from "@/components/StatusPill";
import FilterBar from "@/components/FilterBar";
import RankBarPanel, { type RankRow } from "@/components/RankBarPanel";
import VisibilityMatrix from "@/components/VisibilityMatrix";
import CitationCategoriesBar from "@/components/CitationCategoriesBar";
import SentimentBars from "@/components/SentimentBars";
import PromptsTable from "@/components/PromptsTable";
import PromptDrawer from "@/components/PromptDrawer";
import PageContainer from "@/components/PageContainer";
import type { BrandData, TopicInsight, PromptDetail } from "@/lib/types";

const TABS = ["Visibility", "Sentiment", "Citations", "Prompts"] as const;
type Tab = (typeof TABS)[number];

function buildTopicInsights(data: BrandData): TopicInsight[] {
  const analysis = data.competitorAnalysis;
  if (!analysis) return [];
  const brandName = data.profile.brand_name;

  return analysis.prompts_table.map((row) => {
    const topicEntry = analysis.topics[row.topic];
    const competitor_visibility: Record<string, number> = {};
    if (topicEntry) {
      for (const [entity, score] of Object.entries(topicEntry.by_entity)) {
        if (entity !== brandName) competitor_visibility[entity] = score;
      }
    }
    return {
      category: row.topic,
      prompt_count: row.prompt_count,
      visibility_score: row.visibility_score,
      visibility_rank: row.visibility_rank ?? 0,
      competitor_visibility,
      share_of_voice: row.share_of_voice,
      share_of_voice_rank: row.share_of_voice_rank ?? 0,
      avg_position: row.avg_position,
      citation_share: row.citation_share,
      citation_rank: row.citation_rank,
    };
  });
}

export default function BrandPage({ params }: { params: { slug: string } }) {
  const [selectedPrompt, setSelectedPrompt] = useState<PromptDetail | null>(null);
  const [data, setData] = useState<BrandData | null>(null);
  const [tab, setTab] = useState<Tab>("Visibility");
  const [topicToOpen, setTopicToOpen] = useState<string | null>(null);

  const openTopicPrompts = useCallback((category: string) => {
    setTopicToOpen(category);
    setTab("Prompts");
  }, []);

  const load = useCallback(() => {
    fetch(`/api/brands/${params.slug}/data`)
      .then((r) => r.json())
      .then((d) => setData(d));
  }, [params.slug]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <PageContainer>
        <p className="text-sm text-ink2">Loading…</p>
      </PageContainer>
    );
  }

  const analysis = data.competitorAnalysis;
  const brandName = data.profile.brand_name;

  const visibilityRows: RankRow[] = (analysis?.overall_ranking || []).map((r) => ({
    name: r.entity,
    value: r.score,
    isOwned: r.owned,
  }));

  const citationRows: RankRow[] = (analysis?.citation_ranking || []).map((r) => ({
    name: r.domain,
    value: r.share,
    isOwned: r.owned,
  }));

  const topics = buildTopicInsights(data);

  const scoreEntries = data.latestScore?.scores
    ? Object.fromEntries(
        Object.entries(data.latestScore.scores).map(([provider, s]) => [
          provider,
          { sentiment_score: s.sentiment_score, total_queries: s.total_queries },
        ])
      )
    : {};

  return (
    <PageContainer>
      <div className="mb-1 flex items-center gap-3">
        <h1 className="text-2xl font-medium">{brandName}</h1>
        {data.profile.industry && <StatusPill label={data.profile.industry} />}
      </div>
      <p className="mb-6 text-sm text-ink2">
        {data.profile.url} · {data.queryCount} queries in the regression suite
      </p>

      <div className="mb-6">
        <RunActions brand={params.slug} onFinished={load} />
      </div>

      <div className="mb-4 flex gap-1 border-b border-hairline">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm ${
              tab === t
                ? "border-b-2 border-signal text-paper"
                : "text-ink2 hover:text-paper"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {!analysis && (
        <p className="mb-4 text-sm text-ink2">
          No competitor analysis yet — click "Analyze competitors" above once you have
          pipeline data. Sentiment doesn't need this step and should already show below.
        </p>
      )}

      {tab === "Visibility" && (
        <div className="flex flex-col gap-6">
          <FilterBar exportData={analysis} exportFilename={`${params.slug}-visibility.json`} />
          <RankBarPanel
            title="Visibility score"
            headline={
              visibilityRows.length
                ? `${(visibilityRows.find((r) => r.isOwned)?.value ?? 0 * 100).toFixed(1)}%`
                : "—"
            }
            rows={visibilityRows}
            emptyLabel="No visibility data yet — run the pipeline, then analyze competitors."
          />
          <VisibilityMatrix
            topics={topics}
            brandName={brandName}
            competitors={data.profile.likely_competitors || []}
            onTopicClick={openTopicPrompts}
          />
        </div>
      )}

      {tab === "Sentiment" && (
        <div className="flex flex-col gap-6">
          <FilterBar exportData={data.latestScore} exportFilename={`${params.slug}-sentiment.json`} />
          <SentimentBars scores={scoreEntries} />
        </div>
      )}

      {tab === "Citations" && (
        <div className="flex flex-col gap-6">
          <FilterBar exportData={analysis} exportFilename={`${params.slug}-citations.json`} />
          <RankBarPanel
            title="Citation share"
            headline={citationRows.length ? `${(citationRows[0].value * 100).toFixed(1)}%` : "—"}
            rows={citationRows}
            emptyLabel="No citation data yet — run the pipeline, then analyze competitors."
          />
          {analysis && <CitationCategoriesBar categories={analysis.citation_categories} />}

          {data.recommendations && Object.keys(data.recommendations.citation_gaps).length > 0 && (
            <div className="rounded-lg border border-hairline p-5">
              <p className="mb-4 text-sm text-ink2">
                Domains winning citations you aren't — from the last "Find gaps" run
              </p>
              <div className="flex flex-col gap-2">
                {Object.entries(data.recommendations.citation_gaps)
                  .sort((a, b) => b[1].count - a[1].count)
                  .slice(0, 8)
                  .map(([domain, stats]) => (
                    <div key={domain} className="flex items-center justify-between text-sm">
                      <span>{domain}</span>
                      <span className="text-alert">{stats.count}×</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "Prompts" && (
        <div className="flex flex-col gap-6">
          <FilterBar exportData={topics} exportFilename={`${params.slug}-prompts.json`} />
          <PromptsTable
            topics={topics}
            prompts={analysis?.prompts ?? []}
            onSelectPrompt={setSelectedPrompt}
            initialOpenCategory={topicToOpen}
          />
        </div>
      )}
      {selectedPrompt && (
        <PromptDrawer prompt={selectedPrompt} onClose={() => setSelectedPrompt(null)} />
      )}
    </PageContainer>
  );
}
