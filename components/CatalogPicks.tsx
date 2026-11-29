"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import GarmentTile from "@/components/GarmentTile";
import { Button, Kicker, PageTitle } from "@/components/ui";
import { sortBySlot } from "@/lib/outfit";
import type { OutfitItem } from "@/lib/types";

// "Discover" card: pieces from the Polyvore catalog picked by our recommendation model
// (FashionCLIP + trained adapter + category prior, served on Modal via /api/outfit).
// The chat above styles looks from the user's closet; this suggests pieces they don't own yet.
// Each pick shows its catalog photo (falls back to a drawing from its name, lib/recommend.ts).
export default function CatalogPicks({ occasion }: { occasion: string }) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<OutfitItem[] | null>(null);
  const [query, setQuery] = useState("");
  const [variant, setVariant] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function find(q: string, v: number) {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/outfit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q, variant: v }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setItems((await res.json()).items);
      setQuery(q);
      setVariant(v);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  const search = () => find(text.trim() || `${occasion} outfit`, 0);

  return (
    <section aria-labelledby="catalog-title" className="flex flex-col gap-4 border-t border-ink pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Kicker>From the catalog</Kicker>
          <PageTitle as="h2" size="md" id="catalog-title" className="mt-1">
            Discover <em>new pieces</em>
          </PageTitle>
        </div>
        {items && (
          <Button variant="text" onClick={() => void find(query, variant + 1)}>
            <RotateCw size={14} aria-hidden="true" /> Shuffle
          </Button>
        )}
      </div>
      <p className="text-muted">
        Pieces from the catalog that fit what you&apos;re after, picked by our recommendation model.
      </p>

      <form
        className="flex flex-wrap items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <label htmlFor="catalog-q" className="sr-only">
          What are you looking for?
        </label>
        <input
          id="catalog-q"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Describe a piece, or leave blank for ${occasion.toLowerCase()}`}
          maxLength={200}
          className="min-w-0 flex-[1_1_240px] border-0 border-b-[1.5px] border-ink bg-transparent py-2.5 text-base outline-none placeholder:text-muted focus-visible:border-raspberry"
        />
        <Button type="submit" loading={loading}>
          Find pieces
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-[15px] text-raspberry">
          The recommender didn&apos;t answer. It may be waking up, so try again in a few seconds.
        </p>
      )}

      {items && (
        <ul
          className="mt-2 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] sm:gap-x-6"
          aria-busy={loading}
        >
          {sortBySlot(items).map(({ slot, item }) => (
            <li key={item.id}>
              <GarmentTile item={item} meta={slot} size="sm" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
