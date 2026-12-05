"""Generic two-lane 'make a gesture on the beat' rhythm video engine."""
import math

from PIL import Image, ImageDraw

import common as C
from common import (W, H, clamp, ease_out, ease_out_back, window, paste,
                    draw_text, font)

PANEL_BOX = (47, 287, 673, 892)
HIT_Y = 866
LANE_X = (210, 510)
HAND_X = (232, 488)
HAND_Y = 1015
NOTE_TOP = PANEL_BOX[1] + 6


class Level:
    def __init__(self, name, label, bpm, travel, pattern, div=1,
                 voice=None, mid_voice=None):
        self.name, self.label, self.bpm = name, label, bpm
        self.travel, self.div = travel, div
        self.tokens = pattern.split()
        self.slot = 60.0 / bpm / div
        self.voice, self.mid_voice = voice, mid_voice
        self.start = 0.0

    @property
    def duration(self):
        return len(self.tokens) * self.slot


class RhythmVideo:
    """kinds: dict char -> dict(color, pose, chevron, sound)
    lane_colors: wristband / label colours per lane."""

    def __init__(self, title, subtitle, instruction, levels, kinds,
                 lane_colors, intro_lines, outro_lines, legend=None,
                 end_title="How far did you get?",
                 end_sub="Comment your level below"):
        self.title, self.subtitle, self.instruction = (title, subtitle,
                                                       instruction)
        self.levels, self.kinds = levels, kinds
        self.lane_colors = lane_colors
        self.intro_lines, self.outro_lines = intro_lines, outro_lines
        self.legend = legend
        self.end_title, self.end_sub = end_title, end_sub
        self._build()

    # ----------------------------------------------------------- timeline
    def _build(self):
        mix_len = 80
        self.mix = C.AudioMix(mix_len)
        t = 0.35
        for line in self.intro_lines:
            t += self.mix.say(line, t) + 0.25
        # countdown on the first level's beat
        lv0 = self.levels[0]
        beat0 = 60.0 / lv0.bpm
        self.count_t = t + 0.1
        self.count_step = beat0 * 1.0
        for i, w in enumerate(["Three", "Two", "One", "Go!"]):
            tt = self.count_t + i * self.count_step
            self.mix.add(C.snd_tone(660 if i < 3 else 1320, 0.25, 0.08),
                         tt, 0.5)
            self.mix.say(w, tt + 0.02, speed=1.25)
        t = self.count_t + 4 * self.count_step
        self.notes = []  # (t_hit, lane, kind, level_index)
        for li, lv in enumerate(self.levels):
            lv.start = t
            for si, tok in enumerate(lv.tokens):
                for lane, ch in enumerate(tok[:2]):
                    if ch in self.kinds:
                        self.notes.append((t + si * lv.slot, lane, ch, li))
            # music for this level (aligned to its beat grid)
            C.music(self.mix, t, t + lv.duration, lv.bpm, gain=0.9)
            if lv.voice:
                self.mix.say(lv.voice, t + 0.05)
            if lv.mid_voice:
                self.mix.say(lv.mid_voice, t + lv.duration * 0.55)
            if li > 0:
                self.mix.add(C.snd_whoosh(), t - 0.45, 0.35)
            t += lv.duration
        self.end_t = t + 0.3
        self.mix.add(C.snd_ding(), self.end_t, 0.6)
        tt = self.end_t + 0.35
        for line in self.outro_lines:
            tt += self.mix.say(line, tt) + 0.2
        self.duration = tt + 0.9
        for (th, lane, ch, li) in self.notes:
            k = self.kinds[ch]
            self.mix.add(C.snd_pop(k["sound"][lane]), th, 0.55)
        self._sprites()

    # ------------------------------------------------------------ sprites
    def _sprites(self):
        self.bg = C.background()
        self.bg.alpha_composite(C.panel_layer(PANEL_BOX))
        d = ImageDraw.Draw(self.bg)
        d.line((360, PANEL_BOX[1] + 12, 360, PANEL_BOX[3] - 12),
               fill=(60, 76, 128, 200), width=2)
        self.note_spr = {ch: C.pill_sprite(220, 40, k["color"],
                                           chevron=k.get("chevron", False))
                         for ch, k in self.kinds.items()}
        self.hands = {}
        for lane in (0, 1):
            side = "left" if lane == 0 else "right"
            for pose in ("open", "fist", "thumb"):
                self.hands[(lane, pose)] = C.hand_sprite(
                    pose, self.lane_colors[lane], side)
        self.glows = {ch: C.radial_glow(300, k["color"], 170)
                      for ch, k in self.kinds.items()}
        self.line_glow = {ch: C.add_glow(
            C.ss_shape(270, 6, lambda dr, kk, im: C.rrect(
                dr, (0, 0, 270 * kk - 1, 6 * kk - 1), 3 * kk,
                fill=k["color"])), k["color"], 10, 2.0)
            for ch, k in self.kinds.items()}

    # -------------------------------------------------------------- frame
    def level_at(self, t):
        cur = 0
        for i, lv in enumerate(self.levels):
            if t >= lv.start - 0.5:
                cur = i
        return cur

    def frame(self, t):
        img = self.bg.copy()
        C.header(img, self.title, self.subtitle, self.instruction)
        li = self.level_at(t)
        lv = self.levels[li]
        # dim lane hit lines
        d = ImageDraw.Draw(img)
        for lane in (0, 1):
            col = self.lane_colors[lane]
            d.line((LANE_X[lane] - 133, HIT_Y, LANE_X[lane] + 133, HIT_Y),
                   fill=C.lerp_col(C.PANEL, col, 0.6), width=4)
        # notes
        active = [None, None]  # kind being "hit" per lane
        for (th, lane, ch, nl) in self.notes:
            trav = self.levels[nl].travel
            p = (t - (th - trav)) / trav
            if p < 0 or p > 1.0:
                if 0 < t - th < 0.22:
                    active[lane] = (ch, t - th)
                continue
            y = NOTE_TOP + (HIT_Y - NOTE_TOP) * p
            a = clamp((y - NOTE_TOP) / 50)
            paste(img, self.note_spr[ch], LANE_X[lane], y, alpha=a)
            if p > 0.97:
                active[lane] = (ch, 0)
        # combo connectors
        by_time = {}
        for (th, lane, ch, nl) in self.notes:
            by_time.setdefault(round(th, 3), []).append((lane, nl))
        ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        for th, lst in by_time.items():
            if len(lst) == 2:
                trav = self.levels[lst[0][1]].travel
                p = (t - (th - trav)) / trav
                if 0 <= p <= 1:
                    y = NOTE_TOP + (HIT_Y - NOTE_TOP) * p
                    a = int(220 * clamp((y - NOTE_TOP) / 50))
                    d.line((320, y, 400, y), fill=(230, 235, 250, a), width=3)
                    d.ellipse((353, y - 7, 367, y + 7),
                              fill=(20, 30, 62, a),
                              outline=(230, 235, 250, a), width=3)
        img.alpha_composite(ov)
        # hit flashes on lines + hands
        for lane in (0, 1):
            pose = "open"
            if active[lane]:
                ch, dt = active[lane]
                fl = 1 - dt / 0.22
                paste(img, self.line_glow[ch], LANE_X[lane], HIT_Y,
                      alpha=fl)
                paste(img, self.glows[ch], HAND_X[lane], HAND_Y + 10,
                      alpha=fl)
                pose = self.kinds[ch]["pose"]
            s = 1.0 if pose == "open" else 0.94
            paste(img, self.hands[(lane, pose)], HAND_X[lane],
                  HAND_Y, scale=s)
        # labels
        f = font(27, "ExtraBold")
        draw_text(img, "LEFT HAND", 210, 1187, f, fill=self.lane_colors[0],
                  tracking=2)
        draw_text(img, "RIGHT HAND", 510, 1187, f,
                  fill=self.lane_colors[1], tracking=2)
        # level pills
        if t < self.levels[0].start:
            C.level_pills(img, 0, 0, 0)
        else:
            frac = clamp((t - lv.start) / lv.duration)
            done = li + (1 if t >= self.end_t - 0.3 and li == len(
                self.levels) - 1 else 0)
            C.level_pills(img, done, li, frac if done <= li else 0)
        # level banner
        for i, l in enumerate(self.levels):
            a = window(t, l.start - 0.3, l.start + 1.6, 0.25, 0.4)
            if a > 0:
                s = 0.85 + 0.15 * ease_out(clamp((t - l.start + 0.3) / 0.4))
                big = C.text_sprite(f"LEVEL {i + 1}", font(96, "Black"),
                                    fill=(255, 255, 255))
                paste(img, big, W / 2, 560, alpha=a * 0.22, scale=s)
                draw_text(img, l.label, W / 2, 600, font(34, "ExtraBold"),
                          alpha=a)
        # countdown
        C.countdown_overlay(img, t - self.count_t, W / 2, 575,
                            step=self.count_step)
        if t >= self.end_t:
            C.end_card(img, t - self.end_t, self.end_title, self.end_sub)
        C.captions(img, t, [l for l in self.mix.lines
                            if len(l[2]) > 5],
                   y=345 if t < self.end_t else 960)
        C.watermark(img, t)
        return img

    def render(self, out):
        C.render(out, self.duration, self.frame, self.mix)
