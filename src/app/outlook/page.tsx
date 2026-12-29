"use client";

import Link from "next/link";
import { usePlanner } from "@/components/PlannerProvider";
import { PageHeader } from "@/components/PageHeader";
import { spareColor, spareText } from "@/components/spareColor";
import { addDays, dayText, shortDate, WORKDAYS } from "@/lib/calendar";
import { formatNumber, plural } from "@/lib/format";

export default function OutlookPage() {
  const { outlook, calendar, setShop, setShift, setBlock } = usePlanner();
  const weekCount = calendar.weeks.length;

  // For each shift and week we show the thinnest day, like MIN(spare) GROUP BY week.
  const rows = outlook.map(({ team, weeks }) => ({
    team,
    name: `${team.shop}, ${team.shift}`,
    lowest: weeks.map((days) =>
      days.reduce((a, b) => (b.spare < a.spare ? b : a)),
    ),
  }));
  const isShort = (row: (typeof rows)[number]) =>
    row.lowest.filter((day) => day.spare < 0).length;
  const short = rows.filter((row) => isShort(row) > 0);
  const always = short.filter((row) => isShort(row) === weekCount);
  const worst = rows
    .flatMap((row) => row.lowest.map((day) => ({ ...day, name: row.name })))
    .reduce((a, b) => (b.spare < a.spare ? b : a));

  // The average share of people on vacation in each week.
  const vacation = calendar.weeks.map((_, week) => {
    const days = outlook.flatMap((row) => row.weeks[week]);
    const people = outlook.reduce(
      (sum, row) => sum + row.team.planned * row.weeks[week].length,
      0,
    );
    return days.reduce((sum, day) => sum + day.vacation, 0) / people;
  });

  // Opens the attendance page on the five days with this date.
  function open(row: (typeof rows)[number], date: string) {
    setShop(row.team.shop);
    setShift(row.team.shift);
    setBlock(Math.floor(calendar.later.indexOf(date) / WORKDAYS) + 1);
  }

  return (
    <>
      <PageHeader
        title={
          short.length === 0
            ? `Enough people for the next ${weekCount} weeks`
            : `${short.length} of ${rows.length} shifts will be short in the next ${weekCount} weeks`
        }
        text={`From ${dayText(calendar.weeks[0])} to ${dayText(addDays(calendar.weeks[weekCount - 1], 4))}. The dates move forward by themselves.`}
        figures={
          worst.spare < 0
            ? [
                { value: `${-worst.spare} people`, label: "biggest gap" },
                { value: dayText(worst.date), label: worst.name },
              ]
            : []
        }
      />

      <section className="panel mt-6">
        <h2 className="subtitle">Spare people on the thinnest day</h2>
        <p className="mt-1 max-w-prose text-steel">
          How many people we expect above the minimum, for each week. Click a
          number to see who is planned.
        </p>
        <div className="relative mt-4 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-line text-steel">
                <th className="py-2 pr-4 text-left font-medium">Week of</th>
                {calendar.weeks.map((monday) => (
                  <th
                    key={monday}
                    className="min-w-20 px-1 text-center font-medium whitespace-nowrap"
                  >
                    {shortDate(monday)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.name}
                  className={
                    row.team.shift === "Night" ? "border-b border-line" : ""
                  }
                >
                  <th
                    scope="row"
                    className="py-1 pr-4 text-left font-normal whitespace-nowrap"
                  >
                    {row.name}
                  </th>
                  {row.lowest.map((day) => (
                    <td key={day.date} className="p-0.5">
                      <Link
                        href="/attendance"
                        onClick={() => open(row, day.date)}
                        title={`${dayText(day.date)}: ${day.present} of ${row.team.planned} expected, minimum ${row.team.minimum}`}
                        className={`block rounded-lg py-2 text-center text-sm font-semibold whitespace-nowrap tabular-nums hover:ring-2 hover:ring-white ${spareColor(day.spare)}`}
                      >
                        {spareText(day.spare)}
                      </Link>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="text-steel">
                <th
                  scope="row"
                  className="pt-3 pr-4 text-left font-normal whitespace-nowrap"
                >
                  On vacation
                </th>
                {vacation.map((share, week) => (
                  <td
                    key={calendar.weeks[week]}
                    className="pt-3 text-center tabular-nums"
                  >
                    {formatNumber(share * 100)}%
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="panel">
          <h2 className="subtitle">What this means</h2>
          {always.length > 0 ? (
            <>
              <p className="mt-2 max-w-prose">
                {plural(always.length, "shift is", "shifts are")} short in every
                one of the {weekCount} weeks:
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {always.map((row) => (
                  <li
                    key={row.name}
                    className="rounded-full bg-short px-3 py-1 text-sm font-semibold text-night"
                  >
                    {row.name}
                  </li>
                ))}
              </ul>
              <p className="mt-3 max-w-prose text-steel">
                Overtime helps for a week, not for {weekCount}. These shifts
                need more people, or fewer sick days.
              </p>
            </>
          ) : (
            <p className="mt-2 max-w-prose">
              No shift is short in every week. Moving people, or a later
              vacation, can close the gaps.
            </p>
          )}
        </section>
        <section className="panel">
          <h2 className="subtitle">How we calculate</h2>
          <ul className="mt-3 grid max-w-prose list-disc gap-2 pl-5 text-steel">
            <li>
              Expected people are the planned people, minus vacation, minus the
              sick people we expect.
            </li>
            <li>
              We expect as many sick people as on an average day of the last
              five working days. This is a simple rule, not a statistical
              forecast.
            </li>
            <li>Vacation requests count from the moment you approve them.</li>
            <li>Weekends and public holidays in Brandenburg are left out.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
