"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import PageContainer from "@/components/PageContainer";

export default function OnboardPage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [aiCount, setAiCount] = useState(26);
  const [maxTotal, setMaxTotal] = useState(40);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRunning(true);
    setOutput(null);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "onboard", url, aiCount, maxTotal }),
      });
      const data = await res.json();
      setOk(data.ok);
      setOutput(data.ok ? data.stdout : data.error || data.stderr);
      if (data.ok) {
        setTimeout(() => router.push("/"), 1500);
      }
    } catch (err) {
      setOk(false);
      setOutput(String(err));
    } finally {
      setRunning(false);
    }
  }

  return (
    <PageContainer>
      <h1 className="mb-1 text-2xl font-medium">Onboard a brand</h1>
      <p className="mb-8 text-sm text-ink2">
        Give it a URL. It scrapes the site, builds a brand profile, and generates the
        query set it'll use to test visibility.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label className="mb-1.5 block text-sm">Website URL</label>
          <input
            required
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full rounded-md border border-hairline bg-ink px-3 py-2 text-sm outline-none focus:border-signal"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm">Synthetic queries</label>
            <input
              type="number"
              value={aiCount}
              onChange={(e) => setAiCount(Number(e.target.value))}
              className="w-full rounded-md border border-hairline bg-ink px-3 py-2 font-mono text-sm outline-none focus:border-signal"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm">Max total queries</label>
            <input
              type="number"
              value={maxTotal}
              onChange={(e) => setMaxTotal(Number(e.target.value))}
              className="w-full rounded-md border border-hairline bg-ink px-3 py-2 font-mono text-sm outline-none focus:border-signal"
            />
          </div>
        </div>

        <Button type="submit" variant="primary" disabled={running} className="self-start">
          {running ? "Onboarding…" : "Onboard brand"}
        </Button>
      </form>

      {output && (
        <pre
          className={`mt-5 max-h-72 overflow-auto rounded-md border border-hairline bg-panel p-3 text-xs ${
            ok ? "text-ink2" : "text-alert"
          }`}
        >
          {output}
        </pre>
      )}
    </PageContainer>
  );
}
