"use client";

import { useState } from "react";
import { BarList } from "@/components/BarList";
import { PageHeader } from "@/components/PageHeader";
import { usePlanner } from "@/components/PlannerProvider";
import { Segmented } from "@/components/Segmented";
import { payLevels, people } from "@/data/people";
import { rangeText } from "@/lib/calendar";
import { costRules, weeklyCosts } from "@/lib/costs";
import { formatEuros, formatNumber } from "@/lib/format";

const periods = ["Week", "Month"] as const;
const WEEKS_PER_MONTH = costRules.weeksPerYear / 12;

// We hide the median of small groups, so nobody can guess one person's pay.
const SMALLEST_GROUP = 5;

const parts = [
  { key: "base", name: "Base pay", color: "bg-work" },
  { key: "premium", name: "Late and night premium", color: "bg-open" },
  { key: "overtime", name: "Overtime", color: "bg-sick" },
  { key: "employer", name: "Employer share", color: "bg-away" },
] as const;

// The pay range chart goes from 30,000 to 190,000 euros.
const PAY_START = 30000;
const PAY_END = 190000;
const payPosition = (pay: number) =>
  `${((pay - PAY_START) / (PAY_END - PAY_START)) * 100}%`;

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

const percent = (value: number) => `${formatNumber(value * 100)}%`;

export default function CostsPage() {
  const { staff, calendar } = usePlanner();
  const [period, setPeriod] = useState<(typeof periods)[number]>("Week");
  const factor = period === "Week" ? 1 : WEEKS_PER_MONTH;

  const centers = weeklyCosts(staff);
  const sum = (
    key:
      | "base"
      | "premium"
      | "overtime"
      | "employer"
      | "total"
      | "budget"
      | "sickPay"
      | "headcount",
  ) => centers.reduce((total, center) => total + center[key], 0);
  const total = sum("total") * factor;
  const difference = (sum("total") - sum("budget")) * factor;

  return (
    <>
      <PageHeader
        title={`${formatEuros(total)} for people in ${period === "Week" ? "five days" : "a month"}`}
        text={`${period === "Week" ? `The working days from ${rangeText(calendar.days)}.` : `At the speed of the last five working days, ${rangeText(calendar.days)}.`} The costs follow the timesheets. Change the hours on the Attendance page and these numbers move.`}
        figures={[
          {
            value: formatEuros(Math.abs(difference)),
            label: difference > 0 ? "over budget" : "under budget",
          },
          { value: formatEuros(sum("overtime") * factor), label: "overtime" },
          {
            value: formatEuros(sum("sickPay") * factor),
            label: "paid while sick",
          },
        ]}
      />
      <div className="mt-6">
        <Segmented
          label="Period"
          options={periods}
          value={period}
          onChange={setPeriod}
        />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <section className="panel">
          <h2 className="subtitle">Cost centers</h2>
          <p className="mt-1 text-steel">The white line is the budget.</p>
          <div className="mt-6">
            <BarList
              rows={centers.map((center) => {
                const over = (center.total - center.budget) * factor;
                return {
                  name: `${center.id} ${center.name}`,
                  value: center.total * factor,
                  target: center.budget * factor,
                  note: `${formatEuros(Math.abs(over))} ${over > 0 ? "over" : "under"}`,
                  noteColor: over > 0 ? "text-short" : "text-ok",
                };
              })}
              format={formatEuros}
            />
          </div>
        </section>

        <section className="panel">
          <h2 className="subtitle">What the money is for</h2>
          <p className="mt-1 text-steel">
            {formatEuros(sum("sickPay") * factor)} of the base pay went to
            people who were sick.
          </p>
          <div className="mt-6">
            <div className="flex h-8 gap-0.5" aria-hidden="true">
              {parts.map((part) => (
                <div
                  key={part.key}
                  className={`rounded-md motion-safe:transition-[flex-grow] ${part.color}`}
                  style={{ flexGrow: sum(part.key), flexBasis: 0 }}
                />
              ))}
            </div>
            <table className="mt-4 w-full">
              <tbody>
                {parts.map((part) => (
                  <tr key={part.key} className="border-b border-line">
                    <td className="py-2.5">
                      <span
                        className={`mr-2.5 inline-block size-3 rounded-full ${part.color}`}
                      />
                      {part.name}
                    </td>
                    <td className="pl-3 text-right tabular-nums">
                      {percent(sum(part.key) / sum("total"))}
                    </td>
                    <td className="pl-3 text-right tabular-nums">
                      {formatEuros(sum(part.key) * factor)}
                    </td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="pt-2.5">Total</td>
                  <td />
                  <td className="pt-2.5 text-right tabular-nums">
                    {formatEuros(total)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="panel mt-4">
        <h2 className="subtitle">Payroll by cost center</h2>
        <div className="relative mt-4 overflow-x-auto">
          <table className="w-full text-right tabular-nums">
            <thead className="text-sm text-steel">
              <tr className="border-b border-line">
                <th className="py-2 text-left font-medium">Cost center</th>
                <th className="px-3 font-medium">People</th>
                <th className="px-3 font-medium">Base pay</th>
                <th className="px-3 font-medium">Premium</th>
                <th className="px-3 font-medium">Overtime</th>
                <th className="px-3 font-medium">Employer share</th>
                <th className="pl-3 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {[
                ...centers,
                {
                  id: "",
                  name: "Whole factory",
                  headcount: sum("headcount"),
                  base: sum("base"),
                  premium: sum("premium"),
                  overtime: sum("overtime"),
                  employer: sum("employer"),
                  total: sum("total"),
                },
              ].map((center) => (
                <tr
                  key={center.name}
                  className="border-b border-line last:border-0 last:font-semibold"
                >
                  <td className="py-2.5 text-left whitespace-nowrap">
                    {center.id} {center.name}
                  </td>
                  <td className="px-3">{formatNumber(center.headcount)}</td>
                  {(
                    [
                      "base",
                      "premium",
                      "overtime",
                      "employer",
                      "total",
                    ] as const
                  ).map((key) => (
                    <td key={key} className="px-3 last:pr-0">
                      {formatEuros(center[key] * factor)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel mt-4">
        <h2 className="subtitle">Pay ranges</h2>
        <p className="mt-1 max-w-prose text-steel">
          Yearly base pay for each level, on a scale from{" "}
          {formatEuros(PAY_START)} to {formatEuros(PAY_END)}. The dot is the
          median, the pay in the middle of the group. It is hidden for groups
          under {SMALLEST_GROUP} people, so nobody can guess one person&apos;s
          pay.
        </p>
        <ul className="mt-4">
          {payLevels.map((level) => {
            const salaries = people
              .filter((person) => person.level === level.level)
              .map((person) => person.salary);
            const middle =
              salaries.length >= SMALLEST_GROUP ? median(salaries) : null;
            return (
              <li
                key={level.level}
                className="grid items-center gap-x-6 gap-y-1 border-b border-line py-3 last:border-0 sm:grid-cols-[13rem_1fr_12rem]"
              >
                <span>
                  <span className="font-medium">
                    {level.level} {level.name}
                  </span>
                  <span className="ml-2 text-sm text-steel">
                    {formatNumber(salaries.length)}
                  </span>
                </span>
                <div className="relative h-3 rounded-full bg-track">
                  <div
                    className="absolute h-3 rounded-full bg-work"
                    style={{
                      left: payPosition(level.min),
                      right: `calc(100% - ${payPosition(level.max)})`,
                    }}
                  />
                  {middle && (
                    <div
                      className="absolute -top-0.5 size-4 -translate-x-1/2 rounded-full border-2 border-card bg-white"
                      style={{ left: payPosition(middle) }}
                    />
                  )}
                </div>
                <span className="text-sm tabular-nums sm:text-right">
                  {formatEuros(level.min)} to {formatEuros(level.max)}
                  <span className="block text-steel">
                    {middle ? `Median ${formatEuros(middle)}` : "Median hidden"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel mt-4">
        <h2 className="subtitle">How we calculate</h2>
        <ul className="mt-3 max-w-prose list-disc space-y-1 pl-5">
          <li>
            Weekly base pay is the yearly pay divided by{" "}
            {costRules.weeksPerYear}. A month is the week times{" "}
            {costRules.weeksPerYear}, divided by 12.
          </li>
          <li>
            Late shifts earn {percent(costRules.premium.Late)} more and night
            shifts {percent(costRules.premium.Night)} more, for the days people
            were present.
          </li>
          <li>
            Overtime starts after 7.5 hours a day and is paid{" "}
            {percent(costRules.overtimeFactor - 1)} better.
          </li>
          <li>
            The employer share for social insurance is{" "}
            {percent(costRules.employerShare)} of all pay.
          </li>
          <li>
            All pay, budgets and percentages are invented for this demo. They
            are not a pay benchmark.
          </li>
        </ul>
      </section>
    </>
  );
}
