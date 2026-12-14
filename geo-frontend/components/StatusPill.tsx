export default function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "signal" | "alert" | "neutral";
}) {
  const toneClasses = {
    signal: "bg-signal/15 text-signal",
    alert: "bg-alert/15 text-alert",
    neutral: "bg-ink2/15 text-ink2",
  }[tone];

  return (
    <span className={`rounded-full px-2 py-0.5 text-xs ${toneClasses}`}>
      {label}
    </span>
  );
}
