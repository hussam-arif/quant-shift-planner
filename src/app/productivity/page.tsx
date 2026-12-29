"use client";

import { useState } from "react";
import { BarList } from "@/components/BarList";
import { CarGrid } from "@/components/CarGrid";
import { DayColumns } from "@/components/DayColumns";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { usePlanner } from "@/components/PlannerProvider";
import { Segmented } from "@/components/Segmented";
import { today } from "@/data/factory";
import { dayWithoutMonth } from "@/lib/calendar";
import { HOURS_PER_DAY } from "@/data/people";
import { weeklyCosts } from "@/lib/costs";
import { formatEuros, formatNumber, plural } from "@/lib/format";
import { carsPerDay, dayOutput } from "@/lib/productivity";

const views = ["As it is", "With people moved"] as const;

export default function ProductivityPage() {
  const { staff, teams, calendar } = usePlanner();
  const [view, setView] = useState<(typeof views)[number]>("As it is");
  const plannedHoursPerCar =
    (teams.reduce((sum, team) => sum + team.minimum, 0) * HOURS_PER_DAY) /
    carsPerDay;
  const moved = view === "With people moved";

  const asItIs = dayOutput(staff, teams);
  const withMoves = dayOutput(staff, teams, today, true);
  const now = moved ? withMoves : asItIs;
  const gain = withMoves.cars - asItIs.cars;

  // The four days before today, and today as chosen above.
  const week = calendar.days.map((_, day) =>
    day === today ? now : dayOutput(staff, teams, day),
  );
  const weekCars = week.reduce((sum, day) => sum + day.cars, 0);
  const weekCost = weeklyCosts(staff).reduce((sum, c) => sum + c.total, 0);

  const moves = asItIs.shifts.flatMap((shift) => shift.moves);
  const stillShort = withMoves.shifts.filter((shift) => shift.missing > 0);

  const figures = [
    {
      value: `${formatNumber(now.hoursPerCar)} h`,
      name: "Working hours per car",
      note: `The plan is ${formatNumber(plannedHoursPerCar)} hours.`,
    },
    {
      value: `${Math.round(now.efficiency * 100)}%`,
      name: "Labor efficiency",
      note: "Hours the cars needed, divided by hours people worked.",
    },
    {
      value: formatEuros(now.waitingCost),
      name: "Paid for waiting today",
      note: `${formatNumber(Math.round(now.waitingHours))} hours were not needed for the cars we built.`,
    },
    {
      value: formatEuros(weekCost / weekCars),
      name: "Labor cost per car",
      note: `Last five working days, with ${formatNumber(weekCars)} cars built.`,
    },
  ];

  return (
    <>
      <PageHeader
        title={
          moved
            ? `${formatNumber(now.cars)} of ${carsPerDay} cars, if people move`
            : `${formatNumber(now.cars)} of ${carsPerDay} cars today`
        }
        text="Every car goes through all five shops, so a shift builds only as many cars as its weakest shop. Each picture stands for 10 cars."
      >
        <CarGrid rows={now.shifts} />
      </PageHeader>

      <section className="panel mt-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="subtitle">
            {gain > 0
              ? `Moving people brings ${plural(gain, "more car", "more cars")} today`
              : "Moving people does not bring more cars today"}
          </h2>
          <Segmented
            label="Show the factory"
            options={views}
            value={view}
            onChange={setView}
          />
        </div>
        {moves.length > 0 && (
          <ul className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {moves.map((move) => (
              <li
                key={move.shift + move.from + move.to}
                className="flex items-center gap-4 rounded-xl bg-pearl px-4 py-3"
              >
                <span className="font-display text-2xl font-semibold tabular-nums">
                  {move.people}
                </span>
                <span>
                  <span className="flex flex-wrap items-center gap-x-1.5 font-medium">
                    {move.from}
                    <Icon name="next" className="size-4 text-steel" />
                    <span className="sr-only">to</span>
                    {move.to}
                  </span>
                  <span className="text-sm text-steel">{move.shift} shift</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {stillShort.map((shift) => (
          <p key={shift.shift} className="mt-5 max-w-prose">
            <span className="font-semibold">
              The {shift.shift.toLowerCase()} shift still misses{" "}
              {plural(shift.missing, "person", "people")}.
            </span>{" "}
            Overtime for all of them would cost about{" "}
            {formatEuros(shift.overtimeCost)} for one shift and bring{" "}
            {plural(shift.plan - shift.cars, "car")}. That is{" "}
            {formatEuros(shift.overtimeCost / (shift.plan - shift.cars))} for
            each extra car.
          </p>
        ))}
        <p className="mt-4 text-sm text-steel">
          We assume the people who move are trained for both shops. No shop
          gives away people it needs itself.
        </p>
      </section>

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {figures.map((figure) => (
          <li key={figure.name} className="panel">
            <p className="font-medium">{figure.name}</p>
            <p className="mt-1 font-display text-3xl font-semibold tracking-tight">
              {figure.value}
            </p>
            <p className="mt-2 text-sm text-steel">{figure.note}</p>
          </li>
        ))}
      </ul>

      <section className="panel mt-4">
        <h2 className="subtitle">Which shop slows the line</h2>
        <p className="mt-1 max-w-prose text-steel">
          How many cars each shop could build with its people. The white line is
          what the shift really builds: the number of its weakest shop.
        </p>
        <div className="mt-6 grid gap-x-10 gap-y-10 lg:grid-cols-3">
          {now.shifts.map((shift) => (
            <div key={shift.shift}>
              <h3 className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-display font-semibold">
                  {shift.shift}, {shift.cars} cars
                </span>
                <span
                  className={`text-sm font-semibold ${shift.bottleneck ? "text-short" : "text-ok"}`}
                >
                  {shift.bottleneck
                    ? `${shift.bottleneck} slows the line`
                    : "On plan"}
                </span>
              </h3>
              <BarList
                rows={shift.shops.map((row) => ({
                  name: row.shop,
                  value: row.canBuild,
                  target: shift.cars,
                  color: row.shop === shift.bottleneck ? "bg-short" : undefined,
                }))}
                max={shift.plan * 1.12}
                format={formatNumber}
              />
            </div>
          ))}
        </div>
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="panel">
          <h2 className="subtitle">Cars built each day</h2>
          <DayColumns
            rows={week.map((day, index) => ({
              day: dayWithoutMonth(calendar.days[index]),
              value: day.cars,
            }))}
            plan={carsPerDay}
            format={formatNumber}
          />
        </section>
        <section className="panel">
          <h2 className="subtitle">Working hours per car</h2>
          <DayColumns
            rows={week.map((day, index) => ({
              day: dayWithoutMonth(calendar.days[index]),
              value: day.hoursPerCar,
            }))}
            plan={plannedHoursPerCar}
            format={formatNumber}
          />
        </section>
        <section className="panel">
          <h2 className="subtitle">Efficiency by shop today</h2>
          <div className="mt-6">
            <BarList
              rows={now.efficiencyByShop.map((row) => ({
                name: row.shop,
                value: row.efficiency * 100,
              }))}
              max={100}
              format={(value) => `${Math.round(value)}%`}
            />
          </div>
        </section>
      </div>

      <section className="panel mt-4">
        <h2 className="subtitle">How we calculate</h2>
        <ul className="mt-3 max-w-prose list-disc space-y-1 pl-5">
          <li>
            A shift reaches its planned cars when every shop has its minimum
            number of people. With 80% of the minimum in one shop, the whole
            shift builds 80% of the cars.
          </li>
          <li>
            There is no stock of half finished cars between the shops. A real
            factory has some, so it would lose fewer cars on a single bad day.
          </li>
          <li>
            Efficiency is below 100% even on a good day, because shifts plan a
            few spare people.
          </li>
          <li>
            Overtime counts as working time, but it does not add cars here.
          </li>
          <li>Planned cars, people and pay are invented for this demo.</li>
        </ul>
      </section>
    </>
  );
}
