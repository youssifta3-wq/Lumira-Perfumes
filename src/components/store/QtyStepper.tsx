"use client";

export function QtyStepper({
  value,
  onChange,
  max = 10,
  small = false,
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  small?: boolean;
}) {
  const h = small ? "h-9" : "h-[3.25rem]";
  return (
    <div className={`inline-flex ${h} items-center rounded-full border border-line-strong`}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className={`${small ? "w-9" : "w-12"} grid h-full place-items-center text-lg transition-colors hover:text-accent`}
        aria-label="−"
      >
        −
      </button>
      <span className={`${small ? "w-6" : "w-8"} text-center tabular-nums`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={`${small ? "w-9" : "w-12"} grid h-full place-items-center text-lg transition-colors hover:text-accent disabled:opacity-30`}
        aria-label="+"
      >
        +
      </button>
    </div>
  );
}
