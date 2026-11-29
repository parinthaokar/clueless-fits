import { cx } from "./cx";

// The arch the model stands in: a tinted panel with a round top, content aligned to the bottom.
// Size it with className (a width plus an aspect ratio), e.g. "w-full max-w-[320px] aspect-[32/54]".
export default function Arch({
  tone = "mustard",
  className,
  children,
}: {
  tone?: "mustard" | "pink" | "white";
  className?: string;
  children: React.ReactNode;
}) {
  const tones = { mustard: "bg-mustard", pink: "bg-pink", white: "bg-white" };
  return (
    <div className={cx("flex items-end justify-center overflow-hidden rounded-t-full", tones[tone], className)}>
      {children}
    </div>
  );
}
