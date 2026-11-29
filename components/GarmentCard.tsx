import { X } from "lucide-react";
import type { ClothingItem } from "@/lib/types";
import GarmentTile from "./GarmentTile";

interface Props {
  item: ClothingItem;
  onRemove: (id: string) => void;
}

// A closet piece in the Wardrobe grid, with a quiet Remove button.
export default function GarmentCard({ item, onRemove }: Props) {
  const meta = [item.category, item.color, item.pattern !== "solid" && item.pattern].filter(Boolean).join(" · ");
  return (
    <li>
      <GarmentTile item={item} meta={meta}>
        {/* Quiet action: shows on hover or keyboard focus */}
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove ${item.name}`}
          className="absolute top-[12%] right-2 grid h-9 w-9 place-items-center rounded-full border border-rule bg-paper opacity-0 transition-opacity group-hover:opacity-100 hover:border-ink focus-visible:opacity-100"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </GarmentTile>
    </li>
  );
}
