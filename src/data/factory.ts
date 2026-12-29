import { WORKDAYS } from "@/lib/calendar";
import { createRandom } from "@/lib/random";

// Invented data only. Step by step, this moves into the PostgreSQL database.

export const shops = [
  "Press",
  "Body",
  "Paint",
  "Battery",
  "General Assembly",
] as const;
export const shifts = ["Early", "Late", "Night"] as const;

export type Shop = (typeof shops)[number];
export type Shift = (typeof shifts)[number];
export type Status = "present" | "sick" | "vacation" | "open";

export const statusLabels: Record<Status, string> = {
  present: "Present",
  sick: "Sick",
  vacation: "Vacation",
  open: "No check-in",
};

// Every person has a status for the last five working days. The last one is
// today. The real dates come from src/lib/calendar.ts.
export const today = WORKDAYS - 1;

// One row for each shop and shift: how many people are planned
// and how many we need at least. The app reads these from the database.
export type Team = {
  shop: Shop;
  shift: Shift;
  planned: number;
  minimum: number;
};

// The starting numbers. The sick rate is only used to invent the people below.
export const teams: (Team & { sickRate: number })[] = [
  { shop: "Press", shift: "Early", planned: 90, minimum: 74, sickRate: 0.03 },
  { shop: "Press", shift: "Late", planned: 85, minimum: 70, sickRate: 0.03 },
  { shop: "Press", shift: "Night", planned: 60, minimum: 48, sickRate: 0.04 },
  { shop: "Body", shift: "Early", planned: 120, minimum: 98, sickRate: 0.03 },
  { shop: "Body", shift: "Late", planned: 115, minimum: 94, sickRate: 0.03 },
  { shop: "Body", shift: "Night", planned: 80, minimum: 64, sickRate: 0.04 },
  { shop: "Paint", shift: "Early", planned: 85, minimum: 70, sickRate: 0.05 },
  { shop: "Paint", shift: "Late", planned: 80, minimum: 67, sickRate: 0.1 },
  { shop: "Paint", shift: "Night", planned: 55, minimum: 46, sickRate: 0.12 },
  {
    shop: "Battery",
    shift: "Early",
    planned: 110,
    minimum: 90,
    sickRate: 0.03,
  },
  { shop: "Battery", shift: "Late", planned: 105, minimum: 86, sickRate: 0.03 },
  { shop: "Battery", shift: "Night", planned: 75, minimum: 60, sickRate: 0.05 },
  {
    shop: "General Assembly",
    shift: "Early",
    planned: 190,
    minimum: 156,
    sickRate: 0.03,
  },
  {
    shop: "General Assembly",
    shift: "Late",
    planned: 185,
    minimum: 152,
    sickRate: 0.04,
  },
  {
    shop: "General Assembly",
    shift: "Night",
    planned: 130,
    minimum: 108,
    sickRate: 0.08,
  },
];

export type Employee = {
  id: string;
  shop: Shop;
  shift: Shift;
  week: Status[]; // one status for each of the last five working days
};

export type DocumentKind = "Sick note" | "Safety training" | "Forklift licence";

export type StaffDocument = {
  id: string;
  employee: Employee;
  kind: DocumentKind;
  dueDay: number; // position in the five days: 4 is today, 5 the next working day
  received: boolean;
};

const random = createRandom(2026);

const week = [0, 1, 2, 3, 4];

function createWeek(sickRate: number): Status[] {
  if (random() < 0.07) return week.map(() => "vacation");

  let sick = random() < sickRate;
  return week.map((day) => {
    // A sick person mostly stays sick the next day.
    sick = sick ? random() < 0.8 : random() < sickRate / 2;
    if (sick) return "sick";
    // Today some people have not checked in yet.
    return random() < (day === today ? 0.025 : 0.002) ? "open" : "present";
  });
}

let nextNumber = 10001;

export const employees: Employee[] = teams.flatMap((team) =>
  Array.from({ length: team.planned }, () => ({
    id: `Q${nextNumber++}`,
    shop: team.shop,
    shift: team.shift,
    week: createWeek(team.sickRate),
  })),
);

// Sick notes that are already here.
export const sickNotesReceived = new Set(
  employees
    .filter((employee) => employee.week.includes("sick") && random() < 0.85)
    .map((employee) => employee.id),
);

// Trainings and licences that run out soon.
export const trainingDocuments: StaffDocument[] = employees
  .filter(() => random() < 0.04)
  .map((employee) => {
    const kind = random() < 0.7 ? "Safety training" : "Forklift licence";
    return {
      id: `${kind}-${employee.id}`,
      employee,
      kind,
      dueDay: Math.floor(random() * 5) + 2,
      received: random() < 0.55,
    };
  });
