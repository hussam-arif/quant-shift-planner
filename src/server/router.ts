import { initTRPC } from "@trpc/server";
import type { Shift, Shop, Team } from "@/data/factory";
import { db } from "@/lib/db";

const t = initTRPC.create();

// The list of questions the pages may ask, and what they get back.
// This is the contract between the pages and the database.
export const appRouter = t.router({
  // SELECT shop, shift, planned, minimum FROM "Team" ORDER BY id
  teams: t.procedure.query(async (): Promise<Team[]> => {
    const rows = await db.team.findMany({ orderBy: { id: "asc" } });
    return rows.map((row) => ({
      shop: row.shop as Shop,
      shift: row.shift as Shift,
      planned: row.planned,
      minimum: row.minimum,
    }));
  }),
});

export type AppRouter = typeof appRouter;
