import { cx } from "./cx";

// Flat white panel: no border, no shadow. accent → a 3px mustard rule on top
// (the "Tagged from the name" readout). Padding is up to the caller via className.
interface Props extends React.HTMLAttributes<HTMLElement> {
  accent?: boolean;
  as?: "div" | "section" | "article" | "li";
}

export default function Card({ accent = false, as: Tag = "div", className, ...rest }: Props) {
  return <Tag className={cx("bg-white", accent && "border-t-[3px] border-mustard", className)} {...rest} />;
}
