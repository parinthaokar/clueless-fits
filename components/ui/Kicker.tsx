import { cx } from "./cx";

// Small uppercase label above a title: "27 pieces", "The stylist", "Today's look · Work".
// tone="raspberry" for page kickers, "muted" for section labels.
export default function Kicker({
  tone = "raspberry",
  as: Tag = "p",
  className,
  children,
  id,
}: {
  tone?: "raspberry" | "muted";
  as?: "p" | "span" | "h2" | "h3";
  className?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <Tag
      id={id}
      className={cx(
        "text-[11px] font-bold tracking-[0.14em] uppercase sm:text-xs",
        tone === "raspberry" ? "text-raspberry sm:tracking-[0.16em]" : "text-muted",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
