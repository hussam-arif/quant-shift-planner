import { carBody } from "@/components/CarStage";

// The hall behind every page: we look down the assembly line into the haze.
// Things that are far away are smaller and paler. That gives the picture its depth.

const CENTER = 800;
const HORIZON = 400;

// Put something on the floor of the hall. Depth 1 is close to us, 0.1 is far away.
const place = (side: number, depth: number) =>
  `translate(${CENTER + side * depth} ${HORIZON + 500 * depth}) scale(${depth})`;

// The outline of one robot segment: a bar with round ends, from joint to joint.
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

// A robot that reaches to the right. On the right side of the line we mirror it.
const robot = [
  "M-95 0H95L70 -46H-70Z",
  "M-52 -46H52V-84H-52Z",
  segment(0, -130, -84, -420, 56, 40),
  segment(-84, -420, 190, -520, 46, 26),
  segment(190, -520, 262, -372, 26, 17),
  "M240 -352L290 -374L302 -322L268 -306Z",
];

const depths = [0.16, 0.24, 0.36, 0.55, 0.84];

export function AssemblyHall({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="haze" cx="50%" cy="45%" r="62%">
          <stop offset="0" stopColor="#6b4a86" />
          <stop offset="0.35" stopColor="#3b2752" />
          <stop offset="1" stopColor="#140c1d" />
        </radialGradient>
        <radialGradient id="ground" cx="50%" cy="100%" r="60%">
          <stop offset="0" stopColor="#f2622e" stopOpacity="0.5" />
          <stop offset="1" stopColor="#f2622e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="spark">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.12" stopColor="#ffe2a8" />
          <stop offset="0.4" stopColor="#f2a03a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f2622e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lamp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe4ff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#efe4ff" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      <rect width="1600" height="900" fill="url(#haze)" />

      {/* Rows of lamps under the roof, running away from us. */}
      {[-1500, -760, 760, 1500].map((side) =>
        [0.12, 0.17, 0.24, 0.34, 0.48, 0.68, 0.96].map((near) => {
          const far = near * 0.8;
          const x = (depth: number, edge: number) =>
            CENTER + (side + edge) * depth;
          const y = (depth: number) => HORIZON - 640 * depth;
          return (
            <path
              key={`${side}-${near}`}
              d={`M${x(near, -45)} ${y(near)}L${x(near, 45)} ${y(near)}L${x(far, 45)} ${y(far)}L${x(far, -45)} ${y(far)}Z`}
              fill="url(#lamp)"
              opacity={0.35 + near * 0.4}
            />
          );
        }),
      )}

      {/* The floor: heat from the ground, and the yellow lanes of the line. */}
      <path
        d="M0 900V620L800 400L1600 620V900Z"
        fill="#120a1a"
        opacity="0.45"
      />
      <rect y="400" width="1600" height="500" fill="url(#ground)" />
      {[-430, 430].map((side) => (
        <path
          key={side}
          d={`M${CENTER + (side - 9) * 0.1} 450L${CENTER + (side + 9) * 0.1} 450L${CENTER + side + 14} 900H${CENTER + side - 14}Z`}
          fill="#d4a03a"
          opacity="0.55"
        />
      ))}

      {/* Robots on both sides. The far ones first, so the near ones cover them. */}
      {depths.map((depth, index) => (
        <g key={depth} opacity={0.5 + index * 0.12}>
          {[-1, 1].map((side) => (
            <g key={side} transform={place(side * 800, depth)}>
              <g transform={`scale(${-side} 1)`}>
                {robot.map((d) => (
                  <path
                    key={d}
                    d={d}
                    fill={
                      ["#5d4376", "#4b3363", "#392550", "#2a1a3c", "#1a1026"][
                        index
                      ]
                    }
                    stroke="#b79ad6"
                    strokeOpacity="0.45"
                    strokeWidth={1.2 / depth}
                    strokeLinejoin="round"
                  />
                ))}
                {[
                  [0, -130, 26],
                  [-84, -420, 20],
                  [190, -520, 12],
                ].map(([cx, cy, r]) => (
                  <circle
                    key={cx}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="#d4a03a"
                    opacity="0.8"
                  />
                ))}
                {/* Two pairs of robots are welding. More would be restless. */}
                {(index === 2 || index === 3) && (
                  <circle
                    cx="292"
                    cy="-306"
                    r="120"
                    fill="url(#spark)"
                    className="motion-safe:animate-weld"
                    style={{
                      animationDelay: `${-(index * 1.7 + (side + 1) * 1.3)}s`,
                    }}
                  />
                )}
              </g>
            </g>
          ))}
        </g>
      ))}

      {/* Car bodies hanging from the roof on their way to the next shop. */}
      {[0.2, 0.42].map((depth) =>
        [-1, 1].map((side) => (
          <g
            key={`${depth}-${side}`}
            transform={`translate(${CENTER + side * 1180 * depth} ${HORIZON - 330 * depth}) scale(${side * depth * 2} ${depth * 2})`}
            opacity="0.75"
          >
            <path
              d="M40 34V-90M160 34V-90"
              stroke="#b79ad6"
              strokeOpacity="0.5"
              strokeWidth="2"
            />
            <path
              d={carBody}
              fill="#3a2650"
              stroke="#f0d08a"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
          </g>
        )),
      )}
    </svg>
  );
}
