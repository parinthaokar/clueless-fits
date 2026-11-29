# Clueless Closet: Lookbook theme (design B)

This replaces the plaid-hybrid look from `design/DESIGN.md`. The routes, data, the store, the /predict API and every feature stay the same. Only the look and layout change.

The `*.dc.html` files in this folder are the approved mockups. Each one is a plain HTML page with inline styles, so the exact colors, sizes and spacing can be copied from them. Ignore the `<script src="./support.js">` line and the `<x-dc>`, `<helmet>` and `data-dc-script` wrappers; they belong to the design tool. Images point at `/_blob/...` paths that don't exist in the app: use the app's own `<Model>` and `<GarmentArt>` components in those spots.

| Route | Mockup |
|---|---|
| `/` | `B-Landing.dc.html` |
| `/wardrobe` | `B-Wardrobe.dc.html` |
| Add a piece (drawer or page) | `B-AddPiece.dc.html` |
| `/stylist` | `B-Stylist.dc.html` |
| `/fitting-room` | `B-FittingRoom.dc.html` |
| `/saved` | `B-Saved.dc.html` |

## Tokens

| Token | Value | Use |
|---|---|---|
| paper | `#fbf8f2` | Page background (replaces cream `#fffaf0`) |
| ink | `#1d1a16` | Text, rules, dark buttons |
| raspberry | `#c2185b` | Kickers, numbers, active nav, primary "Save" buttons, top confidence bar |
| mustard | `#f6c544` | The arch behind the model, plaid stripe |
| denim | `#2a78d6` | Secondary confidence bars |
| muted | `#4d4842` | Secondary text (passes 4.5:1 on paper) |
| rule | `#d9d2c4` | Light dividers |
| track | `#f0eadf` | Bar tracks |
| white | `#ffffff` | Garment tiles, chat bubbles |
| warn | `#fff3c4` | "Closet gap" note |

## Type

- **DM Serif Display** (400, plus italic) for the logo, page titles, look titles, numbers (01, 02 …) and pull quotes. One italic word per title is the house style: "Your *closet*", "The *Work* look".
- **Inter** (400/500/700) for everything else.
- Kicker labels: 11–13px, 700, uppercase, letter-spacing .12–.16em, raspberry or muted.
- Page titles 52–56px serif, line-height 1. Landing headline 92px (scale down on phones).
- Load both with `next/font/google`. Drop Libre Baskerville.

## Components

- **Plaid stripe:** a 10px plaid band at the very top of every page (the CSS is in each mockup's `.plaidband`). It's the only plaid left.
- **Header:** uppercase nav links on the left (13px, letter-spacing .12em), the serif "Clueless Closet" logo in the middle, weather or Sign in on the right, a 1px ink rule underneath. Active link = raspberry with a 2px underline.
- **Buttons:** pill-shaped (`border-radius: 999px`), no drop shadows. Primary = ink fill with paper text; "Save" actions = raspberry fill; secondary = 1.5px ink outline.
- **Tabs (category / occasion filters on Wardrobe and Saved):** uppercase text links with a 2px ink underline on the active one, on a 1px rule.
- **Occasion pills (Stylist):** outline pills; selected = ink fill.
- **Arch:** the model always stands in a mustard arch (`border-radius: Wpx Wpx 0 0`, model aligned to the bottom). Saved looks use tinted arches (mustard, pink `#f4c6d6`).
- **Garment tiles:** white arch-topped tiles (`border-radius: 120px 120px 0 0`), small-caps category · color line, then the name in the serif.
- **Numbered credits list:** 01–04 in raspberry serif, item name, thin rules between rows. Used on the Fitting Room and Stylist.
- **Swatches:** 32px circles with a 1.5px ink border; selected = 2px raspberry outline offset 3px.
- **Rating:** five 28px circles, raspberry filled / outline empty.
- **Remove** the old hard `0 6px 0 mustard` card shadows, the 2px ink card borders and the `box-shadow: 0 4px 0 ink` buttons everywhere.

## Keep as it is

- The `<Model>` component exactly as it is now, with all its options (body, skin tone, hair colour). Don't change Model.tsx or modelHair.ts.
- All behaviour: the store, swaps, Save, ratings, the URL hand-offs, Tag it and its top-3 bars, the 0.5 "Not sure" threshold, the note about tagging from the name, and any Stylist chat already in the code.
- Accessibility: labels on every button and swatch, the model's outfit aria-label, no colour-only meaning, no sideways scroll at 375px (columns stack; the arch sits above the credits list on phones).
