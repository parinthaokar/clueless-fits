"use client";

import { useState } from "react";
import Link from "next/link";
import EmptyState from "@/components/EmptyState";
import Model from "@/components/Model";
import { Arch, Button, Kicker, PageTitle, RatingDots, Tabs } from "@/components/ui";
import { sortBySlot, toModelOutfit, withAppearance } from "@/lib/outfit";
import { useStore } from "@/lib/store";
import type { SavedOutfit } from "@/lib/types";

// design/lookbook/B-Saved.dc.html. Looks saved from the Stylist and the Fitting Room
// (lib/store.tsx), newest first. Ratings are the 1–5 "style fit" score; they can be given
// or changed here too.

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// Saved looks alternate arch tints.
const tints = ["mustard", "pink"] as const;

export default function SavedPage() {
  const { saved, deleteLook } = useStore();
  const [filter, setFilter] = useState("All");
  const [announcement, setAnnouncement] = useState("");

  const occasions = [...new Set(saved.map((l) => l.occasion))];
  // If the last look of the chosen occasion is deleted, fall back to All.
  const active = filter === "All" || occasions.includes(filter) ? filter : "All";
  const visible = active === "All" ? saved : saved.filter((l) => l.occasion === active);
  const counts: Record<string, number> = { All: saved.length };
  for (const o of occasions) counts[o] = saved.filter((l) => l.occasion === o).length;

  function remove(look: SavedOutfit) {
    deleteLook(look.id);
    setAnnouncement(`Deleted the ${look.occasion.toLowerCase()} look`);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Kicker>
          {saved.length === 0
            ? "Nothing saved yet"
            : `${saved.length} ${saved.length === 1 ? "look" : "looks"} saved · rate them so the stylist learns what you like`}
        </Kicker>
        <PageTitle className="mt-1.5">
          Saved <em>looks</em>
        </PageTitle>
      </div>

      {saved.length > 1 && occasions.length > 1 && (
        <Tabs
          label="Filter by occasion"
          options={["All", ...occasions]}
          counts={counts}
          selected={active}
          onSelect={setFilter}
        />
      )}

      {saved.length === 0 ? (
        <EmptyState title="No saved looks yet">
          <p className="w-full">Save a look from the Stylist or the Fitting Room and it shows up here.</p>
          <Button href="/stylist">Ask the stylist</Button>
          <Button variant="secondary" href="/fitting-room">
            Open the Fitting Room
          </Button>
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-8">
          {visible.map((look, i) => (
            <li key={look.id}>
              <SavedLookCard look={look} tint={tints[i % tints.length]} onDelete={() => remove(look)} />
            </li>
          ))}
          <li>
            <div className="flex h-[380px] w-full flex-col items-center justify-center gap-2.5 rounded-t-full border-[1.5px] border-dashed border-ink px-8 pt-16 text-center">
              <p className="font-serif text-[30px]">+ New look</p>
              <p className="text-sm leading-[1.45] text-muted">
                Ask the{" "}
                <Link href="/stylist" className="font-bold text-ink underline underline-offset-4 hover:text-raspberry">
                  stylist
                </Link>{" "}
                or build one in the{" "}
                <Link href="/fitting-room" className="font-bold text-ink underline underline-offset-4 hover:text-raspberry">
                  Fitting Room
                </Link>
                .
              </p>
            </div>
          </li>
        </ul>
      )}

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

function SavedLookCard({
  look,
  tint,
  onDelete,
}: {
  look: SavedOutfit;
  tint: (typeof tints)[number];
  onDelete: () => void;
}) {
  const { modelStyle, skinTone, hairColor, hairstyles, rateLook } = useStore();
  const titleId = `saved-${look.id}`;
  const items = sortBySlot(look.items);

  return (
    <article aria-labelledby={titleId} className="flex flex-col gap-3">
      <Arch tone={tint} className="h-[380px] w-full">
        <Model
          style={look.model ?? modelStyle ?? "feminine"}
          skinTone={skinTone}
          hairColor={hairColor}
          hairstyles={hairstyles}
          outfit={toModelOutfit(items)}
          className="block aspect-[200/330] h-[350px] w-auto"
        />
      </Arch>

      <div className="flex items-baseline justify-between gap-2.5">
        <h2 id={titleId} className="font-serif text-[26px] leading-tight font-normal">
          {look.occasion} look
        </h2>
        <span className="text-[11px] font-bold tracking-[0.14em] whitespace-nowrap text-muted uppercase">
          <span className="sr-only">Saved </span>
          {formatDate(look.savedAt)}
        </span>
      </div>
      <ul className="flex flex-col gap-0.5 text-sm text-muted">
        {items.map(({ slot, item }) => (
          <li key={item.id} className="truncate">
            <span className="text-[11px] font-bold tracking-[0.12em] text-ink uppercase">{slot}</span> {item.name}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Style fit</span>
        <RatingDots value={look.rating} onChange={(n) => rateLook(look.id, n)} label={`Rate the ${look.occasion} look`} />
        {look.rating === 0 && <span className="text-[13px] text-muted">Not rated yet</span>}
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Button
          variant="secondary"
          href={`/fitting-room?${withAppearance(new URLSearchParams({ saved: look.id }), { skin: skinTone, hair: hairColor, hairstyles })}`}
        >
          Open in Fitting Room
        </Button>
        <Button
          variant="text"
          onClick={onDelete}
          aria-label={`Delete the ${look.occasion} look`}
          className="text-muted"
        >
          Delete
        </Button>
      </div>
    </article>
  );
}
