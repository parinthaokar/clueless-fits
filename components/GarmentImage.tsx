import GarmentArt from "./GarmentArt";
import type { ClothingItem } from "@/lib/types";

// An item's picture: the user's own photo if there is one, otherwise its drawing.
// Transparent, so it sits on whatever tile it's in (white arch tiles, round thumbnails).
// The parent controls the size. Plain <img> so uploaded blob previews work too.
type Props = {
  item: Pick<ClothingItem, "name" | "kind" | "color" | "pattern" | "rise" | "tuck" | "hem" | "length" | "photoUrl">;
};

export default function GarmentImage({ item }: Props) {
  return (
    <div className="h-full w-full overflow-hidden">
      {item.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.photoUrl}
          alt={item.name}
          className="h-full w-full object-contain transition-transform duration-700 group-hover:scale-105"
        />
      ) : (
        <GarmentArt kind={item.kind} color={item.color} pattern={item.pattern} rise={item.rise} tuck={item.tuck} hem={item.hem} length={item.length} label={item.name} background={null} />
      )}
    </div>
  );
}
