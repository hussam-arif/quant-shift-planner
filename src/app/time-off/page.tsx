"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Pager } from "@/components/Pager";
import { PageHeader } from "@/components/PageHeader";
import { PersonLink } from "@/components/PersonLink";
import { usePlanner } from "@/components/PlannerProvider";
import { Segmented } from "@/components/Segmented";
import { personById, placeOf, VACATION_DAYS } from "@/data/people";
import {
  periodText,
  requestDays,
  requestLength,
  type RequestStatus,
  type TimeOffRequest,
} from "@/data/timeOff";
import { plural } from "@/lib/format";

const tabs = ["Waiting", "Approved", "Declined"] as const;
type Tab = (typeof tabs)[number];
const ROWS_PER_PAGE = 6;
const statusOf = (tab: Tab) => tab.toLowerCase() as RequestStatus;

const spareColor = (spare: number) =>
  spare < 0
    ? "bg-short text-night"
    : spare <= 2
      ? "bg-tight-lit text-night"
      : "bg-ok/20 text-ok";

export default function TimeOffPage() {
  const { requests, outlook, decide, addRequest } = usePlanner();
  const [tab, setTab] = useState<Tab>("Waiting");
  const [page, setPage] = useState(0);
  const [number, setNumber] = useState("");
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(4);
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

  // Spare people for each day in the shift of this request, before we say yes.
  function spareOf(request: TimeOffRequest) {
    const person = personById.get(request.employeeId);
    return (
      outlook.find(
        ({ team }) =>
          team.shop === person?.shop && team.shift === person?.shift,
      )?.spare ?? []
    );
  }

  // The day with the fewest spare people if we say yes to this request.
  function worstDay(request: TimeOffRequest) {
    const asked = spareOf(request).slice(request.from, request.to + 1);
    return { spare: Math.min(...asked) - 1 };
  }

  // Days left in 2027 after everything that is already booked or approved.
  function daysLeft(employeeId: string) {
    const approved = requests
      .filter((r) => r.employeeId === employeeId && r.status === "approved")
      .reduce((sum, r) => sum + requestLength(r), 0);
    return (
      VACATION_DAYS -
      (personById.get(employeeId)?.vacationBooked ?? 0) -
      approved
    );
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
        text="For the week of 11 January. Before you approve, you see what it does to the shift."
        figures={[
          { value: String(count("Approved")), label: "approved" },
          { value: String(count("Declined")), label: "declined" },
          {
            value: String(
              outlook.filter((row) => Math.min(...row.spare) < 0).length,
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
          const left = daysLeft(request.employeeId);
          const worst = worstDay(request);
          const spare = spareOf(request);
          const isWaiting = request.status === "waiting";
          const tooFewDays = length > left;
          return (
            <li
              key={request.id}
              className="panel grid items-center gap-x-8 gap-y-4 lg:grid-cols-[1.1fr_1.5fr_1.2fr_auto]"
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
                  {requestDays.map((day, index) => {
                    const asked = request.from <= index && index <= request.to;
                    return (
                      <span
                        key={day}
                        className={`grid h-9 min-w-fit flex-1 place-items-center whitespace-nowrap rounded-lg text-sm font-semibold tabular-nums ${
                          asked
                            ? isWaiting
                              ? spareColor(spare[index] - 1)
                              : "bg-away text-night"
                            : "bg-pearl font-normal text-steel"
                        }`}
                      >
                        {day.slice(0, 3)}
                        {asked && isWaiting && ` ${spare[index] - 1}`}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                {isWaiting && (
                  <>
                    <p
                      className={`font-semibold ${
                        worst.spare < 0
                          ? "text-short"
                          : worst.spare <= 2
                            ? "text-tight"
                            : "text-ok"
                      }`}
                    >
                      {worst.spare < 0
                        ? `Shift would be ${-worst.spare} below minimum`
                        : `Shift keeps ${worst.spare} spare`}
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
                onChange={(event) => change(Number(event.target.value))}
                className="field mt-1 block "
              >
                {requestDays.map((day, index) => (
                  <option key={day} value={index}>
                    {day}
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
        <h2 className="subtitle">Spare people per shift, week of 11 January</h2>
        <p className="mt-1 max-w-prose text-steel">
          How many people we expect above the minimum. We assume as many sick
          people as today. The numbers change when you approve a request.
        </p>
        <div className="relative mt-4 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-line text-steel">
                <th className="py-2 pr-4 text-left font-medium">Shift</th>
                {requestDays.map((day) => (
                  <th
                    key={day}
                    className="px-1 text-center font-medium whitespace-nowrap"
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {outlook.map(({ team, spare }) => (
                <tr
                  key={team.shop + team.shift}
                  className={
                    team.shift === "Night" ? "border-b border-line" : ""
                  }
                >
                  <td className="py-1 pr-4 whitespace-nowrap">
                    {team.shop}, {team.shift}
                  </td>
                  {spare.map((value, day) => (
                    <td key={requestDays[day]} className="p-0.5">
                      <span
                        className={`block rounded-lg py-2 text-center font-semibold tabular-nums ${spareColor(value)}`}
                      >
                        {value < 0 ? `${-value} too few` : value}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
