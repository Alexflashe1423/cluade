"""Video D — GOLDEN HOUR (cinematic skate short, no text). Flat-shaded 2D, drawn at 540x960."""
import sys, math, functools
from retro import *
from PIL import ImageFilter

LW, LH = 540, 960
SKY_TOP = (255, 176, 120); SKY_MID = (255, 140, 96); SKY_LOW = (250, 205, 150)
SUN = (255, 236, 190)
BLD_LIT = (232, 150, 108); BLD_SH = (96, 70, 112); BLD_FAR = (200, 130, 130)
WIN_ON = (255, 214, 140); WIN_OFF = (70, 52, 90)
ROAD = (70, 60, 86); ROAD_L = (110, 92, 112); LINE = (240, 200, 120)
HOOD = (36, 40, 72); HOOD_RIM = (255, 150, 90); PANTS = (48, 50, 64); SHOE = (240, 236, 230)
SKIN = (150, 96, 70); DECK = (235, 120, 50); WHEEL = (245, 230, 200); PHONES = (255, 140, 60)
INK = (20, 16, 30); WHITE = (250, 248, 240)


# ---------------------------------------------------------------- backgrounds
@functools.lru_cache(maxsize=8)
def sky(horizon, warm=1.0):
    y = np.arange(LH)[:, None]
    top, mid, low = np.array(SKY_TOP), np.array(SKY_MID), np.array(SKY_LOW)
    k = np.clip(y / max(1, horizon), 0, 1)
    col = np.where(k < 0.6, top + (mid - top) * (k / 0.6), mid + (low - mid) * ((k - 0.6) / 0.4))
    arr = np.broadcast_to(col[:, None, :], (LH, LW, 3)).astype(np.uint8)
    return Image.fromarray(arr.copy(), "RGB")


def buildings(seed, n, wmin, wmax, hmin, hmax):
    r = random.Random(seed); out = []; x = -40
    while x < LW * 3:
        w = r.randrange(wmin, wmax); h = r.randrange(hmin, hmax)
        out.append((x, w, h, r.random() < 0.3, r.randrange(1000))); x += w + r.randrange(0, 12)
    return out


FAR = buildings(1, 0, 40, 90, 160, 420)
MID = buildings(2, 0, 60, 120, 220, 560)
NEAR = buildings(3, 0, 90, 170, 300, 700)


def skyline(d, layer, base, scroll, lit, sh, win=True, haze=0.0, wscale=1.0):
    for x0, w, h, tower, s in layer:
        x = (x0 - scroll) % (LW * 3) - 100
        if x > LW + 10 or x + w < -10: continue
        top = base - h
        d.rectangle((x, top, x + w, base), fill=sh)
        lw = int(w * 0.62); d.rectangle((x, top, x + lw, base), fill=lit)  # sun-facing side
        if tower: d.rectangle((x + w * 0.4, top - 30, x + w * 0.5, top), fill=sh)
        if win:
            r = random.Random(s)
            for wy in range(int(top + 10), int(base - 8), int(16 * wscale)):
                for wx in range(int(x + 6), int(x + w - 6), int(12 * wscale)):
                    on = r.random() < 0.25
                    d.rectangle((wx, wy, wx + 4 * wscale, wy + 7 * wscale), fill=WIN_ON if on else mixc(sh if wx > x + lw else lit, INK, 0.25))


def sun(d, x, y, r=60):
    for k in range(5, 0, -1):
        d.ellipse((x - r - k * 14, y - r - k * 14, x + r + k * 14, y + r + k * 14), fill=mixc(SKY_MID, SUN, 0.12 * (6 - k)))
    d.ellipse((x - r, y - r, x + r, y + r), fill=SUN)


def haze(img, y0, y1, col=SKY_LOW, a=0.35):
    ov = Image.new("RGB", (LW, y1 - y0), col)
    reg = img.crop((0, y0, LW, y1)); img.paste(Image.blend(reg, ov, a), (0, y0))


# ---------------------------------------------------------------- skater rig (side view, facing +1 right / -1 left)
def limb(d, a, b, w, col):
    d.line((a, b), fill=col, width=int(w)); r = w / 2
    for p in (a, b): d.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=col)


def ik(h, f, l1, l2, bend):
    dx, dy = f[0] - h[0], f[1] - h[1]; dist = min(l1 + l2 - 0.01, math.hypot(dx, dy))
    a = math.atan2(dy, dx); c = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)
    a1 = a - bend * math.acos(clamp(c, -1, 1))
    return (h[0] + l1 * math.cos(a1), h[1] + l1 * math.sin(a1))


def skater(d, x, y, s=1.0, f=1, crouch=0.2, lean=0.15, arms=(0.6, 0.3), push=0.0, board_tilt=0.0, board=True, air=0.0):
    """(x, y) = board centre at wheel-ground level."""
    L = lambda v: v * s
    by = y - L(10) - air
    tilt = board_tilt
    def bp(u):  # point on deck, u in -1..1
        return (x + f * u * L(34) * math.cos(tilt), by - u * L(34) * math.sin(tilt) * f * 0 - u * L(34) * math.sin(tilt))
    if board:
        p0, p1 = bp(-1.1), bp(1.1)
        limb(d, p0, p1, L(6), DECK)
        for u in (-0.7, 0.7):
            q = bp(u); d.ellipse((q[0] - L(4), q[1] + L(2), q[0] + L(4), q[1] + L(10)), fill=WHEEL)
    ff = bp(0.45); bf = bp(-0.45)
    if push > 0: bf = (x - f * L(30), y - L(2) - (1 - push) * L(14))
    hip = (x - f * L(4) * crouch, by - L(64) * (1 - 0.32 * crouch))
    for foot, col in ((bf, mixc(PANTS, INK, 0.3)), (ff, PANTS)):
        knee = ik(hip, (foot[0], foot[1] - L(5)), L(32), L(32), -f)
        limb(d, hip, knee, L(15), col); limb(d, knee, (foot[0], foot[1] - L(5)), L(13), col)
        d.ellipse((foot[0] - L(9), foot[1] - L(9), foot[0] + L(9), foot[1] - L(1)), fill=SHOE)
    ang = lean + 0.25 * crouch
    sh = (hip[0] + f * L(40) * math.sin(ang), hip[1] - L(40) * math.cos(ang))
    # back arm
    a1, a2 = arms
    el = (sh[0] - f * L(20) * math.sin(a1), sh[1] + L(20) * math.cos(a1))
    hd = (el[0] - f * L(18) * math.sin(a2 + 0.5), el[1] + L(18) * math.cos(a2 + 0.5))
    limb(d, sh, el, L(12), mixc(HOOD, INK, 0.35)); limb(d, el, hd, L(10), mixc(HOOD, INK, 0.35))
    # torso (hoodie) + backpack
    limb(d, hip, sh, L(30), HOOD)
    bpk = (hip[0] - f * L(10) + (sh[0] - hip[0]) * 0.55, hip[1] + (sh[1] - hip[1]) * 0.55)
    d.rounded_rectangle((bpk[0] - L(12), bpk[1] - L(16), bpk[0] + L(10), bpk[1] + L(14)), int(L(5)), fill=(60, 50, 70))
    d.line((hip[0] + f * L(6), hip[1] - L(6), sh[0] + f * L(10), sh[1] + L(4)), fill=HOOD_RIM, width=max(1, int(L(3))))
    # head in hood
    hc = (sh[0] + f * L(8) * math.sin(ang), sh[1] - L(14))
    r = L(15)
    d.ellipse((hc[0] - r, hc[1] - r, hc[0] + r, hc[1] + r), fill=HOOD)
    d.ellipse((hc[0] + f * L(2) - L(9), hc[1] - L(7), hc[0] + f * L(2) + L(11), hc[1] + L(10)), fill=SKIN) if f > 0 else \
        d.ellipse((hc[0] - L(11), hc[1] - L(7), hc[0] + L(7), hc[1] + L(10)), fill=SKIN)
    d.arc((hc[0] - r, hc[1] - r, hc[0] + r, hc[1] + r), 200 if f > 0 else -20, 340 if f > 0 else 120, fill=HOOD_RIM, width=max(1, int(L(3))))
    d.ellipse((hc[0] - f * L(4) - L(5), hc[1] - L(4), hc[0] - f * L(4) + L(5), hc[1] + L(7)), fill=PHONES)  # headphone cup
    # front arm
    el2 = (sh[0] + f * L(20) * math.sin(a1 + 0.3), sh[1] + L(20) * math.cos(a1 + 0.3))
    hd2 = (el2[0] + f * L(18) * math.sin(a2), el2[1] + L(18) * math.cos(a2))
    limb(d, sh, el2, L(12), HOOD); limb(d, el2, hd2, L(10), HOOD)
    d.ellipse((hd2[0] - L(5), hd2[1] - L(5), hd2[0] + L(5), hd2[1] + L(5)), fill=SKIN)
    return hc


def skater_front(d, x, y, s=1.0, sway=0.0, crouch=0.2):
    L = lambda v: v * s
    d.ellipse((x - L(40), y - L(4), x + L(40), y + L(8)), fill=mixc(ROAD, INK, 0.4))  # shadow
    d.rounded_rectangle((x - L(26), y - L(12), x + L(26), y - L(4)), int(L(3)), fill=DECK)
    for dx in (-L(20), L(20)): d.rectangle((x + dx - L(4), y - L(6), x + dx + L(4), y + L(2)), fill=WHEEL)
    hipy = y - L(66) * (1 - 0.25 * crouch); hx = x + sway * L(8)
    for sgn in (-1, 1):
        ft = (x + sgn * L(16), y - L(14)); kn = (hx + sgn * L(20), (hipy + ft[1]) / 2)
        limb(d, (hx + sgn * L(8), hipy), kn, L(15), PANTS); limb(d, kn, ft, L(13), PANTS)
        d.ellipse((ft[0] - L(9), ft[1] - L(6), ft[0] + L(9), ft[1] + L(4)), fill=SHOE)
    sh = (hx + sway * L(4), hipy - L(40))
    limb(d, (hx, hipy), sh, L(34), HOOD)
    for sgn in (-1, 1):
        el = (sh[0] + sgn * L(26), sh[1] + L(14) - sway * sgn * L(6)); hd = (el[0] + sgn * L(14), el[1] + L(14))
        limb(d, (sh[0] + sgn * L(12), sh[1]), el, L(11), HOOD); limb(d, el, hd, L(9), HOOD)
    hc = (sh[0], sh[1] - L(18)); r = L(16)
    d.ellipse((hc[0] - r, hc[1] - r, hc[0] + r, hc[1] + r), fill=HOOD)
    d.ellipse((hc[0] - L(10), hc[1] - L(8), hc[0] + L(10), hc[1] + L(12)), fill=SKIN)
    d.rectangle((hc[0] - L(6), hc[1] - L(1), hc[0] - L(2), hc[1] + L(2)), fill=INK); d.rectangle((hc[0] + L(2), hc[1] - L(1), hc[0] + L(6), hc[1] + L(2)), fill=INK)
    for sgn in (-1, 1): d.ellipse((hc[0] + sgn * L(15) - L(5), hc[1] - L(4), hc[0] + sgn * L(15) + L(5), hc[1] + L(8)), fill=PHONES)
    d.arc((hc[0] - r, hc[1] - r, hc[0] + r, hc[1] + r), 190, 350, fill=HOOD_RIM, width=max(1, int(L(3))))


# ---------------------------------------------------------------- shots
def shot_close(t):
    img = sky(700).copy(); d = ImageDraw.Draw(img)
    sun(d, 120, 560, 70)
    skyline(d, FAR, 760, 40 + t * 4, BLD_FAR, mixc(BLD_SH, SKY_MID, 0.4), win=False)
    haze(img, 300, 760, a=0.3)
    skyline(d, MID, 960, 200 + t * 8, BLD_LIT, BLD_SH)
    img = img.filter(ImageFilter.GaussianBlur(3)); d = ImageDraw.Draw(img)  # depth of field
    z = 1 + 0.06 * t
    cx, cy = 300, 520
    S = lambda v: v * 3.2 * z
    # shoulders / hoodie
    d.rounded_rectangle((cx - S(70), cy + S(40), cx + S(80), cy + S(200)), int(S(40)), fill=HOOD)
    d.line((cx - S(60), cy + S(60), cx + S(30), cy + S(42)), fill=HOOD_RIM, width=int(S(3)))
    # head (looking left at the sun), hood up
    d.ellipse((cx - S(44), cy - S(54), cx + S(46), cy + S(52)), fill=HOOD)
    blink_ = 1.6 < t % 3.2 < 1.75
    d.ellipse((cx - S(40), cy - S(30), cx + S(18), cy + S(44)), fill=SKIN)
    d.polygon([(cx - S(40), cy - S(4)), (cx - S(52), cy + S(12)), (cx - S(38), cy + S(16))], fill=SKIN)  # nose
    if blink_: d.line((cx - S(30), cy - S(6), cx - S(16), cy - S(6)), fill=INK, width=int(S(2)))
    else:
        d.ellipse((cx - S(30), cy - S(12), cx - S(16), cy + S(0)), fill=(250, 245, 240))
        d.ellipse((cx - S(30), cy - S(10), cx - S(23), cy - S(2)), fill=INK)
    d.line((cx - S(32), cy - S(18), cx - S(14), cy - S(20)), fill=INK, width=int(S(3)))
    d.line((cx - S(34), cy + S(28), cx - S(24), cy + S(30)), fill=(110, 60, 50), width=int(S(2)))
    d.arc((cx - S(40), cy - S(30), cx + S(18), cy + S(44)), 150, 250, fill=(255, 200, 150), width=int(S(3)))  # rim light
    d.arc((cx - S(44), cy - S(54), cx + S(46), cy + S(52)), 150, 260, fill=HOOD_RIM, width=int(S(4)))
    d.ellipse((cx + S(4), cy - S(8), cx + S(28), cy + S(30)), fill=PHONES)  # headphones
    d.arc((cx - S(24), cy - S(56), cx + S(30), cy + S(10)), 200, 330, fill=PHONES, width=int(S(5)))
    # orange code patch on hoodie
    d.rounded_rectangle((cx + S(30), cy + S(110), cx + S(66), cy + S(134)), int(S(5)), fill=(255, 140, 60))
    d.text((cx + S(36), cy + S(112)), "</>", fill=INK, font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", int(S(16))))
    return img


def shot_rooftop(t):
    pan = t * 18
    img = sky(640).copy(); d = ImageDraw.Draw(img)
    sun(d, 380 - pan * 0.3, 560, 56)
    skyline(d, FAR, 690, 300 + pan * 0.4, BLD_FAR, mixc(BLD_SH, SKY_MID, 0.45), win=False)
    haze(img, 300, 690, a=0.35)
    skyline(d, MID, 760, 500 + pan * 0.7, mixc(BLD_LIT, SKY_MID, 0.2), mixc(BLD_SH, SKY_MID, 0.2), wscale=0.7)
    haze(img, 500, 760, a=0.2)
    # rooftop in foreground
    d.rectangle((0, 760, LW, LH), fill=(70, 54, 84)); d.rectangle((0, 752, LW, 766), fill=(150, 100, 110))
    d.rectangle((40, 700, 110, 760), fill=(86, 66, 96)); d.rectangle((60, 670, 70, 700), fill=(86, 66, 96))  # vent
    # skater: stands, then crouches and drops over the edge to the right
    if t < 2.6:
        skater(d, 300, 752, 1.6, 1, crouch=0.15 + 0.4 * prog(t, 1.6, 1.0), lean=0.05, arms=(0.3, 0.2))
    else:
        u = (t - 2.6)
        x = 300 + 200 * u; y = 752 - 60 * u + 600 * u * u
        skater(d, x, y, 1.6, 1, crouch=0.5, lean=0.2, arms=(1.4, 0.6), air=0)
    return img


def street_bg(t, persp=True):
    img = sky(380).copy(); d = ImageDraw.Draw(img)
    sun(d, 270, 360, 40)
    vp = (270, 380)
    d.polygon([(0, LH), (LW, LH), vp], fill=ROAD)
    d.polygon([(0, LH), (0, 700), vp], fill=ROAD_L); d.polygon([(LW, LH), (LW, 700), vp], fill=ROAD_L)
    for k in range(10):  # moving lane dashes
        u = ((k / 10) + t * 0.5) % 1; u2 = u + 0.04
        y1 = lerp(vp[1], LH, u ** 2); y2 = lerp(vp[1], LH, u2 ** 2)
        w1 = 2 + 14 * u ** 2; w2 = 2 + 14 * u2 ** 2
        d.polygon([(vp[0] - w1 / 2, y1), (vp[0] + w1 / 2, y1), (vp[0] + w2 / 2, y2), (vp[0] - w2 / 2, y2)], fill=LINE)
    # building walls (perspective) both sides
    for side in (-1, 1):
        xo = 0 if side < 0 else LW
        d.polygon([(xo, 0), (xo, 700), vp, (vp[0] + side * 30, vp[1] - 200)], fill=BLD_SH if side > 0 else mixc(BLD_LIT, BLD_SH, 0.3))
        for k in range(12):  # windows/doors sliding by
            u = ((k / 12) + t * 0.5) % 1
            yy = lerp(vp[1], 700, u ** 2); xx = lerp(vp[0] + side * 30, xo, u ** 2); hh = lerp(4, 160, u ** 2)
            ww = lerp(2, 70, u ** 2)
            d.rectangle((min(xx, xx - side * ww), yy - hh * 1.6, max(xx, xx - side * ww), yy - hh * 0.6), fill=WIN_ON if k % 3 == 0 else WIN_OFF)
    # lamp posts
    for k in range(3):
        u = ((k / 3) + t * 0.5) % 1
        for side in (-1, 1):
            xx = lerp(vp[0] + side * 20, vp[0] + side * 340, u ** 2); yb = lerp(vp[1], LH + 100, u ** 2); hh = lerp(10, 600, u ** 2)
            d.line((xx, yb, xx, yb - hh), fill=INK, width=max(1, int(lerp(1, 10, u ** 2))))
            d.ellipse((xx - lerp(1, 12, u ** 2), yb - hh - lerp(1, 12, u ** 2), xx + lerp(1, 12, u ** 2), yb - hh + lerp(1, 12, u ** 2)), fill=WIN_ON)
    return img, d


def shot_street(t):
    img, d = street_bg(t)
    for k, (px, sp) in enumerate(((210, 0.25), (330, 0.32))):  # pedestrians far away
        u = (t * sp * 0.4 + k * 0.4) % 0.5
        y = lerp(400, 560, u * 2); s = lerp(0.3, 0.8, u * 2)
        x = lerp(270, px, u * 2)
        d.ellipse((x - 6 * s, y - 70 * s, x + 6 * s, y - 58 * s), fill=INK); d.rectangle((x - 7 * s, y - 58 * s, x + 7 * s, y), fill=INK)
    s = lerp(0.9, 2.6, ease(prog(t, 0, 4.4)))
    y = lerp(560, 900, ease(prog(t, 0, 4.4)))
    skater_front(d, 270 + 30 * math.sin(t * 1.6), y, s, sway=math.sin(t * 1.6), crouch=0.3)
    return img


def car(d, x, y, s=1.0, col=(240, 190, 60)):
    L = lambda v: v * s
    d.rounded_rectangle((x, y - L(46), x + L(230), y - L(10)), int(L(12)), fill=col)
    d.polygon([(x + L(50), y - L(46)), (x + L(80), y - L(82)), (x + L(170), y - L(82)), (x + L(195), y - L(46))], fill=col)
    d.polygon([(x + L(62), y - L(48)), (x + L(86), y - L(76)), (x + L(122), y - L(76)), (x + L(122), y - L(48))], fill=(90, 120, 150))
    d.polygon([(x + L(130), y - L(48)), (x + L(130), y - L(76)), (x + L(164), y - L(76)), (x + L(184), y - L(48))], fill=(90, 120, 150))
    d.rectangle((x + L(100), y - L(92), x + L(140), y - L(82)), fill=(250, 240, 220))
    for wx in (L(50), L(180)):
        d.ellipse((x + wx - L(22), y - L(30), x + wx + L(22), y + L(14)), fill=INK); d.ellipse((x + wx - L(10), y - L(18), x + wx + L(10), y + L(2)), fill=(140, 140, 150))
    d.rectangle((x + L(222), y - L(38), x + L(230), y - L(28)), fill=(255, 250, 200))


def side_street(t, scroll):
    img = sky(560).copy(); d = ImageDraw.Draw(img)
    sun(d, 120, 520, 50)
    skyline(d, FAR, 600, scroll * 0.15, BLD_FAR, mixc(BLD_SH, SKY_MID, 0.45), win=False)
    haze(img, 200, 600, a=0.3)
    skyline(d, NEAR, 760, scroll * 0.5, BLD_LIT, BLD_SH)
    d.rectangle((0, 740, LW, 770), fill=(140, 110, 120))  # sidewalk
    d.rectangle((0, 770, LW, LH), fill=ROAD)
    for k in range(6):
        x = (k * 140 - scroll) % (LW + 140) - 100
        d.rectangle((x, 860, x + 70, 868), fill=LINE)
    return img, d


def shot_ollie(t):
    T = 3.4
    sl = 1.0 if not (1.1 < t < 2.0) else 0.35  # slow-mo around the apex
    tt = t if t < 1.1 else (1.1 + (min(t, 2.0) - 1.1) * 0.35 + max(0, t - 2.0))
    img, d = side_street(t, tt * 420)
    cx = 600 - tt * 450  # car passes under the skater at the apex (tt=1.125)
    car(d, cx, 850, 1.1)
    jt = (tt - 0.75) / 0.75
    air = 0 if not (0 <= jt <= 1) else 260 * 4 * jt * (1 - jt)
    tilt = 0.35 if 0 <= jt < 0.15 else (-0.1 if 0.8 < jt <= 1 else 0)
    skater(d, 220, 850, 1.5, 1, crouch=0.6 if 0 <= jt <= 1 else 0.25, lean=0.1, arms=(1.0 if air > 0 else 0.5, 0.4), air=air, board_tilt=tilt)
    for k in range(10):  # speed lines
        y = 300 + (k * 61) % 500
        x = (k * 137 - tt * 1500) % (LW + 200) - 100
        d.line((x, y, x + 80, y), fill=(255, 235, 210), width=2)
    return img


def shot_track(t):
    img, d = side_street(t, 2000 + t * 700)
    push = (t % 1.4) / 1.4
    p = push if push < 0.4 else 0
    skater(d, 260, 850, 1.7, 1, crouch=0.35 if p == 0 else 0.15, lean=0.25, arms=(0.4, 0.3), push=p * 2.5 if p else 0)
    for k in range(14):
        y = 200 + (k * 53) % 650
        x = (k * 97 - t * 2600) % (LW + 300) - 150
        d.line((x, y, x + 140, y), fill=(255, 240, 220), width=2)
    return img


def shot_rail(t):
    img = sky(420).copy(); d = ImageDraw.Draw(img)
    sun(d, 420, 380, 50)
    skyline(d, FAR, 460, 800, BLD_FAR, mixc(BLD_SH, SKY_MID, 0.45), win=False)
    haze(img, 200, 460, a=0.3)
    skyline(d, MID, 520, 900, BLD_LIT, BLD_SH, wscale=0.8)
    # stairs going down to the right
    top = (0, 560); bot = (LW, 900)
    steps = 12
    for i in range(steps):
        x0 = i * LW / steps; y0 = lerp(top[1], bot[1], i / steps)
        d.rectangle((x0, y0, x0 + LW / steps + 1, LH), fill=(120, 96, 110) if i % 2 else (132, 106, 120))
        d.line((x0, y0, x0 + LW / steps, y0), fill=(190, 150, 150), width=2)
    rail = lambda x: lerp(500, 840, x / LW)
    d.line((0, rail(0), LW, rail(LW)), fill=(200, 200, 210), width=5)
    for px in range(30, LW, 110): d.line((px, rail(px), px, lerp(top[1], bot[1], px / LW) + 6), fill=(160, 160, 170), width=4)
    # skater: ollie onto rail at x~60, grind to x~460, land
    if t < 0.6:
        x = -60 + t * 200; y = 560; air = 120 * math.sin(math.pi * t / 0.6) if t > 0.25 else 0
        skater(d, x, y, 1.2, 1, crouch=0.5, air=air, arms=(1.0, 0.4))
    elif t < 3.4:
        u = (t - 0.6) / 2.8; x = lerp(60, 470, u); y = rail(x) + 4
        skater(d, x, y, 1.2, 1, crouch=0.45, lean=-0.1, arms=(1.5, 0.8), board_tilt=-0.56)
        r = random.Random(int(t * 30))
        for _ in range(16):
            sx = x - 30 + r.randrange(-6, 6); sy = rail(sx) + r.randrange(-4, 4)
            d.line((sx, sy, sx - r.randrange(10, 40), sy - r.randrange(-20, 30)), fill=(255, 230, 120) if r.random() < 0.7 else WHITE, width=2)
    else:
        u = min(1, (t - 3.4) / 0.6); x = lerp(470, 600, u); y = lerp(rail(470), 900, u) if u < 1 else 900
        skater(d, x, y + 4, 1.2, 1, crouch=0.6 if u > 0.8 else 0.4, arms=(1.0, 0.3))
    return img


def shot_ledge(t):
    pull = ease(prog(t, 0, 5.0))
    img = sky(600).copy(); d = ImageDraw.Draw(img)
    sun(d, 270, 560, 70 + 10 * pull)
    skyline(d, FAR, 640, 100, BLD_FAR, mixc(BLD_SH, SKY_MID, 0.5), win=False)
    haze(img, 300, 640, a=0.4)
    skyline(d, MID, 760, 300, mixc(BLD_LIT, SKY_MID, 0.3), mixc(BLD_SH, SKY_MID, 0.3), wscale=0.6)
    haze(img, 500, 760, a=0.25)
    # the ledge (building edge in foreground going into depth)
    d.polygon([(200, LH), (340, LH), (290, 700), (250, 700)], fill=(150, 110, 120))
    d.polygon([(0, LH), (200, LH), (250, 700), (0, 760)], fill=(80, 60, 92))
    x = 270 + 6 * math.sin(t * 0.8)
    y = lerp(900, 760, ease(prog(t, 0, 4.0)))
    s = lerp(1.6, 1.0, pull)
    skater(d, x, y, s, -1, crouch=0.2, lean=0.0, arms=(2.2, 1.4))  # arms out, riding away
    img = img.resize((LW, LH))
    z = 1.25 - 0.25 * pull
    w, h = int(LW / z), int(LH / z)
    return img.crop(((LW - w) // 2, (LH - h) // 2, (LW - w) // 2 + w, (LH - h) // 2 + h)).resize((LW, LH))


SHOTS = [(0.0, shot_close), (3.6, shot_rooftop), (7.4, shot_street), (11.8, shot_ollie), (15.2, shot_track),
         (18.6, shot_rail), (23.2, shot_ledge)]
DUR = 33.0


def frame(t):
    for i, (st, fn) in enumerate(SHOTS):
        nxt = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else DUR + 1
        if t < nxt:
            img = fn(t - st)
            break
    # letterbox bars + film grain-ish vignette
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, LW, 36), fill=(0, 0, 0)); d.rectangle((0, LH - 36, LW, LH), fill=(0, 0, 0))
    if t < 0.6: img = Image.blend(Image.new("RGB", img.size, (0, 0, 0)), img, t / 0.6)
    return img.resize((W, H), Image.LANCZOS)


def audio():
    tr = Track(DUR)
    beat = lofi(DUR, bpm=88)
    tr.add(0, beat, 0.9)
    ev = [(3.6, "whoosh"), (6.2, "whoosh"), (6.9, "land"), (7.4, "roll"), (8.4, "roll"), (9.4, "roll"), (10.4, "roll"),
          (11.8, "roll"), (12.55, "clack"), (14.3, "land"), (15.2, "roll"), (16.2, "roll"), (17.2, "roll"),
          (18.6, "roll"), (18.9, "clack"), (19.2, "grind"), (20.6, "grind"), (22.0, "land"), (23.2, "whoosh"), (24.0, "roll"),
          (25.0, "roll"), (26.0, "roll"), (27.0, "roll")]
    for at, n in ev: tr.add(at, sfx(n), 0.9)
    tr.add(0, sfx("city"), 0.4); tr.add(3.0, sfx("city"), 0.3)
    return tr.out()


CLIP = Clip("golden_hour_skate", DUR, frame, LW, LH, "out_skate", end_at=30.2, end_sub="ORIGINAL ANIMATION")

if __name__ == "__main__":
    if sys.argv[1:2] == ["stills"]:
        print(CLIP.stills([float(x) for x in sys.argv[2:]]))
    else:
        print(CLIP.render(audio()))
