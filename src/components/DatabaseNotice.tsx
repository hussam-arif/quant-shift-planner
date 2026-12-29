"use client";

import { usePlanner } from "@/components/PlannerProvider";

// Tells the visitor honestly when the database does not answer.
export function DatabaseNotice() {
  const { databaseFailed, savingFailed } = usePlanner();
  if (!databaseFailed && !savingFailed) return null;
  return (
    <p role="status" className="panel mb-4">
      {savingFailed
        ? "Your last change could not be saved. You still see it here, but it will be gone after a reload."
        : "The database is not answering. You see the standard demo numbers. Reload the page to try again."}
    </p>
  );
}
