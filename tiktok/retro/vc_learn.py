"""Video C — WHAT LEARNING A SKILL DOES INSIDE YOUR BRAIN (8-bit, day counter, 270x480)."""
import sys, math
from retro import *

LW, LH = 270, 480
GRIDBG = (8, 20, 22); GRIDLN = (18, 40, 42); INK = (6, 8, 10); WHITE = (236, 240, 240); GREY = (120, 140, 140)
XRAY = (70, 200, 190); XRAY_D = (30, 90, 90); BRAIN = (240, 120, 130); BRAIN_D = (190, 70, 90)
TISSUE = (34, 10, 26); FIBER = (52, 18, 40); CELL = (230, 110, 140); CELL_D = (150, 50, 90); NUC = (90, 30, 70)
SIG = (255, 230, 90); MYELIN = (245, 235, 205); MYELIN_D = (200, 185, 150); BLUE = (90, 140, 255); GREEN = (110, 230, 130)
YEL = (255, 210, 80)


def grid(t=0):
    img = Image.new("RGB", (LW, LH), GRIDBG); d = ImageDraw.Draw(img)
    for x in range(0, LW, 18): d.line((x, 0, x, LH), fill=GRIDLN)
    for y in range(0, LH, 18): d.line((0, y, LW, y), fill=GRIDLN)
    return img, d


def day_tag(img, txt):
    ptext(img, 10, 26, "}}", WHITE, 2); ptext(img, 36, 26, txt, WHITE, 2)


def label(img, txt, x, y, tx, ty, k=1.0, col=WHITE, s=2):
    if k <= 0: return
    d = ImageDraw.Draw(img)
    txt = txt[: max(1, int(len(txt) * clamp(k * 1.5)))]
    d.line((x, y + 3, tx, ty), fill=WHITE)
    w = tw(txt, s)
    x0 = x - w - 4 if x > tx else x + 4
    x0 = max(2, min(LW - w - 2, x0))
    ptext(img, x0, y, txt, col, s, bg=INK, pad=2)


# ---------------------------------------------------------------- head / laptop (x-ray)
def head_scene(t, glow=0.0, typing_fast=False, bulb=False):
    img, d = grid(t)
    # head profile facing right (x-ray outline)
    d.ellipse((40, 60, 200, 230), fill=(14, 40, 42), outline=XRAY, width=3)
    d.polygon([(186, 140), (214, 176), (188, 184)], fill=(14, 40, 42), outline=XRAY)
    d.polygon([(70, 210), (190, 196), (176, 240), (110, 250)], fill=(14, 40, 42))
    d.line((190, 196, 176, 240), fill=XRAY, width=3)
    d.rectangle((96, 236, 150, 320), fill=(14, 40, 42), outline=XRAY, width=3)
    d.rectangle((99, 230, 147, 242), fill=(14, 40, 42))
    d.ellipse((150, 118, 166, 130), outline=XRAY, width=2)  # eye
    # brain inside
    bc = mixc(BRAIN_D, (255, 230, 120), glow)
    d.ellipse((62, 76, 176, 164), fill=bc)
    for i in range(6):
        d.arc((66 + i * 16, 82 + (i % 2) * 14, 100 + i * 16, 120 + (i % 2) * 14), 180, 360, fill=mixc(BRAIN_D, BRAIN, 0.4), width=2)
    d.arc((70, 110, 170, 160), 200, 340, fill=BRAIN_D, width=2)
    if glow > 0:
        r = random.Random(int(t * 10))
        for _ in range(int(30 * glow)):
            x, y = r.randrange(66, 172), r.randrange(80, 160); d.point((x, y), fill=SIG)
    # desk + laptop
    d.rectangle((0, 360, LW, 368), fill=(60, 80, 80))
    d.polygon([(150, 300), (250, 300), (240, 360), (140, 360)], fill=(40, 50, 54), outline=XRAY)
    d.rectangle((150, 352, 262, 360), fill=(70, 90, 94))
    # arm + hand typing
    hx = 200 + (int(t * (16 if typing_fast else 3)) % 2) * 4
    d.line((124, 300, hx - 8, 348), fill=(14, 40, 42), width=10); d.line((124, 300, hx - 8, 348), fill=XRAY)
    d.ellipse((hx - 14, 340, hx + 6, 354), fill=(14, 40, 42), outline=XRAY)
    if bulb:
        by = 30 + int(3 * math.sin(t * 6))
        d.ellipse((196, by, 226, by + 30), fill=YEL); d.rectangle((204, by + 28, 218, by + 38), fill=(160, 160, 170))
        for k in range(8):
            a = k * math.pi / 4 + t
            d.line((211 + 20 * math.cos(a), by + 15 + 20 * math.sin(a), 211 + 26 * math.cos(a), by + 15 + 26 * math.sin(a)), fill=YEL)
    elif not typing_fast and t > 0.3:
        ptext(img, 216, 70 + int(2 * math.sin(t * 5)), "?", WHITE, 3); ptext(img, 236, 50, "?", GREY, 2)
    return img


# ---------------------------------------------------------------- neuron field
def tissue(t, tint=None):
    img = Image.new("RGB", (LW, LH), TISSUE); d = ImageDraw.Draw(img)
    r = random.Random(11)
    for i in range(40):  # background fibers
        x = r.randrange(-40, LW); y = r.randrange(LH)
        d.line((x, y, x + r.randrange(30, 90), y + r.randrange(-20, 20)), fill=FIBER, width=2)
    for i in range(14):  # faint far neurons
        x, y = r.randrange(LW), r.randrange(LH)
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(60, 22, 46))
    if tint:
        img = Image.blend(img, Image.new("RGB", img.size, tint), 0.35); d = ImageDraw.Draw(img)
    return img, d


def branches(d, x, y, seed, n=6, length=40, col=CELL_D, w=2):
    r = random.Random(seed)
    for i in range(n):
        a = r.uniform(0, 2 * math.pi); px, py = x, y
        for s in range(5):
            a += r.uniform(-0.5, 0.5); L = length / 5
            nx, ny = px + L * math.cos(a), py + L * math.sin(a)
            d.line((px, py, nx, ny), fill=col, width=max(1, w - s // 2))
            if s == 2:
                b = a + r.choice([-0.9, 0.9]); d.line((nx, ny, nx + 10 * math.cos(b), ny + 10 * math.sin(b)), fill=col)
            px, py = nx, ny


def neuron(d, x, y, seed, r=16, glow=0.0):
    branches(d, x, y, seed)
    col = mixc(CELL, SIG, glow)
    d.ellipse((x - r, y - r, x + r, y + r), fill=col, outline=CELL_D, width=2)
    d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=NUC)


def path_pts(a, b, wav=10, n=40, phase=0):
    return [(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n) + wav * math.sin(i / n * math.pi * 2 + phase)) for i in range(n + 1)]


def poly_at(pts, u):
    u = clamp(u); i = min(len(pts) - 2, int(u * (len(pts) - 1))); f = u * (len(pts) - 1) - i
    return (lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f))


def draw_path(d, pts, upto=1.0, col=CELL_D, w=3, dashed=False):
    n = int((len(pts) - 1) * clamp(upto))
    for i in range(n):
        if dashed and i % 3 == 2: continue
        d.line((pts[i], pts[i + 1]), fill=col, width=w)


def spark(d, p, size=4, trail=None):
    if trail:
        for k, q in enumerate(trail): d.rectangle((q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1), fill=mixc(TISSUE, SIG, 1 - k / len(trail)))
    x, y = p
    d.rectangle((x - size, y - 1, x + size, y + 1), fill=SIG); d.rectangle((x - 1, y - size, x + 1, y + size), fill=SIG)
    d.rectangle((x - 2, y - 2, x + 2, y + 2), fill=WHITE)


A = (60, 170); B = (210, 330)
AX = path_pts(A, B, 14)


def run_spark(d, t, start, speed, stop_at=1.0, myelin=False):
    u = (t - start) * speed
    if u < 0 or u > stop_at + 0.05: return None
    if myelin:  # saltatory: jump node to node
        u = math.floor(u * 6) / 6 + (u * 6 % 1 > 0.7) * (1 / 6) * ((u * 6 % 1 - 0.7) / 0.3)
    u = min(u, stop_at)
    trail = [poly_at(AX, max(0, u - k * 0.02)) for k in range(1, 8)]
    spark(d, poly_at(AX, u), trail=trail)
    return u


def s_hook(t):
    img = head_scene(t)
    z = 1 + 2.4 * ease(prog(t, 1.4, 1.5))
    img = zoom_lowres(img, z, 118, 120)
    if t < 1.5:
        ptext(img, LW // 2, 14, "WATCH YOUR BRAIN", WHITE, 2, "c", bg=INK, pad=3)
        ptext(img, LW // 2, 34, "LEARN A SKILL", YEL, 2, "c", bg=INK, pad=3)
        ptext(img, LW // 2, 400, "DAY 0", WHITE, 3, "c")
        ptext(img, LW // 2, 428, "LEARNING SOMETHING NEW", YEL, 1, "c")
    return img


def s_day0(t):
    img, d = tissue(t)
    draw_path(d, AX, 0.55, CELL_D, 2, dashed=True)
    neuron(d, *A, 1); neuron(d, *B, 2)
    u = run_spark(d, t, 0.6, 0.35, stop_at=0.5)
    if u is not None and u >= 0.5 and (t * 10) % 2 < 1:
        p = poly_at(AX, 0.5); d.text((p[0] + 4, p[1] - 10), "x", fill=(200, 80, 80))
    day_tag(img, "DAY 0")
    label(img, "SIGNAL", 200, 140, *poly_at(AX, clamp((t - 0.6) * 0.35, 0, 0.5)), k=prog(t, 0.9, 0.4))
    label(img, "WEAK LINK", 40, 300, *poly_at(AX, 0.52), k=prog(t, 2.4, 0.4))
    if t > 3.2: ptext(img, LW // 2, 420, "IT FIZZLES OUT", WHITE, 2, "c", bg=INK, pad=3)
    return img


def s_day1(t):
    img, d = tissue(t)
    grow = 0.55 + 0.45 * ease(prog(t, 0.8, 2.2))
    draw_path(d, AX, grow, CELL_D, 2)
    tip = poly_at(AX, grow)
    if grow < 1: d.ellipse((tip[0] - 3, tip[1] - 3, tip[0] + 3, tip[1] + 3), fill=CELL)
    neuron(d, *A, 1); neuron(d, *B, 2, glow=1.0 if t > 3.4 and t < 3.8 else 0)
    run_spark(d, t, 0.4, 0.3, stop_at=grow)
    day_tag(img, "DAY 1  PRACTICE")
    label(img, "NEW BRANCH", 230, 220, *tip, k=prog(t, 1.0, 0.4))
    if t > 3.0: ptext(img, LW // 2, 420, "IT REACHES!", GREEN, 2, "c", bg=INK, pad=3)
    return img


def s_sleep(t):
    img, d = tissue(t, tint=(10, 10, 60))
    thick = 2 + int(2 * ease(prog(t, 0.8, 2.0)))
    draw_path(d, AX, 1, CELL, thick)
    neuron(d, *A, 1); neuron(d, *B, 2)
    r = random.Random(int(t * 6))
    for _ in range(6):
        p = poly_at(AX, r.random()); d.point((p[0] + r.randrange(-6, 6), p[1] + r.randrange(-6, 6)), fill=WHITE)
    d.ellipse((200, 40, 230, 70), fill=(240, 230, 190)); d.ellipse((212, 36, 240, 64), fill=(30, 20, 70))
    for i in range(3):
        ph = (t * 0.5 + i / 3) % 1
        ptext(img, 180 + i * 12, int(90 - 30 * ph), "Z", WHITE, 1 + i % 2, alpha=1 - ph)
    day_tag(img, "NIGHT 1  SLEEP")
    if t > 1.0: ptext(img, LW // 2, 420, "SLEEP LOCKS IT IN", YEL, 2, "c", bg=INK, pad=3)
    return img


def myelin(d, k):
    n = 6
    for i in range(n):
        if k < (i + 1) / n * 0.999 + 0.001 and k < i / n + 0.08: continue
        u0, u1 = i / n + 0.03, (i + 1) / n - 0.03
        for j in range(8):
            p = poly_at(AX, lerp(u0, u1, j / 7))
            d.rectangle((p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5), fill=MYELIN if j % 2 else MYELIN_D)


def s_myelin(t):
    img, d = tissue(t)
    draw_path(d, AX, 1, CELL, 3)
    myelin(d, ease(prog(t, 0.4, 1.6)))
    neuron(d, *A, 1); neuron(d, *B, 2)
    if t > 2.0:
        u = run_spark(d, (t - 2.0) % 1.0 + 2.0, 2.0, 1.4, myelin=True)
    day_tag(img, "WEEK 2")
    label(img, "MYELIN", 60, 300, *poly_at(AX, 0.6), k=prog(t, 0.8, 0.4), col=MYELIN, s=2)
    if t > 2.0:
        ptext(img, LW // 2, 410, "INSULATION =", WHITE, 2, "c", bg=INK, pad=3)
        ptext(img, LW // 2, 430, "FASTER SIGNALS", YEL, 2, "c", bg=INK, pad=3)
    return img


NET = [(40, 80), (130, 60), (230, 100), (70, 200), (170, 190), (250, 250), (30, 320), (120, 300), (210, 380), (80, 420), (180, 450)]
EDGES = [(0, 1), (1, 2), (0, 3), (1, 4), (2, 5), (3, 4), (4, 5), (3, 6), (4, 7), (5, 8), (6, 7), (7, 8), (6, 9), (7, 9), (8, 10), (9, 10), (3, 7), (1, 3)]


def network(t, strength, highway=False):
    img, d = tissue(t)
    for k, (i, j) in enumerate(EDGES):
        if k / len(EDGES) > strength: continue
        pts = path_pts(NET[i], NET[j], 5, 20, k)
        hw = highway and k in (1, 4, 6, 11, 14)
        draw_path(d, pts, 1, MYELIN_D if hw else CELL, 5 if hw else 2)
        sp = (t * (1.6 if hw else 0.7) + k * 0.37) % 1
        p = poly_at(pts, sp); spark(d, p, 3 if not hw else 4)
    for k, (x, y) in enumerate(NET):
        d.ellipse((x - 10, y - 10, x + 10, y + 10), fill=CELL, outline=CELL_D, width=2); d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=NUC)
    return img, d


def s_paths(t):
    img, d = network(t, 0.3 + 0.7 * ease(prog(t, 0.2, 2.5)))
    day_tag(img, "WEEK 3")
    if t > 1.0: ptext(img, LW // 2, 236, "MORE PATHS", YEL, 2, "c", bg=INK, pad=3)
    return img


def s_highway(t):
    img, d = network(t, 1.0, highway=True)
    day_tag(img, "DAY 30")
    if t > 0.8:
        ptext(img, LW // 2, 226, "SIGNAL", WHITE, 3, "c", bg=INK, pad=3)
        ptext(img, LW // 2, 254, "HIGHWAY", SIG, 3, "c", bg=INK, pad=3)
    if t > 2.0: ptext(img, LW // 2, 286, "IT FEELS EASY NOW", GREEN, 1, "c", bg=INK, pad=3)
    return img


def s_unlock(t):
    img = head_scene(t, glow=1.0, typing_fast=True, bulb=t > 0.8)
    z = 3.4 - 2.4 * ease(prog(t, 0, 0.9))
    img = zoom_lowres(img, z, 118, 120)
    if t > 1.2:
        ptext(img, LW // 2, 400, "SKILL", YEL, 3, "c")
        ptext(img, LW // 2, 426, "UNLOCKED", YEL if blink(t, 4) else WHITE, 3, "c")
    return img


def s_outro(t):
    img = head_scene(t, glow=1.0, typing_fast=True, bulb=True)
    img = Image.blend(img, Image.new("RGB", img.size, INK), 0.8)
    ptext(img, LW // 2, 120, "SKILLS AREN'T", WHITE, 3, "c")
    ptext(img, LW // 2, 146, "TALENT.", WHITE, 3, "c")
    if t > 0.8:
        ptext(img, LW // 2, 182, "THEY'RE", YEL, 3, "c"); ptext(img, LW // 2, 208, "WIRING.", YEL, 3, "c")
    if t > 1.6:
        ptext(img, LW // 2, 270, "WHAT ARE YOU", WHITE, 2, "c", bg=(30, 60, 60), pad=4)
        ptext(img, LW // 2, 290, "LEARNING RIGHT NOW?", WHITE, 2, "c", bg=(30, 60, 60), pad=4)
        ptext(img, LW // 2, 314, "COMMENT IT", XRAY, 2, "c")
    return img


SCENES = [(0.0, s_hook), (3.0, s_day0), (7.6, s_day1), (11.8, s_sleep), (15.4, s_myelin), (19.8, s_paths),
          (23.4, s_highway), (27.2, s_unlock), (30.4, s_outro)]
DUR = 36.0


def frame(t):
    for i, (st, fn) in enumerate(SCENES):
        nxt = SCENES[i + 1][0] if i + 1 < len(SCENES) else DUR + 1
        if t < nxt:
            img = fn(t - st)
            if 0 < i and t - st < 0.1:
                img = Image.blend(img, Image.new("RGB", img.size, WHITE), 0.5)
            return img


def audio():
    tr = Track(DUR)
    tr.add(0, chiptune(DUR, bpm=126, root=55, prog_=((0, 4, 7), (-3, 0, 4), (-7, -3, 0), (-5, -1, 2)), mood="up", seed=21), 0.5)
    ev = [(0.2, "blip"), (1.4, "zoom"), (3.0, "whoosh"), (3.6, "spark"), (6.0, "down"), (7.6, "blip2"), (8.4, "spark"),
          (11.0, "coin"), (11.8, "whoosh"), (12.3, "heart"), (13.5, "heart"), (15.4, "blip2")]
    ev += [(15.8 + i * 0.27, "blip") for i in range(6)] + [(17.8, "power"), (19.8, "whoosh")]
    ev += [(20.2 + i * 0.3, "tick") for i in range(9)] + [(23.4, "zoom"), (24.4, "spark"), (27.2, "whoosh"), (28.2, "clear"),
                                                         (30.4, "hit"), (31.2, "hit"), (32.0, "select")]
    for at, n in ev: tr.add(at, sfx(n), 0.8)
    return tr.out()


CLIP = Clip("learning_a_skill_inside_your_brain", DUR, frame, LW, LH, "out_learn", end_at=33.6)

if __name__ == "__main__":
    if sys.argv[1:2] == ["stills"]:
        print(CLIP.stills([float(x) for x in sys.argv[2:]]))
    else:
        print(CLIP.render(audio()))
