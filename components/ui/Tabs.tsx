import { cx } from "./cx";

// Category / occasion filters: uppercase text buttons on a 1px rule, the active one
// gets a 2px ink underline and ink text (not color alone), plus aria-pressed.
interface Props {
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
  counts?: Record<string, number>;
  label?: string;
}

export default function Tabs({ options, selected, onSelect, counts, label = "Filter" }: Props) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap gap-x-6 gap-y-0 border-b border-rule text-xs font-bold tracking-[0.1em] uppercase sm:text-[13px]"
    >
      {options.map((option) => {
        const active = selected === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(option)}
            className={cx(
              "-mb-px border-b-2 py-2.5 uppercase transition-colors",
              active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {option}
            {counts?.[option] !== undefined && <span className="ml-1.5">{counts[option]}</span>}
          </button>
        );
      })}
    </div>
  );
}
