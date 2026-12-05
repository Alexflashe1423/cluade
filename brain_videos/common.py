"""Shared drawing, audio and rendering helpers for the brain-game shorts.

Every video is 720x1280 @ 30 fps (vertical, Reels/TikTok/Shorts).
A video is described by:
  * frame(t)  -> PIL.Image (RGB, 720x1280)
  * an AudioMix filled with timed sound events
and rendered with `render(...)`, which pipes raw frames into ffmpeg.
"""
import math
import os
import subprocess
import wave
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 720, 1280
FPS = 30
SR = 44100

# ----------------------------------------------------------------- branding
# Change these (or pass --brand / --handle on the command line).
BRAND = os.environ.get("BRAND", "NOTACODER.AI")
HANDLE = os.environ.get("HANDLE", "@notacoder.ai")  # "" hides it

# ------------------------------------------------------------------ palette
BG_TOP = (14, 20, 44)
BG_BOT = (8, 12, 28)
PANEL = (20, 30, 62)
PANEL_EDGE = (44, 58, 104)
WHITE = (255, 255, 255)
MUTED = (150, 160, 190)
YELLOW = (255, 196, 46)
CYAN = (40, 222, 205)
PINK = (255, 79, 163)
PURPLE = (150, 110, 255)
RED = (255, 84, 84)
GREEN = (70, 225, 120)
ORANGE = (255, 150, 40)
SKIN = (247, 205, 165)
SKIN_LIGHT = (252, 225, 198)
SKIN_LINE = (196, 132, 88)
NAIL = (253, 236, 222)

FONT_DIR = "/usr/share/fonts/opentype/inter"


@lru_cache(None)
def font(size, weight="Bold", display=True):
    name = ("InterDisplay-" if display else "Inter-") + weight + ".otf"
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)


# ------------------------------------------------------------ tiny helpers
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def lerp(a, b, t):
    return a + (b - a) * t


def lerp_col(c1, c2, t):
    return tuple(int(round(lerp(a, b, t))) for a, b in zip(c1, c2))


def ease_out(t):
    t = clamp(t)
    return 1 - (1 - t) ** 3


def ease_out_back(t, s=1.7):
    t = clamp(t) - 1
    return t * t * ((s + 1) * t + s) + 1


def ease_in_out(t):
    t = clamp(t)
    return 3 * t * t - 2 * t * t * t


def window(t, t0, t1, fade_in=0.2, fade_out=0.2):
    """0..1 envelope that is 1 between t0 and t1 with linear fades."""
    if t < t0 or t > t1:
        return 0.0
    a = clamp((t - t0) / fade_in) if fade_in > 0 else 1.0
    b = clamp((t1 - t) / fade_out) if fade_out > 0 else 1.0
    return min(a, b)


def with_alpha(img, a):
    """Return RGBA copy of img with its alpha multiplied by a."""
    if a >= 0.999:
        return img
    out = img.copy()
    al = out.getchannel("A").point(lambda v: int(v * a))
    out.putalpha(al)
    return out


def paste(dst, sprite, cx, cy, alpha=1.0, scale=1.0):
    """Alpha-composite an RGBA sprite centred at (cx, cy)."""
    if alpha <= 0.003:
        return
    if abs(scale - 1.0) > 0.01:
        w = max(1, int(sprite.width * scale))
        h = max(1, int(sprite.height * scale))
        sprite = sprite.resize((w, h), Image.BILINEAR)
    sprite = with_alpha(sprite, alpha)
    x = int(round(cx - sprite.width / 2))
    y = int(round(cy - sprite.height / 2))
    dst.alpha_composite(sprite, (max(x, 0), max(y, 0)),
                        (max(-x, 0), max(-y, 0)))


def vertical_gradient(w, h, top, bot):
    t = np.linspace(0, 1, h)[:, None, None]
    a = np.array(top, float)[None, None, :]
    b = np.array(bot, float)[None, None, :]
    arr = (a + (b - a) * t) * np.ones((1, w, 1))
    return Image.fromarray(arr.astype(np.uint8), "RGB")


def horizontal_gradient(w, h, left, right):
    t = np.linspace(0, 1, w)[None, :, None]
    a = np.array(left, float)[None, None, :]
    b = np.array(right, float)[None, None, :]
    arr = (a + (b - a) * t) * np.ones((h, 1, 1))
    return Image.fromarray(arr.astype(np.uint8), "RGB")


def background():
    """Navy gradient with a soft vignette (cached per call site)."""
    bg = vertical_gradient(W, H, BG_TOP, BG_BOT).convert("RGBA")
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    d.ellipse((-200, 250, W + 200, 1150), fill=(40, 60, 130, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    bg.alpha_composite(glow)
    return bg


def text_size(txt, f):
    l, t, r, b = f.getbbox(txt)
    return r - l, b - t


def draw_text(img, txt, cx, cy, f, fill=WHITE, alpha=1.0, anchor="mm",
              tracking=0, stroke=0, stroke_fill=None):
    """Draw text centred on (cx, cy) onto an RGBA image, with alpha."""
    if alpha <= 0.003:
        return
    col = tuple(fill[:3]) + (int(255 * alpha),)
    if tracking:
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        widths = [f.getlength(ch) for ch in txt]
        total = sum(widths) + tracking * (len(txt) - 1)
        x = cx - total / 2
        for ch, w in zip(txt, widths):
            d.text((x, cy), ch, font=f, fill=col, anchor="lm")
            x += w + tracking
        img.alpha_composite(layer)
        return
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    sf = None
    if stroke:
        sf = tuple(stroke_fill[:3]) + (int(255 * alpha),)
    d.text((cx, cy), txt, font=f, fill=col, anchor=anchor,
           stroke_width=stroke, stroke_fill=sf)
    img.alpha_composite(layer)


def text_sprite(txt, f, fill=WHITE, stroke=0, stroke_fill=(0, 0, 0)):
    w, h = text_size(txt, f)
    pad = 10 + stroke
    img = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.text((img.width / 2, img.height / 2), txt, font=f, fill=fill,
           anchor="mm", stroke_width=stroke, stroke_fill=stroke_fill)
    return img


def rrect(draw, box, r, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)


def ss_shape(w, h, painter, ss=4):
    """Draw a supersampled RGBA shape: painter(draw, k) uses scale k."""
    big = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
    painter(ImageDraw.Draw(big), ss, big)
    return big.resize((w, h), Image.LANCZOS)


def add_glow(sprite, color, radius=14, strength=1.6, pad=None):
    """Return a bigger sprite with a coloured blurred halo underneath."""
    pad = pad if pad is not None else radius * 2
    W2, H2 = sprite.width + pad * 2, sprite.height + pad * 2
    base = Image.new("RGBA", (W2, H2), (0, 0, 0, 0))
    a = Image.new("L", (W2, H2), 0)
    a.paste(sprite.getchannel("A"), (pad, pad))
    a = a.filter(ImageFilter.GaussianBlur(radius))
    a = a.point(lambda v: min(255, int(v * strength)))
    halo = Image.new("RGBA", (W2, H2), tuple(color[:3]) + (255,))
    halo.putalpha(a)
    base.alpha_composite(halo)
    base.alpha_composite(sprite, (pad, pad))
    return base


def pill_sprite(w, h, color, glow=True, chevron=False):
    """Glossy glowing note pill (like the reference video)."""
    hi = lerp_col(color, WHITE, 0.45)
    lo = lerp_col(color, (0, 0, 0), 0.12)

    def paint(d, k, img):
        rrect(d, (0, 0, w * k - 1, h * k - 1), h * k // 2, fill=lo)
        rrect(d, (2 * k, 2 * k, w * k - 2 * k, h * k * 0.78), h * k // 2,
              fill=color)
        rrect(d, (h * k * 0.4, h * k * 0.16, w * k - h * k * 0.4,
                  h * k * 0.38), h * k // 6, fill=lerp_col(color, hi, 0.75))
        if chevron:
            cx, cy, s = w * k / 2, h * k / 2, h * k * 0.28
            d.polygon([(cx - s * 1.3, cy + s * 0.7), (cx, cy - s * 0.8),
                       (cx + s * 1.3, cy + s * 0.7)], fill=WHITE)

    sp = ss_shape(w, h, paint)
    return add_glow(sp, color, radius=12, strength=1.3) if glow else sp


def ring_sprite(size, frac, color, track=(255, 255, 255, 40), width=14):
    """Circular countdown ring, frac of 1.0 = full."""
    def paint(d, k, img):
        box = (width * k / 2, width * k / 2, size * k - width * k / 2,
               size * k - width * k / 2)
        d.arc(box, 0, 360, fill=track, width=width * k)
        if frac > 0.001:
            d.arc(box, -90, -90 + 360 * frac, fill=color, width=width * k)
            # round caps
            r = (size * k - width * k) / 2
            c = size * k / 2
            for ang in (-90, -90 + 360 * frac):
                a = math.radians(ang)
                x, y = c + r * math.cos(a), c + r * math.sin(a)
                d.ellipse((x - width * k / 2, y - width * k / 2,
                           x + width * k / 2, y + width * k / 2), fill=color)
    return ss_shape(size, size, paint, ss=3)


# -------------------------------------------------------------- hand art
HAND_W, HAND_H = 240, 290


def _capsule(d, p0, p1, wd, fill):
    d.line([p0, p1], fill=fill, width=int(wd))
    for (x, y) in (p0, p1):
        d.ellipse((x - wd / 2, y - wd / 2, x + wd / 2, y + wd / 2), fill=fill)


def _finger_pts(cx, base_y, top_y, ang):
    a = math.radians(ang)
    L = base_y - top_y
    return (cx, base_y), (cx + L * math.sin(a), base_y - L * math.cos(a))


def hand_sprite(pose, band, side="right"):
    """Cartoon hand. pose: 'open' | 'fist' | 'thumb'. Thumb of the right
    hand is on the viewer's left; the left hand is a mirror image."""
    OUT = 5  # outline thickness

    def paint(d, k, img):
        def P(x, y):
            return (x * k, y * k)

        band_d = lerp_col(band, (0, 0, 0), 0.25)
        band_h = lerp_col(band, WHITE, 0.4)

        def silhouette(col, grow):
            g = grow
            if pose == "open":
                fingers = [(92, 34, -9), (121, 20, -3), (150, 30, 4),
                           (178, 54, 11)]
                for cx, top, ang in fingers:
                    p0, p1 = _finger_pts(cx, 135, top, ang)
                    _capsule(d, P(*p0), P(*p1), (31 + 2 * g) * k, col)
                _capsule(d, P(86, 190), P(36, 138), (36 + 2 * g) * k, col)
                rrect(d, (P(68 - g, 100 - g) + P(196 + g, 222 + g)),
                      44 * k, fill=col)
            else:
                rrect(d, (P(70 - g, 104 - g) + P(194 + g, 222 + g)),
                      40 * k, fill=col)
                for cx in (88, 117, 146, 175):
                    d.ellipse(P(cx - 17 - g, 98 - g) + P(cx + 17 + g,
                                                         134 + g), fill=col)

        silhouette(SKIN_LINE, OUT)
        silhouette(SKIN, 0)
        # soft palm highlight
        d.ellipse(P(96, 128) + P(170, 196),
                  fill=lerp_col(SKIN, SKIN_LIGHT, 0.55))
        if pose == "open":
            for cx, top, ang in [(92, 34, -9), (121, 20, -3), (150, 30, 4),
                                 (178, 54, 11)]:
                p0, p1 = _finger_pts(cx, 135, top + 12, ang)
                d.ellipse((p1[0] * k - 9 * k, p1[1] * k - 10 * k,
                           p1[0] * k + 9 * k, p1[1] * k + 9 * k), fill=NAIL)
            d.ellipse(P(30, 122) + P(48, 142), fill=NAIL)
        else:
            for cx in (103, 132, 161):
                d.line(P(cx, 106) + P(cx, 150), fill=SKIN_LINE, width=4 * k)
            if pose == "thumb":
                d.line(P(100, 150) + P(178, 150), fill=SKIN_LINE, width=4 * k)
                _capsule(d, P(90, 140), P(64, 60), (48 + 2 * OUT) * k,
                         SKIN_LINE)
                _capsule(d, P(90, 140), P(64, 60), 48 * k, SKIN)
                d.ellipse(P(50, 44) + P(76, 70), fill=NAIL)
            else:
                _capsule(d, P(78, 172), P(146, 160), (32 + 2 * OUT) * k,
                         SKIN_LINE)
                _capsule(d, P(78, 172), P(146, 160), 32 * k, SKIN)
                d.ellipse(P(130, 151) + P(154, 170), fill=NAIL)
        # wrist band
        rrect(d, P(80, 214) + P(186, 270), 14 * k, fill=band_d)
        rrect(d, P(80, 214) + P(186, 258), 14 * k, fill=band)
        rrect(d, P(92, 220) + P(174, 230), 5 * k, fill=lerp_col(band, band_h, 0.7))

    sp = ss_shape(HAND_W, HAND_H, paint, ss=3)
    if side == "left":
        sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
    return sp


def radial_glow(size, color, strength=200):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((size * 0.2, size * 0.2, size * 0.8, size * 0.8),
              fill=tuple(color[:3]) + (strength,))
    return img.filter(ImageFilter.GaussianBlur(size * 0.12))


# --------------------------------------------------------- common chrome
def header(img, title, subtitle, instruction, alpha=1.0, sub_col=YELLOW):
    f_brand = font(17, "Bold", display=False)
    draw_text(img, BRAND, W / 2, 55, f_brand, fill=MUTED, alpha=alpha,
              tracking=5)
    bw = f_brand.getlength(BRAND) + 5 * len(BRAND)
    d = ImageDraw.Draw(img)
    for x, c in ((W / 2 - bw / 2 - 12, YELLOW), (W / 2 + bw / 2 + 12, CYAN)):
        d.ellipse((x - 4, 51, x + 4, 59), fill=c + (int(255 * alpha),))
    draw_text(img, title, W / 2, 117, font(68, "Bold"), alpha=alpha)
    draw_text(img, subtitle, W / 2, 190, font(33, "Bold"), fill=sub_col,
              alpha=alpha)
    if instruction:
        f = font(23, "Medium", display=False)
        tw = f.getlength(instruction)
        pill = Image.new("RGBA", img.size, (0, 0, 0, 0))
        pd = ImageDraw.Draw(pill)
        rrect(pd, (W / 2 - tw / 2 - 22, 227, W / 2 + tw / 2 + 22, 270), 21,
              fill=(30, 40, 78, int(220 * alpha)),
              outline=(60, 74, 120, int(255 * alpha)), width=2)
        img.alpha_composite(pill)
        draw_text(img, instruction, W / 2, 248, f, fill=(215, 222, 240),
                  alpha=alpha)


def panel_layer(box, r=26):
    x0, y0, x1, y1 = box
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rrect(d, box, r, fill=PANEL + (150,), outline=PANEL_EDGE + (160,),
          width=2)
    return layer


def level_pills(img, levels_done, current, frac, y=1224, names=None,
                count=3):
    """Bottom LEVEL 1/2/3 progress pills like the reference video."""
    names = names or [f"LEVEL {i + 1}" for i in range(count)]
    pw, ph, gap = 192, 42, 14
    total = pw * count + gap * (count - 1)
    x = W / 2 - total / 2
    f = font(19, "Bold", display=False)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(count):
        box = (x, y - ph / 2, x + pw, y + ph / 2)
        if i < levels_done:
            rrect(d, box, ph / 2, fill=(26, 46, 52, 255),
                  outline=(70, 110, 100, 255), width=2)
        elif i == current:
            rrect(d, box, ph / 2, fill=(18, 24, 48, 255),
                  outline=(230, 235, 245, 255), width=2)
        else:
            rrect(d, box, ph / 2, fill=(18, 24, 48, 255),
                  outline=(50, 60, 96, 255), width=2)
        x += pw + gap
    img.alpha_composite(layer)
    x = W / 2 - total / 2
    for i in range(count):
        if i == current and frac > 0:
            fw = max(ph, int(pw * clamp(frac)))
            grad = horizontal_gradient(pw, ph, YELLOW, CYAN).convert("RGBA")
            m = Image.new("L", (pw * 3, ph * 3), 0)
            ImageDraw.Draw(m).rounded_rectangle(
                (0, 0, fw * 3 - 1, ph * 3 - 1), ph * 3 // 2, fill=255)
            grad.putalpha(m.resize((pw, ph), Image.LANCZOS))
            img.alpha_composite(grad, (int(x), int(y - ph / 2)))
        label = names[i]
        if i < levels_done:
            label = "✓ " + label
            col = (150, 200, 180)
        elif i == current:
            col = (20, 24, 40) if frac > 0.55 else WHITE
        else:
            col = (95, 105, 140)
        draw_text(img, label, x + pw / 2, y + 1, f, fill=col)
        x += pw + gap


def watermark(img, t):
    """Handle watermark drawn ON TOP of everything (call it last). It hops
    between four spots every 4 s, like the reference video, so it can't be
    cropped out."""
    if not HANDLE:
        return
    spots = [(W - 150, 318), (150, 760), (W - 150, 760), (150, 318)]
    i = int(t // 4) % len(spots)
    x, y = spots[i]
    lt = t % 4
    a = 0.75 * min(clamp(lt / 0.3), clamp((4 - lt) / 0.3))
    f = font(22, "ExtraBold")
    draw_text(img, HANDLE, x, y, f, fill=WHITE, alpha=a, stroke=3,
              stroke_fill=(6, 8, 20))


def end_card(img, t_local, line1, line2, cta="Follow for the next one"):
    """Dim everything and pop the end card. t_local = seconds into card."""
    a = ease_out(t_local / 0.5)
    dark = Image.new("RGBA", (W, H), (4, 6, 14, int(200 * a)))
    img.alpha_composite(dark)
    s = ease_out_back(t_local / 0.6)
    draw_text(img, line1, W / 2, 520, font(62, "Bold"), alpha=a)
    draw_text(img, line2, W / 2, 600, font(36, "Bold"), fill=YELLOW,
              alpha=a)
    # CTA button
    f = font(30, "Bold")
    tw = f.getlength(cta)
    bw, bh = tw + 80, 76
    btn = ss_shape(int(bw), bh, lambda d, k, im: rrect(
        d, (0, 0, bw * k - 1, bh * k - 1), bh * k // 2,
        fill=lerp_col(YELLOW, CYAN, 0.5)))
    btn = Image.new("RGBA", btn.size)
    g = horizontal_gradient(int(bw), bh, YELLOW, CYAN).convert("RGBA")
    m = Image.new("L", (int(bw) * 3, bh * 3), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, int(bw) * 3 - 1, bh * 3 - 1),
                                        bh * 3 // 2, fill=255)
    g.putalpha(m.resize((int(bw), bh), Image.LANCZOS))
    draw_text(g, cta, bw / 2, bh / 2, f, fill=(16, 20, 36))
    pulse = 1 + 0.04 * math.sin(t_local * 6)
    paste(img, add_glow(g, CYAN, 18, 0.8), W / 2, 740,
          alpha=clamp((t_local - 0.25) / 0.3), scale=max(0.01, s * pulse))
    if HANDLE:
        draw_text(img, HANDLE, W / 2, 850, font(30, "Bold"),
                  fill=(220, 225, 240), alpha=clamp((t_local - 0.4) / 0.3))


def countdown_overlay(img, t_local, cx, cy, step=0.7, labels=("3", "2", "1",
                                                              "GO!")):
    """Big pop-in 3-2-1-GO numbers. Returns True while active."""
    i = int(t_local // step)
    if t_local < 0 or i >= len(labels):
        return False
    lt = (t_local - i * step) / step
    s = 0.6 + 0.5 * ease_out_back(lt * 2.2)
    a = 1.0 if lt < 0.7 else clamp((1 - lt) / 0.3)
    col = YELLOW if labels[i] != labels[-1] else CYAN
    sp = text_sprite(labels[i], font(170, "Black"), fill=col)
    paste(img, add_glow(sp, col, 22, 0.9), cx, cy, alpha=a, scale=s)
    return True


# ------------------------------------------------------------------ audio
class AudioMix:
    """Three buses: music (ducked under the voice), sfx and voice."""

    def __init__(self, duration):
        n = int(SR * (duration + 1.0))
        self.bus = {k: np.zeros(n, np.float32)
                    for k in ("music", "sfx", "voice")}
        self.lines = []

    def add(self, snd, t, gain=1.0, bus="sfx"):
        buf = self.bus[bus]
        i = int(t * SR)
        if i < 0 or i >= len(buf):
            return
        n = min(len(snd), len(buf) - i)
        buf[i:i + n] += snd[:n] * gain

    def say(self, text, t, gain=1.0, speed=1.08):
        """Narrator line starting at time t. Returns its duration."""
        v = voice_line(text, speed)
        self.add(v, t, gain, bus="voice")
        d = len(v) / SR
        if self.lines and t < self.lines[-1][1]:
            print(f"  WARNING voice overlap at {t:.2f}s: {text!r}")
        self.lines.append((t, t + d, text))
        return d

    def write(self, path, duration):
        n = int(SR * duration)
        music = self.bus["music"][:n]
        sfx = self.bus["sfx"][:n]
        voice = self.bus["voice"][:n]
        # side-chain duck: smooth voice envelope -> music gain 1 .. 0.35
        def smooth(x, k):  # fast moving average via cumulative sum
            c = np.cumsum(np.concatenate([np.zeros(k), x, np.zeros(k)]))
            return ((c[2 * k:] - c[:-2 * k]) / (2 * k))[:len(x)]
        e = smooth(np.abs(voice), int(SR * 0.06))
        e = np.clip(e / (e.max() + 1e-9) * 6, 0, 1)
        e = smooth(e, int(SR * 0.12))
        duck = 1 - 0.62 * np.clip(e, 0, 1)
        x = music * duck * 0.8 + sfx * 0.9 + voice * 1.6
        peak = np.max(np.abs(x)) or 1.0
        x = np.tanh(x / peak * 1.3) * 0.92
        f = int(SR * 0.4)
        x[-f:] *= np.linspace(1, 0, f)
        data = (x * 32767).astype(np.int16)
        with wave.open(path, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(data.tobytes())


# ------------------------------------------------------------ narrator TTS
# Offline neural TTS (Kokoro, Apache-2.0). Model files are downloaded once
# into TTS_DIR - see README.md.
TTS_DIR = os.environ.get("TTS_DIR", os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "tts_models"))
VOICE = os.environ.get("VOICE", "af_heart")
VOICE_CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                           ".voice_cache")
_kokoro = None


def voice_line(text, speed=1.08):
    import hashlib
    os.makedirs(VOICE_CACHE, exist_ok=True)
    key = hashlib.md5(f"{VOICE}|{speed}|{text}".encode()).hexdigest()
    path = os.path.join(VOICE_CACHE, key + ".npy")
    if os.path.exists(path):
        return np.load(path)
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        _kokoro = Kokoro(os.path.join(TTS_DIR, "kokoro.onnx"),
                         os.path.join(TTS_DIR, "voices.bin"))
    s, sr = _kokoro.create(text, voice=VOICE, speed=speed, lang="en-us")
    s = np.asarray(s, np.float32)
    # trim silence, resample 24k -> 44.1k
    nz = np.where(np.abs(s) > 0.01)[0]
    if len(nz):
        s = s[max(0, nz[0] - 200):nz[-1] + 1200]
    xs = np.arange(int(len(s) * SR / sr)) * sr / SR
    s = np.interp(xs, np.arange(len(s)), s).astype(np.float32)
    s /= (np.max(np.abs(s)) + 1e-9)
    s *= 0.8
    np.save(path, s)
    return s


def _t(d):
    return np.arange(int(SR * d)) / SR


def env(d, attack=0.003, decay=0.15):
    t = _t(d)
    return np.minimum(1, t / attack) * np.exp(-t / decay)


@lru_cache(None)
def snd_kick():
    t = _t(0.45)
    f = 45 + 110 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t * 7)).astype(np.float32)


@lru_cache(None)
def snd_hat(open_=False):
    rng = np.random.default_rng(1)
    d = 0.25 if open_ else 0.06
    n = rng.standard_normal(int(SR * d))
    n = np.diff(n, prepend=0)  # crude high-pass
    return (n * env(d, 0.001, d / 3) * 0.25).astype(np.float32)


@lru_cache(None)
def snd_clap():
    rng = np.random.default_rng(2)
    d = 0.2
    n = rng.standard_normal(int(SR * d))
    n = np.diff(n, prepend=0)
    e = env(d, 0.001, 0.05)
    return (n * e * 0.35).astype(np.float32)


@lru_cache(None)
def snd_tone(freq, d=0.25, decay=0.1, harm=0.3, attack=0.004):
    t = _t(d)
    s = np.sin(2 * np.pi * freq * t) + harm * np.sin(4 * np.pi * freq * t)
    return (s * env(d, attack, decay) * 0.5).astype(np.float32)


@lru_cache(None)
def snd_pop(freq):
    """Bubbly 'hit' sound for notes."""
    t = _t(0.18)
    f = freq * (1 + 0.6 * np.exp(-t * 60))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * env(0.18, 0.001, 0.05) * 0.8).astype(np.float32)


@lru_cache(None)
def snd_tick(high=False):
    f = 2600 if high else 1800
    t = _t(0.05)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 120) * 0.6).astype(
        np.float32)


@lru_cache(None)
def snd_ding():
    a = snd_tone(880, 0.9, 0.35, 0.2).copy()
    b = snd_tone(1320, 0.8, 0.3, 0.2)
    o = int(SR * 0.08)
    a[o:o + len(b)] += b[:len(a) - o]
    return a


@lru_cache(None)
def snd_buzz():
    t = _t(0.45)
    s = np.sign(np.sin(2 * np.pi * 110 * t)) * 0.3 + np.sin(
        2 * np.pi * 116 * t) * 0.3
    return (s * env(0.45, 0.005, 0.2)).astype(np.float32)


@lru_cache(None)
def snd_whoosh(d=0.9):
    rng = np.random.default_rng(3)
    n = rng.standard_normal(int(SR * d))
    # moving low-pass via cumulative averaging with varying window
    out = np.zeros_like(n)
    acc = 0.0
    for i in range(len(n)):
        k = 0.02 + 0.25 * math.sin(math.pi * i / len(n)) ** 2
        acc += (n[i] - acc) * k
        out[i] = acc
    e = np.sin(np.linspace(0, np.pi, len(n))) ** 2
    return (out * e * 1.4).astype(np.float32)


@lru_cache(None)
def snd_bass(freq, d):
    t = _t(d)
    s = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t)
    e = np.minimum(1, t / 0.01) * np.exp(-t / (d * 0.7))
    return (s * e * 0.55).astype(np.float32)


@lru_cache(None)
def snd_pad(freqs, d):
    t = _t(d)
    s = sum(np.sin(2 * np.pi * f * t) + 0.15 * np.sin(6 * np.pi * f * t)
            for f in freqs) / len(freqs)
    e = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.3)
    return (s * e * 0.25).astype(np.float32)


PROGRESSION = [(110.0, (220.0, 261.6, 329.6)),   # Am
               (87.31, (174.6, 220.0, 261.6)),   # F
               (130.8, (196.0, 261.6, 329.6)),   # C
               (98.0, (196.0, 246.9, 293.7))]    # G


def music(mix, t0, t1, bpm, gain=1.0, hats=True, kick=True, pad=True):
    """Simple 4-on-the-floor groove with bass + pad between t0 and t1."""
    beat = 60.0 / bpm
    n = int((t1 - t0) / beat)
    for i in range(n):
        t = t0 + i * beat
        bar = (i // 4) % len(PROGRESSION)
        M = "music"
        if kick:
            mix.add(snd_kick(), t, 0.55 * gain, M)
        if hats:
            mix.add(snd_hat(), t + beat / 2, 0.5 * gain, M)
        if i % 4 == 2:
            mix.add(snd_clap(), t, 0.35 * gain, M)
        bass, chord = PROGRESSION[bar]
        mix.add(snd_bass(bass, round(beat * 0.9, 3)), t, 0.45 * gain, M)
        if pad and i % 4 == 0:
            mix.add(snd_pad(chord, round(beat * 4, 3)), t, 0.5 * gain, M)


# --------------------------------------------------------------- renderer
def render(out_path, duration, frame_fn, mix, crf=19):
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    wav = out_path + ".wav"
    mix.write(wav, duration)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt",
           "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
           "-movflags", "+faststart", "-shortest", out_path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(duration * FPS)
    for i in range(n):
        img = frame_fn(i / FPS)
        p.stdin.write(img.convert("RGB").tobytes())
        if i % 150 == 0:
            print(f"  {os.path.basename(out_path)}: frame {i}/{n}",
                  flush=True)
    p.stdin.close()
    p.wait()
    os.remove(wav)
    print("wrote", out_path)


def apply_cli():
    import argparse
    global BRAND, HANDLE
    ap = argparse.ArgumentParser()
    ap.add_argument("--brand", default=None)
    ap.add_argument("--handle", default=None)
    ap.add_argument("--out", default=None)
    ap.add_argument("--still", type=float, default=None,
                    help="render a single PNG at this time instead")
    a = ap.parse_args()
    import common
    if a.brand is not None:
        common.BRAND = a.brand
    if a.handle is not None:
        common.HANDLE = a.handle
    return a


# ---------------------------------------------------------------- captions
def _wrap(txt, f, maxw):
    words, lines, cur = txt.split(), [], ""
    for w_ in words:
        test = (cur + " " + w_).strip()
        if f.getlength(test) <= maxw or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def captions(img, t, lines, y=330, size=34, maxw=600):
    """Burned-in subtitle of the narrator line playing at time t, with the
    word being spoken highlighted (karaoke style)."""
    for (t0, t1, text) in lines:
        if t0 - 0.05 <= t <= t1 + 0.15:
            a = window(t, t0 - 0.05, t1 + 0.15, 0.1, 0.15)
            f = font(size, "ExtraBold")
            rows = _wrap(text, f, maxw)
            words = text.split()
            # which word is being spoken (proportional to characters)
            p = clamp((t - t0) / max(0.01, t1 - t0))
            total = sum(len(w_) + 1 for w_ in words)
            acc, cur = 0, len(words) - 1
            for i, w_ in enumerate(words):
                acc += len(w_) + 1
                if acc / total >= p:
                    cur = i
                    break
            layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            lh = size * 1.22
            wi = 0
            for r, row in enumerate(rows):
                ry = y + r * lh
                x = W / 2 - f.getlength(row) / 2
                for w_ in row.split():
                    col = YELLOW if wi == cur else WHITE
                    d.text((x, ry), w_, font=f, anchor="lm",
                           fill=col + (int(255 * a),), stroke_width=5,
                           stroke_fill=(6, 8, 20, int(235 * a)))
                    x += f.getlength(w_ + " ")
                    wi += 1
            img.alpha_composite(layer)
            return
