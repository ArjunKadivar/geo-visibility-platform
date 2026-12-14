import ComingSoon from "@/components/ComingSoon";

export default function ContextManagerPage() {
  return (
    <ComingSoon
      title="Context manager"
      description="Curate the facts about your brand that every internal LLM call in this tool draws on — brand profile, aliases, competitor list, tone — so brief generation and query generation stay consistent as your brand profile evolves."
      bullets={[
        "Edit the brand profile SERPApi and the LLM classifier use, without re-scraping the site",
        "Version history so you can see how the profile changed onboarding to onboarding",
        "Shared context across pipeline.py, recommender.py, and query generation",
      ]}
    />
  );
}
