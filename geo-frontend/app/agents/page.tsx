import ComingSoon from "@/components/ComingSoon";

export default function AgentsPage() {
  return (
    <ComingSoon
      title="Agents"
      description="Automated workflows that act on your visibility gaps directly — turning a content brief into a drafted page, or a citation gap into a suggested outreach, without you manually running each script."
      bullets={[
        "Auto-draft a page from a content brief once recommender.py generates it",
        "Scheduled runs: pipeline → scorer → recommender on a cadence you set",
        "Alerts when a competitor starts winning citations you used to hold",
      ]}
    />
  );
}
