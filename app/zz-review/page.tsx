// Temporary review page for screenshots (deleted before the final build).
//   ?cells=style|items|hair|hairstyle|skin;...   models side by side
//   ?audit=1                                     every demo item with a photo: photo | thumbnail | on both bodies
import { Suspense } from "react";
import GarmentArt from "@/components/GarmentArt";
import Model, { type HairColor } from "@/components/Model";
import type { Hairstyles } from "@/components/hairstyles";
import { wardrobeItems } from "@/lib/mockData";
import type { ClothingItem, ModelStyle } from "@/lib/types";

const get = (ids: string) => ids.split(",").filter(Boolean).map((id) => wardrobeItems.find((i) => i.id === id)!);

// What each kind of piece is shown with, so it's seen in context.
function context(item: ClothingItem, style: ModelStyle): string {
  const top = style === "feminine" ? "i3" : "i20";
  const bottom = style === "feminine" ? "i32" : "i32";
  const shoes = style === "feminine" ? "i23" : "i39";
  switch (item.category) {
    case "Tops":
      return `${item.id},${bottom},${shoes}`;
    case "Dresses":
      return `${item.id},${shoes}`;
    case "Bottoms":
      return `${top},${item.id},${shoes}`;
    case "Outerwear":
      return `${top},${item.id},${bottom},${shoes}`;
    case "Shoes":
      return `${top},${bottom},${item.id}`;
    default:
      return `${top},${bottom},${shoes},${item.id}`;
  }
}

async function Audit({ only }: { only?: string }) {
  const items = wardrobeItems.filter((i) => i.photoUrl && (!only || only.split(",").includes(i.id)));
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: 10, background: "#f6f1e7", width: 1900 }}>
      {items.map((item) => (
        <div key={item.id} className="audit" style={{ width: 456, background: "#fff", padding: 6, fontFamily: "sans-serif" }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
            {item.id} · {item.name} · {item.kind} · {item.color}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "150px 90px 100px 100px", gap: 4, alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.photoUrl} alt="" style={{ width: 150, height: 150, objectFit: "contain" }} />
            <div style={{ width: 90, height: 90 }}>
              <GarmentArt kind={item.kind} color={item.color} pattern={item.pattern} className="h-full w-full" />
            </div>
            {(["feminine", "masculine"] as const).map((style) => (
              <div key={style} style={{ background: "#f5c344" }}>
                <Model style={style} skinTone="#c98e6b" hairColor="brown" hairstyles={{ feminine: "ponytail" }} outfit={get(context(item, style))} className="block h-auto w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

async function Cells({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const p = await searchParams;
  if (p.audit) return <Audit only={p.only} />;
  const cells = (p.cells ?? "").split(";").filter(Boolean);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 8, background: "#f6f1e7" }}>
      {cells.map((c, n) => {
        // style|items|hair|hairstyle|skin
        const [style, items, hair, hs, skin] = c.split("|");
        const hairstyles = { [style]: hs || (style === "feminine" ? "ponytail" : "short") } as Partial<Hairstyles>;
        return (
          <div key={n} className="cell" style={{ width: p.w ? Number(p.w) : 200, background: "#f5c344" }}>
            <Model
              style={style as ModelStyle}
              skinTone={`#${skin || "c98e6b"}`}
              hairColor={(hair || "brown") as HairColor}
              hairstyles={hairstyles}
              outfit={get(items)}
              className="block h-auto w-full"
            />
          </div>
        );
      })}
    </div>
  );
}

export default function Review({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  return (
    <Suspense>
      <Cells searchParams={searchParams} />
    </Suspense>
  );
}
