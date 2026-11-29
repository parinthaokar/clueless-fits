import { cx } from "./cx";

// Small uppercase label. tone="mustard" is the filled "auto" badge.
export default function Tag({
  tone = "plain",
  className,
  children,
}: {
  tone?: "plain" | "mustard";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-block whitespace-nowrap text-[11px] font-bold tracking-[0.12em] uppercase",
        tone === "mustard" ? "rounded-full bg-mustard px-2.5 py-0.5 text-ink" : "text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
