"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { BrandSummary } from "@/lib/types";
import PageContainer from "@/components/PageContainer";

export default function OverviewPage() {
  const [brands, setBrands] = useState<BrandSummary[] | null>(null);

  useEffect(() => {
    fetch("/api/brands")
      .then((r) => r.json())
      .then((data) => setBrands(data.brands));
  }, []);

  return (
    <PageContainer>
      <h1 className="mb-1 text-2xl font-medium">Overview</h1>
      <p className="mb-8 text-sm text-ink2">
        Every brand you're tracking across AI answer engines.
      </p>

      {brands === null && <p className="text-sm text-ink2">Loading…</p>}

      {brands !== null && brands.length === 0 && (
        <div className="rounded-lg border border-hairline bg-panel p-6">
          <p className="mb-2 text-sm">No brands onboarded yet.</p>
          <p className="mb-4 text-sm text-ink2">
            Onboard a brand to start tracking how AI models talk about it.
          </p>
          <Link
            href="/onboard"
            className="inline-block rounded-md bg-signal px-3 py-1.5 text-sm font-medium text-ink"
          >
            Onboard a brand
          </Link>
        </div>
      )}

      {brands !== null && brands.length > 0 && (
        <div className="flex flex-col gap-2">
          {brands.map((b) => (
            <Link
              key={b.slug}
              href={`/brands/${b.slug}`}
              className="flex items-center justify-between rounded-lg border border-hairline bg-panel p-4 transition-colors hover:border-signal/40"
            >
              <div>
                <p className="text-sm font-medium">{b.name}</p>
                <p className="text-xs text-ink2">{b.url}</p>
              </div>
              {b.industry && <span className="text-xs text-ink2">{b.industry}</span>}
            </Link>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
