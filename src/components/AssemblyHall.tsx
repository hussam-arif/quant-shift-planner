import { carBody, carGlass } from "@/components/CarStage";

// A quiet line drawing of an assembly hall: robot arms, car bodies and the roof.
// It takes its color from the text color, so each place can make it as pale as it needs.

const FLOOR = 600;

// The outline of one robot segment: a bar with round ends, from one joint to the next.
function segment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const nx = -(y2 - y1) / length;
  const ny = (x2 - x1) / length;
  const p = (x: number, y: number, r: number) =>
    `${(x + nx * r).toFixed(1)} ${(y + ny * r).toFixed(1)}`;
  return (
    `M${p(x1, y1, r1)}L${p(x2, y2, r2)}` +
    `A${r2} ${r2} 0 0 0 ${p(x2, y2, -r2)}` +
    `L${p(x1, y1, -r1)}A${r1} ${r1} 0 0 0 ${p(x1, y1, r1)}Z`
  );
}

// The robot stands at x and reaches to the right, or to the left when it is mirrored.
function Robot({
  x,
  mirrored,
  slow,
}: {
  x: number;
  mirrored?: boolean;
  slow?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${FLOOR}) scale(${mirrored ? -1 : 1} 1)`}>
      <path d="M-44 0H44L30 -34H-30Z" />
      <path d="M-22 -34H22V-50H-22Z" />
      <path d={segment(0, -72, -46, -232, 26, 18)} />
      <circle cx="0" cy="-72" r="11" />
      <g
        className="motion-safe:animate-reach"
        style={{
          transformOrigin: "-46px -232px",
          animationDuration: slow ? "11s" : "8s",
        }}
      >
        <path d={segment(-46, -232, 92, -286, 20, 12)} />
        <path d={segment(92, -286, 128, -214, 12, 8)} />
        <circle cx="92" cy="-286" r="5" />
        <path d="M118 -202L142 -212L146 -186L130 -180Z" />
        <path d="M140 -178V-160M152 -182L164 -170M128 -176L118 -162" />
      </g>
      <circle cx="-46" cy="-232" r="8" />
    </g>
  );
}

const cells = [270, 800, 1330];
const trusses = Array.from({ length: 16 }, (_, index) => index * 100);

export function AssemblyHall({
  className,
  roof = false,
}: {
  className?: string;
  roof?: boolean;
}) {
  return (
    <svg
      viewBox={roof ? "0 -260 1600 900" : "0 250 1600 370"}
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {roof && (
        <>
          <path d="M0 -220H1600M0 -150H1600" />
          {trusses.map((x) => (
            <path key={x} d={`M${x} -150L${x + 50} -220L${x + 100} -150`} />
          ))}
          {cells.map((x) => (
            <path
              key={x}
              d={`M${x - 90} -150V-60M${x + 90} -150V-60M${x - 130} -60H${x + 130}V-42H${x - 130}Z`}
            />
          ))}
        </>
      )}

      {/* The line with its rollers. */}
      <path d={`M0 ${FLOOR}H1600M0 ${FLOOR + 22}H1600`} />
      {Array.from({ length: 40 }, (_, index) => (
        <circle key={index} cx={20 + index * 40} cy={FLOOR + 11} r="6" />
      ))}

      {cells.map((x, index) => (
        <g key={x}>
          <g transform={`translate(${x - 165} ${FLOOR - 128}) scale(1.65)`}>
            <path d={carBody} vectorEffect="non-scaling-stroke" />
            <path d={carGlass} vectorEffect="non-scaling-stroke" />
            <path
              d="M60 48V77M140 48V77M40 77H160"
              vectorEffect="non-scaling-stroke"
            />
          </g>
          <Robot x={x - 190} slow={index === 1} />
          <Robot x={x + 190} mirrored slow={index !== 1} />
        </g>
      ))}
    </svg>
  );
}
