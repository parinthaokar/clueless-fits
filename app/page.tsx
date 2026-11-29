import Model, { SKIN_TONES } from "@/components/Model";
import Navbar from "@/components/Navbar";
import { Arch, Button, Kicker } from "@/components/ui";
import { defaultLooks } from "@/lib/mockData";
import { toModelOutfit } from "@/lib/outfit";

const steps = [
  { title: "Snap your clothes", body: "Photograph a piece, or upload a picture you already have." },
  { title: "We tag every piece", body: "Category and color fill in for you, and you can edit anything." },
  { title: "Get styled", body: "Pick an occasion and see the look on your model." },
];

// The hero model wears the default feminine look: the grey double-breasted suit.
const heroLook = defaultLooks.feminine;

export default function Home() {
  return (
    <>
      <Navbar landing />

      <main className="mx-auto max-w-[1280px] px-5 pt-8 pb-12 sm:px-12 sm:pt-10">
        <div className="flex flex-wrap items-center gap-10">
          <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-[22px]">
            <Kicker>Issue no. 1 · Your closet</Kicker>
            <h1 className="font-serif text-[52px] leading-[0.98] font-normal tracking-[-0.01em] sm:text-[72px] lg:text-[92px]">
              What should I <em className="text-raspberry">wear</em> today?
            </h1>
            <p className="max-w-[32rem] text-[17px] leading-[1.55] text-[#3d3832] sm:text-[19px]">
              Your clothes, photographed and tagged. Outfits styled from what you already own, tried on a model
              before you get dressed.
            </p>
            <div className="mt-2 flex flex-wrap gap-3.5">
              <Button href="/wardrobe" className="min-h-[52px] px-7">
                Start my closet
              </Button>
              <Button href="/wardrobe" variant="secondary" className="min-h-[52px] px-7">
                Try the demo closet
              </Button>
            </div>
          </div>

          <figure className="flex min-w-0 flex-[1_1_380px] flex-col items-center gap-3">
            <Arch className="aspect-[40/52] w-full max-w-[400px]">
              <Model
                style="feminine"
                skinTone={SKIN_TONES[2]}
                outfit={toModelOutfit(heroLook.items)}
                className="block h-auto w-[74%]"
              />
            </Arch>
            <figcaption className="text-center text-[13px] tracking-[0.04em] text-muted">
              The Work look: grey double-breasted suit, pointed pumps, tortoiseshell frames.
            </figcaption>
          </figure>
        </div>

        <section aria-labelledby="how-it-works" className="mt-11 border-t border-ink">
          <h2 id="how-it-works" className="sr-only">
            How it works
          </h2>
          <ol className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-10">
            {steps.map((step, i) => (
              <li key={step.title} className="pt-5">
                <p aria-hidden="true" className="font-serif text-[40px] leading-tight text-raspberry">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-1 mb-1.5 font-serif text-[26px] font-normal">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="text-[15px] leading-normal text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 text-[13px] text-muted">
            Tagging model trained on 200,806 catalog items across 11 categories · built for a UNC Charlotte data
            science project
          </p>
        </section>
      </main>
    </>
  );
}
