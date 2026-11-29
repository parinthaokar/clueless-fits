import { cx } from "./cx";

// Serif page title, 40px on phones up to 52–56px. Put the one italic word in <em>:
// <PageTitle>Your <em>closet</em></PageTitle>
export default function PageTitle({
  as: Tag = "h1",
  size = "lg",
  id,
  className,
  children,
}: {
  as?: "h1" | "h2";
  size?: "lg" | "md";
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag
      id={id}
      className={cx(
        "font-serif leading-none font-normal",
        size === "lg" ? "text-[40px] sm:text-[52px] lg:text-[56px]" : "text-[32px] leading-[1.05] sm:text-[36px]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
