"""Video 2 — skit: same AI, same question, Person A vs Person B."""
import math
from engine import *

ACC = TEAL
GREY_A = (120, 115, 140)


def hook(c):
    t = c.t
    k = ease_out(prog(t, 0.05, 0.3))
    # split screen panels slide in from both sides
    card(c.img, lerp(-300, 280, k), 640, 480, 820, fill=(60, 56, 80), r=40, shadow=True)
    card(c.img, lerp(W + 300, 800, k), 640, 480, 820, fill=(30, 80, 70), r=40, shadow=True)
    c.text("PERSON A", 60, WHITE, lerp(-300, 280, k), 310)
    c.text("PERSON B", 60, WHITE, lerp(W + 300, 800, k), 310)
    c.emoji("😐", 200, lerp(-300, 280, k), 450)
    c.emoji("😎", 200, lerp(W + 300, 800, k), 450)
    tv = c.w("same", -0.05)
    v = prog(t, tv, 0.22)
    if t > tv:
        c.text("VS", 220, YELLOW, W / 2, 680, lerp(3, 1, ease_out(v)), stroke=14, rot=-8)
        c.shake = 28 * (1 - prog(t, tv, 0.45)); c.flash = 1 - prog(t, tv, 0.12)
        c.zoom = 1 + 0.1 * (1 - ease_out(prog(t, tv, 0.5)))
    d = pop(t, c.w("different"))
    c.emoji("😴", 140, 280, 880, d, rot=-10)
    c.emoji("🤩", 160, 800, 880, d * (1 + 0.08 * math.sin(t * 10)), rot=10)
    c.text("same question", 50, GREY, 280, 980, pop(t, c.w("question")), weight="xbold")
    c.text("same question", 50, GREY, 800, 980, pop(t, c.w("question")), weight="xbold")


def a_types(c):
    t = c.t
    card(c.img, W / 2, 245, 400, 90, fill=GREY_A, r=45, scale=pop(t, 0), shadow=False)
    c.text("PERSON A", 46, WHITE, W / 2, 245, pop(t, 0))
    chat_panel(c.img, 80, 320, 920, 800, [
        dict(role="user", start=c.w("write"), cps=14, text="write me a cover letter"),
    ], t, title="Person A's chat")


def a_gets(c):
    t = c.t
    card(c.img, W / 2, 245, 400, 90, fill=GREY_A, r=45, shadow=False)
    c.text("PERSON A", 46, WHITE, W / 2, 245)
    chat_panel(c.img, 80, 320, 920, 800, [
        dict(role="user", start=-5, text="write me a cover letter"),
        dict(role="ai", start=0.0, think=0.4, cps=40, text="Dear Sir or Madam,\n\nI am writing to express my interest in the "
             "position at your company. I am a hard-working and motivated individual with a passion for success. "
             "I believe I would be a great fit for your team..."),
    ], t, title="Person A's chat")
    tb = c.w("boring")
    a = pop(t, tb, 0.3)
    if a:
        sc = a * (1.8 - 0.8 * ease_out(prog(t, tb, 0.2)))
        card(c.img, W / 2, 760, 700, 230, fill=RED, r=30, scale=sc, rot=-10)
        c.text("BORING", 140, WHITE, W / 2 - 70, 760, sc, rot=-10)
        c.emoji("😴", 130, W / 2 + 230, 735, sc, rot=-10)
        if t < tb + 0.35: c.shake = 16
    for i in range(3):  # floating zzz
        ph = (t * 0.5 + i / 3) % 1
        if t > tb:
            c.text("z", 60 + 20 * i, (200, 200, 230), 860 + 40 * math.sin(ph * 6 + i), 640 - 260 * ph, 1, 1 - ph)


def b_types(c):
    t = c.t
    card(c.img, W / 2, 245, 400, 90, fill=(30, 150, 120), r=45, scale=pop(t, 0), shadow=False)
    c.text("PERSON B", 46, WHITE, W / 2, 245, pop(t, 0))
    chat_panel(c.img, 80, 320, 920, 800, [
        dict(role="user", start=0.3, cps=48, color=TEAL,
             text="Write a cover letter for a barista job. I'm 17 with no work experience, but I post latte art videos "
                  "to 2,000 followers. Keep it under 150 words and make it friendly."),
    ], t, title="Person B's chat")


def b_gets(c):
    t = c.t
    card(c.img, W / 2, 245, 400, 90, fill=(30, 150, 120), r=45, shadow=False)
    c.text("PERSON B", 46, WHITE, W / 2, 245)
    chat_panel(c.img, 80, 320, 920, 800, [
        dict(role="user", start=-5, color=TEAL, text="Write a cover letter for a barista job. I'm 17 with no work experience, "
             "but I post latte art videos to 2,000 followers. Keep it under 150 words and make it friendly."),
        dict(role="ai", start=0.0, think=0.3, cps=55, color=(40, 90, 70),
             text="Hi! I'm a 17-year-old coffee lover who has spent the last year perfecting latte art and sharing it "
                  "with 2,000 followers. I'd love to bring that same care to your counter..."),
    ], t, title="Person B's chat")
    tb = c.w("person")
    a = pop(t, tb, 0.3)
    if a:
        sc = a * (1.8 - 0.8 * ease_out(prog(t, tb, 0.2)))
        card(c.img, W / 2, 1000, 640, 200, fill=GREEN, r=30, scale=sc, rot=8)
        c.text("HIRED", 130, BLACK, W / 2 - 60, 1000, sc, rot=8)
        c.emoji("✅", 110, W / 2 + 200, 985, sc, rot=8)
        if t < tb + 0.3: c.shake = 12
        for i in range(10):  # confetti
            ph = prog(t, tb, 1.4)
            ang = i * 2 * math.pi / 10
            c.emoji(["🎉", "⭐", "✨"][i % 3], 60, W / 2 + 480 * ph * math.cos(ang), 1000 + 480 * ph * math.sin(ang) + 300 * ph * ph,
                    1, 1 - ph, rot=360 * ph)


def lesson(c):
    t = c.t
    c.text("The AI didn't change.", 64, GREY, W / 2, 320, pop(t, 0.1), weight="xbold")
    c.text("The DETAILS did.", 104, YELLOW, W / 2, 440, pop(t, c.w("details")), stroke=8, rot=-2)
    chips = [("who", "👤", "WHO you are", PINK), ("want", "🎯", "WHAT you want", TEAL),
             ("long", "📏", "HOW LONG", ORANGE), ("tone", "🎤", "WHAT TONE", BLUE)]
    for i, (w, e, label, col) in enumerate(chips):
        a = pop(t, c.w(w))
        y = 620 + i * 140
        x = W / 2 + (1 - ease_out(prog(t, c.w(w), 0.3))) * (500 if i % 2 else -500)
        card(c.img, x, y, 760, 112, fill=col, r=56, scale=a)
        c.emoji(e, 72, x - 300, y, a)
        c.text(label, 56, BLACK, x + 30, y, a)


def outro(c):
    t = c.t
    c.narr = "big"; c.wave = ease_out(prog(t, 0.0, 0.4)); c.hype = 0.7
    f = pop(t, 0.2)
    card(c.img, W / 2, 150, 620, 90, fill=ACC, r=45, scale=f, shadow=False)
    c.text("FOLLOW FOR MORE AI TIPS", 40, BLACK, W / 2, 150, f)
    c.text("Be honest...", 80, WHITE, W / 2, 310, pop(t, 0.1), stroke=6)
    c.text("Which one are YOU?", 76, YELLOW, W / 2, 420, pop(t, c.w("are")), stroke=6)
    for i, (lab, col, w) in enumerate((("A", GREY_A, "a"), ("B", (30, 160, 120), "b"))):
        a = pop(t, c.w(w))
        x = 300 + i * 480
        pulse = 1 + 0.06 * math.sin(t * 8 + i * 3)
        card(c.img, x, 680, 360, 360, fill=col, r=60, scale=a * pulse, outline=WHITE, width=6)
        c.text(lab, 240, WHITE, x, 665, a * pulse, stroke=8)
    b = pop(t, c.w("comment"))
    c.text("Comment A or B", 62, WHITE, W / 2, 930, b, stroke=6)
    c.emoji("👇", 110, W / 2, 1030 + 20 * math.sin(t * 9), b)


SEGMENTS = [
    dict(say="Same AI. Same question. Totally different results.", scene=hook, lead=0.45, header=False,
         sfx=[(0.05, "whoosh"), ("same", "boom"), ("question", "hit", 0.6), ("different", "pop"), ("results", "riser", 0.5)],
         whoosh=False),
    dict(say="Person A types: write me a cover letter.", scene=a_types,
         sfx=[(0.0, "pop")] + [(("write", i / 14), "click", 0.8) for i in range(23)]),
    dict(say="And gets this. Dear Sir or Madam, I am writing to express my interest. Boring. Nobody's hiring that.",
         scene=a_gets, sfx=[("boring", "stamp"), ("boring", "fail", 0.8)]),
    dict(say="Person B types this.", scene=b_types, min=4.2,
         sfx=[(0.0, "pop")] + [(0.3 + i * 0.065, "click", 0.7) for i in range(60)]),
    dict(say="And gets a letter that's specific, confident, and actually sounds like a real person.",
         scene=b_gets, sfx=[("person", "stamp"), ("person", "success"), ("person", "cash", 0.7)], pad=0.7),
    dict(say="The AI didn't change. The details did. Tell it who you are, what you want, how long, and what tone.",
         scene=lesson, sfx=[("details", "hit", 0.8), ("who", "pop"), ("want", "pop"), ("long", "pop"), ("tone", "pop")]),
    dict(say="So be honest. Are you person A, or person B? Comment A or B below.", scene=outro, header=False,
         cap_y=1140, pad=1.3, sfx=[("a", "pop"), ("b", "pop"), ("comment", "ding")]),
]

VIDEO = Video("person_a_vs_person_b", SEGMENTS, accent=ACC, tag="AI SKIT")

if __name__ == "__main__":
    main(VIDEO)
