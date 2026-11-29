"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import CatalogPicks from "@/components/CatalogPicks";
import Model from "@/components/Model";
import { Arch, Button, Kicker, PageTitle, Pill, RatingDots, Warn } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { looksByOccasion, occasions, wardrobeItems, weather } from "@/lib/mockData";
import { bodyOfHairstyle, hairstyleFor } from "@/components/hairstyles";
import { appearanceFromQuery, lookFromQuery, lookToQuery, sortBySlot, toModelOutfit } from "@/lib/outfit";
import { useAdoptAppearance, useStore } from "@/lib/store";
import { askStylist, type StylistReply } from "@/lib/stylistAi";
import type { ChatMessage, ModelStyle, OutfitItem, OutfitSuggestion } from "@/lib/types";
import type { HairColor, SkinTone } from "@/components/Model";

// design/lookbook/B-Stylist.dc.html. The chat goes to the AI stylist (Gemini, via app/api/stylist),
// which can build a look from the closet, edit the current one, and change the model's body,
// skin tone and hair colour. If the AI can't answer (e.g. no key), the occasion pills and
// Shuffle fall back to the mock looks in lib/mockData.ts (looksByOccasion).
// "Ask the stylist" in the Fitting Room comes back here with that look in the URL.
export type StylistParams = { items?: string; occasion?: string; model?: string; skin?: string; hair?: string; hairstyle?: string };

// Each body has its own mock looks (lib/mockData.ts), so the masculine model is never put in
// a skirt and pumps, and vice versa.
const lookFor = (body: ModelStyle, occasion: string, index: number): OutfitSuggestion => {
  const pool = looksByOccasion[body][occasion];
  return { ...pool[index % pool.length], occasion, model: body };
};

let messageCount = 0;
const newId = () => `chat-${++messageCount}`;

const FROM_FITTING_ROOM =
  "you put this together in the Fitting Room. Pick an occasion or hit Shuffle and I'll suggest something else.";

export default function StylistView({ params }: { params: StylistParams }) {
  const store = useStore();
  // Skin tone and hair colour come from the store; one handed over in the URL is adopted into it.
  const appearance = appearanceFromQuery(params.skin, params.hair, params.hairstyle);
  useAdoptAppearance(appearance);
  // Style changes made in the chat win over the URL (and are saved to the store too).
  const [styleEdits, setStyleEdits] = useState<{ model?: ModelStyle; skin?: SkinTone; hair?: HairColor }>({});
  const skin = styleEdits.skin ?? appearance.skin ?? store.skinTone;
  const hair = styleEdits.hair ?? appearance.hair ?? store.hairColor;
  const hairstyles = { ...store.hairstyles, ...appearance.hairstyles };
  const [occasion, setOccasion] = useState(
    params.occasion && occasions.includes(params.occasion) ? params.occasion : "Work",
  );
  const [index, setIndex] = useState(0);
  const [showFittingRoomLook, setShowFittingRoomLook] = useState(!!params.items);
  // Only what's actually said in the chat; the greeting above it is static and never sent to Gemini.
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  // The AI's latest look, as closet ids; resolved against the closet on every render.
  const [aiLook, setAiLook] = useState<NonNullable<StylistReply["look"]> | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const chatRef = useRef<HTMLDivElement>(null);

  // The Fitting Room look is derived (not copied into state) so pieces from the stored closet
  // resolve once the store has loaded. Stylist suggestions use the demo closet, so check it too.
  const fittingRoomLook =
    showFittingRoomLook && params.items
      ? lookFromQuery(params.items, [...store.closet, ...wardrobeItems], params.occasion)
      : undefined;
  // The body the user picked (chat, then the URL from the Fitting Room, then the store) wins, so
  // Shuffle and occasion changes never flip it, and the mock looks come from that body's own list.
  const pickedModel = params.model === "feminine" || params.model === "masculine" ? params.model : store.modelStyle;
  const body: ModelStyle = styleEdits.model ?? pickedModel ?? "feminine";
  const fromAi = aiLook ? lookFromQuery(aiLook.itemIds.join(","), store.closet, aiLook.occasion) : undefined;
  const look: OutfitSuggestion =
    fromAi && aiLook
      ? { ...fromAi, id: "ai", why: aiLook.why, closetGap: aiLook.closetGap }
      : fittingRoomLook
        ? { ...fittingRoomLook, why: FROM_FITTING_ROOM }
        : lookFor(body, occasion, index);
  const model = styleEdits.model ?? pickedModel ?? look.model ?? body;

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function showLook(nextOccasion: string, nextIndex: number) {
    setOccasion(nextOccasion);
    setIndex(nextIndex);
    setShowFittingRoomLook(false);
    setAiLook(null);
    resetSave();
  }

  function resetSave() {
    setSavedId(null);
    setRating(0);
  }

  function toggleSave() {
    if (savedId) {
      store.deleteLook(savedId);
      setSavedId(null);
    } else {
      setSavedId(store.saveLook({ ...look, model }, rating));
    }
  }

  // A rating given after saving updates the saved look; one given before is saved with it.
  function rate(value: number) {
    setRating(value);
    if (savedId) store.rateLook(savedId, value);
  }

  /** Sends a message to the AI stylist. `fallback` shows a mock look if the AI can't answer. */
  async function send(userText: string, fallback?: () => void) {
    if (thinking) return;
    const history: ChatMessage[] = [...messages, { id: newId(), role: "user", text: userText }];
    setMessages(history);
    setThinking(true);
    let reply: string;
    try {
      const res = await askStylist({
        messages: history.map(({ role, text }) => ({ role, text })),
        closet: store.closet.map(({ id, name, category, kind, color, pattern, description }) => ({
          id,
          name,
          category,
          kind,
          color,
          pattern,
          description,
        })),
        currentLook: { occasion: look.occasion, itemIds: look.items.map((i) => i.item.id) },
        appearance: { model, skinTone: skin, hairColor: hair, hairstyle: hairstyleFor(model, hairstyles) },
        weather,
      });
      reply = res.reply;
      if (res.look) {
        setAiLook(res.look);
        setShowFittingRoomLook(false);
        if (occasions.includes(res.look.occasion)) setOccasion(res.look.occasion);
        resetSave();
      }
      if (res.appearance) {
        const { model: m, skinTone: s, hairColor: h, hairstyle: hs } = res.appearance;
        setStyleEdits((e) => ({ model: m ?? e.model, skin: s ?? e.skin, hair: h ?? e.hair }));
        if (m) store.setModelStyle(m);
        if (s) store.setSkinTone(s);
        if (h) store.setHairColor(h);
        // The hairstyle belongs to whichever body it's a style for (the store ignores a mismatch).
        const hsBody = hs && bodyOfHairstyle(hs);
        if (hs && hsBody) store.setHairstyle(hsBody, hs);
      }
    } catch (err) {
      reply = err instanceof Error ? err.message : "Something went wrong.";
      if (fallback) {
        fallback();
        reply += " Here's one from my notes instead →";
      }
    }
    setMessages((m) => [...m, { id: newId(), role: "assistant", text: reply }]);
    setThinking(false);
  }

  function pickOccasion(o: string) {
    void send(`What should I wear for ${o.toLowerCase()}?`, () => showLook(o, 0));
  }

  function shuffle() {
    void send("Show me a different option for this occasion.", () =>
      showLook(occasion, fittingRoomLook || aiLook ? index : index + 1),
    );
  }

  function askForChange(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || thinking) return;
    void send(text.trim());
    setText("");
  }

  const bubble = "max-w-[85%] px-4 py-3 text-[15px] leading-normal";
  const stylistSays = (key: string, content: React.ReactNode, muted = false) => (
    <div key={key} className="flex items-start gap-2.5">
      <span
        aria-hidden="true"
        className="grid h-[34px] w-[34px] flex-none place-items-center rounded-full bg-mustard font-serif text-lg leading-none"
      >
        C
      </span>
      <p className={cx(bubble, "rounded-[4px_18px_18px_18px] bg-white", muted && "text-muted")}>
        <span className="sr-only">Stylist{muted ? " is" : ":"} </span>
        {content}
      </p>
    </div>
  );

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-wrap items-start gap-11">
        {/* Conversation */}
        <section aria-labelledby="stylist-title" className="flex min-w-0 flex-[1_1_360px] flex-col gap-5">
          <div>
            <Kicker>The stylist</Kicker>
            <PageTitle id="stylist-title" className="mt-1.5">
              Where are you <em>going?</em>
            </PageTitle>
          </div>

          <div role="group" aria-label="Occasion" className="flex flex-wrap gap-2">
            {occasions.map((o) => (
              <Pill key={o} selected={o === occasion} onClick={() => pickOccasion(o)}>
                {o}
              </Pill>
            ))}
          </div>

          <div
            ref={chatRef}
            role="log"
            aria-busy={thinking}
            aria-label="Conversation with the stylist"
            className="flex max-h-[380px] flex-col gap-3.5 overflow-y-auto border-t border-ink pt-[18px] pr-1"
          >
            {stylistSays(
              "greeting",
              params.items
                ? "Here's the look you put together in the Fitting Room. Ask me to tweak it, or rate it and save it →"
                : `It's ${weather.tempF}°F and ${weather.summary}. Pick an occasion or ask me for a look, a swap, or a new hair colour.`,
            )}
            {messages.map((m) =>
              m.role === "user" ? (
                <p key={m.id} className={cx(bubble, "self-end rounded-[18px_18px_4px_18px] bg-ink text-paper")}>
                  <span className="sr-only">You: </span>
                  {m.text}
                </p>
              ) : (
                stylistSays(m.id, m.text)
              ),
            )}
            {thinking && stylistSays("thinking", "thinking…", true)}
          </div>

          <form
            onSubmit={askForChange}
            className="flex items-center gap-2.5 border-b-[1.5px] border-ink pb-1.5 focus-within:border-raspberry"
          >
            <label htmlFor="ask" className="sr-only">
              Ask the stylist for a change
            </label>
            <input
              id="ask"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask for a look, a swap, new hair…"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-muted"
            />
            <Button type="submit" variant="save" disabled={thinking} className="px-5">
              Ask
            </Button>
          </form>
        </section>

        {/* Today's look */}
        <section
          aria-labelledby="look-title"
          className="flex min-w-0 flex-[999_1_560px] flex-wrap items-start justify-center gap-8"
        >
          <figure className="m-0 flex min-w-0 flex-[1_1_260px] justify-center">
            <Arch className="aspect-[32/54] w-full max-w-[320px]">
              <Model
                style={model}
                skinTone={skin}
                hairColor={hair}
                hairstyles={hairstyles}
                outfit={toModelOutfit(look.items)}
                className="block h-auto w-[94%]"
              />
            </Arch>
          </figure>

          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-4">
            <div>
              <Kicker tone="muted">
                Today&apos;s look · {look.occasion} · <span aria-hidden="true">{weather.icon} </span>
                {weather.tempF}°F
              </Kicker>
              <PageTitle as="h2" size="md" id="look-title" className="mt-1">
                The <em>{look.occasion}</em> look
              </PageTitle>
            </div>

            <CreditsList items={sortBySlot(look.items)} />

            <p className="font-serif text-[19px] leading-[1.4] italic">
              <span className="sr-only">Why it works: </span>“{look.why}”
            </p>
            {look.closetGap && <Warn title="Closet gap:">{look.closetGap}</Warn>}

            <div className="flex flex-wrap items-center gap-2.5">
              <Kicker as="span" tone="muted" className="sm:text-[11px]">
                Rate it
              </Kicker>
              <RatingDots value={rating} onChange={rate} label="Rate this look" />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="save" onClick={toggleSave} aria-pressed={savedId !== null}>
                {savedId ? "Saved ✓" : "Save look"}
              </Button>
              <Button variant="secondary" href={`/fitting-room?${lookToQuery(look, model, { skin, hair, hairstyles })}`}>
                Open in Fitting Room
              </Button>
              <Button variant="text" onClick={shuffle}>
                <RotateCw size={14} aria-hidden="true" /> Shuffle
              </Button>
            </div>
          </div>
        </section>
      </div>

      <CatalogPicks occasion={look.occasion} />
    </div>
  );
}

// The numbered credits list: 01–04 in raspberry serif, the piece, its slot, thin rules between.
function CreditsList({ items }: { items: OutfitItem[] }) {
  return (
    <ol className="border-t border-ink text-[15px]">
      {items.map(({ slot, item }, i) => (
        <li key={item.id} className="flex items-baseline gap-3 border-b border-rule py-[9px]">
          <span aria-hidden="true" className="font-serif text-raspberry">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1">{item.name}</span>
          <span className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">{slot}</span>
        </li>
      ))}
    </ol>
  );
}
