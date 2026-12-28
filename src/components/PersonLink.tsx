"use client";

import Link from "next/link";
import { usePlanner } from "@/components/PlannerProvider";

// An employee number that opens the person's page.
export function PersonLink({ id }: { id: string }) {
  const { setPersonId } = usePlanner();
  return (
    <Link
      href="/people"
      onClick={() => setPersonId(id)}
      className="font-medium tabular-nums underline decoration-mist underline-offset-4 hover:decoration-ember"
    >
      {id}
    </Link>
  );
}
