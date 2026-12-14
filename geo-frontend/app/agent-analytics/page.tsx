import ComingSoon from "@/components/ComingSoon";

export default function AgentAnalyticsPage() {
  return (
    <ComingSoon
      title="Agent analytics"
      description="See how AI crawlers actually access your site — GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and others — by parsing your server logs. This is a different, zero-marginal-cost signal from the query-based pipeline: it shows what's really being indexed, not just what shows up in generated answers."
      bullets={[
        "Which AI crawlers visit your site, how often, and which pages",
        "Correlate crawl frequency with visibility score changes over time",
        "Flag pages that are never crawled but should be",
      ]}
    />
  );
}
