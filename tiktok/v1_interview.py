"""Video 1 — 'Stop writing long prompts': make the AI interview you first."""
import math
from engine import *

ACC = ORANGE


def hook(c):
    t = c.t
    k = prog(t, 0.05, 0.28)
    c.zoom = 1 + 0.12 * (1 - ease_out(prog(t, 0.05, 0.5)))
    c.shake = 26 * (1 - prog(t, 0.2, 0.55)) if t > 0.2 else 0
    c.flash = 1 - prog(t, 0.18, 0.25) if t > 0.18 else 0
    sc = lerp(3.2, 1, ease_out(k)) if t > 0.05 else 0
    c.emoji("🛑", 360, W / 2, 470, sc * (1 + 0.04 * math.sin(t * 8)), rot=6 * math.sin(t * 5))
    c.text("STOP", 230, WHITE, W / 2, 800, pop(t, 0.25), stroke=12, rot=-4)
    c.text("typing long prompts", 66, YELLOW, W / 2, 960, pop(t, c.w("long")), weight="xbold", stroke=6)
    a = pop(t, c.w("instead", -0.15))
    if a:
        card(c.img, W / 2, 1100, 760, 120, fill=YELLOW, r=60, scale=a, rot=2)
        c.text("DO THIS INSTEAD", 70, BLACK, W / 2 - 40, 1100, a, rot=2)
        c.emoji("👇", 90, W / 2 + 330, 1100 + 10 * math.sin(t * 10), a)


def problem(c):
    t = c.t
    chat_panel(c.img, 80, 220, 920, 900, [
        dict(role="user", start=0.2, cps=70, text="I want to grow my small business on social media, can you give me "
             "some ideas for posts and also tell me what to post and when and how to get more followers please"),
        dict(role="ai", start=c.w("hit"), think=0.5, cps=90, text="Here are some tips to grow your business:\n"
             "1. Know your audience.\n2. Post consistently.\n3. Be authentic.\n4. Use hashtags."),
    ], t)
    a = pop(t, c.w("meh"), 0.3)
    if a:
        card(c.img, W / 2, 700, 560, 220, fill=RED, r=30, scale=a * (1.8 - 0.8 * ease_out(prog(t, c.w("meh"), 0.2))), rot=-12)
        c.text("MEH", 150, WHITE, W / 2 - 60, 700, a, rot=-12)
        c.emoji("😐", 120, W / 2 + 160, 690, a, rot=-12)
    if t > c.w("meh") and t < c.w("meh") + 0.35:
        c.shake = 14


def why(c):
    t = c.t
    c.emoji("🤔", 200, W / 2, 360, pop(t, 0.1) * (1 + 0.05 * math.sin(t * 6)), rot=8 * math.sin(t * 3))
    c.text("AI is GUESSING", 96, WHITE, W / 2, 560, pop(t, c.w("guessing")), stroke=8)
    for i, (word, label, emo, col) in enumerate([("goal", "Your goal?", "🎯", TEAL), ("for", "Who it's for?", "👥", PINK),
                                                  ("style", "Your style?", "🎨", YELLOW)]):
        a = pop(t, c.w(word))
        y = 720 + i * 150
        card(c.img, W / 2, y, 720, 120, fill=PANEL2, r=30, scale=a, outline=col, width=4)
        c.emoji(emo, 70, W / 2 - 280, y, a)
        c.text(label, 58, WHITE, W / 2 + 30, y, a, weight="xbold")
        c.text("?", 80, col, W / 2 + 300, y, a * (1 + 0.1 * math.sin(t * 9 + i)), rot=10 * math.sin(t * 4 + i))


def flip(c):
    t = c.t
    a = pop(t, 0.1)
    c.emoji("🔄", 220, W / 2, 450, a, rot=-360 * ease_out(prog(t, 0.1, 0.8)))
    c.text("FLIP IT", 180, YELLOW, W / 2, 720, pop(t, c.w("flip")), stroke=10, rot=-3)
    b = pop(t, c.w("line"))
    card(c.img, W / 2, 960, 800, 130, fill=ACC, r=65, scale=b)
    c.text("Add ONE line to the end", 56, BLACK, W / 2, 960, b, weight="black")


def the_line(c):
    t = c.t
    glow = 0.5 + 0.5 * math.sin(t * 5)
    card(c.img, W / 2, 640, 940, 560, fill=PANEL, r=40, outline=mix(ACC, YELLOW, glow), width=8, scale=pop(t, 0))
    c.text("COPY THIS LINE", 44, ACC, W / 2, 420, pop(t, 0.1), weight="black")
    full = "Before you start, ask me any questions you need to do this really well."
    n = int(len(full) * clamp((t - 0.2) / max(0.1, c.seg["vo_dur"] - 0.4)))
    c.block("“" + full[:n] + ("|" if int(t * 3) % 2 else "") + "”" if n < len(full) else "“" + full + "”",
            62, WHITE, W / 2, 680, 820, weight="xbold")
    for i in range(6):
        ang = t * 1.6 + i * math.pi / 3
        c.emoji("✨", 70, W / 2 + 470 * math.cos(ang) * 0.95, 640 + 300 * math.sin(ang), 0.7 + 0.3 * math.sin(t * 7 + i))


def demo(c):
    t = c.t
    chat_panel(c.img, 80, 220, 920, 920, [
        dict(role="user", start=0.1, cps=90, text="Write a caption for my bakery's Instagram post. "
             "Before you start, ask me any questions you need."),
        dict(role="ai", start=c.w("asks"), think=0.4, cps=80, text="Love it! Quick questions first:\n"
             "1. What is the post about?\n2. Who are your customers?\n3. Cozy, funny, or fancy tone?"),
    ], t)


def result(c):
    t = c.t
    chat_panel(c.img, 80, 220, 920, 920, [
        dict(role="user", start=-5, text="Write a caption for my bakery's Instagram post. Before you start, ask me any questions you need."),
        dict(role="ai", start=-5, text="Love it! Quick questions first:\n1. What is the post about?\n2. Who are your customers?\n3. Cozy, funny, or fancy tone?"),
        dict(role="user", start=0.1, cps=60, text="New cinnamon rolls. Local families. Cozy + a little funny."),
        dict(role="ai", start=c.w("result"), think=0.3, cps=70, color=(40, 90, 60),
             text="Warm, gooey, and gone by noon. Our NEW cinnamon rolls are here. Bring the kids, skip the diet."),
    ], t)
    a = pop(t, c.w("rewriting", -0.2))
    if a:
        card(c.img, W / 2, 1080, 820, 130, fill=GREEN, r=65, scale=a, rot=-2)
        c.text("10 SEC of questions = no rewrites", 46, BLACK, W / 2, 1080, a, rot=-2)


def outro(c):
    t = c.t
    c.narr = "big"; c.wave = ease_out(prog(t, 0.0, 0.4)); c.hype = 0.6
    a = pop(t, 0.1)
    card(c.img, W / 2, 600, 940, 640, fill=PANEL, r=44, scale=a, outline=YELLOW, width=6)
    c.emoji("💬", 150, W / 2, 380, a * (1 + 0.06 * math.sin(t * 7)))
    c.block("What would YOU make AI interview you about?", 74, WHITE, W / 2, 610, 820, a, weight="black")
    b = pop(t, c.w("comments"))
    c.text("Tell me in the comments", 50, YELLOW, W / 2, 830, b, weight="xbold")
    c.emoji("👇", 110, W / 2, 1000 + 20 * math.sin(t * 9), b)
    for i in range(5):  # floating comment hearts
        ph = (t * 0.6 + i * 0.37) % 1
        c.emoji(["❤️", "💬", "🔥", "💡", "👀"][i], 70, 120 + i * 210, 1150 - 700 * ph, (1 - ph) * a, rot=20 * math.sin(t * 3 + i))
    f = pop(t, 0.3)
    card(c.img, W / 2, 150, 620, 90, fill=ACC, r=45, scale=f, shadow=False)
    c.text("FOLLOW FOR MORE AI TIPS", 40, BLACK, W / 2, 150, f, weight="black")


SEGMENTS = [
    dict(say="Stop typing long prompts into AI. Do this instead.", scene=hook, lead=0.35, header=False,
         sfx=[(0.05, "boom"), (0.25, "hit"), ("long", "pop"), ("instead", "riser", 0.6)], whoosh=False),
    dict(say="You type a whole paragraph, hit enter, and the answer is... meh. Generic. Not what you wanted.",
         scene=problem, sfx=[(0.2 + i * 0.07, "click", 0.8) for i in range(40)] + [("meh", "stamp"), ("meh", "fail", 0.8)]),
    dict(say="That's because AI is guessing. It doesn't know your goal, who it's for, or your style.",
         scene=why, sfx=[("guessing", "hit", 0.7), ("goal", "pop"), ("for", "pop"), ("style", "pop")]),
    dict(say="So flip it. Add this one line to the end of your prompt.", scene=flip,
         sfx=[(0.1, "whoosh"), ("flip", "hit", 0.8), ("line", "ding")]),
    dict(say="Before you start, ask me any questions you need to do this really well.", scene=the_line,
         sfx=[(0.1, "riser", 0.4), ("well", "ding")], speed=1.02, pad=0.6),
    dict(say="Now, instead of guessing, it asks you a few quick questions first.", scene=demo,
         sfx=[(0.1 + i * 0.06, "click", 0.7) for i in range(25)] + [("asks", "pop")]),
    dict(say="You answer in ten seconds, and the result actually sounds like you. No more rewriting.",
         scene=result, sfx=[(0.1 + i * 0.07, "click", 0.7) for i in range(18)] + [("result", "pop"), ("rewriting", "success")]),
    dict(say="Try it today. And tell me in the comments, what's the first thing you'd make AI interview you about?",
         scene=outro, header=False, cap_y=1140, pad=1.2, sfx=[(0.1, "pop"), ("comments", "ding"), ("first", "pop")]),
]

VIDEO = Video("make_ai_interview_you", SEGMENTS, accent=ACC, tag="AI TIP")

if __name__ == "__main__":
    main(VIDEO)
