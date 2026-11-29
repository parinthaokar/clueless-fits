import Link from "next/link";
import { cx } from "./cx";

// Outline pill, 1.5px ink. Used for occasions, the model body toggle, "Hide outerwear"
// and category picks. selected → ink fill with paper text (fill AND text change, so it's
// not color-only), plus aria-pressed / aria-current.
//
// Renders a <Link> with href, a <button> with onClick, otherwise a static <span>.
interface Props {
  selected?: boolean;
  size?: "md" | "sm";
  count?: number;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
  children: React.ReactNode;
  "aria-label"?: string;
}

const sizes = {
  md: "min-h-10 px-4 text-sm",
  sm: "min-h-9 px-3.5 text-[13px]",
};

export default function Pill({
  selected = false,
  size = "md",
  count,
  href,
  onClick,
  type = "button",
  className,
  children,
  "aria-label": ariaLabel,
}: Props) {
  const classes = cx(
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-ink font-bold transition-colors",
    sizes[size],
    selected ? "bg-ink text-paper" : "bg-transparent text-ink",
    (href || onClick) && !selected && "hover:bg-ink/5",
    className,
  );
  const content = (
    <>
      {children}
      {count !== undefined && <span className="font-medium opacity-70">{count}</span>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-current={selected ? "page" : undefined} aria-label={ariaLabel}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type={type} onClick={onClick} className={classes} aria-pressed={selected} aria-label={ariaLabel}>
        {content}
      </button>
    );
  }
  return (
    <span className={classes} aria-label={ariaLabel}>
      {content}
    </span>
  );
}
