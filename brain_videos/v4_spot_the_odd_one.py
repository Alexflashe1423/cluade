"""Video 4 - 'Spot the odd one.' 5 rounds that get harder (letters, digits,
colour shades). Each round: banner -> countdown ring with ticks ->
reveal with a pulsing highlight. Narrator voice + captions throughout."""
import colorsys
import math
import random

from PIL import Image, ImageDraw

import common as C
from common import (W, H, clamp, ease_out, ease_out_back, window, paste,
                    draw_text, font)

PANEL_BOX = (47, 287, 673, 892)
GRID_BOX = (77, 330, 643, 862)


def shade(h, s, l):
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    return (int(r * 255), int(g * 255), int(b * 255))


ROUNDS = [
    dict(level="EASY", kind="text", base="M", odd="N", cols=6, rows=7,
         size=56, secs=5, voice="Round one. Easy warm up."),
    dict(level="MEDIUM", kind="text", base="9", odd="6", cols=7, rows=8,
         size=50, secs=5, voice="Round two. Getting harder."),
    dict(level="HARD", kind="text", base="E", odd="F", cols=8, rows=9,
         size=44, secs=5, voice="Round three. Look closely."),
    dict(level="EXPERT", kind="color", hue=0.58, sat=0.75, light=0.52,
         delta=0.075, cols=5, rows=5, secs=5,
         voice="Round four. Find the different colour."),
    dict(level="GENIUS", kind="color", hue=0.93, sat=0.7, light=0.58,
         delta=0.045, cols=6, rows=6, secs=5,
         voice="Final round. Only geniuses get this one."),
]
REVEAL_LINES = ["There it is!", "Did you get it?", "Found it?",
                "Wow. Tricky one!", "Did you get it?"]


class OddOne:
    def __init__(self):
        rng = random.Random(42)
        for r in ROUNDS:
            r["odd_at"] = (rng.randrange(r["cols"]), rng.randrange(r["rows"]))
        self._build()

    def _cell(self, r, c, row):
        x0, y0, x1, y1 = GRID_BOX
        cw = (x1 - x0) / r["cols"]
        ch = (y1 - y0) / r["rows"]
        return x0 + cw * (c + 0.5), y0 + ch * (row + 0.5), cw, ch

    def _grid_sprite(self, r):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        if r["kind"] == "text":
            f = font(r["size"], "Bold")
            for row in range(r["rows"]):
                for c in range(r["cols"]):
                    cx, cy, _, _ = self._cell(r, c, row)
                    ch = r["odd"] if (c, row) == r["odd_at"] else r["base"]
                    d.text((cx, cy), ch, font=f, fill=(235, 240, 255),
                           anchor="mm")
        else:
            base = shade(r["hue"], r["sat"], r["light"])
            odd = shade(r["hue"], r["sat"], r["light"] + r["delta"])
            for row in range(r["rows"]):
                for c in range(r["cols"]):
                    cx, cy, cw, chh = self._cell(r, c, row)
                    s = min(cw, chh) * 0.84
                    col = odd if (c, row) == r["odd_at"] else base
                    C.rrect(d, (cx - s / 2, cy - s / 2, cx + s / 2,
                                cy + s / 2), s * 0.18, fill=col + (255,))
        return img

    def _build(self):
        mix = self.mix = C.AudioMix(90)
        t = 0.35
        for line in ["Only one in a hundred people can finish this.",
                     "Find the odd one out before the timer hits zero.",
                     "Five rounds. Let's go!"]:
            t += mix.say(line, t) + 0.22
        t += 0.2
        C.music(mix, 0, 90, 100, gain=0.55, pad=True)
        self.rounds = []
        for i, r in enumerate(ROUNDS):
            r = dict(r)
            r["start"] = t
            mix.add(C.snd_whoosh(), t - 0.3, 0.3)
            d = mix.say(r["voice"], t + 0.05)
            r["t0"] = t + max(1.1, d + 0.15)        # timer starts
            r["t1"] = r["t0"] + r["secs"]           # timer ends / reveal
            for s in range(r["secs"]):
                tt = r["t0"] + s
                last = r["secs"] - s <= 3
                mix.add(C.snd_tick(high=last), tt, 0.7 if last else 0.45)
            if i >= 2:
                mix.say("Hurry!", r["t1"] - 1.6, speed=1.2)
            mix.add(C.snd_ding(), r["t1"], 0.6)
            mix.say(REVEAL_LINES[i], r["t1"] + 0.15)
            r["end"] = r["t1"] + 1.9
            t = r["end"]
            self.rounds.append(r)
        self.end_t = t
        tt = self.end_t + 0.35
        for line in ["How many did you find?",
                     "Comment your score out of five, and follow for more!"]:
            tt += mix.say(line, tt) + 0.2
        self.duration = tt + 0.9
        self.bg = C.background()
        self.bg.alpha_composite(C.panel_layer(PANEL_BOX))
        self.grids = [self._grid_sprite(r) for r in self.rounds]
        self.hl = C.add_glow(C.ring_sprite(120, 1.0, C.YELLOW,
                                           track=(0, 0, 0, 0), width=8),
                             C.YELLOW, 12, 1.5)

    def round_at(self, t):
        cur = -1
        for i, r in enumerate(self.rounds):
            if t >= r["start"]:
                cur = i
        return cur

    def round_dots(self, img, cur, t):
        n = len(self.rounds)
        pw, ph, gap = 112, 40, 10
        total = n * pw + (n - 1) * gap
        x = W / 2 - total / 2
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        f = font(17, "Bold", display=False)
        labels = []
        for i in range(n):
            box = (x, 1224 - ph / 2, x + pw, 1224 + ph / 2)
            done = cur > i or (cur == i and t >= self.rounds[i]["t1"])
            if done:
                C.rrect(d, box, ph / 2, fill=(26, 46, 52, 255),
                        outline=(70, 110, 100, 255), width=2)
                labels.append(("✓ " + str(i + 1), (150, 200, 180)))
            elif cur == i:
                C.rrect(d, box, ph / 2, fill=C.YELLOW + (255,))
                labels.append((f"ROUND {i + 1}", (20, 22, 36)))
            else:
                C.rrect(d, box, ph / 2, fill=(18, 24, 48, 255),
                        outline=(50, 60, 96, 255), width=2)
                labels.append((str(i + 1), (95, 105, 140)))
            x += pw + gap
        img.alpha_composite(layer)
        x = W / 2 - total / 2
        for lab, col in labels:
            draw_text(img, lab, x + pw / 2, 1225, f, fill=col)
            x += pw + gap

    def frame(self, t):
        img = self.bg.copy()
        C.header(img, "Spot the odd one.", "5 rounds. Each one gets harder.",
                 "Find it before the timer hits zero.")
        ri = self.round_at(t)
        if ri < 0:
            # intro: big "?" teaser
            a = clamp((t - 0.3) / 0.4)
            s = 1 + 0.05 * math.sin(t * 4)
            q = C.text_sprite("?", font(300, "Black"), fill=C.YELLOW)
            paste(img, C.add_glow(q, C.YELLOW, 30, 0.8), W / 2, 590,
                  alpha=a, scale=s)
            draw_text(img, "1 in 100 can finish this", W / 2, 1010,
                      font(36, "ExtraBold"), fill=C.MUTED, alpha=a)
        else:
            r = self.rounds[ri]
            grid = self.grids[ri]
            if t < r["t0"]:
                # banner
                a = window(t, r["start"], r["t0"], 0.2, 0.2)
                big = C.text_sprite(f"ROUND {ri + 1}", font(92, "Black"))
                paste(img, big, W / 2, 550, alpha=a,
                      scale=0.8 + 0.2 * ease_out_back((t - r["start"]) / 0.4))
                col = [C.GREEN, C.CYAN, C.YELLOW, C.ORANGE, C.RED][ri]
                draw_text(img, r["level"], W / 2, 630, font(40, "Black"),
                          fill=col, alpha=a, tracking=6)
            else:
                ga = clamp((t - r["t0"]) / 0.2) * clamp((r["end"] - t) / 0.2)
                if t >= r["t1"]:
                    # dim everything except the odd one
                    img.alpha_composite(with_alpha_copy(grid, ga * 0.35))
                    cx, cy, cw, ch = self._cell(r, *r["odd_at"])
                    sp = grid.crop((int(cx - cw / 2), int(cy - ch / 2),
                                    int(cx + cw / 2), int(cy + ch / 2)))
                    pt = t - r["t1"]
                    s = 1 + 0.25 * ease_out_back(clamp(pt / 0.35))
                    paste(img, sp, cx, cy, alpha=ga, scale=s)
                    ps = (min(cw, ch) * 1.25 / 120) * (
                        1 + 0.08 * math.sin(pt * 10))
                    paste(img, self.hl, cx, cy, alpha=ga, scale=ps)
                else:
                    img.alpha_composite(C.with_alpha(grid, ga))
            # timer ring
            if r["t0"] <= t < r["t1"]:
                rem = r["t1"] - t
                frac = rem / r["secs"]
                col = C.lerp_col(C.RED, C.GREEN, clamp((frac - 0.15) * 1.5))
                pulse = 1 + (0.07 * abs(math.sin(rem * math.pi))
                             if rem < 3 else 0)
                paste(img, C.ring_sprite(180, frac, col, width=15), W / 2,
                      1010, scale=pulse)
                draw_text(img, str(int(math.ceil(rem))), W / 2, 1002,
                          font(76, "Black"), fill=col)
                draw_text(img, "SECONDS", W / 2, 1050,
                          font(17, "Bold", display=False), fill=C.MUTED,
                          tracking=3)
            elif t >= r["t1"]:
                a = clamp((t - r["t1"]) / 0.25)
                sp = C.text_sprite("TIME'S UP!", font(54, "Black"),
                                   fill=C.YELLOW)
                paste(img, sp, W / 2, 1010, alpha=a,
                      scale=0.8 + 0.2 * ease_out_back((t - r["t1"]) / 0.3))
            else:
                draw_text(img, "GET READY", W / 2, 1010, font(40, "Black"),
                          fill=C.MUTED, alpha=0.6, tracking=4)
        self.round_dots(img, ri, t)
        if t >= self.end_t:
            C.end_card(img, t - self.end_t, "How many did you find?",
                       "Comment your score out of 5")
        caps = [l for l in self.mix.lines]
        C.captions(img, t, caps, y=1128 if t < self.end_t else 960,
                   size=28, maxw=660)
        C.watermark(img, t)
        return img


def with_alpha_copy(img, a):
    return C.with_alpha(img, a)


if __name__ == "__main__":
    a = C.apply_cli()
    v = OddOne()
    if a.still is not None:
        v.frame(a.still).convert("RGB").save(a.out or "still.png")
    else:
        C.render(a.out or "output/04_spot_the_odd_one.mp4", v.duration,
                 v.frame, v.mix)
