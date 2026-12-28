import type { Level } from "@/components/PlannerProvider";

const barColors: Record<Level, string> = {
  short: "bg-short",
  tight: "bg-open",
  ok: "bg-ok",
};

const textColors: Record<Level, string> = {
  short: "text-short",
  tight: "text-tight",
  ok: "text-ok",
};

export function levelText(level: Level, present: number, minimum: number) {
  if (level === "short") return `${minimum - present} too few`;
  if (level === "tight") {
    return present === minimum
      ? "Just enough"
      : `Only ${present - minimum} spare`;
  }
  return `${present - minimum} spare`;
}

// The filled part is who is present, the white line is the minimum.
export function StaffingBar({
  present,
  planned,
  minimum,
  level,
}: {
  present: number;
  planned: number;
  minimum: number;
  level: Level;
}) {
  return (
    <div>
      <div className="relative h-3 rounded-full bg-track">
        <div
          className={`h-3 origin-left rounded-full motion-safe:animate-grow motion-safe:transition-[width] motion-safe:duration-500 ${barColors[level]}`}
          style={{ width: `${(present / planned) * 100}%` }}
        />
        <div
          className="absolute -top-1 h-5 w-0.5 bg-white"
          style={{ left: `${(minimum / planned) * 100}%` }}
        />
      </div>
      <p className={`mt-2 font-semibold ${textColors[level]}`}>
        {levelText(level, present, minimum)}
      </p>
    </div>
  );
}
