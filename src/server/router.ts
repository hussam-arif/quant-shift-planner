import { initTRPC, TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  days,
  employees,
  statusLabels,
  type Shift,
  type Shop,
  type Status,
  type Team,
} from "@/data/factory";
import {
  requestDays,
  type RequestStatus,
  type TimeOffRequest,
} from "@/data/timeOff";
import { db } from "@/lib/db";

// What the server knows about each question: which visitor is asking.
export function createContext({ req }: { req: Request }) {
  return { visitor: req.headers.get("x-visitor") };
}

const t = initTRPC.context<typeof createContext>().create();

// For questions about a visitor's own changes: refuse requests without a
// valid visitor number.
const forVisitor = t.procedure.use(({ ctx, next }) => {
  const visitor = z.uuid().safeParse(ctx.visitor);
  if (!visitor.success) throw new TRPCError({ code: "BAD_REQUEST" });
  return next({ ctx: { visitor: visitor.data } });
});

const employeeIds = new Set(employees.map((employee) => employee.id));

// What a page may send when it saves a change. Everything else is refused.
const employeeId = z.string().refine((id) => employeeIds.has(id));
const documentId = z.string().max(60);
const requestDay = z
  .int()
  .min(0)
  .max(requestDays.length - 1);
const requestStatuses: RequestStatus[] = ["waiting", "approved", "declined"];

const attendanceInput = z.object({
  employeeId,
  day: z
    .int()
    .min(0)
    .max(days.length - 1),
  status: z.enum(Object.keys(statusLabels) as Status[]).optional(),
  hours: z.number().min(0).max(24).optional(),
});
const documentInput = z.object({ documentId, received: z.boolean() });
const requestInput = z
  .object({
    id: z.string().max(60),
    employeeId,
    from: requestDay,
    to: requestDay,
    status: z.enum(requestStatuses),
  })
  .refine((request) => request.from <= request.to);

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

  // Everything this visitor changed before: SELECT ... WHERE visitor = ...
  changes: forVisitor.query(async ({ ctx }) => {
    const where = { visitor: ctx.visitor };
    const [attendance, documents, requests] = await Promise.all([
      db.attendanceChange.findMany({ where }),
      db.documentChange.findMany({ where }),
      db.requestChange.findMany({ where, orderBy: { id: "asc" } }),
    ]);
    return {
      attendance: attendance.map(({ employeeId, day, status, hours }) => ({
        employeeId,
        day,
        status: status as Status | null,
        hours,
      })),
      documents: documents.map(({ documentId, received }) => ({
        documentId,
        received,
      })),
      requests: requests.map((row): TimeOffRequest => ({
        id: row.requestId,
        employeeId: row.employeeId,
        from: row.firstDay,
        to: row.lastDay,
        status: row.status as RequestStatus,
      })),
    };
  }),

  // INSERT ... ON CONFLICT (visitor, "employeeId", day) DO UPDATE ...
  saveAttendance: forVisitor
    .input(attendanceInput)
    .mutation(async ({ ctx, input }) => {
      const { employeeId, day, status, hours } = input;
      const key = { visitor: ctx.visitor, employeeId, day };
      await db.attendanceChange.upsert({
        where: { visitor_employeeId_day: key },
        create: { ...key, status, hours },
        update: { status, hours },
      });
    }),

  // The same for documents and vacation requests.
  saveDocument: forVisitor
    .input(documentInput)
    .mutation(async ({ ctx, input }) => {
      const { documentId, received } = input;
      const key = { visitor: ctx.visitor, documentId };
      await db.documentChange.upsert({
        where: { visitor_documentId: key },
        create: { ...key, received },
        update: { received },
      });
    }),
  saveRequest: forVisitor
    .input(requestInput)
    .mutation(async ({ ctx, input }) => {
      const { id, employeeId, from, to, status } = input;
      const key = { visitor: ctx.visitor, requestId: id };
      await db.requestChange.upsert({
        where: { visitor_requestId: key },
        create: { ...key, employeeId, firstDay: from, lastDay: to, status },
        update: { status },
      });
    }),

  // DELETE FROM ... WHERE visitor = ..., all three tables or none of them.
  resetChanges: forVisitor.mutation(async ({ ctx }) => {
    const where = { visitor: ctx.visitor };
    await db.$transaction([
      db.attendanceChange.deleteMany({ where }),
      db.documentChange.deleteMany({ where }),
      db.requestChange.deleteMany({ where }),
    ]);
  }),
});

export type AppRouter = typeof appRouter;
