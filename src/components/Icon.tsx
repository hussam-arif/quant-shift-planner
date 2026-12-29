// Our own line icons, all drawn on a 24 by 24 grid.
const paths = {
  dashboard: "M4 15a8 8 0 1 1 16 0M12 15l4-5M4 19h16",
  attendance: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.5 2",
  productivity:
    "M4 20V13M10 20V9M16 20v-5M4 8l6-4 5 4 5-4.500M20 3.500V7M20 3.500h-3.500",
  outlook:
    "M5 5.500h14a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 19V7A1.500 1.500 0 0 1 5 5.500ZM3.500 10h17M8 3v4M16 3v4M9 15.250h6M12.750 13l2.250 2.250-2.250 2.250",
  timeOff:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400",
  documents:
    "M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM14 3v5h5M9 13h6M9 17h4",
  people:
    "M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM19 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM12 9v3.500M5 16v-1.500a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V16",
  costs: "M17.500 6.500A7 7 0 1 0 17.500 17.500M3 10.500h10M3 13.500h9",
  person:
    "M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500a7.500 7.500 0 0 1 15 0",
  search:
    "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 20 20",
  check: "M5 12.500l4.500 4.500L19 7.500",
  close: "M6.500 6.500l11 11M17.500 6.500l-11 11",
  undo: "M8.500 5 4.500 9l4 4M4.500 9H14a5.500 5.500 0 0 1 0 11h-3",
  plus: "M12 5v14M5 12h14",
  back: "M14.500 6l-6 6 6 6",
  next: "M9.500 6l6 6-6 6",
  warning: "M12 4 2.800 19.500h18.400ZM12 10v4.500M12 17v.200",
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  className = "size-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
