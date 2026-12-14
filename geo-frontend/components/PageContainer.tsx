export default function PageContainer({
  children,
  maxWidth,
}: {
  children: React.ReactNode;
  /** Tailwind max-w-* class, e.g. "max-w-2xl". Omit for full-width pages. */
  maxWidth?: string;
}) {
  return (
    <div className={`p-6 ${maxWidth ? `mx-auto ${maxWidth}` : ""}`}>{children}</div>
  );
}
