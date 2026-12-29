"use client";

import { DatabaseNotice } from "@/components/DatabaseNotice";
import { usePlanner } from "@/components/PlannerProvider";

// The content of a page. It stays hidden for a moment until we know the real
// date, so nobody ever sees the date on which the app was built.
export function Main({ children }: { children: React.ReactNode }) {
  const { ready } = usePlanner();
  return (
    <main
      className={`mx-auto w-full max-w-[110rem] flex-1 ${ready ? "" : "invisible"}`}
    >
      <DatabaseNotice />
      {children}
    </main>
  );
}
