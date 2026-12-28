// A row of buttons where exactly one is active.
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  counts,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  counts?: Record<T, number>;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-10 rounded-full bg-night p-1 ring-1 ring-line"
    >
      {options.map((option) => (
        <button
          key={option}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`cursor-pointer rounded-full px-2 text-sm font-medium whitespace-nowrap sm:px-4 sm:text-base ${
            value === option
              ? "bg-ember text-night"
              : "text-steel hover:text-white"
          }`}
        >
          {option}
          {counts && (
            <span className="ml-1 font-normal tabular-nums">
              {counts[option]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
