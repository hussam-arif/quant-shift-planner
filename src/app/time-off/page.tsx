"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Pager } from "@/components/Pager";
import { PageHeader } from "@/components/PageHeader";
import { PersonLink } from "@/components/PersonLink";
import { usePlanner } from "@/components/PlannerProvider";
import { Segmented } from "@/components/Segmented";
import { spareColor, spareText } from "@/components/spareColor";
import { personById, placeOf, VACATION_DAYS } from "@/data/people";
import {
  periodText,
  vacationUsed,
  requestLength,
  type RequestStatus,
  type TimeOffRequest,
} from "@/data/timeOff";
import {
  dayText,
  longDate,
  mondayOf,
  weekdayName,
  workdaysOfWeek,
} from "@/lib/calendar";
import { plural } from "@/lib/format";

const tabs = ["Waiting", "Approved", "Declined"] as const;
type Tab = (typeof tabs)[number];
const ROWS_PER_PAGE = 6;
const statusOf = (tab: Tab) => tab.toLowerCase() as RequestStatus;

export default function TimeOffPage() {
  const { requests, outlook, calendar, decide, addRequest } = usePlanner();
  const [tab, setTab] = useState<Tab>("Waiting");
  const [page, setPage] = useState(0);
  const [number, setNumber] = useState("");
  // The week we look at below, and the days in the form. Null means not chosen yet.
  const [chosenWeek, setWeek] = useState<string | null>(null);
  const [chosenFrom, setFrom] = useState<string | null>(null);
  const [chosenTo, setTo] = useState<string | null>(null);
  const week = chosenWeek ?? calendar.requestWeek;
  const weekDays = workdaysOfWeek(week);
  const from = chosenFrom ?? weekDays[0];
  const to = chosenTo ?? weekDays[weekDays.length - 1];
  const [message, setMessage] = useState("");

  const count = (name: Tab) =>
    requests.filter((request) => request.status === statusOf(name)).length;
  const rows = requests.filter((request) => request.status === statusOf(tab));
  const pageCount = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = rows.slice(
    currentPage * ROWS_PER_PAGE,
    (currentPage + 1) * ROWS_PER_PAGE,
  );
  const waiting = count("Waiting");

  // Spare people for each day in the week of this request, before we say yes.
  // Empty when that week has already started.
  function spareOf(request: TimeOffRequest) {
    const person = personById.get(request.employeeId);
    const index = calendar.weeks.indexOf(mondayOf(request.from));
    return (
      outlook.find(
        ({ team }) =>
          team.shop === person?.shop && team.shift === person?.shift,
      )?.weeks[index] ?? []
    );
  }

  // Days left in the year of the request, after everything booked or approved.
  function daysLeft(request: TimeOffRequest) {
    const person = personById.get(request.employeeId)!;
    const year = Number(request.from.slice(0, 4));
    return VACATION_DAYS - vacationUsed(person, year, calendar.today, requests);
  }

  function sendRequest(event: React.FormEvent) {
    event.preventDefault();
    const id = number.trim().toUpperCase();
    const person = personById.get(id);
    if (!person?.shift || person.level > 4) {
      setMessage(
        "No shift worker has this number. Numbers go from Q10001 to Q11565.",
      );
    } else if (to < from) {
      setMessage("The last day is before the first day. Change one of them.");
    } else if (
      requests.some(
        (r) =>
          r.employeeId === id &&
          r.status !== "declined" &&
          r.from <= to &&
          from <= r.to,
      )
    ) {
      setMessage(`${id} already has a request for these days.`);
    } else {
      addRequest(id, from, to);
      setTab("Waiting");
      setPage(0);
      setNumber("");
      setMessage(`Request added for ${id}. It is first in the list.`);
    }
  }

  return (
    <>
      <PageHeader
        title={
          waiting === 0
            ? "Every vacation request is decided"
            : `${plural(waiting, "vacation request")} to decide`
        }
        text={`Most are for the week of ${longDate(calendar.requestWeek)}. Before you approve, you see what it does to the shift.`}
        figures={[
          { value: String(count("Approved")), label: "approved" },
          { value: String(count("Declined")), label: "declined" },
          {
            value: String(
              outlook.filter((row) => row.weeks[1].some((day) => day.spare < 0))
                .length,
            ),
            label: "shifts too thin that week",
          },
        ]}
      />

      <div className="mt-6">
        <Segmented
          label="Show"
          options={tabs}
          value={tab}
          onChange={(name) => {
            setTab(name);
            setPage(0);
          }}
          counts={{
            Waiting: waiting,
            Approved: count("Approved"),
            Declined: count("Declined"),
          }}
        />
      </div>

      <ul className="mt-4 grid gap-3">
        {visible.map((request) => {
          const person = personById.get(request.employeeId)!;
          const length = requestLength(request);
          const left = daysLeft(request);
          const spare = spareOf(request);
          // The day with the fewest spare people if we say yes.
          const asked = spare.filter(
            (day) => request.from <= day.date && day.date <= request.to,
          );
          const worst = Math.min(...asked.map((day) => day.spare)) - 1;
          const isWaiting = request.status === "waiting";
          const tooFewDays = length > left;
          return (
            <li
              key={request.id}
              className="panel grid items-center gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-[1.1fr_1.5fr_1.2fr_auto]"
            >
              <div className="flex items-center gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-track text-steel">
                  <Icon name="person" />
                </span>
                <div>
                  <PersonLink id={request.employeeId} />
                  <p className="text-sm text-steel">{placeOf(person)}</p>
                  <p className="text-sm text-steel">
                    Decided by {person.managerId}
                  </p>
                </div>
              </div>

              {/* The week as five boxes. The asked days show the spare people. */}
              <div>
                <p className="font-medium">
                  {periodText(request)}, {plural(length, "day")}
                </p>
                <div className="mt-2 flex gap-1.5" aria-hidden="true">
                  {workdaysOfWeek(mondayOf(request.from)).map((date) => {
                    const isAsked = request.from <= date && date <= request.to;
                    const after = spare.find((day) => day.date === date);
                    return (
                      <span
                        key={date}
                        className={`grid h-9 min-w-fit flex-1 place-items-center whitespace-nowrap rounded-lg text-sm font-semibold tabular-nums ${
                          isAsked
                            ? isWaiting && after
                              ? spareColor(after.spare - 1)
                              : "bg-away text-night"
                            : "bg-pearl font-normal text-steel"
                        }`}
                      >
                        {weekdayName(date)}
                        {isAsked && isWaiting && after && ` ${after.spare - 1}`}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                {isWaiting && asked.length === 0 && (
                  <p className="text-steel">This week has already started.</p>
                )}
                {isWaiting && asked.length > 0 && (
                  <>
                    <p
                      className={`font-semibold ${
                        worst < 0
                          ? "text-short"
                          : worst <= 2
                            ? "text-tight"
                            : "text-ok"
                      }`}
                    >
                      {worst < 0
                        ? `Shift would be ${-worst} below minimum`
                        : `Shift keeps ${worst} spare`}
                    </p>
                    <p
                      className={`text-sm ${tooFewDays ? "font-semibold text-short" : "text-steel"}`}
                    >
                      {tooFewDays
                        ? `Only ${plural(Math.max(0, left), "vacation day")} left`
                        : `${plural(left, "vacation day")} left`}
                    </p>
                  </>
                )}
              </div>

              <div className="flex gap-2 lg:justify-end">
                {isWaiting ? (
                  <>
                    <button
                      onClick={() => decide(request.id, "approved")}
                      className="button button-main"
                    >
                      <Icon name="check" className="size-4" />
                      Approve
                    </button>
                    <button
                      onClick={() => decide(request.id, "declined")}
                      className="button"
                    >
                      <Icon name="close" className="size-4" />
                      Decline
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => decide(request.id, "waiting")}
                    className="button"
                  >
                    <Icon name="undo" className="size-4" />
                    Decide again
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {visible.length === 0 && (
          <li className="panel">
            {tab === "Waiting"
              ? "Nothing is waiting. Add a request below to try it."
              : `Nothing is ${tab.toLowerCase()} yet.`}
          </li>
        )}
      </ul>

      <Pager page={currentPage} pageCount={pageCount} onChange={setPage} />

      <section className="panel mt-8">
        <h2 className="subtitle">Add a request</h2>
        <form
          onSubmit={sendRequest}
          className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-4"
        >
          <label className="font-medium">
            Employee number
            <input
              required
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              placeholder="Q10102"
              className="field mt-1 block w-36 "
            />
          </label>
          <label className="font-medium">
            Week of
            <select
              value={week}
              onChange={(event) => {
                setWeek(event.target.value);
                setFrom(null);
                setTo(null);
              }}
              className="field mt-1 block"
            >
              {calendar.weeks.map((monday) => (
                <option key={monday} value={monday}>
                  {longDate(monday)}
                </option>
              ))}
            </select>
          </label>
          {(
            [
              ["First day", from, setFrom],
              ["Last day", to, setTo],
            ] as const
          ).map(([label, value, change]) => (
            <label key={label} className="font-medium">
              {label}
              <select
                value={value}
                onChange={(event) => change(event.target.value)}
                className="field mt-1 block "
              >
                {weekDays.map((date) => (
                  <option key={date} value={date}>
                    {dayText(date)}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button className="button button-main">
            <Icon name="plus" className="size-4" />
            Add request
          </button>
          <p role="status" className="w-full">
            {message}
          </p>
        </form>
      </section>

      <section className="panel mt-4">
        <h2 className="subtitle">
          Spare people per shift, week of {longDate(week)}
        </h2>
        <p className="mt-1 max-w-prose text-steel">
          How many people we expect above the minimum. The numbers change when
          you approve a request. Choose another week in the form above.
        </p>
        <div className="relative mt-4 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-line text-steel">
                <th className="py-2 pr-4 text-left font-medium">Shift</th>
                {weekDays.map((date) => (
                  <th
                    key={date}
                    className="px-1 text-center font-medium whitespace-nowrap"
                  >
                    {dayText(date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {outlook.map(({ team, weeks }) => (
                <tr
                  key={team.shop + team.shift}
                  className={
                    team.shift === "Night" ? "border-b border-line" : ""
                  }
                >
                  <td className="py-1 pr-4 whitespace-nowrap">
                    {team.shop}, {team.shift}
                  </td>
                  {weeks[calendar.weeks.indexOf(week)]?.map(
                    ({ date, spare }) => (
                      <td key={date} className="p-0.5">
                        <span
                          className={`block rounded-lg py-2 text-center font-semibold tabular-nums ${spareColor(spare)}`}
                        >
                          {spareText(spare)}
                        </span>
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
