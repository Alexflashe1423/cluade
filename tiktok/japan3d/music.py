"""Compose 'how japan must feel like' track as MIDI and render with FluidSynth + FluidR3 GM soundfont.

City-pop x matsuri: 128 BPM, D major / yo pentatonic hook on koto + shakuhachi, e-piano 7th chords, slap bass,
strings pad, shamisen fills, full kit, taiko + crash on every video cut. Hard stop at 10.8 s, then a celesta/glock sting.
"""
import os, subprocess, sys
import mido

HERE = os.path.dirname(os.path.abspath(__file__))
BPM, TPB = 128, 480
SEC = 60 / BPM                      # seconds per beat
CUTS = [1.792, 2.708, 4.250, 5.625, 6.542, 8.125, 9.458]
END = 10.8
STING = 11.30
SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"

# GM programs (0-based)
KOTO, SHAMISEN, SHAKU, EPIANO, SLAP, STRINGS, TAIKO, CELESTA, GLOCK, BRASS = 107, 106, 77, 4, 36, 48, 116, 8, 9, 61
events = []   # (time_sec, channel, type, a, b)


def note(t, ch, n, dur, vel):
    if t >= END and ch not in (10, 11, 12): return
    dur = min(dur, max(0.02, END - t)) if ch not in (10, 11, 12) else dur
    events.append((t, ch, "on", n, vel)); events.append((t + dur, ch, "off", n, 0))


def beat(b): return b * SEC


D, E, Fs, G, A, B, Cs = 62, 64, 66, 67, 69, 71, 73
YO = [D, E, Fs, A, B]                 # D yo / major pentatonic
CHORDS = [(D, [Fs, A, Cs + 0, E + 12]), (B - 12, [D, Fs, A, Cs]), (G - 12, [B - 12, D, Fs, A]), (A - 12, [Cs, E, G, B])]   # Dmaj9 Bm7 Gmaj7 A7

# ---- intro (0 - 1.8 s): koto hook alone + shaker, taiko boom at 0
hook = [(0, A + 12, .5), (.5, Fs + 12, .5), (1, E + 12, .5), (1.5, D + 12, .5), (2, E + 12, .25), (2.25, Fs + 12, .25), (2.5, A + 12, 1)]
for b, n, d in hook: note(beat(b), 1, n, beat(d) * 0.95, 100)
note(0, 9, 35, 0.3, 120)                       # kick
for i in range(16): note(beat(i * 0.25), 9, 70, 0.05, 50 + (i % 2) * 25)  # maracas
note(0.0, 5, 36, 1.0, 110)                     # taiko low (channel 5 = taiko program)

# ---- main groove from ~1.79 s (bar grid starts at beat 4)
bars = int((END / SEC - 4) / 4) + 2
for bar in range(bars):
    b0 = 4 + bar * 4
    root, chord = CHORDS[bar % 4]
    # drums: four-on-floor-ish city-pop with snare on 2&4, 16th hats, ghost notes
    for k in range(16):
        bb = b0 + k * 0.25; t = beat(bb)
        if k in (0, 6, 8, 11): note(t, 9, 36, 0.1, 115 if k in (0, 8) else 90)
        if k in (4, 12): note(t, 9, 38, 0.1, 112)
        if k in (7, 14) and bar % 2: note(t, 9, 38, 0.05, 40)
        note(t, 9, 42 if k % 4 != 2 else 46, 0.05, 70 if k % 2 == 0 else 45)
    # slap bass: syncopated root/octave/fifth
    for bb, iv, d in [(0, 0, .4), (.75, 12, .2), (1.5, 7, .3), (2, 0, .4), (2.75, 12, .2), (3.25, 10, .2), (3.5, 7, .4)]:
        note(beat(b0 + bb), 2, root - 12 + iv, beat(d), 105)
    # e-piano chords: city-pop anticipations
    for bb, d in [(0, 1.4), (1.5, .4), (2.5, .9), (3.5, .45)]:
        for n in chord: note(beat(b0 + bb), 3, n, beat(d), 72)
    # strings pad (whole bar)
    for n in chord[:3]: note(beat(b0), 4, n + 12, beat(4) * 0.98, 55)
    # koto hook every bar (call), shakuhachi answer on odd bars
    phrase = [(0, 4, .5), (.5, 3, .5), (1, 2, .5), (1.5, 0, .5), (2, 1, .25), (2.25, 2, .25), (2.5, 3, .5), (3, 4, .5), (3.5, 3, .5)] if bar % 2 == 0 else \
             [(0, 3, .75), (.75, 4, .25), (1, 3, .5), (1.5, 2, .5), (2, 1, .5), (2.5, 2, .5), (3, 0, 1)]
    for bb, deg, d in phrase:
        note(beat(b0 + bb), 1, YO[deg] + 12, beat(d) * 0.9, 96)
        if bar % 2: note(beat(b0 + bb), 6, YO[deg] + 24, beat(d) * 0.95, 82)
    # shamisen pickup fill at bar end
    for i, deg in enumerate([0, 1, 2, 3]): note(beat(b0 + 3.0 + i * 0.25), 7, YO[deg] + 12, beat(0.2), 88)

# ---- taiko + crash on every cut, and a tom fill leading in
for c in CUTS:
    note(c, 5, 36, 0.8, 127); note(c, 9, 49, 1.0, 110); note(c, 9, 36, 0.2, 120)
    for i, tom in enumerate([50, 47, 45]): note(c - 0.18 + i * 0.06, 9, tom, 0.08, 80 + i * 10)

# ---- final hit at END, then the logo sting
note(END - 0.02, 5, 36, 1.2, 127); note(END - 0.02, 9, 49, 1.5, 120); note(END - 0.02, 8, D + 12, 0.6, 110); note(END - 0.02, 8, A + 12, 0.6, 105)
for i, n in enumerate([D + 24, Fs + 24, A + 24, D + 36]): note(STING + i * 0.07, 10, n, 1.6, 95)
for n in [D + 12, A + 12, Fs + 24]: note(STING, 11, n, 1.8, 80)
note(STING, 12, 36, 1.0, 100)

# ---- write MIDI (absolute times -> delta ticks)
mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr)
tr.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM)))
progs = {1: KOTO, 2: SLAP, 3: EPIANO, 4: STRINGS, 5: TAIKO, 6: SHAKU, 7: SHAMISEN, 8: BRASS, 10: CELESTA, 11: GLOCK, 12: TAIKO}
for ch, p in progs.items():
    tr.append(mido.Message("program_change", channel=ch, program=p, time=0))
    tr.append(mido.Message("control_change", channel=ch, control=91, value=70, time=0))   # reverb send
    tr.append(mido.Message("control_change", channel=ch, control=7, value={4: 80, 6: 95, 3: 90}.get(ch, 110), time=0))
tr.append(mido.Message("control_change", channel=9, control=91, value=40, time=0))
last = 0
for t, ch, typ, n, v in sorted(events, key=lambda e: (e[0], e[2] == "on")):
    tick = int(round(t / SEC * TPB)); dt = max(0, tick - last); last = tick
    tr.append(mido.Message("note_on" if typ == "on" else "note_off", channel=ch, note=int(n), velocity=int(v), time=dt))
out_mid = os.path.join(HERE, "out", "japan_theme.mid"); os.makedirs(os.path.dirname(out_mid), exist_ok=True); mid.save(out_mid)
out_wav = os.path.join(HERE, "out", "japan_theme.wav")
subprocess.run(["fluidsynth", "-ni", "-g", "0.55", "-r", "44100", "-R", "1", "-C", "1", "-F", out_wav, SF2, out_mid], check=True,
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print("wrote", out_wav)
