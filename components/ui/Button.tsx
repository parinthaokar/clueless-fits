import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cx } from "./cx";

// Pill-shaped button, no shadows.
// variant="primary"   → ink fill, paper text ("Start my closet", "Tag it", "+ Add a piece")
// variant="save"      → raspberry fill, white text ("Save look", "Save to closet")
// variant="secondary" → 1.5px ink outline ("Cancel", "Open in Fitting Room")
// variant="text"      → underlined bold text ("Shuffle", "Delete")
// Renders a <Link> when href is set, otherwise a <button>.
// loading (buttons only): shows a spinner, disables the button and sets aria-busy.
type Variant = "primary" | "save" | "secondary" | "text";
type Common = {
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
};
type AsLink = Common & { href: string; "aria-label"?: string };
type AsButton = Common & { href?: undefined; loading?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>;

const variants: Record<Variant, string> = {
  primary: "rounded-full border-[1.5px] border-ink bg-ink px-6 text-paper hover:bg-ink/85",
  save: "rounded-full border-[1.5px] border-raspberry bg-raspberry px-6 text-white hover:bg-raspberry/90",
  secondary: "rounded-full border-[1.5px] border-ink bg-transparent px-6 text-ink hover:bg-ink/5",
  text: "rounded-full px-2 text-ink underline underline-offset-4 hover:text-raspberry",
};

export default function Button(props: AsLink | AsButton) {
  const { variant = "primary", className, children } = props;
  const classes = cx(
    "inline-flex min-h-11 items-center justify-center gap-2 text-center text-[15px] font-bold transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    className,
  );

  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={classes} aria-label={props["aria-label"]}>
        {children}
      </Link>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { variant: _v, className: _c, children: _ch, href: _h, type = "button", loading = false, disabled, ...buttonProps } = props;
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...buttonProps}>
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
