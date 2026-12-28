"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { usePlanner } from "@/components/PlannerProvider";
import { today, type Status } from "@/data/factory";
import { reportingLine, reportsOf, type Person } from "@/data/people";
import { formatNumber } from "@/lib/format";

const dotColors: Record<Status, string> = {
  present: "bg-ok",
  sick: "bg-sick",
  vacation: "bg-away",
  open: "bg-open",
};

const TEAM_LEAD = 4;

// A small ring: which share of this person's people is here today.
function PresenceRing({ share, active }: { share: number; active: boolean }) {
  const length = 2 * Math.PI * 15;
  return (
    <svg
      viewBox="0 0 36 36"
      className="size-9 shrink-0 -rotate-90"
      aria-hidden="true"
    >
      <circle
        cx="18"
        cy="18"
        r="15"
        className={`fill-none ${active ? "stroke-white/15" : "stroke-track"}`}
        strokeWidth="4"
      />
      <circle
        cx="18"
        cy="18"
        r="15"
        className="fill-none stroke-ember"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - share)}
      />
    </svg>
  );
}

// Curves from the manager in the middle of one row to everyone in the next row.
function Branches({
  from,
  count,
  activeIndex,
}: {
  from: number; // horizontal position of the manager, 0 to 100
  count: number;
  activeIndex: number;
}) {
  const curve = (index: number) => {
    const to = ((index + 0.5) / count) * 100;
    return `M${from} 0C${from} 24 ${to} 16 ${to} 40`;
  };
  return (
    <svg
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className="h-10 w-full"
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <path
          key={index}
          d={curve(index)}
          className="fill-none stroke-steel"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {activeIndex >= 0 && (
        <path
          d={curve(activeIndex)}
          className="fill-none stroke-ember"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

// The chart opens one level at a time, along the path to the chosen person.
export function OrgChart() {
  const { personId, setPersonId, staff } = usePlanner();
  const line = reportingLine(personId);
  const scroller = useRef<HTMLDivElement>(null);

  // On a small screen the chart is wider than the page: show the chosen person.
  useEffect(() => {
    const box = scroller.current;
    const chosen = box?.querySelector("[aria-current]");
    if (!box || !chosen) return;
    const from = box.getBoundingClientRect();
    const to = chosen.getBoundingClientRect();
    box.scrollLeft += to.left + to.width / 2 - from.left - from.width / 2;
  }, [personId]);

  // The people of a manager: the whole shop, the shift, or the team.
  function presence(person: Person) {
    const group = staff.filter((employee) =>
      person.level >= TEAM_LEAD + 1
        ? (!person.shop || employee.shop === person.shop) &&
          (!person.shift || employee.shift === person.shift)
        : employee.id === person.id ||
          memberIds.get(person.id)?.has(employee.id),
    );
    const present = group.filter((e) => e.week[today] === "present").length;
    return { present, total: group.length };
  }

  // Each step of the line opens one row: the people who report to that step.
  const rows = [
    [line[0]],
    ...line
      .filter((person) => person.level > TEAM_LEAD)
      .map((p) => reportsOf(p.id)),
  ];
  const memberIds = new Map(
    rows
      .flat()
      .filter((person) => person.level === TEAM_LEAD)
      .map((lead) => [lead.id, new Set(reportsOf(lead.id).map((m) => m.id))]),
  );
  const teamLead = line.find((person) => person.level === TEAM_LEAD);
  const members = teamLead ? reportsOf(teamLead.id) : [];
  const statusById = new Map(staff.map((e) => [e.id, e.week[today]]));

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-1">
        <div className="min-w-[56rem]">
          {rows.map((row, depth) => {
            const parentRow = rows[depth - 1];
            const parentIndex = parentRow?.findIndex((p) =>
              line.some((step) => step.id === p.id),
            );
            return (
              <div key={depth}>
                {parentRow && (
                  <Branches
                    from={((parentIndex + 0.5) / parentRow.length) * 100}
                    count={row.length}
                    activeIndex={row.findIndex((p) =>
                      line.some((step) => step.id === p.id),
                    )}
                  />
                )}
                <ul
                  className="grid"
                  style={{
                    gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))`,
                  }}
                >
                  {row.map((person) => {
                    const inLine = line.some((step) => step.id === person.id);
                    const { present, total } = presence(person);
                    const narrow = row.length > 6;
                    return (
                      <li key={person.id} className="flex justify-center px-1">
                        <button
                          onClick={() => setPersonId(person.id)}
                          aria-current={
                            person.id === personId ? "true" : undefined
                          }
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border text-left ${
                            narrow
                              ? "flex-col px-1 py-3 text-center"
                              : "max-w-60 px-3 py-3"
                          } ${
                            inLine
                              ? "border-ember bg-night-soft text-white"
                              : "border-line bg-white/5 hover:border-mist"
                          }`}
                        >
                          <PresenceRing
                            share={present / total}
                            active={inLine}
                          />
                          <span className="min-w-0">
                            <span className="block leading-tight font-semibold">
                              {narrow
                                ? person.id
                                : person.level === 6
                                  ? person.shop
                                  : person.level === 5
                                    ? `${person.shift} shift`
                                    : person.level === 4
                                      ? "Team lead"
                                      : person.job}
                            </span>
                            <span
                              className={`block text-sm ${inLine ? "text-mist" : "text-steel"}`}
                            >
                              {!narrow && `${person.id}, `}
                              {formatNumber(present)} of {formatNumber(total)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {members.length > 0 && teamLead && (
        <div className="mt-6 border-t border-line pt-5">
          <h3 className="font-semibold">
            Team of {teamLead.id}, {members.length} people
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {members.map((member) => {
              const active = member.id === personId;
              return (
                <li key={member.id}>
                  <button
                    onClick={() => setPersonId(member.id)}
                    aria-current={active ? "true" : undefined}
                    className={`flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-2.5 tabular-nums ${
                      active
                        ? "border-ember bg-night-soft text-white"
                        : "border-line bg-white/5 hover:border-mist"
                    }`}
                  >
                    <Icon name="person" className="size-4" />
                    {member.id}
                    <span
                      className={`size-2.5 rounded-full ${dotColors[statusById.get(member.id) ?? "present"]}`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-steel">
            {(
              [
                ["present", "Present"],
                ["sick", "Sick"],
                ["vacation", "Vacation"],
                ["open", "No check-in"],
              ] as const
            ).map(([status, label]) => (
              <span key={status} className="flex items-center gap-2">
                <span
                  className={`size-2.5 rounded-full ${dotColors[status]}`}
                />
                {label}
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}
