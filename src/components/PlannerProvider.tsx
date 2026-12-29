"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
  alreadyBooked,
  firstRequests,
  requestDays,
  type RequestStatus,
  type TimeOffRequest,
} from "@/data/timeOff";
import type { StaffWithHours } from "@/lib/costs";

// This component holds everything the user can change.
// All pages read from here, so a change on one page shows on the others.

// A sick note is due three days after the first sick day.
const SICK_NOTE_DAYS = 3;

function usePlannerState() {
  // The shifts come from the database. Until the answer is here, and if the
  // database does not answer, we show the starting numbers.
  const trpc = useTRPC();
  const teamsQuery = useQuery(trpc.teams.queryOptions());
  const teams: Team[] = teamsQuery.data ?? startingTeams;

  // What the user is looking at.
  const [shop, setShop] = useState<Shop>("Press");
  const [shift, setShift] = useState<Shift>("Early");
  const [personId, setPersonId] = useState("Q09001");

  // What the user has changed.
  const [statusEdits, setStatusEdits] = useState<Record<string, Status>>({});
  const [hourEdits, setHourEdits] = useState<Record<string, number>>({});
  const [documentEdits, setDocumentEdits] = useState<Record<string, boolean>>(
    {},
  );
  const [requests, setRequests] = useState<TimeOffRequest[]>(firstRequests);

  // The staff list with the user's changes on top, and the hours of each day.
  const staff = useMemo<StaffWithHours[]>(
    () =>
      employees.map((employee) => {
        const overtime = personById.get(employee.id)?.overtime ?? [];
        const week = employee.week.map(
          (status, day) => statusEdits[`${employee.id}-${day}`] ?? status,
        );
        const hours = week.map((status, day) =>
          status === "present"
            ? (hourEdits[`${employee.id}-${day}`] ??
              HOURS_PER_DAY + (overtime[day] ?? 0))
            : 0,
        );
        return { ...employee, week, hours };
      }),
    [statusEdits, hourEdits],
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
    return [...sickNotes, ...trainingDocuments]
      .map((document) => ({
        ...document,
        received: documentEdits[document.id] ?? document.received,
      }))
      .sort((a, b) => a.dueDay - b.dueDay);
  }, [staff, documentEdits]);

  // For each shift and each day in January: how many people we expect above the minimum.
  const outlook = useMemo(
    () =>
      teams.map((team) => {
        const sick = countTeam(staff, team).sick;
        const approved = requests.filter((request) => {
          const person = personById.get(request.employeeId);
          return (
            request.status === "approved" &&
            person?.shop === team.shop &&
            person?.shift === team.shift
          );
        });
        const spare = requestDays.map((_, day) => {
          const away = approved.filter((r) => r.from <= day && day <= r.to);
          return (
            team.planned -
            sick -
            alreadyBooked(team) -
            away.length -
            team.minimum
          );
        });
        return { team, spare };
      }),
    [staff, requests, teams],
  );

  return {
    shop,
    setShop,
    shift,
    setShift,
    personId,
    setPersonId,
    teams,
    databaseFailed: teamsQuery.isError,
    staff,
    documents,
    requests,
    outlook,
    changed:
      Object.keys(statusEdits).length > 0 ||
      Object.keys(hourEdits).length > 0 ||
      Object.keys(documentEdits).length > 0 ||
      requests !== firstRequests,
    setStatus: (employeeId: string, day: number, status: Status) =>
      setStatusEdits((old) => ({ ...old, [`${employeeId}-${day}`]: status })),
    setHours: (employeeId: string, day: number, hours: number) =>
      setHourEdits((old) => ({ ...old, [`${employeeId}-${day}`]: hours })),
    setReceived: (documentId: string, received: boolean) =>
      setDocumentEdits((old) => ({ ...old, [documentId]: received })),
    decide: (requestId: string, status: RequestStatus) =>
      setRequests((old) =>
        old.map((request) =>
          request.id === requestId ? { ...request, status } : request,
        ),
      ),
    addRequest: (employeeId: string, from: number, to: number) =>
      setRequests((old) => [
        {
          id: `request-${employeeId}-${from}-new-${old.length}`,
          employeeId,
          from,
          to,
          status: "waiting",
        },
        ...old,
      ]),
    reset: () => {
      setStatusEdits({});
      setHourEdits({});
      setDocumentEdits({});
      setRequests(firstRequests);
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
