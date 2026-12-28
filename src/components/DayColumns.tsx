// One column for each day. The white line is the plan.
export function DayColumns({
  rows,
  plan,
  format,
}: {
  rows: { day: string; value: number }[];
  plan: number;
  format: (value: number) => string;
}) {
  const max = Math.max(plan, ...rows.map((row) => row.value));
  return (
    <div>
      <p className="mt-1 mb-5 text-steel">
        The white line is the plan, {format(plan)}.
      </p>
      <div className="relative flex h-52 items-end justify-between gap-2 border-b border-line">
        {rows.map((row) => (
          <div
            key={row.day}
            className="flex h-full flex-1 flex-col items-center justify-end"
          >
            <div
              className="flex w-12 origin-bottom items-end justify-center rounded-t-md bg-work pb-2 text-sm font-semibold text-night motion-safe:animate-rise motion-safe:transition-[height] motion-safe:duration-500"
              style={{ height: `${(row.value / max) * 96}%` }}
            >
              {format(row.value)}
            </div>
          </div>
        ))}
        <div
          className="absolute inset-x-0 h-0.5 bg-white"
          style={{ bottom: `${(plan / max) * 96}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between gap-2 text-center text-sm text-steel">
        {rows.map((row) => (
          <span key={row.day} className="flex-1">
            {row.day.replace(" Dec", "")}
          </span>
        ))}
      </div>
    </div>
  );
}
