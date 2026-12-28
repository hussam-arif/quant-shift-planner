import { carBody, carGlass } from "@/components/CarStage";
import type { Shift } from "@/data/factory";

const CARS_PER_PICTURE = 10;

function SmallCar({ built }: { built: boolean }) {
  return (
    <svg viewBox="4 8 194 60" className="h-auto w-full" aria-hidden="true">
      <g
        className={`motion-safe:transition-opacity motion-safe:duration-700 ${built ? "opacity-100" : "opacity-0"}`}
      >
        <path d={carBody} className="fill-coat" />
        <path d={carGlass} className="fill-night" />
        <circle cx="42" cy="53" r="12" className="fill-mist" />
        <circle cx="164" cy="53" r="12" className="fill-mist" />
      </g>
      <path
        d={carBody}
        className={`fill-none stroke-mist ${built ? "opacity-0" : "opacity-60"}`}
        strokeWidth="4"
        strokeDasharray="10 8"
      />
    </svg>
  );
}

// One small picture stands for 10 cars. Cars we could not build are only an outline.
export function CarGrid({
  rows,
}: {
  rows: { shift: Shift; cars: number; plan: number }[];
}) {
  return (
    <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-3">
      {rows.map((row) => (
        <div key={row.shift}>
          <p className="flex items-baseline justify-between">
            <span className="font-display font-semibold">{row.shift}</span>
            <span className="text-mist tabular-nums">
              {row.cars} of {row.plan} cars
            </span>
          </p>
          <div className="mt-3 grid grid-cols-8 gap-x-2.5 gap-y-3 lg:grid-cols-6">
            {Array.from({ length: row.plan / CARS_PER_PICTURE }, (_, index) => (
              <SmallCar
                key={index}
                built={index < Math.round(row.cars / CARS_PER_PICTURE)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
