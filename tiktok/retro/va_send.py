"""Video A — WHAT HAPPENS WHEN YOU HIT SEND (replay + HUD explainer, 360x640 pixel art)."""
import sys, math
from retro import *

LW, LH = 360, 640
NAVY = (16, 18, 38); NAVY2 = (26, 30, 58); INK = (8, 8, 16); WHITE = (240, 240, 250); GREY = (130, 130, 160)
YEL = (255, 206, 72); ORA = (255, 140, 60); TEAL = (80, 220, 210); PINK = (255, 110, 170); RED = (240, 80, 80)
GREEN = (100, 230, 130); SKIN = (205, 140, 100); SKIN2 = (170, 105, 75)
TOK = [("WHY", PINK), (" IS", TEAL), (" THE", YEL), (" SKY", ORA), (" BLUE", (120, 160, 255)), ("?", GREEN)]
IDS = ["8923", "374", "279", "13180", "6437", "30"]
REPLY = "SUNLIGHT SCATTERS OFF TINY AIR MOLECULES. BLUE LIGHT SCATTERS THE MOST, SO THE SKY LOOKS BLUE."
PROMPT = "WHY IS THE SKY BLUE?"


def hud(img, when, mode, bar, label="TOKENS"):
    d = ImageDraw.Draw(img)
    w = max(150, tw(when, 2) + 16)
    d.rectangle((8, 40, 8 + w, 98), fill=INK, outline=(60, 60, 90))
    ptext(img, 14, 44, "WHEN", GREY)
    ptext(img, 14, 54, when, WHITE, 2)
    ptext(img, 14, 72, label, GREY)
    d.rectangle((14, 82, 14 + w - 14, 86), fill=(50, 50, 70))
    d.rectangle((14, 82, 14 + int((w - 14) * clamp(bar)), 86), fill=YEL)
    mw = tw(mode, 1) + 10
    d.rectangle((8, 100, 8 + mw, 112), fill=YEL)
    ptext(img, 13, 103, mode, INK)


def callout(img, lines, x, y, tx=None, ty=None, col=WHITE, s=2, k=1.0):
    if k <= 0: return
    d = ImageDraw.Draw(img)
    lines = [l[: max(0, int(len(l) * clamp(k * 1.6)))] for l in lines]
    w = max(tw(l, s) for l in lines) + 10 if any(lines) else 10
    h = len(lines) * 9 * s + 6
    full = max(tw(l, s) for l in lines) + 10
    x = max(4, min(x, LW - full - 4))
    if tx is not None:
        d.line((x + w // 2, y, tx, ty), fill=WHITE)
        d.rectangle((tx - 1, ty - 1, tx + 1, ty + 1), fill=WHITE)
    d.rectangle((x, y, x + w, y + h), fill=INK)
    for i, l in enumerate(lines):
        ptext(img, x + 5, y + 4 + i * 9 * s, l, col if i == 0 else (YEL if col == WHITE else col), s)


def stars(d, t, n=40, seed=3, h=640):
    r = random.Random(seed)
    for i in range(n):
        x, y = r.randrange(LW), r.randrange(h)
        if (int(t * 3) + i) % 7: d.point((x, y), fill=(90, 90, 130))


# ---------------------------------------------------------------- desk / laptop scene
def desk(t, screen_fn, press=0.0, ring=False):
    img = Image.new("RGB", (LW, LH), NAVY); d = ImageDraw.Draw(img)
    for y in range(0, 470, 4):  # dithered wall gradient
        if y > 300: d.line((0, y, LW, y), fill=NAVY2)
    # window with skyline
    d.rectangle((200, 130, 340, 240), fill=(10, 12, 30), outline=(50, 54, 90), width=3)
    r = random.Random(5)
    for i in range(9):
        bx = 205 + i * 15; bh = r.randrange(25, 80)
        d.rectangle((bx, 237 - bh, bx + 12, 237), fill=(24, 26, 50))
        for wy in range(237 - bh + 4, 235, 7):
            if r.random() < 0.4: d.rectangle((bx + 3, wy, bx + 5, wy + 2), fill=(255, 200, 90) if (int(t * 1.5) + wy) % 9 else (90, 80, 60))
    d.ellipse((310, 140, 324, 154), fill=(240, 235, 210))
    d.line((270, 130, 270, 240), fill=(50, 54, 90), width=2)
    # desk
    d.rectangle((0, 470, LW, LH), fill=(60, 40, 34))
    d.line((0, 470, LW, 470), fill=(90, 62, 50), width=2)
    # laptop
    d.rectangle((40, 250, 320, 432), fill=(40, 42, 52))
    d.rectangle((48, 258, 312, 424), fill=(22, 24, 34))
    screen_fn(img, d, t)
    d.polygon([(40, 432), (320, 432), (342, 474), (18, 474)], fill=(70, 72, 86))
    for row in range(3):
        y = 438 + row * 11
        for col in range(14):
            x = 46 + row * 3 + col * 19
            key = (x, y, x + 15, y + 8)
            enter = row == 1 and col == 13
            d.rectangle(key, fill=(255, 140, 60) if enter and ring else (44, 46, 58))
    # hand + finger pressing (key at ~ (305, 449))
    fy = 420 + 20 * press
    d.polygon([(360, 520), (300, fy + 22), (296, fy + 10), (308, fy), (314, fy + 2), (318, fy + 26), (360, 470)], fill=SKIN)
    d.polygon([(360, 520), (318, fy + 26), (330, fy + 40), (360, 505)], fill=SKIN2)
    if ring:
        for k in range(2):
            rr = 6 + ((t * 20 + k * 10) % 20)
            d.ellipse((305 - rr, 449 - rr * 0.6, 305 + rr, 449 + rr * 0.6), outline=ORA)
    # screen glow on desk
    return img


def chat_screen(prompt_typed, sent=False, reply="", send_glow=False):
    def f(img, d, t):
        d.rectangle((48, 258, 312, 272), fill=(36, 38, 56))
        ptext(img, 54, 262, "AI CHAT", GREY)
        y = 280
        if sent:
            w = tw(PROMPT) + 8
            d.rectangle((306 - w, y, 306, y + 13), fill=ORA); ptext(img, 310 - w, y + 3, PROMPT, INK); y += 20
            if reply:
                lines = wrap_px(reply, 240)
                d.rectangle((54, y, 54 + 252, y + 6 + 9 * len(lines)), fill=(44, 46, 70))
                for i, l in enumerate(lines): ptext(img, 58, y + 4 + 9 * i, l, WHITE)
        d.rectangle((54, 404, 270, 418), fill=(34, 36, 52), outline=(70, 72, 100))
        if not sent:
            ptext(img, 58, 408, prompt_typed + ("_" if blink(t) else ""), WHITE)
        d.rectangle((274, 404, 306, 418), fill=YEL if send_glow else (80, 82, 100))
        ptext(img, 279, 408, "SEND", INK)
    return f


def wrap_px(txt, maxw, s=1):
    out, line = [], ""
    for w in txt.split(" "):
        test = (line + " " + w).strip()
        if tw(test, s) <= maxw or not line: line = test
        else: out.append(line); line = w
    if line: out.append(line)
    return out


# ---------------------------------------------------------------- scenes
def s_hook(t):
    img = desk(t, chat_screen(PROMPT, send_glow=blink(t, 3)), press=0, ring=True)
    d = ImageDraw.Draw(img)
    a = prog(t, 0.25, 0.3)
    if a > 0:
        d.rectangle((14, 60, 346, 118), fill=INK)
        ptext(img, LW // 2, 66, "WHAT HAPPENS WHEN", WHITE, 3 if a >= 1 else 2, "c")
        ptext(img, LW // 2, 92, "YOU HIT SEND?", YEL, 3, "c")
    if t > 0.9:
        x0 = 120; d.rectangle((x0, 132, x0 + 120, 152), outline=WHITE if blink(t, 2) else GREY, fill=INK)
        ptext(img, x0 + 60, 136, "<< REPLAY", WHITE, 2, "c")
    if t < 0.45:  # VHS rewind lines
        r = random.Random(int(t * 30))
        for _ in range(12):
            y = r.randrange(LH); d.rectangle((0, y, LW, y + r.randrange(1, 4)), fill=(200, 200, 230))
    return img


def s_press(t):
    press = ease(prog(t, 0.8, 1.8))
    img = desk(t, chat_screen(PROMPT, send_glow=press > 0.9), press=press, ring=press < 0.9)
    img = zoom_lowres(img, 1.0 + 0.9 * ease(prog(t, 0, 0.6)), 250, 400)
    hud(img, "YOU HIT SEND", "} SLOW MOTION", 0.05)
    if press > 0.95:
        d = ImageDraw.Draw(img); d.rectangle((0, 0, LW, LH), outline=WHITE, width=int(6 * (1 - prog(t, 2.6, 0.3))) + 1)
    callout(img, ["0.000 SECONDS"], 120, 520, k=prog(t, 0.5, 0.5))
    return img


def grid_bg(t, col=(14, 16, 32), line=(26, 30, 56), step=20, scroll=0):
    img = Image.new("RGB", (LW, LH), col); d = ImageDraw.Draw(img)
    off = int(scroll) % step
    for x in range(-off, LW, step): d.line((x, 0, x, LH), fill=line)
    for y in range(-off, LH, step): d.line((0, y, LW, y), fill=line)
    return img, d


def token_layout(spread):
    s = 2; xs = []; x = 0
    for txt, _ in TOK:
        w = tw(txt.strip(), s) + 8; xs.append((x, w)); x += w + int(spread * 10)
    total = x - int(spread * 10)
    return [(LW // 2 - total // 2 + x0, w) for x0, w in xs]


def s_tokens(t):
    img, d = grid_bg(t)
    sp = ease(prog(t, 0.6, 0.6))
    lay = token_layout(sp)
    for i, ((txt, col), (x, w)) in enumerate(zip(TOK, lay)):
        y = 300 + int(math.sin(t * 4 + i) * 3 * sp)
        if sp > 0.05:
            d.rectangle((x, y, x + w, y + 26), fill=col)
            ptext(img, x + 4, y + 6, txt.strip(), INK, 2)
        else:
            ptext(img, x + 4, y + 6, txt.strip(), WHITE, 2)
        k = prog(t, 1.6 + i * 0.2, 0.2)
        if k > 0:
            d.line((x + w // 2, y + 28, x + w // 2, y + 44), fill=GREY)
            ptext(img, x + w // 2, y + 48, IDS[i], col, 1, "c", bg=INK)
    hud(img, "STEP 1", "} SLOW MOTION", 0.12)
    callout(img, ["YOUR MESSAGE GETS", "CHOPPED INTO TOKENS"], 40, 200, 120, 298, k=prog(t, 0.6, 0.5))
    callout(img, ["EACH PIECE", "BECOMES A NUMBER"], 150, 420, 230, 360, k=prog(t, 2.2, 0.5))
    return img


def datacenter(d, img, t, x0=210):
    d.rectangle((x0, 250, x0 + 140, 460), fill=(40, 44, 70), outline=(70, 76, 110), width=2)
    d.rectangle((x0 + 50, 230, x0 + 90, 250), fill=(40, 44, 70))
    for rx in range(4):
        for ry in range(10):
            x = x0 + 10 + rx * 32; y = 262 + ry * 19
            d.rectangle((x, y, x + 26, y + 14), fill=(20, 22, 36))
            for k in range(3):
                on = (int(t * 8) + rx * 3 + ry * 5 + k) % 4
                d.point((x + 4 + k * 4, y + 6), fill=GREEN if on else (40, 80, 50))
    ptext(img, x0 + 70, 470, "DATA CENTER", GREY, 1, "c")


def s_travel(t):
    img, d = grid_bg(t, scroll=t * 60)
    stars(d, t)
    d.line((0, 360, 220, 360), fill=(80, 84, 120), width=3)
    datacenter(d, img, t)
    for i, (txt, col) in enumerate(TOK):
        p = ((t * 0.9) - i * 0.12)
        x = int(-30 + p * 280)
        if -30 < x < 230:
            d.rectangle((x, 352, x + 16, 368), fill=col)
            for k in range(1, 4): d.point((x - k * 4, 360), fill=col)
    # laptop icon left
    d.rectangle((10, 330, 50, 356), fill=(40, 42, 52)); d.rectangle((14, 334, 46, 352), fill=(255, 140, 60))
    d.polygon([(6, 358), (54, 358), (58, 364), (2, 364)], fill=(70, 72, 86))
    hud(img, "MILLISECONDS LATER", "}} FAST FORWARD", 0.25)
    callout(img, ["OFF TO A DATA CENTER", "FULL OF COMPUTERS"], 20, 470, 120, 362, k=prog(t, 0.4, 0.5))
    return img


def s_chips(t):
    img, d = grid_bg(t, col=(10, 22, 20), line=(20, 44, 40))
    d.rectangle((40, 170, 320, 470), fill=(30, 36, 34), outline=(120, 130, 110), width=3)
    for i in range(18):  # pins
        d.rectangle((52 + i * 15, 160, 58 + i * 15, 168), fill=(200, 170, 80))
        d.rectangle((52 + i * 15, 472, 58 + i * 15, 480), fill=(200, 170, 80))
    for gx in range(16):
        for gy in range(17):
            x = 52 + gx * 16; y = 182 + gy * 16
            wave = math.sin(gx * 0.6 + gy * 0.4 - t * 8)
            on = wave > 0.55
            d.rectangle((x, y, x + 12, y + 12), fill=YEL if on and wave > 0.85 else (TEAL if on else (40, 70, 64)))
    hud(img, "INSIDE THE CHIPS", "} SLOW MOTION", 0.4, "MATH")
    callout(img, ["THOUSANDS OF CHIPS", "MULTIPLY YOUR NUMBERS", "BILLIONS OF TIMES"], 30, 500, 180, 470, k=prog(t, 0.4, 0.6))
    return img


CANDS = [("SUNLIGHT", 62), ("THE", 21), ("BECAUSE", 9), ("BLUE", 4), ("BANANA", 0.1)]


def s_pick(t):
    img, d = grid_bg(t)
    ptext(img, LW // 2, 160, "NEXT PIECE?", WHITE, 3, "c")
    for i, (w, p) in enumerate(CANDS):
        y = 220 + i * 44
        k = ease(prog(t, 0.4 + i * 0.12, 0.6))
        ptext(img, 24, y + 8, w, WHITE if i else YEL, 2)
        bw = int(150 * p / 62 * k)
        d.rectangle((150, y + 6, 150 + max(2, bw), y + 22), fill=YEL if i == 0 else (90, 94, 130))
        ptext(img, 156 + bw, y + 11, (f"{p:g}%") if k > 0.6 else "", GREY)
    pk = prog(t, 2.2, 0.3)
    if pk > 0:
        d.rectangle((16, 216, 344, 250), outline=YEL if blink(t, 4) else ORA, width=2)
        y = int(lerp(228, 470, ease(prog(t, 2.7, 0.5))))
        if t > 2.7:
            d.rectangle((24, 460, 336, 500), fill=INK, outline=(60, 60, 90))
            ptext(img, 30, 466, "REPLY:", GREY)
            ptext(img, 30, 478, "SUNLIGHT" if t > 3.2 else "", YEL, 2)
            if t < 3.2: ptext(img, 24, y, "SUNLIGHT", YEL, 2)
    hud(img, "STEP 2", "} SLOW MOTION", 0.5, "GUESS")
    callout(img, ["IT PICKS A LIKELY", "NEXT PIECE"], 170, 540, 250, 500, k=prog(t, 3.0, 0.4))
    return img


def s_loop(t):
    img, d = grid_bg(t, scroll=t * 30)
    n = int(clamp(t / 3.4) * len(REPLY.split(" ")))
    words = REPLY.split(" ")[:n]
    lines = wrap_px(" ".join(words), 300, 2)
    d.rectangle((14, 180, 346, 200 + 18 * max(1, len(lines))), fill=INK, outline=(60, 60, 90))
    for i, l in enumerate(lines): ptext(img, 22, 188 + 18 * i, l, WHITE, 2)
    tok = 1 + int(clamp(t / 3.4) * 86)
    ptext(img, LW // 2, 470, f"TOKEN {tok}", YEL, 3, "c")
    for gx in range(8):  # mini chip flicker
        on = (gx + tok) % 3 == 0
        d.rectangle((92 + gx * 22, 520, 108 + gx * 22, 536), fill=YEL if on else (50, 54, 80))
    hud(img, "AGAIN AND AGAIN", "}} FAST FORWARD", 0.5 + 0.4 * clamp(t / 3.4))
    callout(img, ["ONE PIECE AT A TIME"], 90, 560, k=prog(t, 0.3, 0.4))
    return img


def s_back(t):
    n = int(clamp((t - 0.2) / 3.0) * len(REPLY))
    img = desk(t, chat_screen(PROMPT, sent=True, reply=REPLY[:n] + ("_" if n < len(REPLY) else "")))
    img = zoom_lowres(img, 1.3, 180, 345)
    hud(img, "BACK ON YOUR SCREEN", "} REAL SPEED", 1.0)
    callout(img, ["THAT'S WHY REPLIES", "TYPE OUT LIVE"], 80, 540, k=prog(t, 1.0, 0.5))
    return img


def s_outro(t):
    img = desk(t, chat_screen(PROMPT, sent=True, reply=REPLY))
    img = zoom_lowres(img, 1.3, 180, 345)
    img = Image.blend(img, Image.new("RGB", img.size, INK), 0.85)
    d = ImageDraw.Draw(img)
    a = prog(t, 0.1, 0.3)
    if a > 0:
        ptext(img, LW // 2, 200, "IT WRITES ONE", WHITE, 3, "c")
        ptext(img, LW // 2, 228, "PIECE AT A TIME", YEL, 3, "c")
        ptext(img, LW // 2, 262, "ONE GUESS AFTER ANOTHER", GREY, 1, "c")
    if t > 1.2:
        d.rectangle((24, 400, 336, 470), fill=INK, outline=WHITE)
        ptext(img, LW // 2, 408, "SEND THIS TO SOMEONE", WHITE, 2, "c")
        ptext(img, LW // 2, 426, "WHO THINKS AI IS TYPING", WHITE, 2, "c")
        ptext(img, LW // 2, 448, "FOLLOW FOR MORE", YEL, 2, "c")
    return img


SCENES = [(0.0, s_hook), (3.2, s_press), (6.4, s_tokens), (10.6, s_travel), (13.8, s_chips), (17.6, s_pick),
          (22.0, s_loop), (25.8, s_back), (30.0, s_outro)]
DUR = 37.0


def frame(t):
    for i, (st, fn) in enumerate(SCENES):
        nxt = SCENES[i + 1][0] if i + 1 < len(SCENES) else DUR + 1
        if t < nxt:
            img = fn(t - st)
            if t - st < 0.12 and i > 0:  # hard flash cut
                img = Image.blend(img, Image.new("RGB", img.size, WHITE), 0.6 * (1 - (t - st) / 0.12))
            return img
    return SCENES[-1][1](t - SCENES[-1][0])


def audio():
    tr = Track(DUR)
    tr.add(0, chiptune(DUR, bpm=118, root=57, seed=4, mood="up"), 0.55)
    ev = [(0.0, "rewind"), (0.3, "hit"), (0.9, "select"), (3.2, "zoom"), (5.0, "hit"), (6.4, "whoosh"), (7.0, "glitch")]
    ev += [(8.0 + i * 0.2, "coin") for i in range(6)] + [(10.6, "whoosh"), (10.9, "zoom"), (13.8, "power"), (17.6, "whoosh")]
    ev += [(18.0 + i * 0.12, "blip") for i in range(5)] + [(19.8, "select"), (20.3, "coin"), (22.0, "zoom")]
    ev += [(22.2 + i * 0.09, "tick") for i in range(37)] + [(25.8, "whoosh")]
    ev += [(26.0 + i * 0.1, "type") for i in range(30)] + [(30.0, "hit"), (31.2, "clear")]
    for at, n in ev: tr.add(at, sfx(n), 0.8)
    return tr.out()


CLIP = Clip("what_happens_when_you_hit_send", DUR, frame, LW, LH, "out_send", end_at=34.4)

if __name__ == "__main__":
    if sys.argv[1:2] == ["stills"]:
        print(CLIP.stills([float(x) for x in sys.argv[2:]]))
    else:
        print(CLIP.render(audio()))
