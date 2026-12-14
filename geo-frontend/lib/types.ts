// ---- Raw shapes, matching the Python backend's JSON exactly ----

export type BrandProfile = {
  brand_name: string;
  url: string;
  industry?: string;
  aliases?: string[];
  likely_competitors?: string[];
  seed_keywords?: string[];
};

export type ProviderScore = {
  total_queries: number;
  visibility_score: number;
  avg_position: number | null;
  citation_rate: number;
  grounded_rate: number;
  citation_share_of_grounded: number | null;
  share_of_voice: number;
  sentiment_score: number;
};

export type ScoreSnapshot = {
  computed_at: string;
  since: string | null;
  scores: Record<string, ProviderScore>;
  errors?: Record<string, number> | null;
};

export type GapQuery = {
  query: string;
  provider: string;
  competitors_mentioned: string[];
};

export type WeakMention = {
  query: string;
  provider: string;
  position: number | null;
  sentiment: string;
};

export type CitationGapEntry = {
  count: number;
  sample_queries: string[];
};

export type Brief = {
  title: string;
  content_type: string;
  what_to_cover: string[];
  rationale: string;
  addresses_category: string;
  addresses_query_count: number;
};

export type Recommendations = {
  generated_at: string;
  since: string | null;
  gaps_by_category: Record<string, GapQuery[]>;
  weak_mentions: WeakMention[];
  citation_gaps: Record<string, CitationGapEntry>;
  briefs: Brief[];
};

// matches competitor_scorer.py's competitor_analysis.json exactly
export type OverallRankingRow = {
  entity: string;
  score: number;
  rank: number;
  owned: boolean;
};

export type TopicEntry = {
  leader: string | null;
  by_entity: Record<string, number>;
  prompt_count: number;
};

export type CitationRankingRow = {
  domain: string;
  count: number;
  share: number;
  rank: number;
  category: string;
  owned: boolean;
};

export type PromptsTableRow = {
  topic: string;
  prompt_count: number;
  visibility_score: number;
  visibility_rank: number | null;
  share_of_voice: number;
  share_of_voice_rank: number | null;
  avg_position: number | null;
  citation_share: number;
  citation_rank: number | null;
};

export type CompetitorAnalysis = {
  generated_at: string;
  since: string | null;
  total_records: number;
  entities: string[];
  overall_ranking: OverallRankingRow[];
  topics: Record<string, TopicEntry>;
  citation_ranking: CitationRankingRow[];
  citation_categories: Record<string, number>;
  prompts_table: PromptsTableRow[];
  prompts?: PromptDetail[];
};

export type BrandSummary = {
  slug: string;
  name: string;
  url: string;
  industry?: string;
};

export type BrandData = {
  profile: BrandProfile;
  queryCount: number;
  latestScore: ScoreSnapshot | null;
  recommendations: Recommendations | null;
  competitorAnalysis: CompetitorAnalysis | null;
};

// ---- Adapter shapes the display components actually consume ----
// (kept separate from the raw backend shapes above so the components
// don't need to know competitor_scorer.py's exact JSON layout)

export type TopicInsight = {
  category: string;
  prompt_count: number;
  visibility_score: number;
  visibility_rank: number;
  competitor_visibility: Record<string, number>;
  share_of_voice: number;
  share_of_voice_rank: number;
  avg_position: number | null;
  citation_share: number;
  citation_rank: number | null;
};

export type PromptExecution = {
  date: string | null;
  provider: string;
  mentioned: boolean;
  position: number | null;
  sentiment: string | null;
  mentions: string[];
  response: string | null;
  citation_count: number;
};

export type PromptDetail = {
  prompt: string;
  category: string;
  execution_count: number;
  visibility_score: number;
  visibility_rank: number | null;
  share_of_voice: number;
  share_of_voice_rank: number | null;
  avg_position: number | null;
  citation_share: number;
  citation_rank: number | null;
  ranking: { entity: string; score: number; rank: number; owned: boolean }[];
  citations: { domain: string; count: number; share: number; owned: boolean }[];
  executions: PromptExecution[];
};
