"""Video B — THE REGENERATE BUTTON IS A SLOT MACHINE (pixel art, 270x480, 3am couch)."""
import sys, math
from retro import *

LW, LH = 270, 480
NIGHT = (14, 16, 34); NIGHT2 = (22, 24, 48); INK = (6, 6, 12); WHITE = (236, 236, 246); GREY = (120, 122, 150)
PINK = (255, 120, 180); YEL = (255, 210, 80); TEAL = (70, 200, 190); BLUE = (80, 140, 255); RED = (235, 70, 80)
GREEN = (100, 225, 120); PURP = (120, 80, 200); SKIN = (232, 176, 140); SKIN_D = (196, 136, 104); HAIR = (24, 26, 44)
COUCH = (34, 74, 78); COUCH_D = (22, 52, 56); HOOD = (54, 58, 74)


def dopa_hud(img, level, label=None):
    d = ImageDraw.Draw(img)
    ptext(img, 10, 30, "DOPAMINE", WHITE)
    for i in range(5):
        on = level > i + 0.5
        col = YEL if level > 3 else (PINK if level > 1.5 else RED)
        d.rectangle((62 + i * 8, 30, 68 + i * 8, 36), fill=col if on else (50, 52, 70))
    if label: ptext(img, 10, 40, label, GREY)


def room(d, t, clock=None):
    d.rectangle((0, 0, LW, LH), fill=NIGHT)
    for y in range(0, LH, 3): d.line((0, y, LW, y), fill=NIGHT2) if y % 6 == 0 else None
    d.rectangle((180, 0, 262, 120), fill=(10, 10, 24), outline=(44, 46, 74), width=2)  # window
    r = random.Random(2)
    for i in range(7):
        bx = 184 + i * 11; bh = r.randrange(30, 90)
        d.rectangle((bx, 118 - bh, bx + 9, 118), fill=(20, 22, 40))
        for wy in range(118 - bh + 3, 116, 6):
            if r.random() < 0.35: d.point((bx + 3, wy), fill=(255, 190, 90) if (wy + int(t)) % 5 else (80, 70, 50))
    d.line((221, 0, 221, 120), fill=(44, 46, 74), width=2)


def head_sprite(eyes="open", bags=0.0, glow=None, look=0):
    """Upright side profile facing right, then rotated so the face points up (lying on the couch)."""
    im = Image.new("RGBA", (130, 150), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    sk = mixc(SKIN, glow, 0.25) if glow else SKIN
    d.rectangle((44, 108, 72, 150), fill=SKIN_D)                                  # neck
    d.ellipse((18, 12, 104, 118), fill=sk)                                         # skull/face
    d.polygon([(96, 70), (102, 100), (88, 122), (60, 126), (50, 110)], fill=sk)     # jaw + chin
    d.polygon([(99, 48), (120, 76), (100, 84)], fill=sk)                            # nose
    d.line((101, 80, 116, 74), fill=SKIN_D)
    d.polygon([(22, 24), (8, 60), (12, 100), (30, 116), (40, 100), (30, 80), (28, 50)], fill=HAIR)  # back hair
    d.ellipse((34, 56, 50, 80), fill=SKIN_D); d.arc((38, 60, 48, 76), 270, 90, fill=(160, 100, 80))  # ear
    d.polygon([(10, 60), (8, 30), (20, 18), (14, 4), (36, 10), (40, -2), (58, 8), (68, 0), (78, 12), (96, 10),
               (92, 26), (100, 34), (80, 34), (66, 40), (54, 34), (44, 48), (40, 56), (30, 60), (26, 92), (12, 84)], fill=HAIR)
    if eyes == "open":
        d.ellipse((74, 50, 94, 64), fill=WHITE)
        d.rectangle((84 + look, 52, 90 + look, 61), fill=(26, 26, 44)); d.point((86 + look, 53), fill=WHITE)
        d.line((72, 44, 94, 42), fill=HAIR, width=3)
        if bags > 0:
            d.arc((72, 58, 96, 70), 20, 160, fill=mixc(SKIN_D, (130, 70, 120), bags), width=2)
            if bags > 0.6: d.arc((72, 62, 96, 74), 30, 150, fill=(140, 80, 120))
    else:
        d.arc((74, 48, 94, 62), 20, 160, fill=HAIR, width=2); d.line((72, 44, 94, 44), fill=HAIR, width=2)
    d.line((96, 96, 104, 94), fill=(150, 70, 70), width=2)                         # mouth
    return im.rotate(90, expand=True)


def couch_scene(t, eyes="open", bags=0.0, phone_on=True, tap=0.0, glow=PINK, zzz=False):
    img = Image.new("RGB", (LW, LH)); d = ImageDraw.Draw(img)
    room(d, t)
    d.rectangle((0, 372, LW, LH), fill=COUCH)
    d.rectangle((0, 330, 70, 420), fill=COUCH_D); d.rectangle((0, 326, 74, 334), fill=(50, 100, 104))  # armrest
    d.line((0, 372, LW, 372), fill=(50, 100, 104))
    # body (hoodie) extending right from the neck
    d.polygon([(150, 300), (270, 300), (270, 400), (140, 396), (128, 350)], fill=HOOD)
    d.line((150, 300, 270, 300), fill=(74, 78, 96), width=2)
    hs = head_sprite(eyes, bags, glow if phone_on else None, look=2 if phone_on else 0)
    img.paste(hs, (8, 232), hs)
    # arm up to the phone
    py = 176 - int(tap * 3)
    d.line((196, 330, 176, py + 34), fill=HOOD, width=18)
    d.ellipse((164, py + 24, 190, py + 46), fill=SKIN)
    d.rectangle((140, py, 214, py + 28), fill=(30, 30, 40))
    if phone_on:
        d.rectangle((143, py + 3, 211, py + 25), fill=mixc(glow, WHITE, 0.25))
        for k in range(6):  # light beam from phone to face
            d.line((150 + k * 10, py + 28, 70 + k * 6, 236), fill=mixc(NIGHT, glow, 0.18))
        img.paste(hs, (8, 232), hs)
    d.ellipse((164, py + 24, 190, py + 46), fill=SKIN)
    if zzz:
        for i in range(3):
            ph = (t * 0.6 + i / 3) % 1
            ptext(img, 120 + int(10 * math.sin(ph * 6)), int(240 - 80 * ph), "Z", WHITE, 1 + i % 2, alpha=1 - ph)
    return img


def phone(t, body_fn, glow=PINK):
    img = Image.new("RGB", (LW, LH)); d = ImageDraw.Draw(img)
    room(d, t)
    d.rectangle((0, 0, LW, LH), fill=NIGHT)
    d.rounded_rectangle((45, 40, 225, 430), 14, fill=(26, 26, 34), outline=(70, 70, 90), width=3)
    d.rectangle((54, 56, 216, 414), fill=(12, 12, 22))
    ptext(img, 60, 60, "3:" + "07", WHITE)
    d.rectangle((54, 72, 216, 88), fill=(24, 24, 40)); ptext(img, 64, 77, "AI CHAT", GREY)
    body_fn(img, d, t)
    return img


def bubble(img, d, x, y, lines, col, tcol=WHITE, right=False):
    w = max(tw(l) for l in lines) + 8; h = 9 * len(lines) + 4
    if right: x = x - w
    d.rectangle((x, y, x + w, y + h), fill=col)
    for i, l in enumerate(lines): ptext(img, x + 4, y + 3 + 9 * i, l, tcol)
    return y + h + 6


ANSWERS = [["BLACK HOLES ARE", "REGIONS OF SPACETIME", "WHERE GRAVITY IS..."],
           ["A BLACK HOLE IS", "WHERE GRAVITY IS SO", "STRONG NOTHING ESCAPES", "NOT EVEN LIGHT."],
           ["IN ASTROPHYSICS, A", "BLACK HOLE IS..."]]


def regen_btn(img, d, y, pressed, t):
    col = PINK if pressed else (60, 60, 90)
    d.rectangle((70, y, 200, y + 18), fill=col, outline=WHITE if blink(t, 3) else col)
    d.arc((78, y + 4, 88, y + 14), 40, 330, fill=WHITE)
    d.point((88, y + 5), fill=WHITE); d.point((87, y + 4), fill=WHITE)
    ptext(img, 94, y + 6, "REGENERATE", WHITE)


# ---------------------------------------------------------------- scenes
def s_hook(t):
    img = couch_scene(t)
    d = ImageDraw.Draw(img)
    ptext(img, 14, 70, "2:47 AM", GREY, 2)
    if t > 0.4: ptext(img, 14, 92, "ONE MORE", PINK, 3)
    if t > 0.9: ptext(img, 14, 118, "TRY...", PINK, 3)
    z = 1 + 0.25 * ease(prog(t, 1.8, 1.2))
    return zoom_lowres(img, z, 150, 220)


def s_phone1(t):
    tap = 1.0 if 1.4 < t < 1.6 else 0.0
    def body(img, d, tt):
        y = bubble(img, d, 210, 96, ["EXPLAIN BLACK HOLES"], PINK, INK, right=True)
        if tt < 1.6 or tt > 2.3:
            ans = ANSWERS[0] if tt < 1.6 else ANSWERS[1]
            bubble(img, d, 60, y, ans, (40, 42, 70))
        else:
            for k in range(3):
                r = 2 + int(2 * max(0, math.sin(tt * 10 - k)))
                d.ellipse((72 + k * 10 - r, y + 8 - r, 72 + k * 10 + r, y + 8 + r), fill=GREY)
        regen_btn(img, d, 380, 1.3 < tt < 1.7, tt)
        if 1.2 < tt < 1.8:  # thumb
            d.ellipse((140, 386, 176, 420), fill=SKIN)
    img = phone(t, body)
    dopa_hud(img, 2 + (2.5 if t > 1.6 else 0))
    ptext(img, LW // 2, 440, "ATTEMPT 1" if t < 1.6 else "ATTEMPT 2", YEL, 2, "c")
    return img


def synapse(t, release):
    img = Image.new("RGB", (LW, LH)); d = ImageDraw.Draw(img)
    d.rectangle((0, 0, LW, 200), fill=(60, 30, 80))
    for i in range(10):  # floating blobs (mitochondria) top
        x = (i * 53 + int(t * 6)) % (LW + 40) - 20; y = 30 + (i * 37) % 120
        d.ellipse((x, y, x + 26, y + 10), fill=(200, 80, 90), outline=(120, 40, 60))
    for i in range(7):  # vesicles
        x = 20 + i * 36; y = 120 + (i % 2) * 22
        d.ellipse((x, y, x + 26, y + 26), fill=(110, 80, 150), outline=(180, 150, 220))
        for k in range(4): d.point((x + 8 + (k % 2) * 8, y + 9 + (k // 2) * 8), fill=YEL)
    d.rectangle((0, 196, LW, 210), fill=(200, 120, 170))  # pre membrane
    for x in range(0, LW, 6): d.point((x, 203), fill=(140, 70, 120))
    d.rectangle((0, 210, LW, 310), fill=(20, 70, 70))  # cleft
    d.rectangle((0, 310, LW, 324), fill=(200, 120, 170))  # post membrane
    for x in range(0, LW, 6): d.point((x, 317), fill=(140, 70, 120))
    d.rectangle((0, 324, LW, LH), fill=(50, 34, 90))
    for i in range(5):  # receptors
        x = 20 + i * 52
        d.rectangle((x, 290, x + 30, 350), fill=(140, 120, 230), outline=(80, 60, 160))
        d.ellipse((x + 6, 296, x + 24, 312), fill=(50, 34, 90))
        lit = release > 0.3 and (i + int(t * 4)) % 2 == 0
        d.ellipse((x + 10, 300, x + 20, 308), fill=YEL if lit else (90, 80, 150))
    for y in (380, 400, 420):  # fibers
        d.line((20, y, 250, y + 4), fill=(230, 210, 200), width=3)
    r = random.Random(7)
    n = int(40 * release)
    for i in range(n):  # dopamine molecules drifting down
        x0 = r.randrange(10, 260); sp = r.uniform(30, 70)
        y = 212 + ((t * sp + r.randrange(100)) % 90)
        x = x0 + 4 * math.sin(t * 3 + i)
        d.polygon([(x, y - 3), (x + 3, y - 1), (x + 3, y + 2), (x, y + 4), (x - 3, y + 2), (x - 3, y - 1)], outline=YEL)
    return img


def s_synapse(t):
    rel = ease(prog(t, 0.6, 1.0))
    img = synapse(t, rel)
    dopa_hud(img, 2 + 3 * rel, "INSIDE YOUR BRAIN")
    ptext(img, LW // 2, 236, "NEW ANSWER =", WHITE, 2, "c", bg=INK, pad=3) if t > 0.4 else None
    ptext(img, LW // 2, 256, "MAYBE BETTER?", YEL, 2, "c", bg=INK, pad=3) if t > 0.9 else None
    if t > 2.2: ptext(img, LW // 2, 440, "DOPAMINE SPIKES", WHITE, 2, "c", bg=INK, pad=4)
    return img


def s_slot(t):
    img = Image.new("RGB", (LW, LH), NIGHT); d = ImageDraw.Draw(img)
    for i in range(14):  # flashing marquee lights
        on = (i + int(t * 8)) % 2
        d.ellipse((30 + i * 15, 92, 36 + i * 15, 98), fill=YEL if on else (90, 70, 30))
    d.rounded_rectangle((24, 100, 236, 380), 10, fill=(180, 40, 60), outline=(255, 200, 80), width=3)
    d.rectangle((40, 112, 220, 140), fill=INK); ptext(img, 130, 120, "REGENERATE", YEL, 2, "c")
    syms = ["MEH", "OK?", "MEH", "WOW", "MEH", "OK"]
    final = ["MEH", "MEH", "OK?"]
    for i in range(3):
        x = 40 + i * 62; d.rectangle((x, 160, x + 54, 260), fill=WHITE, outline=INK, width=2)
        stop = 1.2 + i * 0.5
        if t < stop:
            off = int(t * 260 + i * 40) % 40
            for k in range(4):
                ptext(img, x + 27, 162 + k * 40 - off, syms[(k + int(t * 6.5) + i) % 6], (90, 90, 110), 2, "c")
        else:
            ptext(img, x + 27, 204, final[i], INK if final[i] == "MEH" else (200, 120, 0), 2, "c")
    d.rectangle((0, 150, 40, 160), fill=NIGHT); d.rectangle((0, 260, 40, 270), fill=NIGHT)
    d.rectangle((40, 150, 222, 159), fill=(180, 40, 60)); d.rectangle((40, 261, 222, 270), fill=(180, 40, 60))
    pull = ease(prog(t, 0.1, 0.3)) * (1 - ease(prog(t, 0.6, 0.4)))  # lever
    ly = int(lerp(150, 250, pull))
    d.rectangle((240, 200, 248, 300), fill=(150, 150, 170)); d.line((244, 250, 244, ly), fill=(200, 200, 210), width=3)
    d.ellipse((236, ly - 10, 252, ly + 6), fill=RED)
    d.rectangle((60, 300, 200, 340), fill=(120, 20, 40)); ptext(img, 130, 316, "INSERT TIME", (255, 160, 160), 1, "c")
    if t > 2.6:
        ptext(img, LW // 2, 400, "IT'S A SLOT", WHITE, 3, "c")
        ptext(img, LW // 2, 426, "MACHINE", PINK, 3, "c")
    return img


def s_montage(t):
    stages = [(0.0, "ATTEMPT 7", "3:12 AM", 0.2, 3.0), (1.5, "ATTEMPT 14", "3:40 AM", 0.55, 2.0), (3.0, "ATTEMPT 23", "4:06 AM", 1.0, 1.0)]
    cur = [s for s in stages if t >= s[0]][-1]
    tap = 1.0 if (t - cur[0]) < 0.15 else 0
    img = couch_scene(t, bags=cur[3], tap=tap, glow=[PINK, BLUE, (200, 200, 220)][stages.index(cur)])
    dopa_hud(img, cur[4])
    ptext(img, 14, 70, cur[2], GREY, 2)
    ptext(img, 14, 92, cur[1], YEL, 3)
    if t > 3.4: ptext(img, 14, 122, "EVERY TRY HITS LESS", PINK, 1)
    if tap: ImageDraw.Draw(img).rectangle((0, 0, LW - 1, LH - 1), outline=WHITE, width=2)
    return img


def s_history(t):
    def body(img, d, tt):
        ptext(img, 62, 96, "YOUR ATTEMPTS", GREY)
        rows = [("#1", "MEH"), ("#2", "GOOD"), ("#3", "MEH"), ("#4", "MEH"), ("...", ""), ("#22", "MEH"), ("#23", "MEH")]
        for i, (a, q) in enumerate(rows):
            y = 110 + i * 24
            hl = i == 1 and tt > 1.0
            d.rectangle((60, y, 210, y + 18), fill=(30, 90, 50) if hl else (30, 30, 50), outline=GREEN if hl and blink(tt, 3) else (30, 30, 50))
            ptext(img, 66, y + 6, a, WHITE); ptext(img, 204, y + 6, q, GREEN if q == "GOOD" else GREY, 1, "r")
    img = phone(t, body)
    if t > 1.0:
        ptext(img, LW // 2, 300, "ATTEMPT 2", YEL, 3, "c", bg=INK, pad=4)
        ptext(img, LW // 2, 328, "WAS FINE", WHITE, 3, "c", bg=INK, pad=4)
    dopa_hud(img, 0.6)
    return img


def s_gameover(t):
    img = couch_scene(t, bags=1.0, phone_on=False)
    img = Image.blend(img, Image.new("RGB", img.size, INK), 0.75)
    if t < 1.4:
        if blink(t, 3) or t > 0.6: ptext(img, LW // 2, 180, "GAME OVER", WHITE, 3, "c")
    else:
        ptext(img, LW // 2, 150, "CONTINUE?", WHITE, 3, "c")
        sel = 1 if t > 2.4 else 0
        opts = ["REGENERATE AGAIN", "FIX THE PROMPT"]
        for i, o in enumerate(opts):
            y = 200 + i * 26
            col = YEL if i == sel else GREY
            if i == sel and blink(t, 4): ptext(img, 40, y, "}", col, 2)
            ptext(img, 60, y, o, col, 2)
    return img


FIX = " FOR A 10 YEAR OLD. 3 SENTENCES. USE A PIZZA EXAMPLE."


def s_fix(t):
    def body(img, d, tt):
        base = "EXPLAIN BLACK HOLES"
        typed_ = typed(FIX, tt, 0.3, 22)
        lines = wrap_px_(base + typed_ + ("_" if blink(tt) else ""), 140) if tt < 3.0 else ["_" if blink(tt) else ""]
        d.rectangle((58, 330, 212, 336 + 9 * len(lines)), fill=(30, 30, 50), outline=PINK)
        for i, l in enumerate(lines): ptext(img, 62, 334 + 9 * i, l, WHITE)
        if tt > 3.0:
            y = bubble(img, d, 210, 96, wrap_px_(base + FIX, 140), PINK, INK, right=True)
            if tt > 3.5:
                bubble(img, d, 60, y, ["IMAGINE A PIZZA SO", "HEAVY IT BENDS THE", "TABLE UNTIL EVEN", "LIGHT SLIDES IN..."], (30, 80, 60))
    img = phone(t, body)
    dopa_hud(img, 3 if t > 3.5 else 1.5)
    if t > 4.0:
        ptext(img, LW // 2, 440, "STAGE CLEAR", YEL if blink(t, 4) else WHITE, 3, "c")
    if t > 4.6:
        ptext(img, LW // 2, 466, "1 TRY. DONE.", GREEN, 1, "c")
    return img


def wrap_px_(txt, maxw):
    out, line = [], ""
    for w in txt.split(" "):
        test = (line + " " + w).strip()
        if tw(test) <= maxw or not line: line = test
        else: out.append(line); line = w
    if line: out.append(line)
    return out


def s_outro(t):
    img = couch_scene(t, eyes="closed", phone_on=False, zzz=True)
    img = Image.blend(img, Image.new("RGB", img.size, INK), 0.35)
    ptext(img, LW // 2, 60, "HOW MANY TIMES", WHITE, 2, "c", bg=INK, pad=3)
    ptext(img, LW // 2, 80, "HAVE YOU HIT", WHITE, 2, "c", bg=INK, pad=3)
    ptext(img, LW // 2, 100, "REGENERATE?", PINK, 2, "c", bg=INK, pad=3)
    if t > 1.0: ptext(img, LW // 2, 126, "COMMENT YOUR RECORD", YEL, 1, "c", bg=INK, pad=3)
    n = 3 - int(t / 0.9)
    if n > 0 and t > 0.2: ptext(img, LW // 2, 200, str(n), YEL, 4, "c")
    return img


SCENES = [(0.0, s_hook), (3.0, s_phone1), (6.4, s_synapse), (10.2, s_slot), (14.0, s_montage), (18.6, s_history),
          (21.6, s_gameover), (25.2, s_fix), (31.0, s_outro)]
DUR = 36.0


def frame(t):
    for i, (st, fn) in enumerate(SCENES):
        nxt = SCENES[i + 1][0] if i + 1 < len(SCENES) else DUR + 1
        if t < nxt:
            return fn(t - st)


def audio():
    tr = Track(DUR)
    music = chiptune(DUR, bpm=92, root=50, prog_=((0, 3, 7), (-2, 2, 5), (-4, 0, 3), (-5, -2, 2)), mood="night", seed=8)
    m = music.copy(); g = np.ones(len(m)); i0, i1 = int(21.6 * SR), int(25.2 * SR); g[i0:i1] = 0.15  # duck at game over
    tr.add(0, m * g, 0.5)
    ev = [(0.0, "buzz"), (0.4, "blip"), (0.9, "blip"), (3.0, "whoosh"), (4.4, "blip2"), (4.6, "slot"), (6.4, "zoom"),
          (7.0, "power"), (8.6, "heart"), (10.2, "whoosh"), (10.3, "clack"), (10.4, "slot"), (11.4, "hit"), (11.9, "hit"),
          (12.4, "coin"), (12.8, "down"), (14.0, "blip2"), (15.5, "blip2"), (17.0, "blip2"), (17.4, "down"),
          (18.6, "whoosh"), (19.6, "coin"), (20.2, "down"), (21.6, "gameover"), (23.0, "blip"), (24.0, "blip"), (24.8, "select")]
    ev += [(25.5 + i * 0.045 * 1.0, "type") for i in range(0, 55, 2)] + [(28.2, "blip2"), (28.7, "coin"), (29.2, "clear")]
    ev += [(31.2, "tick"), (32.1, "tick"), (33.0, "tick")]
    for at, n in ev: tr.add(at, sfx(n), 0.8)
    return tr.out()


CLIP = Clip("regenerate_is_a_slot_machine", DUR, frame, LW, LH, "out_regen", end_at=33.6, end_sub="FOLLOW FOR MORE")

if __name__ == "__main__":
    if sys.argv[1:2] == ["stills"]:
        print(CLIP.stills([float(x) for x in sys.argv[2:]]))
    else:
        print(CLIP.render(audio()))
