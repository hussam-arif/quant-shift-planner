"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { usePlanner } from "@/components/PlannerProvider";
import { company } from "@/config/company";

// The short label is for the bar at the bottom of a phone.
const pages: { href: string; label: string; short: string; icon: IconName }[] =
  [
    { href: "/", label: "Dashboard", short: "Home", icon: "dashboard" },
    {
      href: "/productivity",
      label: "Productivity",
      short: "Output",
      icon: "productivity",
    },
    {
      href: "/outlook",
      label: "Outlook",
      short: "Outlook",
      icon: "outlook",
    },
    {
      href: "/attendance",
      label: "Attendance",
      short: "Shifts",
      icon: "attendance",
    },
    {
      href: "/time-off",
      label: "Time off",
      short: "Time off",
      icon: "timeOff",
    },
    {
      href: "/documents",
      label: "Documents",
      short: "Papers",
      icon: "documents",
    },
    { href: "/people", label: "Organization", short: "People", icon: "people" },
    { href: "/costs", label: "Pay and costs", short: "Costs", icon: "costs" },
  ];

export function Sidebar() {
  const pathname = usePathname();
  const { documents, requests, changed, reset } = usePlanner();

  // Small numbers in the menu: how much is waiting on that page.
  const waiting: Record<string, number> = {
    "/documents": documents.filter((document) => !document.received).length,
    "/time-off": requests.filter((r) => r.status === "waiting").length,
  };

  return (
    <aside className="z-20 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:p-3 lg:pr-0">
      <div className="flex items-center justify-between bg-night px-5 py-4 text-white lg:heat lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:rounded-3xl lg:px-3 lg:py-6">
        <div className="flex items-center gap-3 lg:px-2">
          <Logo className="size-10" />
          <div>
            <p className="font-display leading-tight font-semibold tracking-tight">
              {company.name}
            </p>
            <p className="text-sm text-mist">{company.shortAppName}</p>
          </div>
        </div>

        <nav
          aria-label="Pages"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-8 border-t border-night-soft bg-night px-1 pb-[env(safe-area-inset-bottom)] lg:static lg:mt-10 lg:flex lg:flex-col lg:gap-1 lg:border-0 lg:p-0"
        >
          {pages.map((page) => {
            const active = pathname === page.href;
            return (
              <Link
                key={page.href}
                href={page.href}
                aria-label={page.label}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium lg:flex-row lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base ${
                  active
                    ? "text-white lg:bg-night-soft"
                    : "text-mist hover:text-white"
                }`}
              >
                <Icon
                  name={page.icon}
                  className={`size-5 ${active ? "text-ember" : ""}`}
                />
                <span className="lg:hidden">{page.short}</span>
                <span className="hidden lg:block">{page.label}</span>
                {waiting[page.href] > 0 && (
                  <span className="ml-auto hidden rounded-full bg-night-soft px-2 text-sm text-glow tabular-nums lg:block">
                    {waiting[page.href]}
                    <span className="sr-only"> open</span>
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {changed && (
          <button
            onClick={reset}
            aria-label="Undo all my changes"
            className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-night-soft px-4 text-sm font-medium hover:bg-night-soft lg:mt-auto"
          >
            <Icon name="undo" className="size-4" />
            <span className="lg:hidden">Undo</span>
            <span className="hidden lg:block">Undo all my changes</span>
          </button>
        )}
      </div>
    </aside>
  );
}
