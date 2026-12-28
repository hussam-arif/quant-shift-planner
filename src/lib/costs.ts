import type { Employee, Shop } from "@/data/factory";
import { HOURS_PER_DAY, people, type Person } from "@/data/people";

// What the work costs in one week. Every assumption is here and on the page.
export const costRules = {
  weeksPerYear: 52,
  premium: { Early: 0, Late: 0.05, Night: 0.25 }, // extra pay for late and night work
  overtimeFactor: 1.25, // an overtime hour is paid 25% better
  employerShare: 0.21, // social insurance paid by the company on top
};

// Invented cost centers with a weekly budget in euros.
export const costCenters: {
  id: string;
  name: Shop | "Management";
  budget: number;
}[] = [
  { id: "4000", name: "Management", budget: 45500 },
  { id: "4100", name: "Press", budget: 255000 },
  { id: "4200", name: "Body", budget: 341500 },
  { id: "4300", name: "Paint", budget: 235500 },
  { id: "4400", name: "Battery", budget: 314500 },
  { id: "4500", name: "General Assembly", budget: 557500 },
];

// All managers from shift lead upwards share one cost center.
// The plant manager alone would make a group of one, and show one person's pay.
export function costCenterOf(person: Person) {
  const name = person.level >= 5 || !person.shop ? "Management" : person.shop;
  return costCenters.find((center) => center.name === name)!;
}

export type StaffWithHours = Employee & { hours: number[] };

export type Costs = {
  base: number;
  premium: number;
  overtime: number;
  employer: number;
  total: number;
  sickPay: number; // part of base, paid while people were sick
};

export function overtimeOf(hours: number[]) {
  return hours.reduce(
    (total, day) => total + Math.max(0, day - HOURS_PER_DAY),
    0,
  );
}

// Costs of the week for each cost center.
export function weeklyCosts(staff: StaffWithHours[]) {
  const staffById = new Map(staff.map((employee) => [employee.id, employee]));

  return costCenters.map((center) => {
    const costs = { base: 0, premium: 0, overtime: 0, sickPay: 0 };
    let overtimeHours = 0;
    let headcount = 0;

    for (const person of people) {
      if (costCenterOf(person).id !== center.id) continue;
      headcount++;
      const week = person.salary / costRules.weeksPerYear;
      const hourly = week / (5 * HOURS_PER_DAY);
      const employee = staffById.get(person.id);
      const worked = employee ? employee.hours.filter((h) => h > 0).length : 5;
      const sick = employee
        ? employee.week.filter((status) => status === "sick").length
        : 0;
      const extra = employee ? overtimeOf(employee.hours) : 0;

      costs.base += week;
      costs.sickPay += week * (sick / 5);
      if (person.shift) {
        costs.premium += week * (worked / 5) * costRules.premium[person.shift];
      }
      costs.overtime += extra * hourly * costRules.overtimeFactor;
      overtimeHours += extra;
    }

    const pay = costs.base + costs.premium + costs.overtime;
    const employer = pay * costRules.employerShare;
    return {
      ...center,
      ...costs,
      employer,
      total: pay + employer,
      overtimeHours,
      headcount,
    };
  });
}
