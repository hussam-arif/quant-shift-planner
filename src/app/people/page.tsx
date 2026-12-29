"use client";

import { useState } from "react";
import { BarList } from "@/components/BarList";
import { Icon } from "@/components/Icon";
import { OrgChart } from "@/components/OrgChart";
import { PageHeader } from "@/components/PageHeader";
import { usePlanner } from "@/components/PlannerProvider";
import { statusLabels, today } from "@/data/factory";
import {
  countBelow,
  HOURS_PER_DAY,
  payLevels,
  people,
  personById,
  placeOf,
  reportingLine,
  VACATION_DAYS,
} from "@/data/people";
import { vacationUsed } from "@/data/timeOff";
import { dayText } from "@/lib/calendar";
import { costCenterOf, overtimeOf } from "@/lib/costs";
import { formatEuros, formatNumber, plural } from "@/lib/format";

// A bar that shows how many of the 30 vacation days are used.
function VacationBar({
  year,
  used,
  word,
}: {
  year: number;
  used: number;
  word: string;
}) {
  return (
    <div>
      <p className="flex items-baseline justify-between">
        <span className="font-display text-2xl font-semibold">
          {VACATION_DAYS - used}
          <span className="ml-2 font-sans text-base font-normal text-steel">
            {VACATION_DAYS - used === 1 ? "day" : "days"} left in {year}
          </span>
        </span>
        <span className="text-steel">
          {used} {word}
        </span>
      </p>
      <div className="mt-2 h-3 rounded-full bg-track">
        <div
          className="h-3 rounded-full bg-away motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: `${(used / VACATION_DAYS) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default function OrganizationPage() {
  const { personId, setPersonId, staff, documents, requests, calendar } =
    usePlanner();
  const [search, setSearch] = useState("");
  const [notFound, setNotFound] = useState(false);

  const person = personById.get(personId)!;
  const line = reportingLine(personId);
  const below = countBelow(personId);
  const pay = payLevels[person.level - 1];
  const center = costCenterOf(person);
  const employee = staff.find((e) => e.id === personId);
  // Managers have no timesheet, so we show their shop or shift instead.
  const group = staff.filter(
    (e) =>
      (!person.shop || e.shop === person.shop) &&
      (!person.shift || e.shift === person.shift),
  );
  const missing = documents.filter(
    (d) => d.employee.id === personId && !d.received,
  );
  const year = Number(calendar.today.slice(0, 4));

  function find(event: React.FormEvent) {
    event.preventDefault();
    const id = search.trim().toUpperCase();
    setNotFound(!personById.has(id));
    if (personById.has(id)) {
      setPersonId(id);
      setSearch("");
    }
  }

  const facts = [
    ["Works in", placeOf(person)],
    ["Cost center", `${center.id} ${center.name}`],
    ["Pay level", `${pay.level}, ${pay.name}`],
    ["Pay range", `${formatEuros(pay.min)} to ${formatEuros(pay.max)} a year`],
    ...(below > 0 ? [["Leads", plural(below, "person", "people")]] : []),
    ...(employee ? [["Today", statusLabels[employee.week[today]]]] : []),
    [
      "Documents",
      missing.length === 0
        ? "Nothing missing"
        : `Missing: ${missing.map((d) => d.kind.toLowerCase()).join(", ")}`,
    ],
  ];

  return (
    <>
      <PageHeader
        title="Organization"
        text="Click a box to open the level below. The ring shows how many of the people there are at work today."
        figures={[
          { value: formatNumber(people.length), label: "people" },
          {
            value: formatNumber(people.filter((p) => p.level >= 4).length),
            label: "lead a team",
          },
          { value: String(payLevels.length), label: "pay levels" },
        ]}
      />
      <form onSubmit={find} className="mt-6 flex flex-wrap items-center gap-2">
        <input
          aria-label="Employee number"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Find Q10102"
          className="field w-40"
        />
        <button className="button button-main">
          <Icon name="search" className="size-4" />
          Find
        </button>
        <p role="status" className="w-full text-sm">
          {notFound && "Nobody has this number. They go from Q10001 to Q11565."}
        </p>
      </form>

      <section className="panel mt-4">
        <OrgChart />
      </section>

      <section aria-live="polite" className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="panel">
          <div className="flex items-center gap-4">
            <span className="grid size-14 place-items-center rounded-full bg-night-soft text-glow">
              <Icon name="person" className="size-7" />
            </span>
            <div>
              <h2 className="subtitle">{person.job}</h2>
              <p className="text-steel tabular-nums">{person.id}</p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-steel">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="panel">
          <h2 className="subtitle">Reports to</h2>
          {line.length === 1 ? (
            <p className="mt-4 text-steel">
              Nobody. The plant manager is at the top.
            </p>
          ) : (
            <ol className="mt-4">
              {line
                .slice(0, -1)
                .reverse()
                .map((step, index) => (
                  <li key={step.id} className="relative pb-4 pl-7 last:pb-0">
                    <span
                      className={`absolute top-1.5 left-0 size-3 rounded-full ${index === 0 ? "bg-ember" : "bg-mist"}`}
                    />
                    {index < line.length - 2 && (
                      <span className="absolute top-5 bottom-0 left-[5px] w-0.5 bg-line" />
                    )}
                    <button
                      onClick={() => setPersonId(step.id)}
                      className="cursor-pointer text-left underline-offset-4 hover:underline"
                    >
                      <span className="font-medium">{step.job}</span>{" "}
                      <span className="text-steel tabular-nums">{step.id}</span>
                    </button>
                  </li>
                ))}
            </ol>
          )}

          <h2 className="subtitle mt-8">Vacation</h2>
          <div className="mt-4 grid gap-5">
            <VacationBar
              year={year}
              used={vacationUsed(person, year, calendar.today, requests)}
              word="taken or booked"
            />
            <VacationBar
              year={year + 1}
              used={vacationUsed(person, year + 1, calendar.today, requests)}
              word="booked"
            />
          </div>
        </div>

        <div className="panel">
          <h2 className="subtitle">
            {employee ? "Last five working days" : "Today"}
          </h2>
          {employee ? (
            <>
              <ul className="mt-4 grid gap-4">
                {calendar.days.map((date, index) => {
                  const hours = employee.hours[index];
                  return (
                    <li key={date}>
                      <p className="flex justify-between">
                        <span>{dayText(date)}</span>
                        <span className="tabular-nums">
                          {hours > 0
                            ? `${formatNumber(hours)} h`
                            : statusLabels[employee.week[index]]}
                        </span>
                      </p>
                      <div className="relative mt-1.5 h-2 rounded-full bg-track">
                        <div
                          className="h-2 rounded-full bg-work"
                          style={{ width: `${hours * 10}%` }}
                        />
                        <div
                          className="absolute -top-0.5 h-3 w-0.5 bg-white"
                          style={{ left: `${HOURS_PER_DAY * 10}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-5 font-medium">
                {plural(
                  employee.hours.reduce((a, b) => a + b, 0),
                  "hour",
                )}
                , {formatNumber(overtimeOf(employee.hours))} of them overtime
              </p>
              <p className="text-sm text-steel">
                The white line is a normal day of {HOURS_PER_DAY} hours.
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 text-steel">
                What the people below are doing today.
              </p>
              <div className="mt-5">
                <BarList
                  rows={(["present", "sick", "vacation", "open"] as const).map(
                    (status) => ({
                      name: statusLabels[status],
                      value: group.filter((e) => e.week[today] === status)
                        .length,
                    }),
                  )}
                  format={formatNumber}
                />
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
