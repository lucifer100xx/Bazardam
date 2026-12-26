#!/usr/bin/env python3
"""Generate a distinct illustrated SVG picture for every BazarDam item.

Fresh green-market comic style (Design 1): pastel backdrop, bold dark-green
outlines, flat colours. Variants differ visibly: loose = open sack/bowl,
packaged = sealed packet, bottle sizes labelled, imported = globe badge,
local = leaf badge, grain sizes / colours differ per variety.
Output: assets/items/<slug>.svg for every slug in data/prices.json.
"""
import json, pathlib, math

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "items"
OUT.mkdir(parents=True, exist_ok=True)
INK = "#17301f"

def svg(body, bg):
    # Soft heritage illustration style: preserve every product's original silhouette
    # and variant markings, unify the colors and light across all catalog images.
    body = body.replace("#17301f", "#414839").replace("stroke-width='5'", "stroke-width='3.2'").replace("stroke-width='4'", "stroke-width='2.8'")
    for old,new in {"#0a7a42":"#547743","#19a35b":"#76954d","#f2542d":"#bf582f","#f97316":"#d28d40","#2f80ed":"#627f88","#f7b500":"#d6a340"}.items():
        body=body.replace(old,new)
    return (f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240' role='img'>"
            f"<defs><radialGradient id='paper' cx='.42' cy='.32' r='.74'><stop stop-color='#fff9e9'/><stop offset='1' stop-color='#eadcc0'/></radialGradient>"
            f"<radialGradient id='shade'><stop stop-color='#5a4520' stop-opacity='.18'/><stop offset='1' stop-color='#5a4520' stop-opacity='0'/></radialGradient>"
            f"<filter id='soft' x='-15%' y='-15%' width='130%' height='135%'><feDropShadow dx='0' dy='2.8' stdDeviation='2' flood-color='#665238' flood-opacity='.17'/></filter></defs>"
            f"<rect x='4' y='4' width='232' height='232' rx='27' fill='url(#paper)'/>"
            f"<circle cx='120' cy='113' r='91' fill='{bg}' opacity='.24'/>"
            f"<ellipse cx='120' cy='202' rx='76' ry='14' fill='url(#shade)'/>"
            f"<g filter='url(#soft)' stroke-linecap='round' stroke-linejoin='round'>{body}</g>"
            f"</svg>")

def grains(cx, cy, color, n=14, length=15, spread=52, seed=3):
    out = []
    for k in range(n):
        a = (k * 137.5 + seed * 40) % 360
        r = spread * (0.25 + 0.7 * ((k * 37 + seed) % 10) / 10)
        x = cx + r * math.cos(math.radians(a)) * 1.15
        y = cy + r * math.sin(math.radians(a)) * 0.42
        out.append(f"<ellipse cx='{x:.0f}' cy='{y:.0f}' rx='{length/2:.0f}' ry='3.4' "
                   f"fill='{color}' stroke='{INK}' stroke-width='2' transform='rotate({a%70-35:.0f} {x:.0f} {y:.0f})'/>")
    return "".join(out)

def bowl(mound, grain, glen=15, bowl_c="#0a7a42", seed=3, dots=None):
    fill = grains(120, 104, grain, length=glen, seed=seed) if dots is None else dots
    return (f"<path d='M52 118 Q120 62 188 118 Q120 138 52 118Z' fill='{mound}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"{fill}"
            f"<path d='M44 122 H196 Q188 188 120 190 Q52 188 44 122Z' fill='{bowl_c}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M44 140 Q120 158 196 140' fill='none' stroke='#ffffff' stroke-width='7' opacity='.75'/>"
            f"<rect x='92' y='190' width='56' height='10' rx='5' fill='{INK}'/>")

def sack(label, top="#fff7e0", grain="#f6e7bd", glen=14, seed=5):
    return (f"<path d='M72 78 Q120 58 168 78 L178 192 Q120 206 62 192Z' fill='#f3e3bd' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M72 78 Q120 96 168 78 L164 104 Q120 118 76 104Z' fill='{top}' stroke='{INK}' stroke-width='4'/>"
            f"{grains(120, 84, grain, n=10, length=glen, spread=38, seed=seed)}"
            f"<rect x='88' y='128' width='64' height='44' rx='10' fill='{label}' stroke='{INK}' stroke-width='4'/>"
            f"<path d='M100 144h40M100 157h28' stroke='#fff' stroke-width='6' stroke-linecap='round'/>")

def packet(color, motif=""):
    return (f"<path d='M70 52 L82 66 L94 52 L106 66 L118 52 L130 66 L142 52 L154 66 L166 52 L172 66 V182 L160 196 L148 182 L136 196 L124 182 L112 196 L100 182 L88 196 L76 182 L68 194 V66Z' "
            f"fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<rect x='84' y='86' width='72' height='62' rx='12' fill='#fffdf4' stroke='{INK}' stroke-width='4'/>{motif}"
            f"<path d='M96 164h48' stroke='#fff' stroke-width='7' stroke-linecap='round' opacity='.8'/>")

def bottle(oil, label, text="", h=132, w=58):
    x = 120 - w/2; y = 196 - h
    return (f"<rect x='108' y='{y-16}' width='24' height='18' rx='4' fill='#f2542d' stroke='{INK}' stroke-width='4'/>"
            f"<path d='M108 {y} h24 l14 22 v{196-(y+22)-6} q0 10 -12 10 h-28 q-12 0 -12 -10 v-{196-(y+22)-6}Z' fill='{oil}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<rect x='{x+6}' y='{y+44}' width='{w-12}' height='52' rx='9' fill='{label}' stroke='{INK}' stroke-width='4'/>"
            + (f"<text x='120' y='{y+80}' font-family='Arial' font-size='26' font-weight='900' text-anchor='middle' fill='#fff'>{text}</text>" if text else
               f"<circle cx='120' cy='{y+70}' r='14' fill='#fff' opacity='.9'/>")
            + f"<path d='M{x+12} {y+30} v{max(h-70,20)}' stroke='#fff' stroke-width='7' stroke-linecap='round' opacity='.55'/>")

def can(oil, label):
    return (f"<path d='M76 92 h88 l8 100 q0 12 -14 12 h-76 q-14 0 -14 -12Z' fill='#cfe3d4' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<ellipse cx='120' cy='92' rx='44' ry='13' fill='{oil}' stroke='{INK}' stroke-width='5'/>"
            f"<path d='M164 108 q34 10 24 44' fill='none' stroke='{INK}' stroke-width='9' stroke-linecap='round'/>"
            f"<rect x='92' y='128' width='56' height='44' rx='10' fill='{label}' stroke='{INK}' stroke-width='4'/>"
            f"<path d='M120 116 q10 14 0 22 q-10 -8 0 -22' fill='#f7b500' stroke='{INK}' stroke-width='3'/>")

def badge(kind):
    if kind == "imported":
        return ("<g><circle cx='188' cy='52' r='25' fill='#2f80ed' stroke='%s' stroke-width='4'/>"
                "<path d='M163 52h50M188 27 q-14 25 0 50M188 27 q14 25 0 50' fill='none' stroke='#fff' stroke-width='3.5'/></g>" % INK)
    if kind == "local":
        return ("<g><circle cx='188' cy='52' r='25' fill='#0a9a58' stroke='%s' stroke-width='4'/>"
                "<path d='M202 38 q-22 2 -26 24 q22 -2 26 -24Z' fill='#bff0cf' stroke='%s' stroke-width='3'/>"
                "<path d='M178 60 q10 -12 22 -20' stroke='%s' stroke-width='3' fill='none'/></g>" % (INK, INK, INK))
    return ""

def dots_bowl(color, r, bowl_c="#0a7a42", seed=7):
    ds = []
    for k in range(26):
        a = (k * 137.5 + seed * 31) % 360
        rad = 52 * (0.2 + 0.75 * ((k * 29 + seed) % 10) / 10)
        x = 120 + rad * math.cos(math.radians(a)) * 1.15
        y = 104 + rad * math.sin(math.radians(a)) * 0.42
        ds.append(f"<circle cx='{x:.0f}' cy='{y:.0f}' r='{r}' fill='{color}' stroke='{INK}' stroke-width='2'/>")
    return bowl(color, color, bowl_c=bowl_c, dots="".join(ds))

def fish(body_c, fin, pattern="", whiskers=False, slim=False):
    h = 34 if slim else 46
    w = ("<path d='M66 128 q-22 14 -34 10M68 140 q-20 20 -34 20' stroke='%s' stroke-width='4' fill='none' stroke-linecap='round'/>" % INK) if whiskers else ""
    return (f"<path d='M176 120 L214 84 Q206 120 214 156Z' fill='{fin}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M34 120 Q92 {120-h} 150 {120-h+8} Q192 112 196 120 Q192 128 150 {120+h-8} Q92 {120+h} 34 120Z' fill='{body_c}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"{pattern}{w}"
            f"<path d='M104 {120-h+16} q18 -22 40 -14 q-8 16 -24 20Z' fill='{fin}' stroke='{INK}' stroke-width='4'/>"
            f"<path d='M96 138 q20 16 38 8 q-12 16 -32 12Z' fill='{fin}' stroke='{INK}' stroke-width='4'/>"
            f"<circle cx='66' cy='112' r='7' fill='{INK}'/><circle cx='68' cy='110' r='2.4' fill='#fff'/>"
            f"<path d='M36 128 q14 8 26 2' stroke='{INK}' stroke-width='4' fill='none' stroke-linecap='round'/>"
            f"<path d='M84 92 q-12 28 0 56' stroke='{INK}' stroke-width='4' fill='none' opacity='.45'/>")

def scales(color):
    return "".join(f"<path d='M{x} {y} q10 12 20 0' fill='none' stroke='{color}' stroke-width='3.5' opacity='.7'/>"
                   for x, y in [(96,108),(122,104),(148,108),(108,128),(136,128)])

def chicken(body_c, comb="#f2542d", slim=False, tail="#0a7a42"):
    bw = 52 if slim else 64
    return (f"<path d='M{120+bw-8} 96 q34 -34 52 -30 q-6 26 -30 40Z' fill='{tail}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<ellipse cx='118' cy='138' rx='{bw}' ry='50' fill='{body_c}' stroke='{INK}' stroke-width='5'/>"
            f"<path d='M92 126 q30 -18 52 4 q-14 34 -46 30 q-18 -14 -6 -34Z' fill='#00000018' stroke='{INK}' stroke-width='4'/>"
            f"<circle cx='72' cy='92' r='30' fill='{body_c}' stroke='{INK}' stroke-width='5'/>"
            f"<path d='M56 68 q-4 -18 12 -16 q2 -14 14 -8 q12 -8 14 8 q14 4 4 16Z' fill='{comb}' stroke='{INK}' stroke-width='4' stroke-linejoin='round'/>"
            f"<path d='M44 94 L22 104 L44 114Z' fill='#f7b500' stroke='{INK}' stroke-width='4' stroke-linejoin='round'/>"
            f"<path d='M62 118 q-6 16 6 20 q10 -8 4 -20Z' fill='{comb}' stroke='{INK}' stroke-width='3.5'/>"
            f"<circle cx='68' cy='90' r='5' fill='{INK}'/>"
            f"<path d='M104 186 v14 M138 186 v14 M92 202 h24 M126 202 h24' stroke='#f28c28' stroke-width='6' stroke-linecap='round'/>")

def meat(c1, c2, bone=True):
    b = ("<circle cx='176' cy='168' r='17' fill='#fff7e0' stroke='%s' stroke-width='5'/>"
         "<circle cx='196' cy='150' r='14' fill='#fff7e0' stroke='%s' stroke-width='5'/>"
         "<path d='M150 150 L184 162' stroke='#fff7e0' stroke-width='17'/>" % (INK, INK)) if bone else ""
    return (f"<path d='M58 84 Q118 48 168 82 Q196 122 168 164 Q110 198 62 168 Q34 124 58 84Z' fill='{c1}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M76 96 Q116 72 150 94 Q166 122 148 148 Q108 172 78 150 Q58 122 76 96Z' fill='{c2}' stroke='{INK}' stroke-width='4'/>"
            f"<path d='M92 108 q22 -12 40 2M88 136 q24 12 46 -2' stroke='#ffd9d2' stroke-width='7' fill='none' stroke-linecap='round' opacity='.8'/>{b}")

def veg_leaf(x, y, s=1):
    return (f"<path d='M{x} {y} q{14*s} {-22*s} {34*s} {-20*s} q{-2*s} {22*s} {-24*s} {28*s}Z' fill='#19a35b' stroke='{INK}' stroke-width='4' stroke-linejoin='round'/>"
            f"<path d='M{x+4*s} {y-2*s} q{14*s} {-10*s} {28*s} {-16*s}' stroke='{INK}' stroke-width='3' fill='none'/>")

def chilli(color, green=False):
    stem = "#19a35b" if green else "#7a4a21"
    one = lambda dx, dy, rot: (f"<g transform='translate({dx} {dy}) rotate({rot} 120 130)'>"
        f"<path d='M96 66 Q150 84 148 140 Q146 188 104 204 Q132 150 108 104 Q98 82 96 66Z' fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
        f"<path d='M96 66 q4 -18 24 -22 q-2 16 -12 24Z' fill='{stem}' stroke='{INK}' stroke-width='4'/>"
        f"<path d='M112 92 q18 34 8 78' stroke='#ffffff88' stroke-width='8' fill='none' stroke-linecap='round'/></g>")
    return one(-26, 2, -14) + one(30, 8, 16)

def roots(color, n=3, knobs=True):
    out = []
    for k in range(n):
        x = 76 + k * 42; y = 92 + (k % 2) * 16
        out.append(f"<path d='M{x} {y} q26 -18 44 2 q20 22 2 44 q-14 20 -40 12 q-30 -8 -28 -34 q0 -16 22 -24Z' fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>")
        if knobs:
            out.append(f"<circle cx='{x+16}' cy='{y+18}' r='11' fill='{color}' stroke='{INK}' stroke-width='4'/>"
                       f"<circle cx='{x+34}' cy='{y+34}' r='9' fill='{color}' stroke='{INK}' stroke-width='4'/>")
        out.append(f"<path d='M{x+8} {y+30} q18 8 34 0' stroke='{INK}' stroke-width='3.5' fill='none' opacity='.4'/>")
    return "".join(out)

def bulb(color, stripes):
    return (f"<path d='M120 44 q8 22 30 40 q34 28 30 66 q-4 44 -60 44 q-56 0 -60 -44 q-4 -38 30 -66 q22 -18 30 -40Z' fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            + "".join(f"<path d='M{120+dx} 76 q{dx//2} 58 0 112' fill='none' stroke='{stripes}' stroke-width='5' opacity='.65'/>" for dx in (-38,-18,18,38))
            + f"<path d='M120 44 q-4 -18 8 -28 M120 44 q10 -14 24 -16' stroke='#19a35b' stroke-width='7' fill='none' stroke-linecap='round'/>"
            + f"<path d='M104 196 q16 10 32 0' stroke='{INK}' stroke-width='4' fill='none'/>")

def garlic():
    cloves = "".join(f"<path d='M{88+k*22} 92 q16 34 10 78 q-4 24 -18 24 q-14 0 -16 -26 q-2 -44 24 -76Z' fill='#fffaf0' stroke='{INK}' stroke-width='4.5'/>"
                     for k in range(3))
    return (cloves + f"<path d='M120 92 q-2 -34 14 -52' stroke='#c9a86a' stroke-width='9' fill='none' stroke-linecap='round'/>"
            f"<path d='M92 196 q28 12 56 0' stroke='{INK}' stroke-width='4' fill='none'/>")

def spoon_seeds(color, seed_r=5, leaf=False):
    ds = []
    for k in range(22):
        a = (k * 137.5) % 360; rad = 40 * (0.2 + 0.75 * ((k * 31) % 10) / 10)
        x = 112 + rad * math.cos(math.radians(a)) * 1.1; y = 128 + rad * math.sin(math.radians(a)) * 0.62
        ds.append(f"<ellipse cx='{x:.0f}' cy='{y:.0f}' rx='{seed_r+2}' ry='{seed_r-1}' fill='{color}' stroke='{INK}' stroke-width='2' transform='rotate({k*47%80-40} {x:.0f} {y:.0f})'/>")
    return (f"<path d='M150 158 L206 206' stroke='#b07a45' stroke-width='17' stroke-linecap='round'/>"
            f"<ellipse cx='112' cy='130' rx='66' ry='48' fill='#e8b06a' stroke='{INK}' stroke-width='5'/>"
            f"<ellipse cx='112' cy='126' rx='54' ry='38' fill='#c98d4b'/>{''.join(ds)}")

def sticks():
    out = []
    for k, (x, rot) in enumerate([(84,-16),(116,-4),(148,10)]):
        out.append(f"<g transform='rotate({rot} {x} 130)'><rect x='{x-15}' y='52' width='30' height='146' rx='15' fill='#a85b2a' stroke='{INK}' stroke-width='5'/>"
                   f"<path d='M{x} 60 v130' stroke='#7c3f1a' stroke-width='6'/><ellipse cx='{x}' cy='56' rx='13' ry='7' fill='#d99a5b' stroke='{INK}' stroke-width='3.5'/></g>")
    return "".join(out)

def cloves():
    one = lambda x, y, rot: (f"<g transform='translate({x} {y}) rotate({rot})'>"
        f"<path d='M0 -52 L9 -14 L22 34 Q12 52 0 52 Q-12 52 -22 34 L-9 -14Z' fill='#6b3a24' stroke='{INK}' stroke-width='4.5' stroke-linejoin='round'/>"
        f"<circle cx='0' cy='-58' r='17' fill='#8a5636' stroke='{INK}' stroke-width='4.5'/>"
        f"<path d='M-12 -66 q12 -8 24 0' stroke='#d9a06b' stroke-width='5' fill='none'/></g>")
    return one(86, 132, -18) + one(128, 122, 4) + one(164, 140, 22)

def cardamom():
    one = lambda x, y, rot: (f"<g transform='translate({x} {y}) rotate({rot})'>"
        f"<path d='M0 -58 Q30 -20 24 34 Q14 60 0 60 Q-14 60 -24 34 Q-30 -20 0 -58Z' fill='#7fbf5a' stroke='{INK}' stroke-width='4.5'/>"
        f"<path d='M0 -50 V52 M-14 -30 Q-18 10 -12 44 M14 -30 Q18 10 12 44' stroke='#4d8a35' stroke-width='4' fill='none'/></g>")
    return one(84, 134, -20) + one(124, 124, 2) + one(162, 140, 24)

def bayleaves():
    one = lambda x, y, rot: (f"<g transform='translate({x} {y}) rotate({rot})'>"
        f"<path d='M0 -66 Q38 -28 30 30 Q18 66 0 66 Q-18 66 -30 30 Q-38 -28 0 -66Z' fill='#5da85f' stroke='{INK}' stroke-width='4.5'/>"
        f"<path d='M0 -58 V58' stroke='#2f6b35' stroke-width='4'/>"
        + "".join(f"<path d='M0 {yy} l16 -10 M0 {yy} l-16 -10' stroke='#2f6b35' stroke-width='3'/>" for yy in (-30,-8,14,36)) + "</g>")
    return one(88, 132, -24) + one(130, 122, 4) + one(166, 140, 28)

def eggs():
    one = lambda x, y, c: f"<path d='M{x} {y-44} q30 30 30 58 q0 34 -30 34 q-30 0 -30 -34 q0 -28 30 -58Z' fill='{c}' stroke='{INK}' stroke-width='5'/>"
    return (f"<path d='M48 168 h144 l-10 30 H58Z' fill='#d9a05b' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            + one(82, 132, "#fff6e8") + one(122, 120, "#f3d9b8") + one(162, 132, "#fff6e8")
            + f"<path d='M48 182 h144' stroke='{INK}' stroke-width='4'/>")

def round_veg(color, stripes=None, stem=True):
    s = "".join(f"<path d='M{120+dx} 66 q{dx//2} 62 0 124' fill='none' stroke='{stripes}' stroke-width='6' opacity='.55'/>" for dx in (-42,-20,20,42)) if stripes else ""
    st = veg_leaf(118, 58) + f"<path d='M120 66 q2 -18 16 -26' stroke='#2f6b35' stroke-width='8' fill='none' stroke-linecap='round'/>" if stem else ""
    return f"<circle cx='120' cy='132' r='66' fill='{color}' stroke='{INK}' stroke-width='5'/>{s}{st}<ellipse cx='94' cy='104' rx='18' ry='11' fill='#fff' opacity='.45' transform='rotate(-24 94 104)'/>"

def long_veg(color, stripe, bumps=False, ridges=False):
    b = "".join(f"<circle cx='{96+(k%3)*24}' cy='{92+k*16}' r='6' fill='{stripe}' stroke='{INK}' stroke-width='2.5'/>" for k in range(7)) if bumps else ""
    r = "".join(f"<path d='M{100+k*14} 66 q-8 66 0 128' fill='none' stroke='{stripe}' stroke-width='5' opacity='.7'/>" for k in range(4)) if ridges else ""
    return (f"<path d='M96 62 Q120 44 144 62 Q162 120 146 182 Q120 202 94 182 Q78 120 96 62Z' fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>{r}{b}"
            + veg_leaf(118, 58))

def beans(color, n=4, flat=False):
    out = []
    for k in range(n):
        x = 76 + k * 30
        w = 17 if flat else 11
        out.append(f"<path d='M{x} 58 Q{x+w+8} 120 {x+4} 192 Q{x-4} 202 {x-10} 190 Q{x-w} 118 {x} 58Z' fill='{color}' stroke='{INK}' stroke-width='4.5' stroke-linejoin='round'/>")
        out.append("".join(f"<circle cx='{x+1}' cy='{92+j*28}' r='5' fill='#ffffff66'/>" for j in range(4)))
    return "".join(out) + veg_leaf(112, 54)

def cabbage():
    return (f"<circle cx='120' cy='134' r='68' fill='#9ed08a' stroke='{INK}' stroke-width='5'/>"
            + "".join(f"<path d='M{120+dx} 74 q{dx//2} 60 0 118' fill='none' stroke='#5da85f' stroke-width='6' opacity='.8'/>" for dx in (-46,-24,24,46))
            + f"<path d='M66 116 q54 26 108 0M74 158 q46 22 92 0' fill='none' stroke='#5da85f' stroke-width='6' opacity='.8'/>"
            + veg_leaf(112, 62))

def carrot():
    one = lambda x, rot: (f"<g transform='translate({x} 0) rotate({rot} 0 120)'>"
        f"<path d='M-26 92 Q0 76 26 92 Q16 152 0 204 Q-16 152 -26 92Z' fill='#f97316' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
        f"<path d='M-16 116 h24M-12 142 h20M-8 166 h14' stroke='#c2410c' stroke-width='5' stroke-linecap='round'/>"
        f"<path d='M0 84 q-16 -30 -34 -36 M0 84 q0 -34 12 -46 M0 84 q18 -26 36 -28' stroke='#19a35b' stroke-width='9' fill='none' stroke-linecap='round'/></g>")
    return one(92, -10) + one(148, 12)

def lemon():
    one = lambda x, y, c="#f7d117": (f"<ellipse cx='{x}' cy='{y}' rx='44' ry='36' fill='{c}' stroke='{INK}' stroke-width='5' transform='rotate(-18 {x} {y})'/>"
        f"<circle cx='{x-42}' cy='{y+12}' r='8' fill='{c}' stroke='{INK}' stroke-width='4'/>"
        f"<ellipse cx='{x-14}' cy='{y-12}' rx='14' ry='8' fill='#fff' opacity='.55' transform='rotate(-24 {x-14} {y-12})'/>")
    return one(92, 142) + one(152, 116) + veg_leaf(128, 76)

def dates():
    out = []
    for k, (x, y) in enumerate([(82,104),(118,88),(154,104),(92,142),(128,130),(162,146),(112,168),(148,178)]):
        out.append(f"<ellipse cx='{x}' cy='{y}' rx='21' ry='30' fill='#7c3f21' stroke='{INK}' stroke-width='4.5' transform='rotate({-18+k*7} {x} {y})'/>"
                   f"<path d='M{x-7} {y-18} q7 20 2 38' stroke='#c98a5a' stroke-width='5' fill='none' stroke-linecap='round'/>")
    return "".join(out) + f"<path d='M120 78 q4 -26 26 -38' stroke='#7a4a21' stroke-width='8' fill='none' stroke-linecap='round'/>"

def sugar():
    cubes = "".join(f"<g transform='translate({x} {y}) rotate({r})'><rect x='-24' y='-24' width='48' height='48' rx='8' fill='#ffffff' stroke='{INK}' stroke-width='4.5'/>"
                    f"<path d='M-24 -8 h48' stroke='#dbe7dd' stroke-width='5'/></g>"
                    for x, y, r in [(84,150,-8),(128,162,6),(162,128,-4),(108,112,10)])
    return cubes

def salt_packet():
    return packet("#2f80ed", "<path d='M96 118 q24 -22 48 0 q-24 12 -48 0Z' fill='#bfe3ff' stroke='%s' stroke-width='3.5'/><circle cx='120' cy='108' r='7' fill='#f7b500' stroke='%s' stroke-width='3'/>" % (INK, INK))

def milk_bottle():
    return bottle("#ffffff", "#2f80ed", h=140, w=64) + f"<path d='M96 92 q24 14 48 0' stroke='#bfe3ff' stroke-width='8' fill='none'/>"

def doi_pot(color, top):
    return (f"<path d='M64 96 h112 l-12 88 q-2 16 -20 16 h-48 q-18 0 -20 -16Z' fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<ellipse cx='120' cy='96' rx='56' ry='15' fill='{top}' stroke='{INK}' stroke-width='5'/>"
            f"<path d='M72 138 h96' stroke='#ffffff' stroke-width='8' opacity='.7'/>"
            f"<circle cx='120' cy='164' r='13' fill='#fff' opacity='.9' stroke='{INK}' stroke-width='3.5'/>")

def banana():
    one = lambda dx, rot, c: (f"<g transform='translate({dx} 0) rotate({rot} 120 120)'>"
        f"<path d='M96 58 Q84 140 138 192 Q150 202 162 192 Q112 138 116 62Z' fill='{c}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
        f"<path d='M104 74 Q100 136 140 182' stroke='#d9a400' stroke-width='5' fill='none'/></g>")
    return one(-26,-12,"#f7d117") + one(4,2,"#ffe14d") + one(32,16,"#f2c200") + f"<path d='M112 58 q8 -20 30 -24' stroke='#7a4a21' stroke-width='10' fill='none' stroke-linecap='round'/>"

def apple():
    return (f"<path d='M120 84 q-34 -30 -66 -6 q-30 24 -16 70 q12 44 48 54 q18 6 34 -4 q16 10 34 4 q36 -10 48 -54 q14 -46 -16 -70 q-32 -24 -66 6Z' fill='#d63d2a' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M120 84 q-2 -28 14 -42' stroke='#7a4a21' stroke-width='9' fill='none' stroke-linecap='round'/>" + veg_leaf(132, 46)
            + f"<ellipse cx='86' cy='122' rx='15' ry='26' fill='#fff' opacity='.4' transform='rotate(-18 86 122)'/>")

def orange():
    return (f"<circle cx='120' cy='134' r='66' fill='#f28c28' stroke='{INK}' stroke-width='5'/>"
            + "".join(f"<circle cx='{x}' cy='{y}' r='4' fill='#d96f00' opacity='.7'/>" for x,y in [(92,116),(140,104),(160,142),(104,162),(132,176),(78,148)])
            + f"<path d='M120 70 q2 -20 16 -30' stroke='#2f6b35' stroke-width='8' fill='none' stroke-linecap='round'/>" + veg_leaf(128, 56)
            + f"<ellipse cx='94' cy='106' rx='17' ry='10' fill='#fff' opacity='.45' transform='rotate(-24 94 106)'/>")

def guava():
    return (f"<circle cx='104' cy='138' r='56' fill='#a8d08d' stroke='{INK}' stroke-width='5'/>"
            f"<path d='M152 96 a52 52 0 1 1 -34 86 a52 52 0 0 0 34 -86Z' fill='#ffd9e2' stroke='{INK}' stroke-width='5'/>"
            + "".join(f"<circle cx='{x}' cy='{y}' r='4.5' fill='#fff' stroke='{INK}' stroke-width='1.6'/>" for x,y in [(150,122),(166,140),(146,152),(162,166),(136,136)])
            + veg_leaf(96, 78))

def ripe_papaya():
    return (f"<path d='M78 70 Q120 48 162 70 Q184 126 164 178 Q120 204 76 178 Q56 126 78 70Z' fill='#f59e0b' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M120 62 q-14 62 0 132M94 68 q-10 58 2 118M146 68 q10 58 -2 118' stroke='#d97706' stroke-width='5' fill='none' opacity='.7'/>"
            + veg_leaf(118, 56) + f"<ellipse cx='96' cy='104' rx='13' ry='24' fill='#fff' opacity='.4' transform='rotate(-14 96 104)'/>")

def pineapple():
    body = f"<path d='M76 92 Q120 70 164 92 Q182 146 156 192 Q120 210 84 192 Q58 146 76 92Z' fill='#f2c200' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
    cross = "".join(f"<path d='M{62+k*24} 84 L{92+k*24} 198M{178-k*24} 84 L{148-k*24} 198' stroke='#b8860b' stroke-width='4' opacity='.65'/>" for k in range(4))
    leaves = "".join(f"<path d='M120 82 q{dx} -44 {dx*2} -58 q{14 if dx>=0 else -14} 30 {-dx//2} 58Z' fill='#19a35b' stroke='{INK}' stroke-width='4' stroke-linejoin='round'/>" for dx in (-30,-12,8,28))
    return leaves + body + cross

def pomegranate():
    seeds = "".join(f"<circle cx='{x}' cy='{y}' r='10' fill='#e5484d' stroke='{INK}' stroke-width='2.6'/>" for x,y in [(150,118),(172,136),(146,146),(168,164),(132,128),(188,158)])
    return (f"<circle cx='102' cy='140' r='58' fill='#b4232e' stroke='{INK}' stroke-width='5'/>"
            f"<path d='M92 88 l8 -20 12 14 12 -18 8 22 q-20 12 -40 2Z' fill='#8f1d22' stroke='{INK}' stroke-width='4' stroke-linejoin='round'/>"
            f"<path d='M138 96 a54 54 0 1 1 -30 92 a54 54 0 0 0 30 -92Z' fill='#ffe3e6' stroke='{INK}' stroke-width='5'/>{seeds}"
            f"<ellipse cx='80' cy='118' rx='13' ry='22' fill='#fff' opacity='.35' transform='rotate(-20 80 118)'/>")

def grapes():
    pts = [(120,84),(92,104),(148,104),(76,132),(112,128),(148,128),(176,132),(94,158),(130,156),(164,160),(112,184),(146,184)]
    return (f"<path d='M120 76 q6 -30 34 -40' stroke='#7a4a21' stroke-width='9' fill='none' stroke-linecap='round'/>" + veg_leaf(140, 44)
            + "".join(f"<circle cx='{x}' cy='{y}' r='24' fill='#7b4ba8' stroke='{INK}' stroke-width='4.5'/><circle cx='{x-8}' cy='{y-8}' r='6' fill='#fff' opacity='.5'/>" for x,y in pts))

def prawn():
    segs = "".join(f"<path d='M{x} {y} q26 6 30 30' stroke='{INK}' stroke-width='4.5' fill='none' opacity='.55'/>" for x,y in [(96,84),(122,80),(148,88)])
    return (f"<path d='M70 176 Q44 104 104 66 Q176 30 206 84 Q224 124 186 150 Q214 128 210 178 Q176 158 150 176 Q96 210 70 176Z' fill='#f28c6b' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"{segs}<path d='M188 150 l34 30 M182 162 l22 38' stroke='#d96f4a' stroke-width='9' stroke-linecap='round'/>"
            f"<path d='M84 92 Q40 66 22 30M96 80 Q66 44 66 14' stroke='{INK}' stroke-width='4.5' fill='none' stroke-linecap='round'/>"
            f"<circle cx='96' cy='104' r='7' fill='{INK}'/><circle cx='98' cy='102' r='2.4' fill='#fff'/>"
            f"<path d='M104 168 l-14 24M132 178 l-8 26M160 176 l2 26' stroke='#d96f4a' stroke-width='7' stroke-linecap='round'/>")

def small_fish():
    one = lambda x, y, s, c: (f"<g transform='translate({x} {y}) scale({s})'>"
        f"<path d='M28 0 L58 -22 Q52 0 58 22Z' fill='#e4572e' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
        f"<path d='M-58 0 Q-16 -30 30 -12 Q48 -4 48 0 Q48 4 30 12 Q-16 30 -58 0Z' fill='{c}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
        f"<circle cx='-34' cy='-5' r='5' fill='{INK}'/></g>")
    return one(104, 92, 1.0, "#b9cdd6") + one(128, 140, 0.92, "#d7e6ee") + one(96, 182, 0.8, "#9fc3d4")

def cauliflower():
    florets = "".join(f"<circle cx='{x}' cy='{y}' r='{r}' fill='#fffdf4' stroke='{INK}' stroke-width='4.5'/>" for x,y,r in [(84,118,30),(120,100,36),(156,118,30),(100,140,30),(142,140,30),(120,128,34)])
    return (f"<path d='M52 150 Q36 196 84 202 L104 168Z' fill='#5da85f' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M188 150 Q204 196 156 202 L136 168Z' fill='#4d8a35' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"{florets}<path d='M104 176 h32 l6 28 h-44Z' fill='#e8f3d8' stroke='{INK}' stroke-width='4.5'/>")

def pumpkin():
    return (f"<ellipse cx='120' cy='138' rx='74' ry='60' fill='#e07b1f' stroke='{INK}' stroke-width='5'/>"
            + "".join(f"<path d='M{120+dx} 84 q{dx//2} 54 0 108' fill='none' stroke='#b85c0e' stroke-width='6' opacity='.75'/>" for dx in (-48,-24,24,48))
            + f"<path d='M120 82 q-4 -26 18 -36 q10 18 -2 36Z' fill='#2f6b35' stroke='{INK}' stroke-width='4.5' stroke-linejoin='round'/>"
            + f"<ellipse cx='88' cy='112' rx='16' ry='9' fill='#fff' opacity='.4' transform='rotate(-22 88 112)'/>")

def tea_leaves():
    return packet("#14532d", f"<ellipse cx='120' cy='116' rx='24' ry='15' fill='#5da85f' stroke='{INK}' stroke-width='3.5' transform='rotate(-24 120 116)'/><path d='M102 126 q18 -14 36 -20' stroke='{INK}' stroke-width='3' fill='none'/>")

# ---- scale-up helpers (2026-12-21): distinct illustrated art for new items ----
PALETTE=["#0a7a42","#f2542d","#2f80ed","#f7b500","#7c4dff","#e63946","#0096a6","#b45309","#5da85f","#c2410c"]
def _col(slug,off=0):
    return PALETTE[(sum(ord(c) for c in slug)+off)%len(PALETTE)]
def jar(color,fill="#fff7e0",label=None):
    return (f"<rect x='78' y='58' width='84' height='24' rx='8' fill='{INK}'/>"
            f"<path d='M72 82 h96 v96 q0 22 -22 22 h-52 q-22 0 -22 -22Z' fill='{fill}' stroke='{INK}' stroke-width='5'/>"
            f"<rect x='88' y='112' width='64' height='56' rx='12' fill='{label or color}' stroke='{INK}' stroke-width='4'/>"
            f"<circle cx='120' cy='140' r='17' fill='#fff' opacity='.92'/><path d='M96 96 v78' stroke='#fff' stroke-width='8' stroke-linecap='round' opacity='.6'/>")
def sauce_bottle(color,cap="#e63946"):
    return bottle(color,color,h=138,w=54).replace("#f2542d",cap,1)
def tube(color):
    return (f"<path d='M84 58 h72 l10 112 q2 24 -22 24 h-48 q-24 0 -22 -24Z' fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<rect x='96' y='34' width='48' height='26' rx='7' fill='#fff' stroke='{INK}' stroke-width='4'/>"
            f"<rect x='90' y='104' width='60' height='52' rx='12' fill='#fffdf4' stroke='{INK}' stroke-width='4'/>"
            f"<path d='M102 126h36M102 142h24' stroke='{color}' stroke-width='7' stroke-linecap='round'/>")
def soap_bar(color):
    return (f"<rect x='52' y='104' width='136' height='70' rx='30' fill='{color}' stroke='{INK}' stroke-width='5'/>"
            f"<ellipse cx='96' cy='126' rx='24' ry='10' fill='#fff' opacity='.55'/>"
            + "".join(f"<circle cx='{x}' cy='{y}' r='{r}' fill='#dff3ff' stroke='{INK}' stroke-width='3.5'/>" for x,y,r in [(76,78,16),(112,60,22),(150,76,15),(184,104,12)]))
def detergent_bag(color):
    return packet(color,"<circle cx='120' cy='112' r='21' fill='#dff3ff' stroke='%s' stroke-width='3.5'/><circle cx='112' cy='104' r='6' fill='#fff'/>"%INK)
def biscuit(color="#d9a05b"):
    one=lambda x,y: f"<circle cx='{x}' cy='{y}' r='38' fill='{color}' stroke='{INK}' stroke-width='5'/>"+"".join(f"<circle cx='{x+dx}' cy='{y+dy}' r='5' fill='#7c3f21'/>" for dx,dy in [(-16,-10),(8,-16),(16,8),(-8,14),(2,0)])
    return one(92,132)+one(150,116)
def noodle_bowl(color="#f7b500"):
    return (f"<path d='M70 104 q14 -26 34 -12 q8 -24 30 -14 q20 -14 30 8 q22 -6 22 18' fill='none' stroke='{color}' stroke-width='10' stroke-linecap='round'/>"
            f"<path d='M44 122 H196 Q188 190 120 192 Q52 190 44 122Z' fill='#e63946' stroke='{INK}' stroke-width='5'/>"
            f"<path d='M44 142 Q120 160 196 142' stroke='#fff' stroke-width='7' fill='none' opacity='.8'/>"
            f"<path d='M150 58 L202 20M164 72 L214 42' stroke='#8a5636' stroke-width='8' stroke-linecap='round'/>")
def leafy(color="#2e9e5b"):
    return "".join(f"<path d='M120 198 Q{70+k*24} 120 {58+k*30} {58+(k%2)*22} Q{104+k*18} 92 128 198Z' fill='{color}' stroke='{INK}' stroke-width='4.5' stroke-linejoin='round'/>" for k in range(4))
def mushroom():
    return ("".join(f"<path d='M{x-42} {y} Q{x} {y-58} {x+42} {y} Q{x} {y+16} {x-42} {y}Z' fill='#c96f4a' stroke='{INK}' stroke-width='5'/><path d='M{x-15} {y+8} h30 l8 58 h-46Z' fill='#fff3d6' stroke='{INK}' stroke-width='4.5'/>" for x,y in [(92,126),(152,108)]))
def nut_bowl(color,seed=5):
    return dots_bowl(color,8,bowl_c="#8a5636",seed=seed)
def cheese(color="#f7c948"):
    return (f"<path d='M42 158 L150 78 Q198 84 198 132 L198 168 Q120 190 42 178Z' fill='{color}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            + "".join(f"<circle cx='{x}' cy='{y}' r='{r}' fill='#e8a90c' stroke='{INK}' stroke-width='3.5'/>" for x,y,r in [(96,140,14),(142,122,10),(168,152,12),(70,162,8)]))
def auto_art(i):
    slug=i["slug"]; c=_col(slug); c2=_col(slug,3)
    if "fish" in slug or slug in ("boal-fish","ayre-fish","koral-sea-bass","fresh-loitta-bombay-duck","shol-snakehead","taki-fish","bata-fish","mrigel-fish"):
        return lambda: fish(c,c2,scales(c2),slim=("loitta" in slug or "bata" in slug),whiskers=("boal" in slug or "ayre" in slug))
    if any(k in slug for k in ("chicken","duck")): return lambda: chicken(c,slim=True,tail=c2)
    if "beef" in slug: return lambda: meat(c,"#d95f4b",bone=("tripe" not in slug and "keema" not in slug))
    if any(k in slug for k in ("sauce","ketchup","mayonnaise","vinegar","kasundi","honey","peanut-butter","coconut-milk","condensed")):
        return lambda: sauce_bottle(c,c2)
    if any(k in slug for k in ("oil","cream")): return lambda: bottle(c,c2,h=136,w=58)
    if any(k in slug for k in ("powder","masala","flakes","herbs","yeast","cocoa","coffee","green-tea","oats","corn-flakes")):
        return lambda: packet(c,f"<circle cx='120' cy='116' r='20' fill='{c2}' stroke='{INK}' stroke-width='3.5'/>")
    if any(k in slug for k in ("noodle","pasta","semai")): return lambda: noodle_bowl(c)
    if "biscuit" in slug or "bun" in slug: return lambda: biscuit(c)
    if any(k in slug for k in ("cheese","paneer","butter","ghee","tofu")): return lambda: cheese(c)
    if any(k in slug for k in ("peanut","almond","cashew","walnut","pistachio","raisin","chia","sesame","pumpkin-seeds","kabuli","rajma","dabli","mustard-seed","poppy")):
        return lambda: nut_bowl(c,seed=sum(ord(x) for x in slug)%40+3)
    if any(k in slug for k in ("leaves","lettuce")): return lambda: leafy(c)
    if "mushroom" in slug: return mushroom
    if any(k in slug for k in ("capsicum","dragon","coconut","ash-gourd","turnip","sweet-potato","taro","green-peas","corn","green-banana")):
        return lambda: round_veg(c,stripes=c2)
    if any(k in slug for k in ("rice","atta","suji","flour")): return lambda: sack(c,grain="#fff3cf",glen=14,seed=sum(ord(x) for x in slug)%50+3)
    if i["category"]=="household":
        if "soap" in slug: return lambda: soap_bar(c)
        if "toothpaste" in slug: return lambda: tube(c)
        if "detergent" in slug: return lambda: detergent_bag(c)
        return lambda: sauce_bottle(c,c2)
    if i["category"]=="packaged": return lambda: packet(c,f"<circle cx='120' cy='116' r='20' fill='{c2}' stroke='{INK}' stroke-width='3.5'/>")
    if i["category"]=="mosla": return lambda: spoon_seeds(c,6)
    if i["category"]=="sobji": return lambda: long_veg(c,c2,ridges=True)
    if i["category"]=="fol": return lambda: round_veg(c,stripes=c2)
    return lambda: jar(c,label=c2)

BG = {"chal-dal":"#fff3d6","tel-chini":"#fff0d9","sobji":"#e4f5df","mach-mangsho":"#e0f0fb",
      "dim-dudh":"#fff6da","mosla":"#ffe8d9","fol":"#e9f7d9","packaged":"#e6f0ff","household":"#e8f6f3","onnanno":"#e8f1fb"}

ART = {
 # rice / flour
 "aromatic-polao-rice-loose": lambda: sack("#0a7a42", grain="#fff3cf", glen=17, seed=11),
 "aromatic-polao-rice-packaged": lambda: packet("#0a7a42", grains(120, 116, "#fff3cf", n=9, length=16, spread=26, seed=11)),
 "fine-rice-nazirshail": lambda: sack("#f2542d", grain="#ffffff", glen=18, seed=21),
 "fine-rice-miniket": lambda: sack("#2f80ed", grain="#fdf6e3", glen=13, seed=31),
 "medium-rice-paijam": lambda: sack("#f7b500", grain="#fbeecb", glen=14, seed=41),
 "medium-rice-brri-dhan28": lambda: sack("#7c4dff", grain="#f3e5c0", glen=14, seed=51),
 "coarse-rice-swarna-china-irri": lambda: sack("#8a5636", grain="#e8d3a1", glen=11, seed=61),
 "wheat-flour-atta-loose": lambda: bowl("#e8cf9f", "#d9b878", glen=8, bowl_c="#b07a45", seed=13),
 "wheat-flour-atta-packaged": lambda: packet("#b07a45", "<circle cx='120' cy='116' r='20' fill='#e8cf9f' stroke='%s' stroke-width='3.5'/>" % INK),
 "maida-refined-flour-loose": lambda: bowl("#ffffff", "#e8e2d2", glen=7, bowl_c="#2f80ed", seed=17),
 "maida-refined-flour-packaged": lambda: packet("#2f80ed", "<circle cx='120' cy='116' r='20' fill='#ffffff' stroke='%s' stroke-width='3.5'/>" % INK),
 # oils / sugar
 "soybean-oil-loose": lambda: can("#f7c948", "#0a7a42"),
 "soybean-oil-5-litre-bottle": lambda: bottle("#f7c948", "#0a7a42", "5L", h=142, w=66),
 "soybean-oil-2-litre-bottle": lambda: bottle("#f7c948", "#f2542d", "2L", h=126, w=58),
 "soybean-oil-1-litre-bottle": lambda: bottle("#f7c948", "#2f80ed", "1L", h=110, w=50),
 "palm-oil-loose": lambda: can("#f28c28", "#c2410c"),
 "super-palm-oil-loose": lambda: can("#ffb020", "#7c2d12"),
 "rice-bran-oil-5-litre-bottle": lambda: bottle("#e9d27a", "#7c4dff", "5L", h=142, w=66),
 "sugar": sugar,
 # dals
 "red-lentils-bold-grain": lambda: dots_bowl("#e4572e", 8, seed=3),
 "red-lentils-medium-grain": lambda: dots_bowl("#f07f3c", 6.5, seed=9),
 "red-lentils-small-grain": lambda: dots_bowl("#f6a04d", 5, seed=15),
 "mung-dal": lambda: dots_bowl("#7fbf5a", 6, bowl_c="#2f6b35", seed=19),
 "anchor-dal-split-yellow-peas": lambda: dots_bowl("#f7d117", 7, bowl_c="#f97316", seed=23),
 "chickpeas": lambda: dots_bowl("#d9a05b", 9, bowl_c="#8a5636", seed=29),
 "split-chickpea-buter-dal": lambda: dots_bowl("#f2c14e", 7, bowl_c="#c2410c", seed=37),
 "khesari-dal": lambda: dots_bowl("#b8a06a", 6, bowl_c="#6b5a22", seed=43),
 # veg
 "potato": lambda: roots("#c98d4b", n=3, knobs=False),
 "onion-local": lambda: bulb("#c97b9a", "#9c4a6e") + badge("local"),
 "green-chilli": lambda: chilli("#19a35b", green=True),
 "brinjal-aubergine": lambda: long_veg("#6d28a8", "#4c1d95"),
 "cucumber": lambda: long_veg("#2e9e5b", "#bff0cf", ridges=True),
 "tomato": lambda: round_veg("#e63946"),
 "pointed-gourd-potol": lambda: long_veg("#7fbf5a", "#4d8a35", ridges=True),
 "bottle-gourd-lau": lambda: (f"<path d='M96 62 q24 -18 48 0 q14 34 26 58 q16 34 -6 62 q-20 24 -44 24 q-24 0 -44 -24 q-22 -28 -6 -62 q12 -24 26 -58Z' fill='#a8d08d' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
                             f"<path d='M92 118 q28 14 56 0' stroke='#5da85f' stroke-width='6' fill='none'/>" + veg_leaf(118, 56)),
 "green-papaya": lambda: long_veg("#5da85f", "#2f6b35", ridges=True),
 "carrot": carrot,
 "bitter-gourd-korola": lambda: long_veg("#3d9950", "#1e6b34", bumps=True),
 "ridge-gourd-jhinga": lambda: long_veg("#8fce6e", "#4d8a35", ridges=True),
 "radish-mula": lambda: (f"<path d='M84 84 Q120 62 156 84 Q150 150 122 206 Q92 152 84 84Z' fill='#ffffff' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
                        f"<path d='M96 112 h34M102 140 h26' stroke='#d9c7d9' stroke-width='6' stroke-linecap='round'/>"
                        f"<path d='M120 76 q-20 -34 -42 -40 M120 76 q2 -38 20 -52 M120 76 q24 -28 44 -30' stroke='#19a35b' stroke-width='10' fill='none' stroke-linecap='round'/>"),
 "hyacinth-bean-shim": lambda: beans("#5da85f", n=4, flat=True),
 "yardlong-bean-borboti": lambda: beans("#2e9e5b", n=5, flat=False),
 "cabbage": cabbage,
 # spices
 "garlic-local": lambda: garlic() + badge("local"),
 "garlic-imported": lambda: garlic() + badge("imported"),
 "dried-chilli-local": lambda: chilli("#c1272d") + badge("local"),
 "dried-chilli-imported": lambda: chilli("#8f1d22") + badge("imported"),
 "turmeric-local": lambda: roots("#f2a007", n=3) + badge("local"),
 "turmeric-imported": lambda: roots("#e07b00", n=3) + badge("imported"),
 "ginger-local": lambda: roots("#e3c08d", n=3) + badge("local"),
 "ginger-imported": lambda: roots("#d9a86c", n=3) + badge("imported"),
 "cumin": lambda: spoon_seeds("#8a6a3b", 5),
 "cinnamon": sticks,
 "cloves": cloves,
 "green-cardamom-small": cardamom,
 "coriander-seed": lambda: spoon_seeds("#c9a86a", 6),
 "bay-leaf": bayleaves,
 # fish / meat
 "rohu-rui-fish": lambda: fish("#b9cdd6", "#e4572e", scales("#7fa3b3")),
 "hilsa": lambda: fish("#d7e6ee", "#8fb8cc", scales("#a9c6d4"), slim=True),
 "pangas-fish": lambda: fish("#9aa7b1", "#5b6b76", whiskers=True),
 "beef": lambda: meat("#b23a2e", "#d95f4b"),
 "mutton-goat-meat": lambda: meat("#8f2d3a", "#c04a5a"),
 "broiler-chicken": lambda: chicken("#ffffff", slim=False),
 "deshi-native-chicken": lambda: chicken("#c97b4a", slim=True, tail="#5b3a8a"),
 # others
 "farm-eggs": eggs,
 "dates-ordinary-grade": dates,
 "lemon": lemon,
 "iodised-salt-packaged": salt_packet,
 # item 4/7 additions (2026-12-21)
 "liquid-milk": milk_bottle,
 "milk-powder": lambda: packet("#2f80ed", grains(120, 116, "#ffffff", n=9, length=9, spread=24, seed=7)),
 "tok-doi": lambda: doi_pot("#d9a05b", "#fff6e8"),
 "misti-doi": lambda: doi_pot("#b4232e", "#ffe9c9"),
 "banana-sagor": banana,
 "apple": apple,
 "malta-orange": orange,
 "guava": guava,
 "ripe-papaya": ripe_papaya,
 "pineapple": pineapple,
 "pomegranate": pomegranate,
 "grapes": grapes,
 "katla-fish": lambda: fish("#a9c6d4", "#c2410c", scales("#6d93a8")),
 "shing-fish": lambda: fish("#6b7c8c", "#3f4c59", whiskers=True, slim=True),
 "koi-fish": lambda: fish("#7fae7a", "#2f6b35", scales("#4d8a35")),
 "pabda-fish": lambda: fish("#e8dcc8", "#c9a86a", slim=True),
 "bagda-golda-prawn": prawn,
 "rupchanda-fish": lambda: fish("#e6eef2", "#8fb8cc", scales("#b9cdd6")),
 "small-fish-mola-kachki": small_fish,
 "sonali-chicken": lambda: chicken("#e8b06a", slim=True, tail="#b4232e"),
 "cauliflower": cauliflower,
 "sweet-pumpkin": pumpkin,
 "snake-gourd-chichinga": lambda: long_veg("#cfe8b8", "#8fbf6a", ridges=True),
 "sponge-gourd-dhundol": lambda: long_veg("#4d9e57", "#2f6b35", bumps=True),
 "mustard-oil": lambda: bottle("#d9a400", "#14532d", h=136, w=60),
 "chira-flattened-rice": lambda: bowl("#fff7e0", "#f6e7bd", glen=13, bowl_c="#b45309", seed=17),
 "muri-puffed-rice": lambda: bowl("#ffffff", "#fff3cf", glen=10, bowl_c="#0a7a42", seed=23),
 "tea-leaves": tea_leaves,
}

# Heritage V2: disambiguate common look-alikes and use real food forms
# rather than the old category-only guesses. These are illustrations, not brand photos.
def labelled(body, title):
    import html
    return body + f"<rect x='42' y='205' width='156' height='21' rx='7' fill='#fff8e7' stroke='#ad9670' stroke-width='1'/><text x='120' y='219' text-anchor='middle' font-family='Arial,sans-serif' font-size='12' font-weight='700' fill='#414839'>{html.escape(title)}</text>"

ART.update({
 "chicken-breast-boneless":lambda: meat("#e4b6a0","#f8d9c3",False),
 "chicken-keema":lambda: dots_bowl("#c88073",7,bowl_c="#a97d53",seed=22),
 "chicken-sausage":lambda: labelled(long_veg("#ca897a","#a95745"),"SAUSAGE"),
 "chilli-flakes":lambda: spoon_seeds("#b84e30",4),
 "oregano-mixed-herbs":lambda: spoon_seeds("#64844a",3,leaf=True),
 "tomato-ketchup":lambda: sauce_bottle("#b83d27","#d9af54"),
 "soy-sauce":lambda: sauce_bottle("#67472f","#ad4732"),
 "turnip-shalgom":lambda: bulb("#eee1c9","#89516f"),
 "taro-stolon-kochur-loti":lambda: beans("#85944e",n=6),
 "corn-flakes":lambda: bowl("#d9ac4a","#e4bf62",glen=11,seed=17),
 "cocoa-powder":lambda: spoon_seeds("#79513b",3),
 "oats":lambda: bowl("#eee3c8","#d9c9a4",glen=13,seed=19),
 "koral-sea-bass":lambda: fish("#a9b9aa","#6e8274",scales("#7e9489")),
 "shol-snakehead":lambda: fish("#817c52","#5a6041",scales("#55553b"),slim=True),
 "lifebuoy-handwash-1l":lambda: labelled(sauce_bottle("#c34e45","#fff5dc"),"HAND WASH"),
 "vim-dishwash-bar-275g":lambda: labelled(soap_bar("#c2b758"),"DISH BAR"),
 "coca-cola-pet-1l":lambda: bottle("#584033","#a43d30","1L",h=140,w=66),
 "canned-tuna":lambda: labelled(jar("#86a2a0",fill="#d6b99f",label="#749083"),"TUNA"),
 "baking-powder":lambda: labelled(packet("#d9caaa"),"BAKING"),
 "honey":lambda: jar("#cd963b",fill="#d7a447",label="#f0db96"),
 "coconut-milk":lambda: labelled(jar("#f3e9d3",fill="#fff4de",label="#789b62"),"COCONUT"),
 "capsicum":lambda: bulb("#79a25a","#527348"),
 "baby-corn":lambda: long_veg("#e3c778","#d2a950",bumps=True),
 "tylox-floor-cleaner-1l":lambda: labelled(bottle("#7b9b91","#dfd7bc","1L",h=136,w=66),"FLOOR CLEANER"),
 "parachute-shampoo-160ml":lambda: labelled(sauce_bottle("#5f9a99","#ecd6aa"),"SHAMPOO"),
 "kebab-bbq-masala":lambda: spoon_seeds("#a66039",4),
 "coriander-powder":lambda: spoon_seeds("#b3a16c",3),
 "green-banana-kacha-kola":lambda: labelled(banana().replace("#f7c948","#879c4b").replace("#f7b500","#879c4b"),"GREEN BANANA"),
 "sweet-potato":lambda: roots("#a56e54",n=2,knobs=False),
 "ghee":lambda: labelled(jar("#d6a649",fill="#e4bd65",label="#e9d4a1"),"GHEE"),
 "cheese-slices":lambda: labelled(cheese("#ebd08a"),"CHEESE"),
 "savlon-handwash-1l":lambda: labelled(sauce_bottle("#699488","#fff0dc"),"HAND WASH"),
 "sunsilk-shampoo-375ml":lambda: labelled(sauce_bottle("#ad8155","#e6b868"),"375 ml"),
 "bashundhara-detergent-1kg":lambda: labelled(detergent_bag("#77908a"),"BASHUNDHARA"),
 "jet-detergent-1kg":lambda: labelled(detergent_bag("#b86345"),"JET"),
 "taro-kochu-mukhi":lambda: roots("#8e826b",n=3),
 "ash-gourd-chal-kumra":lambda: round_veg("#b9c5a5",stripes="#9ca988"),
 "vinegar":lambda: sauce_bottle("#ddcfab","#a3a887"),
 "kasundi-mustard-sauce":lambda: sauce_bottle("#c0a142","#a65a35"),
 "yeast":lambda: labelled(packet("#c6a675"),"YEAST"),
 "olympic-hello-cookies-165g":lambda: labelled(biscuit("#c29a66"),"COOKIES"),
 "chia-seeds":lambda: spoon_seeds("#636352",2),
 "walnuts":lambda: nut_bowl("#ad8658",seed=37),
 "butter":lambda: labelled(cheese("#eedba4"),"BUTTER"),
 "paneer-ponir":lambda: labelled(cheese("#f6ebd4"),"PANEER"),
 "sunsilk-shampoo-650ml":lambda: labelled(bottle("#b68959","#efdbaf","650",h=142,w=66),"SHAMPOO"),
 "bashundhara-facial-tissue-120pcs":lambda: labelled("<rect x='45' y='104' width='150' height='78' rx='12' fill='#d9bc9d' stroke='#414839' stroke-width='3'/><path d='M92 105l-9-45 35 13 39-16-9 48' fill='#fff8eb' stroke='#414839' stroke-width='3'/>","TISSUE"),
 "mrigel-fish":lambda: fish("#a5baa9","#6f8470",scales("#809a87"),slim=True),
 "tilapia-fish":lambda: fish("#a2a89b","#657465",scales("#7b8475")),
})

def main():
    data = json.loads((ROOT / "data/prices.json").read_text())
    items = data["items"]
    missing = [i["slug"] for i in items if i["slug"] not in ART]
    if missing:
        print(f"auto illustrated art for {len(missing)} scale-up items")
    fallback = {"chal-dal": lambda: sack("#0a7a42"), "tel-chini": lambda: bottle("#f7c948", "#0a7a42"),
                "sobji": lambda: round_veg("#7fbf5a"), "mach-mangsho": lambda: fish("#b9cdd6", "#e4572e"),
                "dim-dudh": eggs, "mosla": lambda: spoon_seeds("#c98d4b"), "fol": lemon,
                "packaged": lambda: packet("#2f80ed"), "household": lambda: soap_bar("#7fd4c1"), "onnanno": salt_packet}
    for i in items:
        draw = ART.get(i["slug"]) or auto_art(i)
        (OUT / f"{i['slug']}.svg").write_text(svg(draw(), BG.get(i["category"], "#eef7f0")))
    print(f"wrote {len(items)} item pictures to {OUT}")

if __name__ == "__main__":
    main()
