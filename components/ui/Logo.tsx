import Link from "next/link";
import { cx } from "./cx";

// The serif "Clueless Closet" wordmark.
export default function Logo({ href, className }: { href?: string; className?: string }) {
  const classes = cx("font-serif text-[26px] leading-none whitespace-nowrap text-ink sm:text-[30px]", className);
  if (href) {
    return (
      <Link href={href} className={classes}>
        Clueless Closet
      </Link>
    );
  }
  return <span className={classes}>Clueless Closet</span>;
}
