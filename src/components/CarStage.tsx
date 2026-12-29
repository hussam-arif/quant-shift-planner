import type { Shop } from "@/data/factory";

// The same invented car at five stages, in the order the factory builds it.
// Drawn in light lines, because it stands on the dark panel.
export const carBody =
  "M8 47C7 41 9 37 17 35L46 30C61 20 80 13.500 103 13.500C127 13.500 143 20 158 30L183 34.500C191 36 194 40 193 47H179A15 15 0 0 0 149 47H57A15 15 0 0 0 27 47Z";
export const carGlass =
  "M60 30.500C72 23 86 19 102 19V30.500ZM107 19C122 19.300 134 23 146 30.500H107Z";

export function CarStage({ shop }: { shop: Shop }) {
  const painted = shop !== "Press" && shop !== "Body";
  const finished = shop === "General Assembly";
  const hasBattery = shop === "Battery" || finished;

  if (shop === "Press") {
    // Flat sheets of metal, not a car yet.
    return (
      <svg
        viewBox="0 0 200 66"
        preserveAspectRatio="xMidYMax meet"
        className="h-16 w-full max-w-48"
        aria-hidden="true"
      >
        <g
          className="fill-night stroke-mist"
          strokeWidth="1.5"
          strokeLinejoin="round"
        >
          {[46, 36, 26].map((y) => (
            <path key={y} d={`M34 ${y + 12}L62 ${y}H168L140 ${y + 12}Z`} />
          ))}
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 200 66"
      preserveAspectRatio="xMidYMax meet"
      className="h-16 w-full max-w-48 overflow-visible"
      aria-hidden="true"
    >
      {finished && (
        <>
          <defs>
            <linearGradient id="beam">
              <stop offset="0" stopColor="white" stopOpacity="0.55" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M190 38L246 28V62L190 42Z" fill="url(#beam)" />
        </>
      )}
      {!finished && (
        // The carrier that holds the car until it has wheels.
        <path
          d="M72 48V65M134 48V65"
          className="stroke-steel"
          strokeWidth="3"
        />
      )}
      <path
        d={carBody}
        className={painted ? "fill-coat" : "fill-none stroke-mist"}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d={carGlass}
        className={
          finished
            ? "fill-night"
            : painted
              ? "fill-night-soft"
              : "fill-none stroke-mist"
        }
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {painted && (
        <path
          d="M22 39.500H183"
          className="fill-none stroke-white/35"
          strokeWidth="1"
        />
      )}
      {hasBattery && (
        <rect
          x="62"
          y="43"
          width="82"
          height="7"
          rx="3.500"
          className="fill-tight-lit"
        />
      )}
      {finished && (
        <>
          {[42, 164].map((x) => (
            <g key={x}>
              <circle cx={x} cy="53" r="12" className="fill-black" />
              <circle
                cx={x}
                cy="53"
                r="7"
                className="fill-none stroke-mist"
                strokeWidth="2"
              />
            </g>
          ))}
          <path
            d="M181 38.500L191 41"
            className="stroke-white"
            strokeWidth="2.500"
            strokeLinecap="round"
          />
          <path
            d="M10 40.500H18"
            className="stroke-short-lit"
            strokeWidth="2.500"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
