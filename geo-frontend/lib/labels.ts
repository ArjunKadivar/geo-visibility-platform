const CATEGORY_LABELS: Record<string, string> = {
  discovery: "Discovery",
  comparison: "Comparison",
  transactional: "Transactional",
  problem_based: "Problem-based",
  real_question: "Real search question",
  real_paa: "Real search question", // legacy tag from data generated before the rename
  real_related: "Related search",
  custom: "Custom",
  unknown: "Unknown",
};

export function categoryLabel(category: string): string {
  if (CATEGORY_LABELS[category]) return CATEGORY_LABELS[category];
  return category
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const PROVIDER_LABELS: Record<string, string> = {
  openai: "ChatGPT",
  gemini: "Gemini",
  claude: "Claude",
  perplexity: "Perplexity",
  grok: "Grok",
};

export function providerLabel(provider: string): string {
  return PROVIDER_LABELS[provider] ?? provider.charAt(0).toUpperCase() + provider.slice(1);
}
