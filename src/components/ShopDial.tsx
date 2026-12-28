import type { Level } from "@/components/PlannerProvider";

const arcColors: Record<Level, string> = {
  short: "stroke-short-lit drop-shadow-[0_0_5px_var(--color-short-lit)]",
  tight: "stroke-tight-lit",
  ok: "stroke-ok-lit",
};

// The dial opens at the bottom: it covers three quarters of a circle.
const SWEEP = 270;
const START = 135;

function point(radius: number, share: number) {
  const angle = ((START + SWEEP * share) * Math.PI) / 180;
  return [
    (80 + radius * Math.cos(angle)).toFixed(2),
    (80 + radius * Math.sin(angle)).toFixed(2),
  ];
}

function arcPath(radius: number) {
  const [x1, y1] = point(radius, 0);
  const [x2, y2] = point(radius, 1);
  return `M${x1} ${y1}A${radius} ${radius} 0 1 1 ${x2} ${y2}`;
}

// One ring for each shift, the early shift on the outside.
// A full ring means everyone who is planned is here. The white tick is the minimum.
export function ShopDial({
  rings,
  active,
  center,
  label,
}: {
  rings: {
    name: string;
    present: number;
    planned: number;
    minimum: number;
    level: Level;
  }[];
  active: string | null;
  center: number;
  label: string;
}) {
  return (
    <svg viewBox="0 0 160 142" className="w-full max-w-44" aria-hidden="true">
      {rings.map((ring, index) => {
        const radius = 72 - index * 13;
        const length = (radius * SWEEP * Math.PI) / 180;
        const share = ring.present / ring.planned;
        const [ax, ay] = point(radius - 6, ring.minimum / ring.planned);
        const [bx, by] = point(radius + 6, ring.minimum / ring.planned);
        return (
          <g
            key={ring.name}
            className={`transition-opacity ${
              active && active !== ring.name ? "opacity-25" : ""
            }`}
          >
            <path
              d={arcPath(radius)}
              className="fill-none stroke-night-soft"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d={arcPath(radius)}
              className={`fill-none motion-safe:animate-draw motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500 ${arcColors[ring.level]}`}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={length}
              strokeDashoffset={length * (1 - share)}
              style={{ "--arc": length } as React.CSSProperties}
            />
            <path
              d={`M${ax} ${ay}L${bx} ${by}`}
              className="stroke-white"
              strokeWidth="2.500"
            />
          </g>
        );
      })}
      <text
        x="80"
        y="88"
        textAnchor="middle"
        className="fill-white font-display text-[26px] font-semibold"
      >
        {center}
      </text>
      <text
        x="80"
        y="132"
        textAnchor="middle"
        className="fill-mist text-[13px]"
      >
        {label}
      </text>
    </svg>
  );
}
