"use client";

import Link from "next/link";
import { AbsenceChart } from "@/components/AbsenceChart";
import { AssemblyHall } from "@/components/AssemblyHall";
import { BarList } from "@/components/BarList";
import { FactoryLine } from "@/components/FactoryLine";
import { Icon, type IconName } from "@/components/Icon";
import { countTeam, getLevel, usePlanner } from "@/components/PlannerProvider";
import { company } from "@/config/company";
import { days, shops, teams, today } from "@/data/factory";
import { weeklyCosts } from "@/lib/costs";
import { carsPerDay, dayOutput } from "@/lib/productivity";
import { formatEuros, formatNumber, plural } from "@/lib/format";

export default function DashboardPage() {
  const { staff, documents, requests } = usePlanner();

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

  const output = dayOutput(staff);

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
        text: `${totalCost > budget ? "over" : "under"} budget this week`,
      },
    ];

  return (
    <>
      <section className="heat relative isolate overflow-hidden rounded-3xl px-4 pt-8 pb-6 text-white sm:px-8">
        <AssemblyHall className="absolute inset-x-0 top-0 -z-10 h-64 w-full text-mist opacity-15 [mask-image:linear-gradient(90deg,transparent_25%,black_70%)]" />
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <p className="text-glow">{days[today]}</p>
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
        <p className="mt-6 border-t border-white/15 pt-4 text-sm text-white/80">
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
              className="panel flex h-full items-center gap-4 hover:border-night"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-night text-glow">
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

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="panel">
          <h2 className="subtitle">Not at work this week</h2>
          <div className="mt-4">
            <AbsenceChart />
          </div>
        </section>
        <section className="panel">
          <h2 className="subtitle">
            {plural(overtime, "overtime hour")} this week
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
                <th className="pl-3 font-medium">Cost this week</th>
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
