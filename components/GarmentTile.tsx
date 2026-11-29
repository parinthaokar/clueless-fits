import { cx } from "@/components/ui/cx";
import type { ClothingItem } from "@/lib/types";
import GarmentImage from "./GarmentImage";

// The Lookbook garment tile: a white arch-topped picture, a small-caps line
// (category · color, or the look slot), then the name in the serif.
// Used by the Wardrobe grid and the catalog picks on the Stylist.
export default function GarmentTile({
  item,
  meta,
  size = "md",
  children,
}: {
  item: ClothingItem;
  /** The small-caps line, e.g. "Outerwear · Slate". */
  meta: string;
  size?: "md" | "sm";
  /** Overlay actions, e.g. Remove. */
  children?: React.ReactNode;
}) {
  return (
    <figure className="group relative m-0">
      <div className={cx("aspect-[4/5] rounded-t-full bg-white", size === "md" ? "p-5 sm:p-6" : "p-3 sm:p-4")}>
        <GarmentImage item={item} />
      </div>
      {children}
      <figcaption className="pt-2.5">
        <span className="block text-[11px] font-bold tracking-[0.12em] text-muted uppercase">{meta}</span>
        <span
          className={cx(
            "mt-0.5 block font-serif leading-snug",
            size === "md" ? "text-[17px] sm:text-xl" : "text-base sm:text-[17px]",
          )}
        >
          {item.name}
        </span>
      </figcaption>
    </figure>
  );
}
