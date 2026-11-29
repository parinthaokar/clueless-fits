import { cx } from "./cx";

// Quiet aside: italic muted text, no box (e.g. "We tag from the item's name…").
export default function Note({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <p role="note" className={cx("text-[13px] leading-relaxed text-muted italic", className)}>
      {children}
    </p>
  );
}
