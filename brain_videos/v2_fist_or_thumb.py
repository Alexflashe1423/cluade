"""Video 2 - 'Fist or thumb?' Same two-lane rhythm format, but the note
colour tells you WHICH gesture to make: yellow = fist, pink = thumbs up.
Level 3 forces different gestures on each hand at the same time."""
import common as C
from rhythm import Level, RhythmVideo


def build():
    levels = [
        Level("Level 1", "Fist or thumb", 96, 1.8,
              ".. .. F. .F T. .T F. .T T. .F F. .T T. F. .T .."
              , voice="Level one. Yellow is a fist. Pink is a thumb.",
              mid_voice="Watch the colours!"),
        Level("Level 2", "Both hands", 104, 1.55,
              ".. .. FF .. TT .. F. .T FF .. T. .F TT .. FF .T T. TT ..",
              voice="Level two. Both hands together.",
              mid_voice="Same move, both hands."),
        Level("Level 3", "Brain split", 108, 1.35,
              ".. .. FT .. TF .. F. .T FT .. TF .. FF .. FT TF .. TF "
              "FT .. ..",
              voice="Level three. Different moves on each hand!",
              mid_voice="Don't let your brain cheat!"),
    ]
    return RhythmVideo(
        title="Fist or thumb?",
        subtitle="Your brain will want to cheat.",
        instruction="Yellow = fist.   Pink = thumbs up.",
        levels=levels,
        kinds={"F": dict(color=C.YELLOW, pose="fist", sound=(520, 660)),
               "T": dict(color=C.PINK, pose="thumb", sound=(880, 990),
                         chevron=True)},
        lane_colors=((170, 180, 215), (170, 180, 215)),
        intro_lines=["Okay, this one's tricky.",
                     "Yellow means fist. Pink means thumbs up.",
                     "Ready?"],
        outro_lines=["Level three broke your brain, didn't it?",
                     "Comment how far you got, and follow for part two!"],
        end_title="Brain split?",
        end_sub="Comment how far you got",
    )


if __name__ == "__main__":
    a = C.apply_cli()
    v = build()
    if a.still is not None:
        v.frame(a.still).convert("RGB").save(a.out or "still.png")
    else:
        v.render(a.out or "output/02_fist_or_thumb.mp4")
