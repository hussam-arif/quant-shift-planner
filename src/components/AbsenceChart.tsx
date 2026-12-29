"use client";

import { usePlanner } from "@/components/PlannerProvider";
import { statusLabels } from "@/data/factory";
import { dayText } from "@/lib/calendar";

const parts = [
  { status: "sick", color: "bg-sick" },
  { status: "vacation", color: "bg-away" },
  { status: "open", color: "bg-open" },
] as const;

const CHART_HEIGHT = 180;

// One column for each day, split by the reason people are not here.
export function AbsenceChart() {
  const { staff, calendar } = usePlanner();

  const columns = calendar.days.map((date, index) => {
    const values = parts.map((part) => ({
      ...part,
      count: staff.filter((employee) => employee.week[index] === part.status)
        .length,
    }));
    return {
      day: dayText(date),
      values,
      total: values.reduce((sum, value) => sum + value.count, 0),
    };
  });
  const max = Math.max(...columns.map((column) => column.total), 1);

  return (
    <figure>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {parts.map((part) => (
          <span key={part.status} className="flex items-center gap-2">
            <span className={`size-3 rounded-full ${part.color}`} />
            {statusLabels[part.status]}
          </span>
        ))}
      </figcaption>
      <div className="mt-6 flex justify-between gap-2 border-b border-line">
        {columns.map((column) => (
          <div
            key={column.day}
            tabIndex={0}
            className="group relative flex flex-1 flex-col items-center justify-end"
            style={{ height: CHART_HEIGHT + 28 }}
          >
            <span className="mb-1 font-semibold">{column.total}</span>
            <div className="flex w-6 origin-bottom flex-col-reverse gap-0.5 motion-safe:animate-rise">
              {column.values.map(
                (value) =>
                  value.count > 0 && (
                    <div
                      key={value.status}
                      className={`last:rounded-t-md ${value.color}`}
                      style={{
                        height: (value.count / max) * (CHART_HEIGHT - 4),
                      }}
                    />
                  ),
              )}
            </div>
            <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 rounded-lg border border-line bg-night px-3 py-2 text-sm whitespace-nowrap text-white group-hover:block group-focus:block">
              {column.values.map((value) => (
                <p key={value.status} className="flex justify-between gap-4">
                  {statusLabels[value.status]}
                  <span className="font-semibold tabular-nums">
                    {value.count}
                  </span>
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between gap-2 text-center text-sm text-steel">
        {columns.map((column) => (
          <span key={column.day} className="flex-1">
            {column.day}
          </span>
        ))}
      </div>
    </figure>
  );
}
