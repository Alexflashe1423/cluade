"""Video 3 - Stroop challenge: 'Say the COLOR, not the word.'
Per-word shrinking timer bar, a big seconds-left ring, answer reveal,
3 levels that speed up, narrator voice + karaoke captions."""
import math
import random

from PIL import Image, ImageDraw

import common as C
from common import (W, H, clamp, ease_out, ease_out_back, window, paste,
                    draw_text, font)

PANEL_BOX = (47, 287, 673, 892)
COLORS = {"RED": (255, 70, 70), "BLUE": (60, 140, 255),
          "GREEN": (60, 215, 110), "YELLOW": (255, 214, 40),
          "PURPLE": (176, 108, 255), "ORANGE": (255, 140, 30)}


def make_words(n, seed, match_every=5):
    rng = random.Random(seed)
    names = list(COLORS)
    out, prev = [], None
    for i in range(n):
        word = rng.choice(names)
        ink = word if i % match_every == match_every - 1 else rng.choice(
            [c for c in names if c != word])
        if ink == prev:
            ink = rng.choice([c for c in names if c not in (word, prev)])
        prev = ink
        jitter = (0, 0, 0)
        out.append([word, ink, jitter])
    return out


class Stroop:
    def __init__(self):
        self.levels = [
            dict(label="Warm up", n=6, dt=2.2, bpm=60 / (2.2 / 4),
                 voice="Level one. Take your time.", say_answers=True),
            dict(label="Faster", n=8, dt=1.5, bpm=120,
                 voice="Level two. Faster!", say_answers=False),
            dict(label="Full speed", n=12, dt=1.0, bpm=120,
                 voice="Level three. Full speed. Don't read it!",
                 say_answers=False, jitter=True),
        ]
        rng = random.Random(7)
        for i, lv in enumerate(self.levels):
            lv["words"] = make_words(lv["n"], 11 + i)
            if lv.get("jitter"):
                for w in lv["words"]:
                    w[2] = (rng.randint(-120, 120), rng.randint(-150, 150),
                            rng.choice([-8, -4, 0, 4, 8]))
        self._build()

    def _build(self):
        mix = self.mix = C.AudioMix(90)
        t = 0.35
        for line in ["Quick brain test.",
                     "Say the colour of the word, not the word itself.",
                     "This says blue... so you say red!",
                     "Out loud! Ready?"]:
            if line.startswith("This says"):
                self.demo_reveal = t + 1.2
            t += mix.say(line, t) + 0.22
        self.count_t = t + 0.1
        self.count_step = 0.55
        for i, w in enumerate(["Three", "Two", "One", "Go!"]):
            tt = self.count_t + i * self.count_step
            mix.add(C.snd_tone(660 if i < 3 else 1320, 0.25, 0.08), tt, 0.5)
            mix.say(w, tt + 0.02, speed=1.25)
        t = self.count_t + 4 * self.count_step
        self.word_events = []  # (t0, t1, level, idx)
        for li, lv in enumerate(self.levels):
            lv["start"] = t
            if li > 0:
                mix.add(C.snd_whoosh(), t - 0.45, 0.35)
            d = mix.say(lv["voice"], t + 0.05)
            w0 = t + max(1.7, d + 0.35)
            lv["w0"] = w0
            C.music(mix, t, w0 + lv["n"] * lv["dt"], lv["bpm"], gain=0.8)
            for i, (word, ink, _) in enumerate(lv["words"]):
                a = w0 + i * lv["dt"]
                self.word_events.append((a, a + lv["dt"], li, i))
                mix.add(C.snd_tick(high=li == 2), a, 0.5)
                if lv["say_answers"]:
                    mix.say(ink.capitalize(), a + lv["dt"] * 0.62,
                            speed=1.15)
            lv["end"] = w0 + lv["n"] * lv["dt"]
            t = lv["end"] + 0.25
        self.end_t = t
        mix.add(C.snd_ding(), self.end_t, 0.6)
        tt = self.end_t + 0.35
        for line in ["How many did you get right?",
                     "Be honest. Comment your score, and follow for more!"]:
            tt += mix.say(line, tt) + 0.2
        self.duration = tt + 0.9
        # sprites
        self.bg = C.background()
        self.bg.alpha_composite(C.panel_layer(PANEL_BOX))
        self.word_spr = {}
        sp = C.text_sprite("BLUE", font(124, "Black"), fill=COLORS["RED"])
        self.word_spr[("BLUE", "RED")] = C.add_glow(sp, COLORS["RED"], 18, 0.6)
        for lv in self.levels:
            for word, ink, _ in lv["words"]:
                key = (word, ink)
                if key not in self.word_spr:
                    sp = C.text_sprite(word, font(124, "Black"),
                                       fill=COLORS[ink])
                    self.word_spr[key] = C.add_glow(sp, COLORS[ink], 18, 0.6)

    def level_at(self, t):
        cur = 0
        for i, lv in enumerate(self.levels):
            if t >= lv["start"] - 0.5:
                cur = i
        return cur

    def frame(self, t):
        img = self.bg.copy()
        C.header(img, "Say the COLOR.", "Not the word. Out loud!",
                 "Read the ink colour as fast as you can.")
        li = self.level_at(t)
        lv = self.levels[li]
        cy = 590
        # word on screen
        for (a, b, wl, wi) in self.word_events:
            if a <= t < b:
                word, ink, (jx, jy, rot) = self.levels[wl]["words"][wi]
                p = (t - a) / (b - a)
                sp = self.word_spr[(word, ink)]
                if rot:
                    sp = sp.rotate(rot, resample=Image.BICUBIC, expand=True)
                s = 0.7 + 0.3 * ease_out_back(clamp((t - a) / 0.18))
                paste(img, sp, W / 2 + jx, cy + jy, scale=s)
                # counter
                draw_text(img, f"{wi + 1} / {self.levels[wl]['n']}", W / 2,
                          330, font(24, "Bold", display=False), fill=C.MUTED)
                # per-word timer bar
                bx0, bx1, by = 110, 610, 850
                d = ImageDraw.Draw(img)
                C.rrect(d, (bx0, by - 7, bx1, by + 7), 7,
                        fill=(44, 56, 96, 255))
                rem = 1 - p
                col = C.lerp_col(C.RED, C.GREEN, clamp(rem * 1.4))
                if rem > 0.02:
                    C.rrect(d, (bx0, by - 7, bx0 + (bx1 - bx0) * rem,
                                by + 7), 7, fill=col + (255,))
                # answer reveal
                if p > 0.6:
                    ra = clamp((p - 0.6) / 0.1)
                    lab = f"✓  {ink}"
                    f = font(30, "ExtraBold")
                    tw = f.getlength(lab)
                    pill = Image.new("RGBA", img.size, (0, 0, 0, 0))
                    pd = ImageDraw.Draw(pill)
                    C.rrect(pd, (W / 2 - tw / 2 - 26, 765, W / 2 + tw / 2 + 26,
                                 813), 24,
                            fill=COLORS[ink] + (int(235 * ra),))
                    img.alpha_composite(pill)
                    draw_text(img, lab, W / 2, 789, f, fill=(16, 18, 30),
                              alpha=ra)
                break
        # intro demo: BLUE written in red ink -> answer RED
        if t < self.count_t - 0.1:
            a = clamp((t - 1.4) / 0.3) * clamp((self.count_t - 0.1 - t) / 0.3)
            if a > 0:
                draw_text(img, "EXAMPLE", W / 2, 330,
                          font(22, "Bold", display=False), fill=C.MUTED,
                          alpha=a, tracking=4)
                paste(img, self.word_spr[("BLUE", "RED")], W / 2, cy,
                      alpha=a)
                ra = a * clamp((t - self.demo_reveal) / 0.3)
                if ra > 0:
                    pill = Image.new("RGBA", img.size, (0, 0, 0, 0))
                    pd = ImageDraw.Draw(pill)
                    f = font(30, "ExtraBold")
                    lab = "Say:  RED"
                    tw = f.getlength(lab)
                    C.rrect(pd, (W / 2 - tw / 2 - 26, 765, W / 2 + tw / 2 + 26,
                                 813), 24, fill=COLORS["RED"] + (int(235 * ra),))
                    img.alpha_composite(pill)
                    draw_text(img, lab, W / 2, 789, f, fill=(16, 18, 30),
                              alpha=ra)
        # big seconds-left ring for the level
        if lv.get("w0") and lv["w0"] <= t < lv["end"]:
            total = lv["end"] - lv["w0"]
            rem = lv["end"] - t
            frac = rem / total
            col = C.lerp_col(C.RED, C.CYAN, clamp(frac * 1.6))
            ring = C.ring_sprite(200, frac, col, width=16)
            pulse = 1 + (0.06 * math.sin(t * 18) if rem < 3 else 0)
            paste(img, ring, W / 2, 1040, scale=pulse)
            draw_text(img, str(int(math.ceil(rem))), W / 2, 1032,
                      font(78, "Black"), fill=col)
            draw_text(img, "SECONDS", W / 2, 1082,
                      font(17, "Bold", display=False), fill=C.MUTED,
                      tracking=3)
        elif t < self.end_t:
            draw_text(img, "GET READY", W / 2, 1040, font(40, "Black"),
                      fill=C.MUTED, alpha=0.6, tracking=4)
        # level pills
        if t < self.levels[0]["start"]:
            C.level_pills(img, 0, 0, 0)
        else:
            frac = clamp((t - lv["start"]) / (lv["end"] - lv["start"]))
            done = li + (1 if t >= self.end_t and li == 2 else 0)
            C.level_pills(img, done, li, frac if done <= li else 0)
        # level banner
        for i, l in enumerate(self.levels):
            a = window(t, l["start"] - 0.3, l["w0"] - 0.1, 0.25, 0.3)
            if a > 0:
                big = C.text_sprite(f"LEVEL {i + 1}", font(96, "Black"))
                paste(img, big, W / 2, 560, alpha=a * 0.22)
                draw_text(img, l["label"], W / 2, 600,
                          font(34, "ExtraBold"), alpha=a)
        C.countdown_overlay(img, t - self.count_t, W / 2, 575,
                            step=self.count_step)
        if t >= self.end_t:
            C.end_card(img, t - self.end_t, "What was your score?",
                       "Comment it below. Be honest!")
        caps = [l for l in self.mix.lines if len(l[2]) > 7]
        C.captions(img, t, caps, y=930 if t < self.end_t else 960)
        C.watermark(img, t)
        return img


if __name__ == "__main__":
    a = C.apply_cli()
    v = Stroop()
    if a.still is not None:
        v.frame(a.still).convert("RGB").save(a.out or "still.png")
    else:
        C.render(a.out or "output/03_say_the_color.mp4", v.duration,
                 v.frame, v.mix)
