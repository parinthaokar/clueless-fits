import { cx } from "./cx";

// Warning: flat pale-yellow note, no border. Optional bold lead-in, e.g. "Closet gap:".
export default function Warn({
  title,
  className,
  children,
}: {
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="note" className={cx("bg-warn px-3.5 py-3 text-sm leading-snug", className)}>
      {title && <strong className="font-bold">{title} </strong>}
      {children}
    </div>
  );
}
