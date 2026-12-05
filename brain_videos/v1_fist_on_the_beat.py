"""Video 1 - 'Fist on the beat.' Two lanes, make a fist when a beat hits
the line. 3 levels: warm up -> combos -> full speed."""
import common as C
from rhythm import Level, RhythmVideo


def lanes(pattern):
    """'X.' tokens -> 'L.' / '.R' so each lane gets its own colour."""
    return " ".join(("L" if t[0] == "X" else ".") +
                    ("R" if t[1] == "X" else ".") for t in pattern.split())


def build():
    levels = [
        Level("Level 1", "Warm up", 100, 1.7, lanes(
            ".. .. X. .X X. .X X. X. .X .X X. .X X. .X .X X. .."),
            voice="Level one. Nice and easy.",
            mid_voice="Good. Stay on the beat."),
        Level("Level 2", "Combos", 112, 1.45, lanes(
            ".. .. X. .X XX .. X. X. .X XX .. .X X. XX .X X. XX .. X. .."),
            voice="Level two. Combos! Both hands.",
            mid_voice="Don't rush it."),
        Level("Level 3", "Full speed", 112, 1.15, lanes(
            ".. .. .. .. X. .. .X .. X. .X X. .. XX .. .X .. "
            "X. X. .X .. XX .. X. .X .X X. XX .. X. .X XX .. "
            "X. .X X. .X XX .. .."), div=2,
            voice="Level three. Full speed!",
            mid_voice="Almost there. Keep going!"),
    ]
    return RhythmVideo(
        title="Fist on the beat.",
        subtitle="Can you survive level 3?",
        instruction="Make a fist when a beat hits the line.",
        levels=levels,
        kinds={"L": dict(color=C.YELLOW, pose="fist", sound=(520, 520)),
               "R": dict(color=C.CYAN, pose="fist", sound=(780, 780))},
        lane_colors=(C.YELLOW, C.CYAN),
        intro_lines=["Hands up! Let's train your brain.",
                     "Make a fist every time a beat hits the line."],
        outro_lines=["Did you make it to level three?",
                     "Comment your level, and follow for the next one!"],
        end_title="Did you make it?",
        end_sub="Comment your level below",
    )


if __name__ == "__main__":
    a = C.apply_cli()
    v = build()
    if a.still is not None:
        v.frame(a.still).convert("RGB").save(a.out or "still.png")
    else:
        v.render(a.out or "output/01_fist_on_the_beat.mp4")
