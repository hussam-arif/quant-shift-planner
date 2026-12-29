import {
  employees,
  shifts,
  shops,
  teams,
  type Shift,
  type Shop,
} from "@/data/factory";
import { createRandom } from "@/lib/random";

// Who everyone is: job, pay level, manager, vacation. All invented.

// Yearly pay ranges in euros, before tax. Invented numbers.
export const payLevels = [
  { level: 1, name: "Operator", min: 34000, max: 41000 },
  { level: 2, name: "Skilled operator", min: 39000, max: 48000 },
  { level: 3, name: "Technician", min: 46000, max: 58000 },
  { level: 4, name: "Team lead", min: 55000, max: 68000 },
  { level: 5, name: "Shift lead", min: 68000, max: 84000 },
  { level: 6, name: "Shop manager", min: 90000, max: 118000 },
  { level: 7, name: "Plant manager", min: 150000, max: 190000 },
];

export const VACATION_DAYS = 30;
export const HOURS_PER_DAY = 7.5;

const jobs: Record<Shop, [string, string, string]> = {
  Press: ["Press operator", "Tool setter", "Press technician"],
  Body: ["Body operator", "Welder", "Robot technician"],
  Paint: ["Paint operator", "Painter", "Paint technician"],
  Battery: ["Battery operator", "Module builder", "Battery technician"],
  "General Assembly": ["Assembly operator", "Line fitter", "Test technician"],
};

export type Person = {
  id: string;
  job: string;
  level: number;
  shop: Shop | null; // the plant manager has no shop
  shift: Shift | null; // shop managers have no shift
  managerId: string | null;
  salary: number;
  vacationTaken: number; // days in a full year
  vacationBooked: number; // days people book before the year starts
  overtime: number[]; // extra hours for each of the five days
};

const random = createRandom(77);

function createPerson(
  details: Pick<
    Person,
    "id" | "job" | "level" | "shop" | "shift" | "managerId"
  >,
  overtimeChance: number,
): Person {
  const range = payLevels[details.level - 1];
  const salary = range.min + (range.max - range.min) * random();
  return {
    ...details,
    salary: Math.round(salary / 100) * 100,
    vacationTaken: 16 + Math.floor(random() * 14),
    vacationBooked: Math.floor(random() * 29),
    overtime: [0, 1, 2, 3, 4].map(() =>
      random() < overtimeChance ? 0.5 + Math.floor(random() * 4) / 2 : 0,
    ),
  };
}

const plantManagerId = "Q09001";
const shopManagerId = (shop: Shop) => `Q090${10 + shops.indexOf(shop)}`;
const shiftLeadId = (shop: Shop, shift: Shift) =>
  `Q09${100 + shops.indexOf(shop) * 10 + shifts.indexOf(shift)}`;

const leaders: Person[] = [
  createPerson(
    {
      id: plantManagerId,
      job: "Plant manager",
      level: 7,
      shop: null,
      shift: null,
      managerId: null,
    },
    0,
  ),
  ...shops.map((shop) =>
    createPerson(
      {
        id: shopManagerId(shop),
        job: "Shop manager",
        level: 6,
        shop,
        shift: null,
        managerId: plantManagerId,
      },
      0,
    ),
  ),
  ...teams.map(({ shop, shift }) =>
    createPerson(
      {
        id: shiftLeadId(shop, shift),
        job: "Shift lead",
        level: 5,
        shop,
        shift,
        managerId: shopManagerId(shop),
      },
      0,
    ),
  ),
];

// In each shift, every 20th person leads the 19 people after them.
const TEAM_SIZE = 20;

const workers: Person[] = teams.flatMap((team) => {
  const members = employees.filter(
    (employee) => employee.shop === team.shop && employee.shift === team.shift,
  );
  return members.map((employee, index) => {
    const leadsTeam = index % TEAM_SIZE === 0;
    const draw = random();
    const level = leadsTeam ? 4 : draw < 0.5 ? 1 : draw < 0.85 ? 2 : 3;
    return createPerson(
      {
        id: employee.id,
        job: leadsTeam ? "Team lead" : jobs[team.shop][level - 1],
        level,
        shop: team.shop,
        shift: team.shift,
        managerId: leadsTeam
          ? shiftLeadId(team.shop, team.shift)
          : members[index - (index % TEAM_SIZE)].id,
      },
      // Shifts with many sick people need more overtime from the others.
      team.sickRate >= 0.08 ? 0.4 : 0.1,
    );
  });
});

export const people = [...leaders, ...workers];
export const personById = new Map(people.map((person) => [person.id, person]));

// Everyone who reports directly to this person.
export const reportsOf = (id: string) =>
  people.filter((person) => person.managerId === id);

// From the plant manager down to this person, like a recursive CTE in SQL.
export function reportingLine(id: string): Person[] {
  const person = personById.get(id);
  if (!person) return [];
  return person.managerId
    ? [...reportingLine(person.managerId), person]
    : [person];
}

// Everyone below this person, on all levels.
export function countBelow(id: string): number {
  return reportsOf(id).reduce(
    (total, person) =>
      total + 1 + (person.level >= 4 ? countBelow(person.id) : 0),
    0,
  );
}

export function placeOf(person: Person) {
  return [person.shop ?? "Whole factory", person.shift]
    .filter(Boolean)
    .join(", ");
}
