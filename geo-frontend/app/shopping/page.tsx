import ComingSoon from "@/components/ComingSoon";

export default function ShoppingPage() {
  return (
    <ComingSoon
      title="Shopping visibility"
      description="Track how your products show up in AI shopping answers and comparison responses — a different surface than general brand mentions, with its own citation and ranking dynamics."
      bullets={[
        "Product-level visibility, not just brand-level",
        "Price and spec accuracy checks against what AI models are actually saying",
        "Competitor product placement in the same shopping queries",
      ]}
    />
  );
}
