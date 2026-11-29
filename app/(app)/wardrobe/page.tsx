"use client";

import { useState } from "react";
import AddPieceDrawer from "@/components/AddPieceDrawer";
import EmptyState from "@/components/EmptyState";
import GarmentCard from "@/components/GarmentCard";
import { Button, Kicker, PageTitle, Tabs } from "@/components/ui";
import { categories, MOCK_TODAY } from "@/lib/mockData";
import { useStore } from "@/lib/store";
import type { ClothingItem } from "@/lib/types";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function addedThisWeek(items: ClothingItem[]) {
  const today = Date.parse(MOCK_TODAY);
  return items.filter((i) => today - Date.parse(i.addedAt) < WEEK_MS).length;
}

export default function WardrobePage() {
  const { closet: items, addItem, removeItem } = useStore();
  const [filter, setFilter] = useState("All");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const visible = filter === "All" ? items : items.filter((i) => i.category === filter);
  const counts: Record<string, number> = { All: items.length };
  for (const c of categories) counts[c] = items.filter((i) => i.category === c).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Kicker>
            {items.length} {items.length === 1 ? "piece" : "pieces"} · {addedThisWeek(items)} added this week
          </Kicker>
          <PageTitle className="mt-1.5">
            Your <em>closet</em>
          </PageTitle>
        </div>
        <Button onClick={() => setDrawerOpen(true)}>+ Add a piece</Button>
      </div>

      <Tabs
        label="Filter by category"
        options={["All", ...categories]}
        counts={counts}
        selected={filter}
        onSelect={setFilter}
      />

      {items.length === 0 ? (
        <EmptyState title="Your closet is empty">
          <Button onClick={() => setDrawerOpen(true)}>+ Add your first piece</Button>
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState title={`No ${filter.toLowerCase()} yet`} />
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-x-6">
          {visible.map((item) => (
            <GarmentCard key={item.id} item={item} onRemove={removeItem} />
          ))}
        </ul>
      )}

      {drawerOpen && <AddPieceDrawer onClose={() => setDrawerOpen(false)} onAdd={addItem} />}
    </div>
  );
}
