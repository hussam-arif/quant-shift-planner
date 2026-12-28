"use client";

import { useState } from "react";
import { Pager } from "@/components/Pager";
import { PageHeader } from "@/components/PageHeader";
import { PersonLink } from "@/components/PersonLink";
import { countTeam, getLevel, usePlanner } from "@/components/PlannerProvider";
import { Segmented } from "@/components/Segmented";
import { StaffingBar } from "@/components/StaffingBar";
import {
  days,
  shifts,
  shops,
  statusLabels,
  teams,
  today,
  type Employee,
  type Shop,
  type Status,
} from "@/data/factory";
import { HOURS_PER_DAY } from "@/data/people";
import { overtimeOf } from "@/lib/costs";
import { formatNumber } from "@/lib/format";

const ROWS_PER_PAGE = 15;

// Who to show. Each one is a rule that says yes or no for an employee.
const views = {
  Everyone: () => true,
  "No check-in today": (employee: Employee) => employee.week[today] === "open",
  "Away this week": (employee: Employee) =>
    employee.week.some((status) => status !== "present"),
};
type View = keyof typeof views;

const sheets = ["Status", "Hours"] as const;

// 4, 4.5, 5 and so on up to 10, the longest working day we allow.
const hourOptions = Array.from({ length: 13 }, (_, index) => 4 + index / 2);

const statusColors: Record<Status, string> = {
  present: "border-line bg-white/5",
  sick: "border-sick/30 bg-sick/30 font-semibold",
  vacation: "border-away/30 bg-away/30 font-semibold",
  open: "border-open bg-tight-lit font-semibold text-night",
};

const dotColors: Record<Status, string> = {
  present: "bg-work",
  sick: "bg-sick",
  vacation: "bg-away",
  open: "bg-open",
};

export default function AttendancePage() {
  const { staff, shop, setShop, shift, setShift, setStatus, setHours } =
    usePlanner();
  const [sheet, setSheet] = useState<(typeof sheets)[number]>("Status");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("Everyone");
  const [page, setPage] = useState(0);

  const team = teams.find((t) => t.shop === shop && t.shift === shift)!;
  const count = countTeam(staff, team);

  const overtimes = staff
    .filter((employee) => employee.shop === shop && employee.shift === shift)
    .map((employee) => overtimeOf(employee.hours));
  const shiftOvertime = overtimes.reduce((a, b) => a + b, 0);
  const withOvertime = overtimes.filter((hours) => hours > 0).length;

  // Like a WHERE clause: only the rows that match all filters.
  const rows = staff.filter(
    (employee) =>
      employee.shop === shop &&
      employee.shift === shift &&
      employee.id.toLowerCase().includes(search.trim().toLowerCase()) &&
      views[view](employee),
  );
  const pageCount = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = rows.slice(
    currentPage * ROWS_PER_PAGE,
    (currentPage + 1) * ROWS_PER_PAGE,
  );

  return (
    <>
      <PageHeader
        title="Attendance"
        text="Status shows who is here. Hours is the timesheet of the week, with overtime. Click an employee number to see the person."
        figures={(
          [
            ["present", "present today"],
            ["sick", "sick"],
            ["vacation", "on vacation"],
            ["open", "not checked in"],
          ] as const
        ).map(([status, label]) => ({
          value: formatNumber(
            staff.filter((e) => e.week[today] === status).length,
          ),
          label,
        }))}
      />

      <div className="mt-6">
        <Segmented
          label="Sheet"
          options={sheets}
          value={sheet}
          onChange={setSheet}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4">
        <label className="font-medium">
          Shop
          <select
            value={shop}
            onChange={(event) => {
              setShop(event.target.value as Shop);
              setPage(0);
            }}
            className="field mt-1 block "
          >
            {shops.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <Segmented
          label="Shift"
          options={shifts}
          value={shift}
          onChange={(name) => {
            setShift(name);
            setPage(0);
          }}
        />
        <label className="font-medium">
          Employee number
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Q10001"
            className="field mt-1 block w-36 "
          />
        </label>
        <label className="font-medium">
          Show
          <select
            value={view}
            onChange={(event) => {
              setView(event.target.value as View);
              setPage(0);
            }}
            className="field mt-1 block "
          >
            {Object.keys(views).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>

      {sheet === "Hours" && (
        <p className="panel mt-6">
          <span className="font-display text-4xl font-semibold">
            {formatNumber(shiftOvertime)}
          </span>{" "}
          overtime hours in this shift this week, from {withOvertime} of{" "}
          {team.planned} people. A normal day has {HOURS_PER_DAY} hours.
        </p>
      )}
      {sheet === "Status" && (
        <div className="panel mt-6 grid items-center gap-x-10 gap-y-3 sm:grid-cols-[auto_1fr]">
          <p>
            <span className="font-display text-4xl font-semibold tabular-nums">
              {count.present}
            </span>{" "}
            of {team.planned} present today, minimum {team.minimum}
          </p>
          <StaffingBar
            present={count.present}
            planned={team.planned}
            minimum={team.minimum}
            level={getLevel(count.present, team.minimum)}
          />
        </div>
      )}

      <div className="panel relative mt-4 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-steel">
              <th className="py-2 pr-4 font-medium">Employee</th>
              {days.map((day, index) => (
                <th key={day} className="px-1 font-medium whitespace-nowrap">
                  {index === today ? `Today, ${day}` : day}
                </th>
              ))}
              {sheet === "Hours" && (
                <>
                  <th className="px-3 text-right font-medium">Worked</th>
                  <th className="pl-3 text-right font-medium">Overtime</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {visible.map((employee) => (
              <tr key={employee.id} className="border-b border-line">
                <td className="py-1.5 pr-4">
                  <PersonLink id={employee.id} />
                </td>
                {employee.week.map((status, day) => (
                  <td key={day} className="px-1 py-1.5">
                    {sheet === "Status" ? (
                      <select
                        aria-label={`${employee.id}, ${days[day]}`}
                        value={status}
                        onChange={(event) =>
                          setStatus(
                            employee.id,
                            day,
                            event.target.value as Status,
                          )
                        }
                        className={`h-9 w-full min-w-30 cursor-pointer rounded-full border px-3 ${statusColors[status]}`}
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option
                            key={value}
                            value={value}
                            className="bg-white text-night"
                          >
                            {label}
                          </option>
                        ))}
                      </select>
                    ) : status === "present" ? (
                      <select
                        aria-label={`Hours of ${employee.id}, ${days[day]}`}
                        value={employee.hours[day]}
                        onChange={(event) =>
                          setHours(employee.id, day, Number(event.target.value))
                        }
                        className={`h-9 w-full min-w-20 cursor-pointer rounded-full border bg-white/5 px-3 tabular-nums ${
                          employee.hours[day] > HOURS_PER_DAY
                            ? "border-work font-semibold"
                            : "border-line"
                        }`}
                      >
                        {hourOptions.map((hours) => (
                          <option key={hours} value={hours}>
                            {hours} h
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="flex h-9 min-w-20 items-center gap-2 px-2 text-sm">
                        <span
                          className={`size-2.5 rounded-full ${dotColors[status]}`}
                        />
                        {statusLabels[status]}
                      </span>
                    )}
                  </td>
                ))}
                {sheet === "Hours" && (
                  <>
                    <td className="px-3 text-right tabular-nums">
                      {formatNumber(employee.hours.reduce((a, b) => a + b, 0))}
                    </td>
                    <td className="pl-3 text-right font-semibold tabular-nums">
                      {formatNumber(overtimeOf(employee.hours))}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-6">
            Nobody in this shift matches. Choose Everyone under Show, or clear
            the employee number.
          </p>
        )}
      </div>

      <Pager page={currentPage} pageCount={pageCount} onChange={setPage} />
    </>
  );
}
