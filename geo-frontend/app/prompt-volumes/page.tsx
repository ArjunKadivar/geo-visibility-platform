import ComingSoon from "@/components/ComingSoon";

export default function PromptVolumesPage() {
  return (
    <ComingSoon
      title="Prompt volumes"
      description="See how many real people are actually asking the questions in your query suite — grounded in live search demand via SERPApi, not just the synthetic queries your suite starts with."
      bullets={[
        "Real search volume behind every query in your regression suite",
        "Flag which queries are high-demand vs. long-tail before you spend pipeline budget on them",
        "Track demand trends over time, not just visibility",
      ]}
    />
  );
}
