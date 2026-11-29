import { cx } from "./cx";

// One row of the "how sure is the model" readout: label | 10px bar on track | percent.
// The top choice is raspberry with a bold label; the others are denim. The percent is
// always printed so the bars never rely on color alone.
interface Props {
  label: string;
  /** 0–100 */
  percent: number;
  top?: boolean;
  className?: string;
}

export default function ConfidenceBar({ label, percent, top = false, className }: Props) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className={cx(
        "grid grid-cols-[96px_minmax(0,1fr)_44px] items-center gap-2.5 text-sm sm:grid-cols-[110px_minmax(0,1fr)_44px]",
        className,
      )}
    >
      <span className={top ? "font-bold" : undefined}>{label}</span>
      <div
        role="meter"
        aria-label={`${label} confidence`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}%`}
        className="h-2.5 overflow-hidden rounded-full bg-track"
      >
        <div className={cx("h-full rounded-full", top ? "bg-raspberry" : "bg-denim")} style={{ width: `${value}%` }} />
      </div>
      <span className={cx("text-right", top && "font-bold")} aria-hidden="true">
        {value}%
      </span>
    </div>
  );
}
