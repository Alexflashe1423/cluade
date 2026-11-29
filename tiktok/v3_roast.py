"""Video 3 — make AI roast your work instead of asking 'is this good?'."""
import math
from engine import *

ACC = (255, 95, 60)


def flames(c, y0, n=9, size=110, alpha=1.0):
    for i in range(n):
        x = 60 + i * (W - 120) / (n - 1)
        h = math.sin(c.gt * 7 + i * 1.7)
        c.emoji("🔥", size, x, y0 - 25 * h, alpha * (0.9 + 0.15 * h))


def hook(c):
    t = c.t
    c.zoom = 1 + 0.12 * (1 - ease_out(prog(t, 0.05, 0.5)))
    # resume page
    a = pop(t, 0.05, 0.3)
    wob = 4 * math.sin(t * 20) * (1 if t > c.w("roast") else 0)
    card(c.img, W / 2, 620, 560, 720, fill=(245, 242, 236), r=20, scale=a, rot=wob)
    if a > 0.9:
        c.text("RESUME", 64, (40, 40, 50), W / 2, 330, 1, rot=wob)
        for i in range(9):
            c.d.rounded_rectangle((W / 2 - 220, 410 + i * 62, W / 2 + 220 - (i % 3) * 70, 430 + i * 62), 10, fill=(200, 196, 205))
    tr = c.w("roast")
    if t > tr:
        flames(c, 1000, alpha=ease_out(prog(t, tr, 0.3)))
        c.flash = 1 - prog(t, tr, 0.12)
        c.shake = 22 * (1 - prog(t, tr, 0.6))
        s = prog(t, tr, 0.25)
        c.text("ROASTED", 190, YELLOW, W / 2, 620, lerp(3, 1, ease_out(s)), stroke=14, rot=-10)
    tb = c.w("brutal")
    if t > tb:
        c.emoji("💀", 170, W / 2 + 300, 380, pop(t, tb), rot=15 * math.sin(t * 6))
        c.shake = max(c.shake, 14 * (1 - prog(t, tb, 0.4)))


def yes_man(c):
    t = c.t
    chat_panel(c.img, 80, 220, 920, 760, [
        dict(role="user", start=0.2, cps=22, text="Is my resume good?"),
        dict(role="ai", start=c.w("good", 0.3), think=0.3, cps=75,
             text="Great job! Your resume looks amazing and very professional! You should feel proud!"),
    ], t)
    a = pop(t, c.w("yes"))
    if a:
        for i, x in enumerate((180, 540, 900)):
            c.emoji("👏", 110, x, 1060 + 15 * math.sin(t * 14 + i), a)


def useless(c):
    t = c.t
    c.emoji("👍", 340, W / 2, 560, pop(t, 0.05))
    tx = c.w("help", -0.1)
    if t > tx:
        k = ease_out(prog(t, tx, 0.2))
        c.d.line([(W / 2 - 230, 330), (W / 2 - 230 + 460 * k, 330 + 460 * k)], fill=RED, width=44)
        c.d.line([(W / 2 + 230, 330), (W / 2 + 230 - 460 * k, 330 + 460 * k)], fill=RED, width=44)
        if t < tx + 0.3: c.shake = 14
    c.text("Nice... but USELESS", 80, WHITE, W / 2, 940, pop(t, c.w("job")), stroke=7)


def ask_like_this(c):
    t = c.t
    c.text("Ask it like THIS", 96, YELLOW, W / 2, 560, pop(t, 0.05), stroke=8, rot=-3)
    c.emoji("👇", 160, W / 2, 780 + 25 * math.sin(t * 9), pop(t, 0.3))


def the_prompt(c):
    t = c.t
    glow = 0.5 + 0.5 * math.sin(t * 5)
    card(c.img, W / 2, 660, 960, 700, fill=PANEL, r=40, outline=mix(ACC, YELLOW, glow), width=8, scale=pop(t, 0))
    c.text("COPY THIS PROMPT", 44, ACC, W / 2, 360, pop(t, 0.1))
    full = ("Act like a tough hiring manager. Give me the 3 biggest problems with my resume, "
            "and how to fix each one.")
    n = int(len(full) * clamp((t - 0.2) / max(0.1, c.seg["vo_dur"] * 0.8)))
    c.block("“" + full[:n] + "”", 60, WHITE, W / 2, 690, 840, weight="xbold")
    c.emoji("🔥", 90, W / 2 - 400, 340, 1 + 0.1 * math.sin(t * 8))
    c.emoji("🔥", 90, W / 2 + 400, 340, 1 + 0.1 * math.sin(t * 8 + 1))


def fixes(c):
    t = c.t
    c.text("REAL feedback", 84, YELLOW, W / 2, 270, pop(t, 0.05), stroke=7)
    rows = [("numbers", "add", "No numbers", "\"Served 80+ customers a day\""),
            ("long", "cut", "2 pages long", "Cut it to 1 page"),
            ("summary", "make", "Boring summary", "2 sharp lines about YOU")]
    for i, (w1, w2, bad, good) in enumerate(rows):
        y = 470 + i * 240
        a = pop(t, c.w(w1))
        flipped = t > c.w(w2)
        k = ease_out(prog(t, c.w(w2), 0.25))
        sy = abs(math.cos(k * math.pi)) if 0 < k < 1 else 1
        col = GREEN if (flipped and k > 0.5) else RED
        card(c.img, W / 2, y, 920, 200 * max(0.05, sy), fill=PANEL2, r=30, scale=a, outline=col, width=5)
        if sy > 0.3 and a > 0.5:
            if flipped and k > 0.5:
                c.emoji("✅", 80, 140, y, a)
                c.block(good, 50, WHITE, W / 2 + 50, y, 760, a, weight="xbold", align="left")
            else:
                c.emoji("❌", 80, 140, y, a)
                c.block(bad, 56, (255, 170, 170), W / 2 + 50, y, 760, a, weight="xbold", align="left")


def anything(c):
    t = c.t
    c.text("Works on ANYTHING", 86, WHITE, W / 2, 280, pop(t, 0.05), stroke=7)
    items = [("essays", "📝", "Essays", PINK), ("business", "💼", "Business ideas", TEAL),
             ("videos", "🎬", "Your videos", YELLOW), ("code", "💻", "Your code", BLUE)]
    for i, (w, e, lab, col) in enumerate(items):
        tw = c.w(w)
        k = ease_out(prog(t, tw, 0.35))
        y = 460 + i * 160
        x = lerp(W + 500 if i % 2 == 0 else -500, W / 2, k)
        if t > tw:
            card(c.img, x, y, 720, 125, fill=col, r=62, rot=(i % 2 * 2 - 1) * 3)
            c.emoji(e, 80, x - 270, y, 1, rot=(i % 2 * 2 - 1) * 3)
            c.text(lab, 58, BLACK, x + 40, y, 1, rot=(i % 2 * 2 - 1) * 3)
    if t > c.w("code"):
        flames(c, 1130, n=7, size=90, alpha=ease_out(prog(t, c.w("code"), 0.4)))


def outro(c):
    t = c.t
    c.narr = "big"; c.wave = ease_out(prog(t, 0.0, 0.4)); c.hype = 0.7
    f = pop(t, 0.2)
    card(c.img, W / 2, 150, 620, 90, fill=ACC, r=45, scale=f, shadow=False)
    c.text("FOLLOW FOR MORE AI TIPS", 40, BLACK, W / 2, 150, f)
    a = pop(t, 0.1)
    card(c.img, W / 2, 470, 940, 420, fill=PANEL, r=44, scale=a, outline=ACC, width=6)
    c.emoji("🔥", 120, W / 2, 330, a * (1 + 0.08 * math.sin(t * 8)))
    c.block("What should I make AI roast next?", 76, WHITE, W / 2, 500, 820, a, weight="black")
    b = pop(t, c.w("drop"))
    for i, (txt, x, y) in enumerate((("my essay", 250, 800), ("my TikTok", 790, 820), ("my business plan", 520, 950))):
        s = pop(t, c.w("drop", 0.15 + i * 0.25))
        card(c.img, x, y + 8 * math.sin(t * 3 + i), 40 + font(44, "xbold").getlength(txt) + 60, 96, fill=PANEL2, r=48, scale=s)
        c.text(txt, 44, WHITE, x, y + 8 * math.sin(t * 3 + i), s, weight="xbold")
    c.emoji("👇", 100, W / 2 + 380, 1060 + 18 * math.sin(t * 9), b)


SEGMENTS = [
    dict(say="I asked AI to roast my resume. And it was brutal.", scene=hook, lead=0.35, header=False, whoosh=False,
         sfx=[(0.05, "whoosh"), ("roast", "boom"), ("brutal", "hit"), ("brutal", "scratch", 0.6)]),
    dict(say="Here's the problem. If you ask AI, is this good? It almost always says yes.", scene=yes_man,
         sfx=[((0.2 + i / 22), "click", 0.8) for i in range(18)] + [(("good", 0.6), "pop"), ("yes", "ding", 0.6)]),
    dict(say="That feels nice, but it doesn't help you get the job.", scene=useless,
         sfx=[(0.05, "pop"), ("help", "scratch"), ("help", "hit", 0.6)]),
    dict(say="Instead, ask it like this.", scene=ask_like_this, sfx=[(0.05, "riser", 0.5)], pad=0.3),
    dict(say="Act like a tough hiring manager. Give me the three biggest problems with my resume, and how to fix each one.",
         scene=the_prompt, speed=1.05, sfx=[(0.1, "pop"), ("one", "ding")], pad=0.5),
    dict(say="Now you get real feedback. No numbers? Add them. Too long? Cut it to one page. Boring summary? Make it two sharp lines.",
         scene=fixes, sfx=[("numbers", "fail", 0.5), ("add", "success", 0.7), ("long", "pop"), ("cut", "success", 0.7),
                           ("summary", "pop"), ("make", "success", 0.7)], pad=0.5),
    dict(say="And this works on anything. Essays, business ideas, your videos, even your code.", scene=anything,
         sfx=[("essays", "whoosh"), ("business", "whoosh"), ("videos", "whoosh"), ("code", "whoosh"), ("code", "boom", 0.5)]),
    dict(say="So, what should I make AI roast next? Drop it in the comments.", scene=outro, header=False, cap_y=1150,
         pad=1.4, sfx=[(0.1, "pop"), ("drop", "pop"), (("drop", 0.4), "pop"), (("drop", 0.65), "pop"), ("comments", "ding")]),
]

VIDEO = Video("make_ai_roast_your_work", SEGMENTS, accent=ACC, tag="AI TIP")

if __name__ == "__main__":
    main(VIDEO)
