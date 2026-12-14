import ComingSoon from "@/components/ComingSoon";

export default function DocumentsPage() {
  return (
    <ComingSoon
      title="Documents"
      description="Turn a content brief from recommender.py into an actual drafted document — not just a JSON object with 'what to cover,' but a real first draft you can edit and publish."
      bullets={[
        "One click from a brief in the Briefs tab to a full drafted page",
        "Track which briefs have been turned into published content, and which haven't",
        "Re-run the pipeline after publishing to see if the gap closed",
      ]}
    />
  );
}
