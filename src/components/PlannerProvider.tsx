"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/components/DataProvider";
import {
  employees,
  sickNotesReceived,
  teams as startingTeams,
  today,
  trainingDocuments,
  type Employee,
  type Shift,
  type Shop,
  type StaffDocument,
  type Status,
  type Team,
} from "@/data/factory";
import { HOURS_PER_DAY, personById } from "@/data/people";
import {
  hasPlannedVacation,
  requestsForWeek,
  type RequestStatus,
  type TimeOffRequest,
} from "@/data/timeOff";
import { createCalendar, workdaysOfWeek } from "@/lib/calendar";
import { useDate } from "@/lib/useDate";
import type { StaffWithHours } from "@/lib/costs";

// This component holds everything the user can change.
// All pages read from here, so a change on one page shows on the others.

// A sick note is due three days after the first sick day.
const SICK_NOTE_DAYS = 3;

// Only used while the page is built. The visitor never sees this date.
const BUILD_DATE = "2026-12-29";

function usePlannerState() {
  // The real date. It is null until the page runs in the browser.
  const date = useDate();
  const calendar = useMemo(() => createCalendar(date ?? BUILD_DATE), [date]);

  // The shifts come from the database. Until the answer is here, and if the
  // database does not answer, we show the starting numbers.
  const trpc = useTRPC();
  const teamsQuery = useQuery(trpc.teams.queryOptions());
  const teams: Team[] = teamsQuery.data ?? startingTeams;

  // What this visitor changed before. Saving happens one by one (same scope),
  // so an older change can never overwrite a newer one.
  const savedQuery = useQuery(trpc.changes.queryOptions());
  const scope = { id: "changes" };
  const saveAttendance = useMutation(
    trpc.saveAttendance.mutationOptions({ scope }),
  );
  const saveDocument = useMutation(
    trpc.saveDocument.mutationOptions({ scope }),
  );
  const saveRequest = useMutation(trpc.saveRequest.mutationOptions({ scope }));
  const resetChanges = useMutation(
    trpc.resetChanges.mutationOptions({ scope }),
  );
  const [ignoreSaved, setIgnoreSaved] = useState(false);
  const saved = ignoreSaved ? undefined : savedQuery.data;

  // What the user is looking at.
  const [shop, setShop] = useState<Shop>("Press");
  const [shift, setShift] = useState<Shift>("Early");
  const [personId, setPersonId] = useState("Q09001");
  // Attendance: 0 is the last five days, 1 the next five days, and so on.
  const [block, setBlock] = useState(0);

  // What the user has changed since the page was opened.
  const [statusEdits, setStatusEdits] = useState<Record<string, Status>>({});
  const [hourEdits, setHourEdits] = useState<Record<string, number>>({});
  const [documentEdits, setDocumentEdits] = useState<Record<string, boolean>>(
    {},
  );
  const [requestEdits, setRequestEdits] = useState<TimeOffRequest[]>([]);

  // The vacation requests: added and earlier ones first, then the invented ones.
  const allRequests = useMemo<TimeOffRequest[]>(() => {
    const invented = requestsForWeek(calendar.requestWeek);
    const latest = new Map(
      [...(saved?.requests ?? []), ...requestEdits].map((r) => [r.id, r]),
    );
    const ids = new Set(invented.map((request) => request.id));
    const others = [...latest.values()].filter((r) => !ids.has(r.id));
    return [
      ...others.reverse(),
      ...invented.map((request) => latest.get(request.id) ?? request),
    ];
  }, [requestEdits, saved, calendar]);

  // What we know about a person on any date, past or future.
  // Like COALESCE(new change, saved change, approved request, original).
  const changeOn = useMemo(() => {
    const before = new Map(
      saved?.attendance.map((row) => [`${row.employeeId} ${row.date}`, row]),
    );
    const approved = allRequests.filter(
      (request) => request.status === "approved",
    );
    return (employeeId: string, date: string) => {
      const key = `${employeeId} ${date}`;
      const isAway = approved.some(
        (request) =>
          request.employeeId === employeeId &&
          request.from <= date &&
          date <= request.to,
      );
      return {
        status:
          statusEdits[key] ??
          before.get(key)?.status ??
          (isAway ? ("vacation" as const) : undefined),
        hours: hourEdits[key] ?? before.get(key)?.hours ?? undefined,
      };
    };
  }, [statusEdits, hourEdits, saved, allRequests]);

  // The staff list for the last five days, with all changes on top.
  const staff = useMemo<StaffWithHours[]>(
    () =>
      employees.map((employee) => {
        const overtime = personById.get(employee.id)?.overtime ?? [];
        const changes = calendar.days.map((date) =>
          changeOn(employee.id, date),
        );
        const week = employee.week.map(
          (status, day) => changes[day].status ?? status,
        );
        const hours = week.map((status, day) =>
          status === "present"
            ? (changes[day].hours ?? HOURS_PER_DAY + (overtime[day] ?? 0))
            : 0,
        );
        return { ...employee, week, hours };
      }),
    [calendar, changeOn],
  );

  // Every sick person needs a sick note, so this list follows the attendance.
  const documents = useMemo<StaffDocument[]>(() => {
    const sickNotes = staff
      .filter((employee) => employee.week.includes("sick"))
      .map((employee) => ({
        id: `Sick note-${employee.id}`,
        employee,
        kind: "Sick note" as const,
        dueDay: employee.week.indexOf("sick") + SICK_NOTE_DAYS,
        received: sickNotesReceived.has(employee.id),
      }));
    const before = new Map(
      saved?.documents.map((row) => [row.documentId, row.received]),
    );
    return [...sickNotes, ...trainingDocuments]
      .map((document) => ({
        ...document,
        received:
          documentEdits[document.id] ??
          before.get(document.id) ??
          document.received,
      }))
      .sort((a, b) => a.dueDay - b.dueDay);
  }, [staff, documentEdits, saved]);

  function changeRequest(request: TimeOffRequest) {
    setRequestEdits((old) => [...old, request]);
    saveRequest.mutate(request);
  }

  // The future: who is planned, and how many people we expect.
  const future = useMemo(() => {
    const plannedStatus = (employeeId: string, date: string): Status =>
      changeOn(employeeId, date).status ??
      (hasPlannedVacation(employeeId, date) ? "vacation" : "present");

    // We expect as many sick people as on an average day of the last five.
    const groups = teams.map((team) => {
      const members = staff.filter(
        (e) => e.shop === team.shop && e.shift === team.shift,
      );
      const sickDays = members.reduce(
        (sum, e) => sum + e.week.filter((status) => status === "sick").length,
        0,
      );
      return {
        team,
        members,
        sick: Math.round(sickDays / calendar.days.length),
      };
    });
    const expect = (group: (typeof groups)[number], date: string) => {
      const planned = group.members.filter(
        (e) => plannedStatus(e.id, date) === "present",
      ).length;
      return {
        date,
        vacation: group.members.length - planned,
        sick: group.sick,
        present: planned - group.sick,
        spare: planned - group.sick - group.team.minimum,
      };
    };
    return {
      plannedStatus,
      expectOn: (shop: Shop, shift: Shift, date: string) =>
        expect(
          groups.find((g) => g.team.shop === shop && g.team.shift === shift)!,
          date,
        ),
      // For each shift: the working days of each of the next weeks.
      outlook: groups.map((group) => ({
        team: group.team,
        weeks: calendar.weeks.map((monday) =>
          workdaysOfWeek(monday).map((date) => expect(group, date)),
        ),
      })),
    };
  }, [teams, staff, calendar, changeOn]);

  return {
    ready: date !== null,
    calendar,
    shop,
    setShop,
    shift,
    setShift,
    personId,
    setPersonId,
    block,
    setBlock,
    teams,
    databaseFailed: teamsQuery.isError || savedQuery.isError,
    savingFailed: [
      saveAttendance,
      saveDocument,
      saveRequest,
      resetChanges,
    ].some((mutation) => mutation.isError),
    staff,
    documents,
    // Requests that are over are no longer in the list.
    requests: allRequests.filter((request) => request.to >= calendar.today),
    ...future,
    changed:
      Object.values(saved ?? {}).some((rows) => rows.length > 0) ||
      Object.keys(statusEdits).length > 0 ||
      Object.keys(hourEdits).length > 0 ||
      Object.keys(documentEdits).length > 0 ||
      requestEdits.length > 0,
    setStatus: (employeeId: string, date: string, status: Status) => {
      setStatusEdits((old) => ({ ...old, [`${employeeId} ${date}`]: status }));
      saveAttendance.mutate({ employeeId, date, status });
    },
    setHours: (employeeId: string, date: string, hours: number) => {
      setHourEdits((old) => ({ ...old, [`${employeeId} ${date}`]: hours }));
      saveAttendance.mutate({ employeeId, date, hours });
    },
    setReceived: (documentId: string, received: boolean) => {
      setDocumentEdits((old) => ({ ...old, [documentId]: received }));
      saveDocument.mutate({ documentId, received });
    },
    decide: (requestId: string, status: RequestStatus) => {
      const request = allRequests.find((r) => r.id === requestId);
      if (request) changeRequest({ ...request, status });
    },
    addRequest: (employeeId: string, from: string, to: string) =>
      changeRequest({
        id: `request-${employeeId}-${from}-new-${allRequests.length}`,
        employeeId,
        from,
        to,
        status: "waiting",
      }),
    reset: () => {
      setStatusEdits({});
      setHourEdits({});
      setDocumentEdits({});
      setRequestEdits([]);
      setIgnoreSaved(true);
      resetChanges.mutate();
    },
  };
}

const PlannerContext = createContext<ReturnType<typeof usePlannerState> | null>(
  null,
);

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  return (
    <PlannerContext.Provider value={usePlannerState()}>
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlanner() {
  const planner = useContext(PlannerContext);
  if (!planner)
    throw new Error("usePlanner needs the PlannerProvider around it");
  return planner;
}

// Like SELECT status, COUNT(*) ... GROUP BY status for one team and one day.
export function countTeam(staff: Employee[], team: Team, day = today) {
  const count = { present: 0, sick: 0, vacation: 0, open: 0 };
  for (const employee of staff) {
    if (employee.shop === team.shop && employee.shift === team.shift) {
      count[employee.week[day]]++;
    }
  }
  return count;
}

export type Level = "short" | "tight" | "ok";

// Short: below the minimum. Tight: at most 2 people above it.
export function getLevel(present: number, minimum: number): Level {
  if (present < minimum) return "short";
  if (present <= minimum + 2) return "tight";
  return "ok";
}
