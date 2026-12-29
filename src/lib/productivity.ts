import {
  days,
  shifts,
  shops,
  today,
  type Shift,
  type Shop,
  type Team,
} from "@/data/factory";
import { HOURS_PER_DAY, people } from "@/data/people";
import { costRules, type StaffWithHours } from "@/lib/costs";

// How many cars the factory builds with the people it has.
//
// The idea: every car goes through all five shops. So a shift can only build
// as many cars as its weakest shop. The other shops wait for it.
// We assume there is no stock of half finished cars between the shops.

// Cars a shift builds when every shop has its minimum number of people. Invented.
export const carsPlanned: Record<Shift, number> = {
  Early: 240,
  Late: 230,
  Night: 160,
};
export const carsPerDay = shifts.reduce((sum, s) => sum + carsPlanned[s], 0);

export type ShopToday = { shop: Shop; present: number; minimum: number };
export type Move = { from: Shop; to: Shop; shift: Shift; people: number };

const strength = (row: ShopToday) => row.present / row.minimum;

// People and hours of each shop in one shift on one day.
function shopsOf(
  staff: StaffWithHours[],
  teams: Team[],
  shift: Shift,
  day: number,
) {
  return shops.map((shop) => {
    const here = staff.filter(
      (e) => e.shop === shop && e.shift === shift && e.week[day] === "present",
    );
    return {
      shop,
      present: here.length,
      minimum: teams.find((t) => t.shop === shop && t.shift === shift)!.minimum,
      hours: here.reduce((sum, e) => sum + e.hours[day], 0),
    };
  });
}

// Move people one by one from the shop with the most spare people
// to the weakest shop, until nobody is spare or nobody is missing.
export function suggestMoves(rows: ShopToday[], shift: Shift): Move[] {
  const now = rows.map((row) => ({ ...row }));
  const moves: Move[] = [];
  for (;;) {
    const to = now.reduce((a, b) => (strength(b) < strength(a) ? b : a));
    const from = now.reduce((a, b) =>
      b.present - b.minimum > a.present - a.minimum ? b : a,
    );
    if (to.present >= to.minimum || from.present <= from.minimum) return moves;
    from.present--;
    to.present++;
    const same = moves.find((m) => m.from === from.shop && m.to === to.shop);
    if (same) same.people++;
    else moves.push({ from: from.shop, to: to.shop, shift, people: 1 });
  }
}

// What an average working hour costs in a shift, with the employer share.
function hourlyCost(shift: Shift, factor: number) {
  const group = people.filter((p) => p.shift === shift && p.level <= 4);
  const salary = group.reduce((sum, p) => sum + p.salary, 0) / group.length;
  const hourly = salary / costRules.weeksPerYear / (5 * HOURS_PER_DAY);
  return (
    hourly * (factor + costRules.premium[shift]) * (1 + costRules.employerShare)
  );
}

export function dayOutput(
  staff: StaffWithHours[],
  teams: Team[],
  day = today,
  withMoves = false,
) {
  const result = shifts.map((shift) => {
    const before = shopsOf(staff, teams, shift, day);
    const moves = suggestMoves(before, shift);
    const change = (shop: Shop) =>
      moves.reduce(
        (sum, m) =>
          sum + (m.to === shop ? m.people : m.from === shop ? -m.people : 0),
        0,
      );
    const rows = before.map((row) => {
      const moved = withMoves ? change(row.shop) : 0;
      return {
        ...row,
        present: row.present + moved,
        hours: row.hours + moved * HOURS_PER_DAY,
      };
    });

    const weakest = rows.reduce((a, b) => (strength(b) < strength(a) ? b : a));
    const share = Math.min(1, strength(weakest));
    const plan = carsPlanned[shift];
    const missing = rows.reduce(
      (sum, row) => sum + Math.max(0, row.minimum - row.present),
      0,
    );
    const worked = rows.reduce((sum, row) => sum + row.hours, 0);
    // The hours these cars need when every shop works with its minimum.
    const needed = rows.map((row) => share * row.minimum * HOURS_PER_DAY);

    return {
      shift,
      plan,
      cars: Math.floor(plan * share),
      bottleneck: share < 1 ? weakest.shop : null,
      moves,
      missing,
      overtimeCost:
        missing * HOURS_PER_DAY * hourlyCost(shift, costRules.overtimeFactor),
      waitingCost:
        (worked - needed.reduce((a, b) => a + b, 0)) * hourlyCost(shift, 1),
      shops: rows.map((row, index) => ({
        ...row,
        canBuild: Math.floor(plan * strength(row)),
        needed: needed[index],
      })),
    };
  });

  const all = result.flatMap((shift) => shift.shops);
  const add = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const cars = add(result.map((shift) => shift.cars));
  const worked = add(all.map((row) => row.hours));
  const needed = add(all.map((row) => row.needed));

  return {
    day: days[day],
    shifts: result,
    cars,
    worked,
    hoursPerCar: worked / cars,
    efficiency: needed / worked,
    waitingHours: worked - needed,
    waitingCost: add(result.map((shift) => shift.waitingCost)),
    efficiencyByShop: shops.map((shop) => {
      const rows = all.filter((row) => row.shop === shop);
      return {
        shop,
        efficiency:
          add(rows.map((row) => row.needed)) /
          add(rows.map((row) => row.hours)),
      };
    }),
  };
}
