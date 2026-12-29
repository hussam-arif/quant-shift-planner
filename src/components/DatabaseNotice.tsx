"use client";

import { usePlanner } from "@/components/PlannerProvider";

// Tells the visitor honestly when the numbers do not come from the database.
export function DatabaseNotice() {
  const { databaseFailed } = usePlanner();
  if (!databaseFailed) return null;
  return (
    <p role="status" className="panel mb-4">
      The database is not answering. You see the standard demo numbers. Reload
      the page to try again.
    </p>
  );
}
