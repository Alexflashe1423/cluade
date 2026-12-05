# Brain-game shorts (vertical 720x1280, 30 fps)

Four videos are generated entirely in code: the visuals, synthesized music and sound effects, and an
offline AI narrator voice with burned-in karaoke captions. The `@notacoder.ai`
watermark is drawn on top of every frame.

| File | Format |
|---|---|
| `output/01_fist_on_the_beat.mp4` | Rhythm game: make a fist when the beat hits the line. 3 levels (warm up, combos, full speed) |
| `output/02_fist_or_thumb.mp4` | Rhythm game, twist: yellow = fist, pink = thumbs up. Level 3 has a different move on each hand |
| `output/03_say_the_color.mp4` | Stroop challenge: say the ink colour, not the word. Per-word timer bar, seconds-left ring, answer reveal |
| `output/04_spot_the_odd_one.mp4` | 5 rounds of odd-one-out (letters, then colour shades). Countdown ring, ticks, "TIME'S UP", highlight reveal |

## Re-render

```bash
pip install kokoro-onnx soundfile pillow numpy        # + ffmpeg on PATH
mkdir -p tts_models && cd tts_models
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
mv kokoro-v1.0.int8.onnx kokoro.onnx && cd ..

python3 v1_fist_on_the_beat.py        # -> output/01_fist_on_the_beat.mp4
python3 v2_fist_or_thumb.py
python3 v3_say_the_color.py
python3 v4_spot_the_odd_one.py
```

Options (all scripts):

* `--handle @name`: the watermark and end-card handle (default `@notacoder.ai`; use `""` to hide it)
* `--brand NAME`: the small brand line at the top of the screen
* `--still 12.5 --out frame.png`: render one frame, for quick previews
* `VOICE=af_bella python3 ...`: a different narrator voice (Kokoro voices: `af_heart`, `af_bella`,
  `af_nicole`, `af_sarah`, `bf_emma`, ...)

To change the narration, edit the strings passed to `mix.say(...)` / `intro_lines` /
`voice=` in each script. The timing re-flows automatically around the spoken lines.
Patterns for the rhythm videos are strings of 2-char tokens (left hand, right hand):
`X.` = left, `.X` = right, `XX` = both, `..` = rest.
