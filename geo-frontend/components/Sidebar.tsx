"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string };
type NavGroup = { heading: string; items: NavItem[] };

const GROUPS: NavGroup[] = [
  {
    heading: "",
    items: [
      { href: "/", label: "Overview" },
      { href: "/onboard", label: "Onboard a brand" },
    ],
  },
  {
    heading: "Monitor",
    items: [
      { href: "/prompt-volumes", label: "Prompt volumes" },
      { href: "/shopping", label: "Shopping" },
      { href: "/agent-analytics", label: "Agent analytics" },
    ],
  },
  {
    heading: "Optimize",
    items: [
      { href: "/agents", label: "Agents" },
      { href: "/context-manager", label: "Context manager" },
    ],
  },
  {
    heading: "Workspace",
    items: [
      { href: "/sheets", label: "Sheets" },
      { href: "/documents", label: "Documents" },
      { href: "/settings", label: "Settings" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-52 flex-col border-r border-hairline bg-panel px-4 py-6">
      <div className="mb-8 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-signal" />
        <span className="text-lg font-medium tracking-tight">Signal</span>
      </div>

      <nav className="flex flex-col gap-5 overflow-y-auto">
        {GROUPS.map((group, gi) => (
          <div key={gi}>
            {group.heading && (
              <p className="mb-1.5 px-3 text-xs text-ink2/70">
                {group.heading}
              </p>
            )}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-md px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-ink text-paper"
                        : "text-ink2 hover:bg-ink hover:text-paper"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto text-xs text-ink2">
        <p>Tracks how ChatGPT, Gemini, Claude, Perplexity, and Grok talk about your brand.</p>
      </div>
    </aside>
  );
}
