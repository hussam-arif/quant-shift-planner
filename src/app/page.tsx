"use client";

import Link from "next/link";
import { AbsenceChart } from "@/components/AbsenceChart";
import { BarList } from "@/components/BarList";
import { FactoryLine } from "@/components/FactoryLine";
import { Icon, type IconName } from "@/components/Icon";
import { countTeam, getLevel, usePlanner } from "@/components/PlannerProvider";
import { company } from "@/config/company";
import { shops, today } from "@/data/factory";
import { dayText, longDate } from "@/lib/calendar";
import { weeklyCosts } from "@/lib/costs";
import { carsPerDay, dayOutput } from "@/lib/productivity";
import { formatEuros, formatNumber, plural } from "@/lib/format";

export default function DashboardPage() {
  const { staff, teams, documents, requests, calendar, outlook } = usePlanner();

  // One row for each team, with today's numbers added.
  const rows = teams.map((team) => {
    const count = countTeam(staff, team);
    return { ...team, ...count, level: getLevel(count.present, team.minimum) };
  });
  const short = rows.filter((row) => row.level === "short").length;

  const costs = weeklyCosts(staff);
  const costOf = (name: string) =>
    costs.find((center) => center.name === name)!;
  const totalCost = costs.reduce((sum, center) => sum + center.total, 0);
  const budget = costs.reduce((sum, center) => sum + center.budget, 0);
  const overtime = costs.reduce((sum, center) => sum + center.overtimeHours, 0);

  const output = dayOutput(staff, teams);

  // What needs a decision today, with a link to the page where you do it.
  const noCheckIn = rows.reduce((sum, row) => sum + row.open, 0);
  const waiting = requests.filter((r) => r.status === "waiting").length;
  const overdue = documents.filter(
    (d) => !d.received && d.dueDay < today,
  ).length;
  const tasks: { href: string; icon: IconName; value: string; text: string }[] =
    [
      {
        href: "/attendance",
        icon: "attendance",
        value: formatNumber(noCheckIn),
        text: `${noCheckIn === 1 ? "person has" : "people have"} not checked in`,
      },
      {
        href: "/time-off",
        icon: "timeOff",
        value: formatNumber(waiting),
        text: `vacation ${waiting === 1 ? "request" : "requests"} to decide`,
      },
      {
        href: "/documents",
        icon: "documents",
        value: formatNumber(overdue),
        text: `${overdue === 1 ? "document is" : "documents are"} overdue`,
      },
      {
        href: "/costs",
        icon: "costs",
        value: formatEuros(Math.abs(totalCost - budget)),
        text: `${totalCost > budget ? "over" : "under"} budget in five days`,
      },
    ];

  // The next weeks: which shifts will be short, and which one comes first.
  const shortLater = outlook.filter((row) =>
    row.weeks.some((days) => days.some((day) => day.spare < 0)),
  );
  const shortDays = shortLater
    .flatMap((row) =>
      row.weeks.flat().map((day) => ({ ...day, team: row.team })),
    )
    .filter((day) => day.spare < 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.spare - b.spare);
  const first = shortDays[0];

  return (
    <>
      <section className="heat rounded-3xl border border-white/10 [--heat-base:linear-gradient(rgb(23_18_31/0.6),rgb(23_18_31/0.94)_40%)] px-4 pt-8 pb-6 text-white sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <p className="text-glow">
              {calendar.closed
                ? `The factory is closed today. Last working day: ${dayText(calendar.today)}`
                : `Today, ${dayText(calendar.today)}`}
            </p>
            <h1 className="mt-1 max-w-2xl font-display text-3xl font-semibold tracking-tight text-balance lg:text-5xl">
              {short === 0
                ? "Every shift has enough people"
                : `${short} of ${rows.length} shifts ${short === 1 ? "needs" : "need"} more people`}
            </h1>
            <p className="mt-3 text-mist">{company.story}</p>
          </div>
          <Link
            href="/productivity"
            className="group rounded-2xl bg-night-soft px-6 py-4"
          >
            <span className="font-display text-4xl font-semibold tracking-tight text-glow">
              {formatNumber(output.cars)}
            </span>
            <span className="ml-2 text-lg">of {carsPerDay} cars today</span>
            <span className="mt-1 flex items-center gap-1 text-mist group-hover:text-white">
              See what slows the line
              <Icon name="next" className="size-4" />
            </span>
          </Link>
        </div>

        <div className="mt-12">
          <FactoryLine teams={rows} />
        </div>
        <p className="mt-6 border-t border-white/15 pt-4 text-sm text-mist">
          Each dial has three rings: early outside, late in the middle, night
          inside. A full ring means everyone planned is here. The white tick is
          the minimum. Click a shift to open its attendance sheet.
        </p>
      </section>

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tasks.map((task) => (
          <li key={task.href}>
            <Link
              href={task.href}
              className="panel flex h-full items-center gap-4 hover:border-mist"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-night-soft text-glow">
                <Icon name={task.icon} />
              </span>
              <span>
                <span className="block font-display text-2xl leading-tight font-semibold tracking-tight">
                  {task.value}
                </span>
                <span className="text-steel">{task.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href="/outlook"
        className="panel mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 hover:border-mist"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-night-soft text-glow">
          <Icon name="outlook" />
        </span>
        <span className="flex-1">
          <span className="block font-display text-xl font-semibold tracking-tight">
            {first
              ? `${plural(shortLater.length, "shift")} will be short in the next ${calendar.weeks.length} weeks`
              : `Enough people for the next ${calendar.weeks.length} weeks`}
          </span>
          {first && (
            <span className="text-steel">
              It starts on {longDate(first.date)}: {first.team.shop},{" "}
              {first.team.shift}, {-first.spare} too few.
            </span>
          )}
        </span>
        <Icon name="next" className="size-5" />
      </Link>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="panel">
          <h2 className="subtitle">Not at work, last five working days</h2>
          <div className="mt-4">
            <AbsenceChart />
          </div>
        </section>
        <section className="panel">
          <h2 className="subtitle">
            {plural(overtime, "overtime hour")} in five working days
          </h2>
          <div className="mt-6">
            <BarList
              rows={shops.map((shop) => ({
                name: shop,
                value: costOf(shop).overtimeHours,
              }))}
              format={(value) => `${formatNumber(value)} h`}
            />
          </div>
        </section>
      </div>

      <section className="panel mt-4">
        <h2 className="subtitle">Today by shop</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right tabular-nums">
            <thead className="text-steel">
              <tr className="border-b border-line">
                <th className="py-2 text-left font-medium">Shop</th>
                <th className="px-3 font-medium">Planned</th>
                <th className="px-3 font-medium">Present</th>
                <th className="px-3 font-medium">Sick</th>
                <th className="px-3 font-medium">Vacation</th>
                <th className="px-3 font-medium">No check-in</th>
                <th className="pl-3 font-medium">Cost, five days</th>
              </tr>
            </thead>
            <tbody>
              {[...shops, "All shops" as const].map((name) => {
                const group = rows.filter(
                  (row) => name === "All shops" || row.shop === name,
                );
                const sum = (
                  key: "planned" | "present" | "sick" | "vacation" | "open",
                ) => group.reduce((total, row) => total + row[key], 0);
                return (
                  <tr
                    key={name}
                    className="border-b border-line last:border-0 last:font-semibold"
                  >
                    <td className="py-3 text-left">{name}</td>
                    <td className="px-3">{formatNumber(sum("planned"))}</td>
                    <td className="px-3">{formatNumber(sum("present"))}</td>
                    <td className="px-3">{sum("sick")}</td>
                    <td className="px-3">{sum("vacation")}</td>
                    <td className="px-3">{sum("open")}</td>
                    <td className="pl-3">
                      {formatEuros(
                        name === "All shops"
                          ? totalCost - costOf("Management").total
                          : costOf(name).total,
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
