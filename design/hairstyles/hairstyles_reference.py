"""Hairstyle mockups on the existing model head (v4 face, v6 feminine blowout) in the 200x330 viewBox."""
import math, random
from pathlib import Path

INK = "#1d1a16"
ST = f'stroke="{INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"'
RASP = "#c2185b"
SKINS = ["#f3d4bf", "#e2b08c", "#c98e6b", "#9a6646", "#5e3b28"]
HAIR = {"Black": ("#141010", "#3a302c", "#141010"), "Dark brown": ("#33231a", "#5e4434", "#33231a"),
        "Brown": ("#4a2c1d", "#7a5038", "#a87a4e"), "Blonde": ("#b8894a", "#dcb87c", "#b8894a"),
        "Auburn": ("#7a3220", "#a8573a", "#7a3220")}
_u = [0]

def face(skin, fem, brow):
    nx0, nx1 = (94, 106) if fem else (92, 108)
    head = f'<path d="M82 48 Q82 28 100 28 Q118 28 118 48 Q118 64 109 70 Q104 73.5 100 73.5 Q96 73.5 91 70 Q82 64 82 48 Z" fill="{skin}" {ST}/>'
    jy = 72.3 if fem else 71.2
    neck = (f'<path d="M{nx0} {jy - 1.5} Q100 {jy + 0.5} {nx1} {jy - 1.5} L{nx1} 84 Q100 88 {nx0} 84 Z" fill="{skin}"/>'
            f'<path d="M{nx0} {jy} L{nx0} 84 M{nx1} {jy} L{nx1} 84" {ST}/>')
    bw = "1.8" if fem else "2.6"
    brows = (f'<path d="M88 42.5 Q93 40 97.5 42" stroke="{brow}" stroke-width="{bw}" fill="none" stroke-linecap="round"/>'
             f'<path d="M102.5 42 Q107 40 112 42.5" stroke="{brow}" stroke-width="{bw}" fill="none" stroke-linecap="round"/>')
    eyes = (f'<path d="M88 49.5 Q93 45.5 98 49.5 Q93 53.5 88 49.5 Z" fill="#fff" stroke="{INK}" stroke-width="0.9"/><circle cx="93" cy="49.6" r="2.6" fill="#3a2418"/><circle cx="93.8" cy="48.7" r="0.8" fill="#fff"/>'
            f'<path d="M102 49.5 Q107 45.5 112 49.5 Q107 53.5 102 49.5 Z" fill="#fff" stroke="{INK}" stroke-width="0.9"/><circle cx="107" cy="49.6" r="2.6" fill="#3a2418"/><circle cx="107.8" cy="48.7" r="0.8" fill="#fff"/>')
    lw = "1.8" if fem else "1.1"
    lashes = (f'<path d="M87.5 49 Q93 44.5 98.5 49" stroke="{INK}" stroke-width="{lw}" fill="none" stroke-linecap="round"/>'
              f'<path d="M101.5 49 Q107 44.5 112.5 49" stroke="{INK}" stroke-width="{lw}" fill="none" stroke-linecap="round"/>')
    nose = f'<path d="M99.5 54 Q98.3 58.5 100.6 59" stroke="{INK}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-opacity=".7"/>'
    if fem:
        mouth = f'<path d="M95 63.2 Q97.5 61.6 100 62.6 Q102.5 61.6 105 63.2 Q100 67.2 95 63.2 Z" fill="#c4566a" stroke="{INK}" stroke-width="0.9"/>'
        cheeks = f'<circle cx="88.5" cy="57.5" r="3.6" fill="{RASP}" fill-opacity=".16"/><circle cx="111.5" cy="57.5" r="3.6" fill="{RASP}" fill-opacity=".16"/>'
    else:
        mouth = f'<path d="M95 63.5 Q100 66.5 105 63.5" fill="none" stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>'
        cheeks = ""
    return head, neck, brows + eyes + lashes + nose + mouth + cheeks

def ears(skin):
    return (f'<ellipse cx="81.2" cy="51" rx="3.4" ry="5.2" fill="{skin}" {ST}/><path d="M80.6 48.5 Q79.4 51 80.6 53.5" stroke="{INK}" stroke-opacity=".4" stroke-width="1" fill="none"/>'
            f'<ellipse cx="118.8" cy="51" rx="3.4" ry="5.2" fill="{skin}" {ST}/><path d="M119.4 48.5 Q120.6 51 119.4 53.5" stroke="{INK}" stroke-opacity=".4" stroke-width="1" fill="none"/>')

def torso(fem):
    w = 0 if fem else 3
    return (f'<path d="M{70-w} 84 Q85 88 94 84.5 L106 84.5 Q115 88 {130+w} 84 Q{136+w} 88 {137+w} 104 L{137+w} 130 L{63-w} 130 L{63-w} 104 Q{64-w} 88 {70-w} 84 Z" fill="#f5efe3" {ST}/>'
            f'<path d="M93 84.6 Q100 90 107 84.6" stroke="{INK}" stroke-width="1.4" fill="none"/>')

def poly(pts): return " ".join(f"{x:.1f} {y:.1f}" for x, y in pts)

def blob(circles, hair, base=""):
    c = "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>' for x, y, r in circles)
    return (f'<g fill="{hair}" stroke="{INK}" stroke-width="4" stroke-linejoin="round">{base}{c}</g>'
            f'<g fill="{hair}" stroke="none">{base}{c}</g>')

# ---------- feminine: current layered blowout (v6) ----------
def blowout(hair, hi, ends, uid):
    grad = (f'<linearGradient id="bal{uid}" gradientUnits="userSpaceOnUse" x1="0" y1="18" x2="0" y2="108">'
            f'<stop offset="0" stop-color="{hair}"/><stop offset=".34" stop-color="{hair}"/><stop offset=".78" stop-color="{ends}"/><stop offset="1" stop-color="{ends}"/></linearGradient>')
    fill = f'url(#bal{uid})'
    back = (f'<path d="M74.5 44 Q73 17.5 95 17.5 Q127 17.5 125.5 44 C129 62 133 76 137 88 Q141 97 146 100 Q140 110 130 104 '
            f'L100 99 L70 104 Q60 110 54 100 Q59 97 63 88 C67 76 71 62 74 46 Z" fill="{fill}" {ST}/>')
    left = ('M95 18.5 Q76 17.5 74 42 C72 58 68.5 73 64.5 85 Q61 94 55.5 98.5 Q53.5 107.5 62.5 107 Q69.5 106 72.5 99 '
            'Q75.5 106.5 80.5 106.5 Q85.5 105 84.5 98 Q79.5 90 79.5 81 Q80 69 84.5 61 Q83 52 84 44 Q87 31 98 26.5 Z')
    right = ('M95 18.5 Q124 17.5 126 42 C128 58 131.5 73 135.5 85 Q139 94 144.5 98.5 Q146.5 107.5 137.5 107 Q130.5 106 127.5 99 '
             'Q124.5 106.5 119.5 106.5 Q114.5 105 115.5 98 Q120.5 90 120.5 81 Q120 69 115.5 61 Q117 50 116 44 Q112 30 98 26.5 Z')
    strands = "".join(f'<path d="{d}" stroke="{hi}" stroke-width="1.15" fill="none" stroke-linecap="round" stroke-opacity=".85"/>' for d in [
        "M91 21 Q79 24 77.5 42 C76 58 73 72 69.5 84 Q66 94 60 102", "M89 26 Q83.5 34 81.5 46 Q80 58 76.5 72 Q74.5 86 77.5 98 Q79 102 81.5 103",
        "M100 21 Q121 24 122.5 42 C124 58 127 72 130.5 84 Q134 94 140 102", "M104 26 Q115 32 118.5 46 Q120 58 123.5 72 Q125.5 86 122.5 98 Q121 102 118.5 103"])
    front = f'<path d="{left}" fill="{fill}" {ST}/><path d="{right}" fill="{fill}" {ST}/>' + strands + f'<path d="M95 18.5 Q96 22.5 98 26.5" stroke="{hi}" stroke-width="1.2" fill="none"/>'
    return grad, back, "", front, False

# ---------- feminine: curtain bangs (new default) ----------
def curtain(hair, hi, ends, uid):
    """Collarbone-length layered cut: centre part with lift, curtain bangs that sweep out at the cheekbones,
    face-framing layers, smooth full lengths with the ends turned under."""
    dk = darker(hair, .35)
    grad = (f'<linearGradient id="cb{uid}" gradientUnits="userSpaceOnUse" x1="0" y1="14" x2="0" y2="108">'
            f'<stop offset="0" stop-color="{hair}"/><stop offset=".3" stop-color="{hair}"/><stop offset=".78" stop-color="{ends}"/><stop offset="1" stop-color="{ends}"/></linearGradient>')
    fill = f'url(#cb{uid})'
    # back mass: tucked inside the front sections (no outline), so no bump shows above or beside them
    back = (f'<path d="M77 44 Q76 19 100 18.6 Q124 19 123 44 C125.6 62 127.6 80 128 95 Q128 102 122.6 104.6 '
            f'L100 101 L77.4 104.6 Q72 102 72 95 C72.4 80 74.4 62 77 44 Z" fill="{fill}" stroke="none"/>')
    # outer lengths + curtain bang in one piece per side: the bang sweeps from the part, past the brow,
    # flips out at the cheekbone, then the face-framing layer runs down and turns under at the collarbone
    left = ("M100 15.8 Q79.6 15.4 75 33.6 Q72 48 70.6 64 Q68.8 80 68.4 92 Q68.4 102 75.6 106.2 Q83 108.2 86.8 102.6 "
            "Q81 99 80.2 90 Q79.8 78 82.6 68 Q84.6 60.4 81.8 55.6 Q80.6 50 83.4 44.6 Q87.4 36.4 93.6 32 Q96.6 30.2 100 29.6 Z")
    right = ("M100 15.8 Q120.4 15.4 125 33.6 Q128 48 129.4 64 Q131.2 80 131.6 92 Q131.6 102 124.4 106.2 Q117 108.2 113.2 102.6 "
             "Q119 99 119.8 90 Q120.2 78 117.4 68 Q115.4 60.4 118.2 55.6 Q119.4 50 116.6 44.6 Q112.6 36.4 106.4 32 Q103.4 30.2 100 29.6 Z")
    lines = [
        ("M98.4 18 Q86.6 20 82 31 Q79 39 79.6 48", hi), ("M101.6 18 Q113.4 20 118 31 Q121 39 120.4 48", hi),
        ("M97.4 24.2 Q90.4 27.6 86.6 35.6 Q84.2 41 84.6 47", dk), ("M102.6 24.2 Q109.6 27.6 113.4 35.6 Q115.8 41 115.4 47", dk),
        ("M76.6 40 Q74.6 56 74 72 Q73.4 88 72.6 97 Q73 103 78.4 104.8", hi), ("M123.4 40 Q125.4 56 126 72 Q126.6 88 127.4 97 Q127 103 121.6 104.8", hi),
        ("M78.6 64 Q77.4 78 77.4 92", dk), ("M121.4 64 Q122.6 78 122.6 92", dk),
    ]
    front = (f'<path d="{left}" fill="{fill}" {ST}/><path d="{right}" fill="{fill}" {ST}/>'
             + "".join(f'<path d="{d}" stroke="{c}" stroke-width="1.05" fill="none" stroke-linecap="round" stroke-opacity=".85"/>' for d, c in lines)
             + f'<path d="M100 16 V28.6" stroke="{dk}" stroke-width="1" stroke-linecap="round"/>')
    return grad, back, "", front, False

# ---------- feminine: sleek ponytail ----------
def ponytail(hair, hi, ends, uid):
    # thick, high ponytail: tied at the top-back of the crown, swinging out and down behind one shoulder
    tail = (f'<path d="M106 20 Q124 12 134 26 Q142 40 138 62 Q135 82 142 104 Q146 116 138 120 Q132 112 128 100 '
            f'Q121 82 122 62 Q123 44 116 34 Q112 28 106 28 Z" fill="{hair}" {ST}/>'
            f'<path d="M118 22 Q133 28 133 46 Q132 66 131 82 Q131 98 137 112 M113 26 Q127 34 127 52 Q126 70 126 84 Q127 98 132 108 '
            f'M124 18 Q137 26 138 42" stroke="{hi}" stroke-width="1.15" fill="none" stroke-linecap="round" stroke-opacity=".85"/>')
    # smooth but full crown (not slicked flat), lifted above the skull
    cap = (f'<path d="M81.2 49 Q78.4 22 100 20.2 Q121.6 22 118.8 49 Q117.6 40 112.6 35.4 Q106.6 32.4 100.3 33.8 Q93.4 32.4 87.4 35.4 Q82.4 40 81.2 49 Z" fill="{hair}" {ST}/>'
           f'<path d="M86.4 36.4 Q90.4 28 99 24.4 M113.6 36.4 Q110 28 102 24 M83.6 42 Q85.4 31 94.6 25.6 M116.4 42 Q115 31.6 107 25.8" stroke="{hi}" stroke-width="1" fill="none" stroke-linecap="round" stroke-opacity=".8"/>'
           f'<path d="M88.6 27.6 Q94 23.6 100.6 22.8" stroke="#ffffff" stroke-opacity=".3" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
           # hair tie peeking above the crown
           f'<rect x="106.8" y="17.6" width="6.4" height="5" rx="2" transform="rotate(-24 110 20.1)" fill="{RASP}" stroke="{INK}" stroke-width="1.2"/>'
           # soft face-framing wisps at the temples
           f'<path d="M85.6 36.4 Q82.6 44 83.4 52 Q84 58 82.6 64" stroke="{hair}" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
           f'<path d="M114.4 36.4 Q117.4 44 116.6 52 Q116 58 117.4 64" stroke="{hair}" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
           f'<path d="M85.6 36.4 Q82.6 44 83.4 52 Q84 58 82.6 64 M114.4 36.4 Q117.4 44 116.6 52 Q116 58 117.4 64" stroke="{INK}" stroke-width=".7" stroke-opacity=".5" fill="none" stroke-linecap="round"/>')
    return "", tail, "", cap, True

# ---------- feminine: natural curls ----------
def wave_pts(y0, y1, x0, x1, amp, period, phase=0.0, step=1.2, flare=None):
    pts = []
    n = int((y1 - y0) / step)
    for i in range(n + 1):
        y = y0 + i * step; t = (y - y0) / (y1 - y0)
        base = x0 + (x1 - x0) * (flare(t) if flare else t)
        ramp = min(1.0, (y - y0) / 18)
        pts.append((base + amp * ramp * math.sin(2 * math.pi * (y - y0) / period + phase), y))
    return pts

def waves(hair, hi, ends, uid):
    """Long, voluminous loose waves past the chest, side part, face-framing front pieces."""
    grad = (f'<linearGradient id="wv{uid}" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="128">'
            f'<stop offset="0" stop-color="{hair}"/><stop offset=".36" stop-color="{hair}"/><stop offset=".8" stop-color="{ends}"/><stop offset="1" stop-color="{ends}"/></linearGradient>')
    fill = f'url(#wv{uid})'
    A, P = 5.2, 32
    fl = lambda t: math.sin(t * math.pi * 0.62) / math.sin(math.pi * 0.62)   # puffs out, then settles
    lo = wave_pts(40, 124, 78, 65, A, P, flare=fl)          # tucked inside the front sections, so it never peeks out
    ro = [(200 - x, y) for x, y in wave_pts(40, 124, 78, 65, A, P, phase=math.pi, flare=fl)]
    back = (f'<path d="M78 40 Q77 19.4 98 18.8 Q123 19.4 122 40 L{poly(ro)} Q134 132 118 128 L100 122 L82 128 Q66 132 {poly(lo[::-1])} Z" '
            f'fill="{fill}" stroke="none"/>')
    # front sections: outer edge = the same wave, inner edge = a softer wave that opens away from the face
    l_out = wave_pts(42, 128, 75.5, 60, A, P, flare=fl)
    l_in = wave_pts(56, 124, 84.6, 80, 3.0, P, phase=1.2)
    left = f'M95 16.5 Q77 16 75.5 40 L{poly(l_out)} Q74 134 84 126 L{poly(l_in[::-1])} Q83 46 85.6 38 Q89 27 99 23.5 Z'
    r_out = [(200 - x, y) for x, y in wave_pts(42, 128, 75.5, 60, A, P, phase=math.pi, flare=fl)]
    r_in = [(200 - x, y) for x, y in wave_pts(56, 124, 84.6, 80, 3.0, P, phase=1.2 + math.pi)]
    right = f'M95 16.5 Q124 16 124.5 40 L{poly(r_out)} Q126 134 116 126 L{poly(r_in[::-1])} Q117 46 114.4 38 Q110 27 95 23.5 Z'
    # strand lines follow the same waves as the edges (same phase), sit inside each section and are clipped to it
    dk = darker(hair, .35)
    strands = ""
    for off, col, op in ((4.6, hi, .85), (9.4, dk, .7)):
        for side in (1, -1):
            ph = 0.0 if side == 1 else math.pi
            pts = wave_pts(44, 122, 76 + off * .9, 61 + off, A * .95, P, phase=ph, flare=fl)
            if side == -1: pts = [(200 - x, y) for x, y in pts]
            strands += f'<path d="M{poly(pts[:1])} L{poly(pts[1:])}" stroke="{col}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="{op}"/>'
    sweep = (f'<path d="M96 18.6 Q87 21 83.4 30 Q81.4 37 82 44" stroke="{hi}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-opacity=".85"/>'
             f'<path d="M104 18.6 Q113 21 116.6 30 Q118.6 37 118 44" stroke="{hi}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-opacity=".85"/>'
             f'<path d="M95 16.5 Q96.5 20.5 99 23.5" stroke="{dk}" stroke-width="1" fill="none"/>')
    clip = f'<clipPath id="wvc{uid}"><path d="{left}"/><path d="{right}"/></clipPath>'
    strands = f'<g clip-path="url(#wvc{uid})">{strands}{sweep}</g>'
    sweep = ""
    grad += clip
    front = f'<path d="{left}" fill="{fill}" {ST}/><path d="{right}" fill="{fill}" {ST}/>' + strands + sweep
    return grad, back, "", front, False

def bun(hair, hi, ends, uid):
    """Smooth high bun on top of the head with soft straight bangs."""
    top = (f'<ellipse cx="100" cy="18.6" rx="14.6" ry="10.6" fill="{hair}" {ST}/>'
           # wrapped look: a few curved strand lines following the twist
           f'<path d="M88 16 Q99 9 112 15 M87.4 21.4 Q100 13.6 112.8 20.6 M90.6 25.6 Q101 19.4 110.6 24.8" stroke="{hi}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-opacity=".85"/>'
           f'<path d="M91 12.6 Q97 9.6 104 10.2" stroke="#ffffff" stroke-opacity=".3" stroke-width="1.4" fill="none" stroke-linecap="round"/>')
    # hair smoothed up the sides toward the bun
    cap = (f'<path d="M81.3 49 Q79.6 25 100 23.4 Q120.4 25 118.7 49 Q117.4 40 112.8 35.6 L87.2 35.6 Q82.6 40 81.3 49 Z" fill="{hair}" {ST}/>'
           f'<path d="M83.4 44 Q83.4 32 92 26.4 M116.6 44 Q116.6 32 108 26.4" stroke="{hi}" stroke-width="1" fill="none" stroke-linecap="round" stroke-opacity=".8"/>'
           # small band where the hair meets the bun
           f'<path d="M89.6 26.2 Q100 23.4 110.4 26.2" stroke="{INK}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-opacity=".6"/>')
    # soft straight bangs, slightly longer at the sides, ending just above the brows
    bangs = (f'<path d="M83.6 41.6 Q83 31 92 27.6 Q100 25.8 108 27.6 Q117 31 116.4 41.6 '
             f'Q114.4 39.4 112.6 40.4 Q110.6 38.6 108.4 39.6 Q106.2 38 104 39 Q101.8 37.6 99.8 38.8 Q97.6 37.6 95.6 39 '
             f'Q93.4 38 91.4 39.6 Q89.2 38.6 87.2 40.4 Q85.4 39.4 83.6 41.6 Z" fill="{hair}" {ST}/>'
             + "".join(f'<path d="M{x} 29 Q{x - .6} 34 {x - 1} 38.2" stroke="{hi}" stroke-width=".9" fill="none" stroke-linecap="round" stroke-opacity=".75"/>'
                       for x in (89.6, 94.6, 100, 105.4, 110.4)))
    wisps = ""
    for side in (1, -1):
        x0 = 100 - side * 16.4
        d = f"M{x0:.1f} 40 Q{x0 - side*1.6:.1f} 48 {x0 - side*.4:.1f} 56 Q{x0 + side*.6:.1f} 60 {x0 - side*.6:.1f} 63"
        wisps += f'<path d="{d}" stroke="{INK}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-opacity=".9"/><path d="{d}" stroke="{hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    return "", top, "", cap + wisps + bangs, True

# ---------- masculine: current short cut ----------
def short(hair, hi, ends, uid):
    cap = (f'<path d="M81.2 50 Q78.6 23 100 21.4 Q121.4 23 118.8 50 Q117.4 41.5 113.6 37.2 Q107 33.4 99 34.6 Q91 33.6 86.4 37.2 Q82.6 41.5 81.2 50 Z" fill="{hair}" {ST}/>'
           f'<path d="M88 30 Q96 24.6 108 26.4 M86 35 Q94 29.4 106 30.2" stroke="{hi}" stroke-width="1.1" fill="none" stroke-linecap="round"/>')
    return "", "", "", cap, True

# ---------- masculine: curly top ----------
def curlytop(hair, hi, ends, uid):
    rnd = random.Random(3)
    sides = (f'<linearGradient id="fade{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{hair}"/><stop offset="1" stop-color="{hair}" stop-opacity=".35"/></linearGradient>')
    side_cap = f'<path d="M81.3 50 Q80.4 34 85 30 L115 30 Q119.6 34 118.7 50 Q117.4 43 114.4 39.6 L85.6 39.6 Q82.6 43 81.3 50 Z" fill="url(#fade{uid})" stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'
    pts = [(85.6, 33.4), (90.4, 29.6), (96, 27.6), (102, 27.4), (108, 28.8), (113.6, 32.2), (89, 24.2), (95.2, 21.6), (101.6, 21.2), (107.8, 23), (93.4, 36.6), (99.4, 37.4)]
    circ = [(x, y, 4.3 + rnd.random() * .9) for x, y in pts]
    base = '<path d="M84 36 Q85 23 100 21.6 Q115 23 116 36 Z"/>'
    top = blob(circ, hair, base)
    top += "".join(f'<path d="M{x-1.8:.1f} {y+.5:.1f} q1.8 -2.5 3.6 0" stroke="{hi}" stroke-width=".95" fill="none" stroke-linecap="round"/>' for x, y, r in circ[::2])
    return sides, "", "", side_cap + top, True

# ---------- masculine: buzz cut ----------
def buzz(hair, hi, ends, uid):
    rnd = random.Random(11)
    cap_d = "M81.8 49 Q81 27.2 100 26.6 Q119 27.2 118.2 49 Q117.2 41 114 37.6 Q108 35 100 35.6 Q92 35 86 37.6 Q82.8 41 81.8 49 Z"
    dots = ""
    for _ in range(90):
        x = 82 + rnd.random() * 36; y = 27 + rnd.random() * 16
        dots += f'<circle cx="{x:.1f}" cy="{y:.1f}" r=".45"/>'
    cap = (f'<clipPath id="bz{uid}"><path d="{cap_d}"/></clipPath>'
           f'<path d="{cap_d}" fill="{hair}" fill-opacity=".9" stroke="{INK}" stroke-width="1.3" stroke-linejoin="round"/>'
           f'<g clip-path="url(#bz{uid})" fill="{hi}" fill-opacity=".55">{dots}</g>')
    return "", "", "", cap, True

def darker(h, f=.42):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) for i in (0, 2, 4)]
    return "#" + "".join(f"{int(x * (1 - f)):02x}" for x in c)

def soft_blob(circles, hair, line, base=""):
    """Union of circles with a thin hair-coloured edge instead of a black outline (for textured detail)."""
    c = "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>' for x, y, r in circles)
    return (f'<g fill="{hair}" stroke="{line}" stroke-width="1.6">{base}{c}</g><g fill="{hair}">{base}{c}</g>')

def tousled(hair, hi, ends, uid):
    """Tousled flow (as in the chart): big lift at the front swept up and back, chunky layers falling over the ears to the jaw."""
    dk = darker(hair)
    # one silhouette: lifted front, volume at the crown, layered pieces flicking out at the sides
    sil = ("M84.6 35.4 Q80.4 38 79.4 45 Q78.2 52 79.2 57.4 Q76.6 60.6 75.4 62.6 Q79.6 62.4 81.4 60.2 Q81.6 62.8 83.4 63.8 Q84.6 60 84.8 56 "
           "Q85 49 85.6 44 Q86.6 38.6 89 36 Q93 30.8 100.6 30.4 Q108 30.4 111.6 35.4 Q114.4 39.4 114.4 44 Q115 49 115.2 56 "
           "Q115.4 60 116.6 63.8 Q118.4 62.8 118.6 60.2 Q120.4 62.4 124.6 62.6 Q123.4 60.6 120.8 57.4 Q121.8 52 120.6 45 "
           "Q119.8 38.4 116.6 35.6 Q120.6 32.4 120.4 27.4 Q119 21 107.4 20.2 Q98 19.6 91.4 21.2 Q83 23.4 82.2 28.6 Q81.8 32.6 84.6 35.4 Z")
    front = f'<path d="{sil}" fill="{hair}" {ST}/>'
    edge = 'M84.8 47 Q85 41 89 36 Q93 30.8 100.6 30.4 Q108 30.4 111.6 35.4 Q115 40 115.2 47'
    front += f'<path d="{edge}" stroke="{hair}" stroke-width="2.6" fill="none"/><path d="{edge}" stroke="{dk}" stroke-width="1" fill="none"/>'
    # swept-back flow lines and layer breaks, in hair shades only
    lines = [("M88.6 33.4 Q93 25.4 104 23", hi), ("M93.4 31 Q99 26 110 24.8", hi), ("M98.4 30.4 Q105 27.4 115.4 27.4", hi),
             ("M84.6 33.6 Q84.4 26.6 94.6 22.4", hi), ("M110.6 32.4 Q116.2 29.6 117.4 26.2", hi),
             ("M82.4 40 Q80.6 49 80.6 57.4", hi), ("M117.6 40 Q119.4 49 119.4 57.4", hi),
             ("M90.4 29.6 Q96 23.6 107 21.6", dk), ("M101.6 30.6 Q108 26 117.6 26.6", dk),
             ("M84 45 Q82.8 52 83 59", dk), ("M116 45 Q117.2 52 117 59", dk), ("M87.6 23 Q91 21.6 95 21.4", dk)]
    front += "".join(f'<path d="{d}" stroke="{c}" stroke-width="1.05" fill="none" stroke-linecap="round" stroke-opacity=".9"/>' for d, c in lines)
    # one loose piece falling onto the forehead
    # thin, separated pieces falling across the forehead toward one side
    for d in ["M99.4 30.4 Q95.4 34.6 93.2 41.2 Q96.6 36.4 101.4 32.4 Z", "M103.4 30.6 Q100.6 35.2 99.8 40.4 Q102.4 36 105.6 32.6 Z",
              "M95.4 31.2 Q91.6 34.4 89.6 39.6 Q92.6 35.8 97 33.2 Z", "M107.4 31.4 Q106 35 106.2 38.6 Q107.8 35.2 109.6 33.4 Z"]:
        front += f'<path d="{d}" fill="{hair}" stroke="{dk}" stroke-width=".8" stroke-linejoin="round"/>'
    return "", "", "", front, False

def brushup(hair, hi, ends, uid):
    """Messy brush up (as in the chart): short sides, longer top brushed up and slightly to one side in loose textured pieces."""
    dk = darker(hair, .4)
    sides = (f'<path d="M81.4 50 Q80.6 36 85 31.6 L115 31.6 Q119.4 36 118.6 50 Q117.4 43 114.6 39.6 L85.4 39.6 Q82.6 43 81.4 50 Z" fill="{hair}" fill-opacity=".9" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>')
    # top: brushed-up pieces leaning right, ragged tips
    top = ("M84.6 38.4 Q83.6 33.1 87.0 30.9 Q86.2 28.3 89.6 27.6 Q90.8 29.0 92.6 28.9 Q93.2 26.5 97.0 26.1 Q98.6 27.8 100.6 27.8 "
           "Q102.2 25.6 106.0 25.8 Q106.8 27.8 108.6 28.1 Q111.6 26.7 114.8 27.6 Q113.8 29.4 115.2 30.9 Q117.6 33.9 116 38.4 "
           "Q108.6 35.9 100.2 36.0 Q92.0 36.0 84.6 38.4 Z")
    out = f'<path d="{top}" fill="{hair}" {ST}/>'
    pieces = [("M88.6 35.9 Q89.0 32.3 90.6 29.3", hi), ("M93.6 35.7 Q93.8 31.2 96.4 27.8", hi), ("M99.0 35.6 Q99.6 30.9 103.0 27.6", hi),
              ("M104.4 35.7 Q105.6 31.2 107.4 28.2", hi), ("M109.8 36.0 Q111.2 32.3 112.8 29.2", hi), ("M113.8 36.6 Q115.0 33.8 115.4 31.6", hi),
              ("M91.2 35.8 Q90.8 32.7 92.4 30.2", dk), ("M101.6 35.6 Q102.6 31.8 105.0 29.2", dk), ("M107.2 35.8 Q108.8 32.3 110.6 30.1", dk)]
    out += "".join(f'<path d="{d}" stroke="{c}" stroke-width="1" fill="none" stroke-linecap="round" stroke-opacity=".9"/>' for d, c in pieces)
    # the brushed-up front edge (hairline) in a hair shade, not black
    edge = "M84.8 38.2 Q92 35.4 100.2 35.4 Q108.6 35.2 115.8 38.2"
    out += f'<path d="{edge}" stroke="{hair}" stroke-width="2.6" fill="none"/><path d="{edge}" stroke="{dk}" stroke-width="1" fill="none"/>'
    return "", "", "", sides + out, True

def sidepart(hair, hi, ends, uid):
    """Side part: parted over one eye, the short side combed down toward the ear,
    the long side swept across the top with a soft lift over the opposite brow."""
    dk = darker(hair, .4)
    cap = ("M81.6 46.4 Q79.6 27.4 91.4 21.2 Q103.6 17.4 112.6 20.4 Q118.8 23.4 119 31.4 Q119 39.4 118.4 46.4 "
           "Q117.4 41.6 115.4 38.2 Q113.2 33.4 107.8 31.8 Q100.4 30.2 94 32 Q90.6 33 88.6 34.6 "
           "Q85.6 37.4 84 41.4 Q82.6 44 81.6 46.4 Z")
    out = f'<path d="{cap}" fill="{hair}" {ST}/>'
    # the part: a soft, slightly curved line, with a sliver of highlight beside it
    out += f'<path d="M91.6 20.8 Q90.2 26.6 90.4 33" stroke="{dk}" stroke-width="1.1" fill="none" stroke-linecap="round"/>'
    out += f'<path d="M92.8 21.6 Q91.6 26.8 91.8 31.6" stroke="{hi}" stroke-width=".8" fill="none" stroke-linecap="round" stroke-opacity=".7"/>'
    # long side: comb lines arcing from the part over the top toward the far temple
    long_side = [("M94.4 23.2 Q105 20.6 113.6 24.6", hi), ("M95.6 28.4 Q106.4 25.8 115.8 31.4", hi), ("M99 25.6 Q108 23.8 114.8 28", dk)]
    # short side: combed down toward the ear
    short_side = [("M89.6 23.4 Q85.4 28 84 36", hi), ("M89.4 28.6 Q86.8 32 85.6 37.4", dk)]
    out += "".join(f'<path d="{d}" stroke="{c}" stroke-width="1" fill="none" stroke-linecap="round" stroke-opacity=".9"/>' for d, c in long_side + short_side)
    # the front edge in a hair shade (soft wave over the brow), not black
    edge = "M88.6 34.6 Q90.6 33 94 32 Q100.4 30.2 107.8 31.8 Q113.2 33.4 115.4 38.2"
    out += f'<path d="{edge}" stroke="{hair}" stroke-width="2.6" fill="none"/><path d="{edge}" stroke="{dk}" stroke-width="1" fill="none"/>'
    return "", "", "", out, True

def caesar(hair, hi, ends, uid):
    """Caesar / French crop: short all over, combed forward into a short straight fringe across the forehead."""
    dk = darker(hair, .4)
    cap = ("M81.4 50 Q80 25.4 100 23.4 Q120 25.4 118.6 50 Q117.6 42.4 116.2 38.4 L115.8 35.2 "
           "Q108 34 100 34 Q92 34 84.2 35.2 L83.8 38.4 Q82.4 42.4 81.4 50 Z")
    out = f'<path d="{cap}" fill="{hair}" {ST}/>'
    # short forward-combed texture
    rnd = random.Random(4)
    for i in range(16):
        x = 85.6 + i * 1.9 + (rnd.random() - .5) * .6
        y0 = 25.6 + abs(x - 100) * .18 + rnd.random() * 1.2
        c = hi if i % 2 else dk
        out += f'<path d="M{x:.1f} {y0:.1f} L{x - .4:.1f} {y0 + 3.6:.1f}" stroke="{c}" stroke-width=".9" stroke-linecap="round" stroke-opacity=".85"/>'
    # textured fringe edge: tiny uneven points in a hair shade, not black
    edge = "M84.4 35.2 L86.4 36.2 L88.2 35.2 L90.2 36.4 L92.2 35.2 L94.4 36.4 L96.4 35.2 L98.6 36.4 L100.6 35.2 L102.8 36.4 L104.8 35.2 L107 36.4 L109 35.2 L111.2 36.2 L113.2 35.2 L115.6 36"
    out += f'<path d="{edge} L115.8 35.2 Q108 34 100 34 Q92 34 84.2 35.2 Z" fill="{hair}" stroke="{dk}" stroke-width=".8" stroke-linejoin="round"/>'
    out += f'<path d="M84.6 34.6 Q92 33.6 100 33.6 Q108 33.6 115.4 34.6" stroke="{hair}" stroke-width="1.6" fill="none"/>'
    return "", "", "", out, True

def spiky(hair, hi, ends, uid):
    """Spiky with taper fade (as in the chart): dense short twists on top, skin-close faded sides and a crisp line-up."""
    rnd = random.Random(9)
    dk = darker(hair, .35)
    fade = (f'<linearGradient id="tf{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{hair}" stop-opacity=".85"/><stop offset=".55" stop-color="{hair}" stop-opacity=".45"/><stop offset="1" stop-color="{hair}" stop-opacity=".12"/></linearGradient>')
    # faded sides with a crisp, squared-off hairline at the temples
    sides = (f'<path d="M81.6 51 Q80.6 33 86 29.6 L114 29.6 Q119.4 33 118.4 51 Q117.4 44 116 40 L115.4 36.4 L84.6 36.4 L84 40 Q82.6 44 81.6 51 Z" fill="url(#tf{uid})"/>'
             f'<path d="M84.6 36.4 L84 40 M115.4 36.4 L116 40" stroke="{dk}" stroke-width=".9" stroke-linecap="round"/>')
    # the twists: small tight coils packed into a crown that rises in the middle
    coils = []
    for row, y in enumerate([35.2, 31.6, 28, 24.6, 21.4, 18.6]):
        half = [16.4, 16.8, 16.6, 15.8, 14, 10.6][row]
        n = int(half * 2 / 3.2) + 1
        for i in range(n):
            x = 100 - half + i * (half * 2 / max(n - 1, 1)) + (rnd.random() - .5) * .9
            coils.append((x, y + (rnd.random() - .5) * .9, 2.2 + rnd.random() * .6))
    twists = "".join(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{r*.82:.1f}" ry="{r*1.35:.1f}" transform="rotate({(x-100)*1.4 + (rnd.random()-.5)*16:.0f} {x:.1f} {y:.1f})"/>' for x, y, r in coils)
    base = '<path d="M84.4 36.4 Q84 21 100 19 Q116 21 115.6 36.4 Z"/>'
    crown = (f'<g fill="{hair}" stroke="{darker(hair, .6)}" stroke-width="2">{base}{twists}</g>'      # outer silhouette only
             f'<g fill="{hair}" stroke="{dk}" stroke-width=".9">{twists}</g><g fill="{hair}">{base}</g>'
             f'<g fill="{hair}" stroke="{dk}" stroke-width=".7" stroke-opacity=".8">{twists}</g>')
    # fine coil texture in hair shades only (no black)
    tex = "".join(f'<path d="M{x-1:.1f} {y+.3:.1f} a1.1 1.1 0 1 1 1.7 .6" stroke="{hi if k % 2 else dk}" stroke-width=".75" fill="none" stroke-linecap="round"/>'
                  for k, (x, y, r) in enumerate(coils))
    lineup = f'<path d="M85 36.2 Q92.4 35.2 100 35.2 Q107.6 35.2 115 36.2" stroke="{dk}" stroke-width=".9" fill="none"/>'
    return fade, "", "", sides + crown + tex + lineup, True

def shaggy(hair, hi, ends, uid):
    """Short shaggy curls (as in the chart): loose curls, full on top, a curly fringe to the brows, over the tops of the ears."""
    rnd = random.Random(13)
    dk = darker(hair, .38)
    back_c = [(78.6, 52, 5.6), (77.6, 43, 6), (79.4, 33.6, 6.2), (121.4, 52, 5.6), (122.4, 43, 6), (120.6, 33.6, 6.2),
              (83.6, 58.4, 5), (116.4, 58.4, 5), (90, 60, 4.4), (110, 60, 4.4)]
    back = blob(back_c, hair, '<path d="M77 56 Q74 20 100 16.6 Q126 20 123 56 Z"/>')
    top_c = [(85, 25, 6.2), (92.6, 19.6, 6.6), (101, 17.6, 6.8), (109.4, 19.6, 6.6), (116, 25, 6.2),
             (81.6, 33.6, 5.2), (118.4, 33.6, 5.2),
             (86.6, 37.4, 4.4), (92, 39.4, 4.6), (97.8, 40.2, 4.4), (103.6, 39.6, 4.6), (109.2, 38, 4.4), (114, 36.2, 4)]
    front = soft_blob(top_c, hair, dk, '<path d="M82 37 Q82 20 100 18.6 Q118 20 118 37 Z"/>')
    back = blob(back_c + [(x, y, r) for x, y, r in top_c if y < 30], hair, '<path d="M77 56 Q74 20 100 16.6 Q126 20 123 56 Z"/>')
    # loose S-curls and loops in hair shades, no black
    loops = ""
    for x, y in [(86, 24), (94, 19), (103, 18), (111.4, 21.4), (117, 28), (83, 31), (90, 30), (98, 28.6), (106, 29.4), (113, 31.6),
                 (88.6, 37), (95, 38.4), (101, 38.6), (107.4, 37.4), (79, 45), (121, 45), (80.6, 54), (119.4, 54)]:
        r = 2 + rnd.random() * .8
        loops += f'<path d="M{x-r:.1f} {y+r*.3:.1f} q{r:.1f} {-r*1.6:.1f} {r*2:.1f} 0 q{-r*.4:.1f} {r*1.3:.1f} {-r*1.3:.1f} {r*.5:.1f}" stroke="{hi}" stroke-width=".95" fill="none" stroke-linecap="round"/>'
        loops += f'<path d="M{x-r*.6:.1f} {y+r*1.2:.1f} q{r*.6:.1f} {r*.5:.1f} {r*1.3:.1f} {-r*.1:.1f}" stroke="{dk}" stroke-width=".8" fill="none" stroke-linecap="round"/>'
    return "", back, "", front + loops, False

STYLES = {"fem": [("Curtain bangs (default)", curtain), ("Sleek ponytail", ponytail), ("Long waves", waves), ("High bun with bangs", bun)],
          "masc": [("Short (current)", short), ("Side part", sidepart), ("Messy brush up", brushup)]}

def tortoise(uid):
    pat = (f'<pattern id="tort{uid}" patternUnits="userSpaceOnUse" width="7" height="6"><rect width="7" height="6" fill="#bdb79c"/>'
           f'<ellipse cx="1.5" cy="1.5" rx="1.6" ry="1.1" fill="#4e3b2c"/><ellipse cx="5" cy="4" rx="1.4" ry="1" fill="#4e3b2c"/>'
           f'<ellipse cx="4.6" cy="1.2" rx="1.1" ry=".8" fill="#86ab9c"/><ellipse cx="1.6" cy="4.6" rx="1.2" ry=".8" fill="#86ab9c"/></pattern>')
    outer = "M83.8 43.2 Q92 43.4 99.6 45.1 L99.3 51.4 Q98.9 55.6 94.4 55.6 H89 Q85.6 55.4 85.2 51.6 Z"
    inner = "M85.7 45.2 Q92 45.1 98.2 46.4 L98 51.2 Q97.7 54.1 94.2 54.1 H89.3 Q87 54 86.7 51.3 Z"
    def eye(m):
        t = ' transform="translate(200 0) scale(-1 1)"' if m else ""
        return (f'<g{t}><path d="{outer} {inner}" fill="url(#tort{uid})" fill-rule="evenodd"/><path d="{inner}" fill="#fff" fill-opacity=".14"/>'
                f'<path d="{outer}" fill="none" stroke="{INK}" stroke-width="1"/><path d="{inner}" fill="none" stroke="{INK}" stroke-width=".7" stroke-opacity=".7"/></g>')
    return f'<defs>{pat}</defs>{eye(False)}{eye(True)}<path d="M99.4 47.4 Q100 45.8 100.6 47.4" fill="none" stroke="url(#tort{uid})" stroke-width="2"/>'

def shades():
    return (f'<path d="M84 45 H98.6 Q99 52.5 94.8 54.6 H88.4 Q84 53.6 84 45 Z" fill="#1b1919" {ST}/>'
            f'<path d="M101.4 45 H116 Q116 53.6 111.6 54.6 H105.2 Q101 52.5 101.4 45 Z" fill="#1b1919" {ST}/>'
            f'<path d="M98.6 46.4 Q100 45.2 101.4 46.4" stroke="{INK}" stroke-width="1.6" fill="none"/>'
            f'<path d="M86.5 47.4 L89.5 47.4 M103.9 47.4 L106.9 47.4" stroke="#ffffff" stroke-opacity=".4" stroke-width="1.1" stroke-linecap="round"/>')

def bust(body, style_fn, skin, hair_name, glasses=False, width=150):
    _u[0] += 1; uid = _u[0]
    fem = body == "fem"
    hair, hi, ends = HAIR[hair_name]
    if style_fn not in (blowout, waves, curtain): ends = hair
    defs, back, mid, front, show_ears = style_fn(hair, hi, ends, uid)
    head, neck, feats = face(skin, fem, hair)
    specs = (tortoise(uid) if fem else shades()) if glasses else ""
    inner = (f'<defs>{defs}</defs>{back}{torso(fem)}{ears(skin) if show_ears else ""}{head}{neck}'
             f'<path d="M93 84.6 Q100 90 107 84.6" stroke="{INK}" stroke-width="1.4" fill="none"/>{mid}{feats}{specs}{front}')
    return f'<svg viewBox="50 0 100 134" width="{width}" height="{round(width*134/100)}">{inner}</svg>'

if __name__ == "__main__":
    combos = [("#f3d4bf", "Blonde"), ("#e2b08c", "Brown"), ("#c98e6b", "Auburn"), ("#9a6646", "Dark brown"), ("#5e3b28", "Black")]
    card = "background:#fbf8f2;border:1px solid #e8e1d3;border-radius:14px;padding:4px 2px 0"
    lab = "font:700 14px Arial;color:#1d1a16;margin:14px 0 6px"
    rows = ""
    for body, title in [("fem", "FEMININE"), ("masc", "MASCULINE")]:
        rows += f"<p style='font:800 13px Arial;letter-spacing:.14em;color:#c2185b;margin:18px 0 0'>{title}</p>"
        for name, fn in STYLES[body]:
            cells = "".join(f"<div style='{card}'>{bust(body, fn, s, h)}</div>" for s, h in combos)
            cells += f"<div style='{card};background:#fff3c4'>{bust(body, fn, '#c98e6b', 'Brown', glasses=True)}</div>"
            rows += f"<p style='{lab}'>{name}</p><div style='display:flex;gap:6px'>{cells}</div>"
    Path("hair.html").write_text(f"<html><body style='margin:0;padding:12px 16px;background:#fff'>{rows}"
                                 "<p style='font:12px Arial;color:#4d4842;margin-top:10px'>Columns: five skin tones with Blonde, Brown, Auburn, Dark brown and Black hair; the yellow card wears glasses (tortoiseshell / sunglasses).</p></body></html>")
    print("ok")
