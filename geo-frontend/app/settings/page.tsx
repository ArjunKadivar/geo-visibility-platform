import ComingSoon from "@/components/ComingSoon";

export default function SettingsPage() {
  return (
    <ComingSoon
      title="Settings"
      description="Manage the API keys, rate limits, and defaults this tool runs on — right now these live in .env and rate_limiter.py's GEMINI_RPM constant, which works but means editing files instead of a form."
      bullets={[
        "Manage provider API keys without editing .env directly",
        "Adjust per-provider rate limits (like GEMINI_RPM) from the UI",
        "Set default ai-count / max-total for new brand onboarding",
      ]}
    />
  );
}
