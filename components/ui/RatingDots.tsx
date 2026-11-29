"use client";

import { cx } from "./cx";

// Five circles: raspberry filled / ink outline empty. Stores the 1–5 "style fit" rating.
// Pass onChange to make it an interactive radio group (28px circles); omit it for a
// read-only display (14px).
interface Props {
  value: number;
  onChange?: (value: number) => void;
  label?: string;
  className?: string;
}

export default function RatingDots({ value, onChange, label = "Style fit rating", className }: Props) {
  const dot = (n: number, size: string) =>
    cx("block rounded-full border-[1.5px] border-ink", size, n <= value ? "bg-raspberry" : "bg-transparent");

  if (!onChange) {
    return (
      <div role="img" aria-label={`${label}: ${value} out of 5`} className={cx("flex gap-1.5", className)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={dot(n, "h-3.5 w-3.5")} />
        ))}
      </div>
    );
  }

  return (
    <div role="radiogroup" aria-label={label} className={cx("flex gap-1", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === value}
          aria-label={`${n} out of 5`}
          onClick={() => onChange(n)}
          className="group rounded-full p-1"
        >
          <span className={cx(dot(n, "h-7 w-7"), "transition-transform group-hover:scale-110")} />
        </button>
      ))}
    </div>
  );
}
