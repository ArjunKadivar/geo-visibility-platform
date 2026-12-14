import PageContainer from "./PageContainer";

export default function ComingSoon({
  title,
  description,
  bullets,
}: {
  title: string;
  description: string;
  bullets: string[];
}) {
  return (
    <PageContainer>
      <span className="mb-3 inline-block rounded-full bg-signal/15 px-2.5 py-1 text-xs text-signal">
        Coming soon
      </span>
      <h1 className="mb-3 text-2xl font-medium">{title}</h1>
      <p className="mb-6 text-sm leading-relaxed text-ink2">{description}</p>
      <ul className="flex flex-col gap-2">
        {bullets.map((b, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-ink2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink2" />
            {b}
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
