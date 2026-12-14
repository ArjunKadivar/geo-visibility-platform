import ComingSoon from "@/components/ComingSoon";

export default function SheetsPage() {
  return (
    <ComingSoon
      title="Sheets"
      description="A live, exportable view of your run data — the same records in runs/*.jsonl and scores.jsonl, as a spreadsheet you can filter, pivot, and hand to someone who'd rather work in Excel or Google Sheets than a dashboard."
      bullets={[
        "Export any brand's query-level results to CSV or Google Sheets",
        "Pivot by provider, category, or query source (synthetic/real/custom)",
        "Two-way sync: edits to custom query lists here feed back into add_queries.py",
      ]}
    />
  );
}
