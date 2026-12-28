// Horizontal bars with a name on the left and a value at the end.
// With a target, a white line shows where the bar should end.
export function BarList({
  rows,
  format,
  max: fixedMax,
}: {
  rows: {
    name: string;
    value: number;
    target?: number;
    note?: string;
    noteColor?: string;
    color?: string;
  }[];
  format: (value: number) => string;
  max?: number; // the value of a full bar, if it is not the longest one
}) {
  const max =
    fixedMax ??
    Math.max(...rows.map((row) => Math.max(row.value, row.target ?? 0)));

  return (
    <ul className="grid gap-5">
      {rows.map((row) => (
        <li key={row.name}>
          <div className="flex flex-wrap justify-between gap-x-4">
            <span className="font-medium">{row.name}</span>
            <span className="tabular-nums">
              {row.note && (
                <span className={`mr-3 text-sm font-semibold ${row.noteColor}`}>
                  {row.note}
                </span>
              )}
              {format(row.value)}
            </span>
          </div>
          <div className="relative mt-2 h-3 rounded-full bg-track">
            <div
              className={`h-3 origin-left rounded-full ${row.color ?? "bg-work"} motion-safe:animate-grow motion-safe:transition-[width] motion-safe:duration-500`}
              style={{ width: `${(row.value / max) * 100}%` }}
            />
            {row.target !== undefined && (
              <div
                className="absolute -top-1 h-5 w-0.5 -translate-x-full bg-white"
                style={{ left: `${(row.target / max) * 100}%` }}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
