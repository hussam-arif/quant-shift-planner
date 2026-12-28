// Our mark: a Q that is also a dial. The needle is the tail of the Q,
// and the warm part at the bottom is the heat from the ground.
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="4 4 40 40" className={className} aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeWidth="5">
        <path d="M12.9 30.5 A13 13 0 1 1 35.1 30.5" className="stroke-white" />
        <path d="M17.4 34.7 A13 13 0 0 0 26.5 36.5" className="stroke-ember" />
        <path d="M25 25 L37 38" className="stroke-ember" />
      </g>
    </svg>
  );
}
