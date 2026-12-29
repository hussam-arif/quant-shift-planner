import { employees, teams } from "@/data/factory";
import {
  countWorkdays,
  dayText,
  mondayOf,
  shareOfYear,
  workdaysOfWeek,
} from "@/lib/calendar";
import { VACATION_DAYS, type Person } from "@/data/people";
import { createRandom } from "@/lib/random";

// Vacation that is planned and vacation people ask for. All invented.
// The numbers depend only on the week, so every visitor sees the same.

export type RequestStatus = "waiting" | "approved" | "declined";

export type TimeOffRequest = {
  id: string;
  employeeId: string;
  from: string; // a date like 2027-01-11
  to: string;
  status: RequestStatus;
};

// Each week gets its own series of random numbers.
function randomFor(monday: string, series: number) {
  const week = Date.parse(monday) / (7 * 24 * 60 * 60 * 1000);
  const random = createRandom(Math.floor(week) * 7919 + series);
  for (let i = 0; i < 5; i++) random();
  return random;
}

function remember<T>(create: (monday: string) => T) {
  const known = new Map<string, T>();
  return (monday: string) => {
    if (!known.has(monday)) known.set(monday, create(monday));
    return known.get(monday)!;
  };
}

// How many requests each shift has sent, in the same order as the teams list.
const requestsPerTeam = [1, 3, 0, 2, 1, 2, 1, 1, 1, 2, 1, 3, 1, 1, 2];

export const requestsForWeek = remember((monday): TimeOffRequest[] => {
  const random = randomFor(monday, 411);
  const days = workdaysOfWeek(monday);
  return teams.flatMap((team, index) => {
    const members = employees.filter(
      (employee) =>
        employee.shop === team.shop && employee.shift === team.shift,
    );
    return Array.from({ length: requestsPerTeam[index] }, (_, position) => {
      const first = Math.floor(random() * Math.max(1, days.length - 1));
      const last = first + Math.floor(random() * days.length);
      // Start at 1, because the first person leads the team.
      // Each request comes from a different group of six, so nobody asks twice.
      const employee = members[1 + position * 6 + Math.floor(random() * 6)];
      return {
        id: `request-${employee.id}-${days[first]}`,
        employeeId: employee.id,
        from: days[first],
        to: days[Math.min(days.length - 1, last)],
        status: "waiting" as const,
      };
    });
  });
});

// The share of people on vacation, from January to December: more in summer.
const vacationShare = [6, 7, 6, 8, 8, 8, 11, 11, 7, 8, 5, 8];

function shareInWeek(monday: string) {
  // Between Christmas and New Year more people are away.
  if (monday.slice(5) >= "12-21") return 0.12;
  return vacationShare[Number(monday.slice(5, 7)) - 1] / 100;
}

// Everyone who already has approved vacation in this week.
const vacationInWeek = remember((monday) => {
  const random = randomFor(monday, 88);
  const share = shareInWeek(monday);
  const away = new Set(
    employees.filter(() => random() < share).map((employee) => employee.id),
  );
  for (const request of requestsForWeek(monday))
    away.delete(request.employeeId);
  return away;
});

export const hasPlannedVacation = (employeeId: string, date: string) =>
  vacationInWeek(mondayOf(date)).has(employeeId);

export const requestLength = (request: { from: string; to: string }) =>
  countWorkdays(request.from, request.to);

export function periodText(request: { from: string; to: string }) {
  return request.from === request.to
    ? dayText(request.from)
    : `${dayText(request.from)} to ${dayText(request.to)}`;
}

// Vacation days a person has used in this year or the next one,
// with the requests that were approved here.
export function vacationUsed(
  person: Person,
  year: number,
  today: string,
  requests: TimeOffRequest[],
) {
  const share = shareOfYear(today);
  const days =
    year === Number(today.slice(0, 4))
      ? Math.max(person.vacationTaken * share, person.vacationBooked)
      : person.vacationBooked * share; // people book next year step by step
  const approved = requests
    .filter(
      (request) =>
        request.employeeId === person.id &&
        request.status === "approved" &&
        Number(request.from.slice(0, 4)) === year,
    )
    .reduce((sum, request) => sum + requestLength(request), 0);
  return Math.min(VACATION_DAYS, Math.round(days) + approved);
}
