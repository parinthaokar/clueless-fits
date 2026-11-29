# Hairstyles: approved set

`hairstyles.png` and `hairstyles_reference.html` show every approved style on all five skin tones, with several hair colours and with glasses. `hairstyles_reference.py` is the drawing code that made them. The paths are in the model's own `0 0 200 330` viewBox and use the same head, ear, neck and face as `components/Model.tsx`. Port the paths from it; it won't run inside the app.

## Approved styles

| Body | Label in the picker | Function in hairstyles_reference.py | Notes |
|---|---|---|---|
| Feminine | Curtain bangs (**new default**, replaces Blowout) | `curtain` | Centre part, curtain bangs flipping out at the cheekbones, collarbone-length layers with the ends turned under. Brown gets lighter ends. |
| Feminine | High ponytail | `ponytail` | Raspberry hair tie peeking over the crown; tail behind the head and body; thin face-framing wisps |
| Feminine | Long waves (**updated**) | `waves`, using `wave_pts` | The back mass has no outline and sits inside the front sections; the strand lines follow the same waves as the edges and are clipped to the front sections |
| Feminine | High bun with bangs | `bun` | Smooth bun (no curly texture), straight bangs ending just above the brows, a loose strand at each temple |
| Masculine | Short (default) | `short` | The current hair. Keep what Model.tsx already draws. |
| Masculine | Side part (**updated**) | `sidepart` | Soft curved part, short side combed toward the ear, long side swept across, hair stops at the temples |
| Masculine | Messy brush up | `brushup` | The short version |

**Ignore** the other functions in the file (`blowout`, `curls`, `curlybun`, `tousled`, `spiky`, `shaggy`, `curlytop`, `buzz`, `caesar`): they are rejected drafts, and the Blowout is retired because Curtain bangs replaces it.

## How each style is drawn

Each function returns `(defs, back, mid, front, show_ears)`:
- `back` is drawn first, behind the body and head (ponytail tail, bun, the back mass of long hair).
- `front` is drawn last, after the face, glasses and sunglasses.
- `show_ears = True` means the ears are drawn: `ears()` in the file, after the torso and before the head.

**Colours.** `hair` is the root colour, `hi` the strand highlight, `ends` the lighter ends.
- Brown's lighter ends apply only to Curtain bangs and Long waves. Every other colour, and every other style, uses the plain hair colour.
- **Black is only for the outer outline of the hair.** Strand lines, tufts and edges inside the hair use `hi` or `darker(hair)` (the hair colour multiplied by about 0.6), never black. This keeps blonde and auburn hair soft.

## Picker

- **Where:** a "Hairstyle" row of labelled pills in the Fitting Room, directly next to the Hair colour row.
- **What it shows:** only the chosen body's styles.
- **Saving:** in the store, one choice per body, so switching body keeps each body's own choice.
- **Passed along:** wherever skin tone and hair colour go (Stylist, Saved previews and the URL hand-offs).
- **Defaults:** Curtain bangs for feminine, Short for masculine. Anyone who had Blowout saved moves to Curtain bangs.
- **Accessibility:** each pill gets an accessible name, and the model's aria-label mentions the hairstyle.
