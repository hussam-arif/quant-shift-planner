import { employees, teams, type Team } from "@/data/factory";
import { createRandom } from "@/lib/random";

// Vacation requests for one week in January. All invented.

export const requestDays = [
  "Mon 11 Jan",
  "Tue 12 Jan",
  "Wed 13 Jan",
  "Thu 14 Jan",
  "Fri 15 Jan",
];

export type RequestStatus = "waiting" | "approved" | "declined";

export type TimeOffRequest = {
  id: string;
  employeeId: string;
  from: number; // position in requestDays
  to: number;
  status: RequestStatus;
};

const random = createRandom(411);

// People in each shift who already have approved vacation that week.
export const alreadyBooked = (team: Team) => Math.round(team.planned * 0.06);

// How many requests each shift has sent, in the same order as the teams list.
const requestsPerTeam = [1, 3, 0, 2, 1, 2, 1, 1, 1, 2, 1, 3, 1, 1, 2];

export const firstRequests: TimeOffRequest[] = teams.flatMap((team, index) => {
  const members = employees.filter(
    (employee) => employee.shop === team.shop && employee.shift === team.shift,
  );
  return Array.from({ length: requestsPerTeam[index] }, (_, position) => {
    const from = Math.floor(random() * 4);
    // Start at 1, because the first person leads the team.
    // Each request comes from a different group of six, so nobody asks twice.
    const employee = members[1 + position * 6 + Math.floor(random() * 6)];
    return {
      id: `request-${employee.id}-${from}`,
      employeeId: employee.id,
      from,
      to: Math.min(4, from + Math.floor(random() * 5)),
      status: "waiting" as const,
    };
  });
});

export const requestLength = (request: { from: number; to: number }) =>
  request.to - request.from + 1;

export function periodText(request: { from: number; to: number }) {
  return request.from === request.to
    ? requestDays[request.from]
    : `${requestDays[request.from]} to ${requestDays[request.to]}`;
}
