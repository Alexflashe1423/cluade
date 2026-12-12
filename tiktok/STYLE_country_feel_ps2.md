# Style bible: "how [country] must feel like:" (PS2/PS3 game-graphics travel montage)

Reverse-engineered from the user's Brazil reference (`how brasil must feel like:`, 13.47 s, 720x1280, 24 fps).
Use this as the template for every country remake. **notacoder.ai** branding replaces the original creator handle.

---

## 1. Format & timing (measured frame-by-frame)

| Spec | Value |
|---|---|
| Canvas | 720x1280 (9:16), 24 fps, H.264 ~4.7 Mbps, AAC 44.1 kHz stereo |
| Total length | 13.5 s = ~9.5 s of footage + ~4 s logo outro |
| Shots | 7, hard cuts (no transitions) |
| Shot lengths (s) | 1.79 / 0.92 / 1.54 / 1.38 / 0.92 / 1.58 / 1.33 (avg 1.35 s) |
| Rhythm | Long hook (1.8 s), then a short punchy POV shot (0.9 s), then alternating ~1.5 s and ~0.9 s |
| Outro | At 9.46 s the last frame **freezes**, darkens to ~20% brightness (luma 99 → 26), and a centred animated logo + handle sits on top for ~4 s |

Exact cut times in the original: 1.792, 2.708, 4.250, 5.625, 6.542, 8.125, 9.458.

## 2. The shot recipe (7 beats, mapped from the original)

| # | Beat | Brazil version | Camera | What makes it work |
|---|---|---|---|---|
| 1 | **Hook: icon + locals** | Kid flying a kite on a favela rooftop, Christ the Redeemer and mountains behind | Static wide, tiny drift | The country's #1 landmark is in frame; a local doing an everyday ritual; text overlay sits on the sky |
| 2 | **POV ride** | Motorbike POV down a steep favela street toward Sugarloaf + the sea | First-person, fast forward motion (highest motion in the video) | Handlebars/dashboard in frame = "you are here"; landmark on the horizon |
| 3 | **Culture ritual** | Capoeira roda in colonial Pelourinho square, berimbau players | Over-the-shoulder of a spectator (back of head in the foreground) | Crowd circle, traditional clothing, colourful colonial buildings |
| 4 | **Sport/play on the beach or street** | Keepy-ups on Copacabana, hotels + mountains behind | Medium, eye-level | Ball in the air mid-frame, shirtless locals, iconic skyline |
| 5 | **Nature thrill** | Speedboat ramming into Iguazu Falls | Chase cam behind the vehicle | Massive natural wonder, spray, orange life vests |
| 6 | **Golden-hour calm** | Couple and fishermen on the Arpoador rocks at sunset, Dois Irmãos | Wide, still | Sun touching the horizon behind the iconic mountain; warm orange grade |
| 7 | **Community at sunset (end shot)** | Kids playing football on a favela rooftop at sunset, Sugarloaf + Christ behind | High angle, slight drift | The final shot gets frozen + darkened for the logo outro |

Structure: **day → golden hour → sunset**. Light gets warmer through the video. The first and last shots mirror each other (rooftop + icon).

## 3. The look: "PS2/PS3-era game engine" (what the AI prompt must produce)

- **Geometry:** low-to-mid poly people with slightly blocky hands and heads, simplified faces; buildings are boxes with **texture-mapped** detail (painted windows, laundry, satellite dishes) instead of modelled detail.
- **Textures:** slightly soft/blurry, low-res, stretched on large surfaces (cobblestones, rocks, sand), visible tiling; a few hard pixelated edges (e.g. motorbike tank).
- **Lighting:** baked or global-ambient look; one strong warm sun; soft blob or low-res shadows; **no** ray-traced reflections; mild bloom around the sun and sky.
- **Atmosphere:** strong distance haze/fog that turns far mountains blue-grey (classic draw-distance fog); skyline drawn like a matte painting.
- **Colour:** saturated but slightly washed, warm highlights and teal/blue shadows; midday sky is pale cyan to blue; sunset is orange → magenta with a lavender upper sky.
- **Motion:** smooth "in-engine cutscene" camera moves; NPCs loop simple animations (clap, kick, walk).
- **Crowds:** background NPCs repeat similar models and outfits.
- **Must avoid:** photoreal skin, film grain, shallow depth of field (except a slight game DOF), modern UE5 realism.

**Prompt stack (append to every shot):**
`PS2 / early PS3 era video game cutscene graphics, low-poly character models, soft low-resolution textures, baked global lighting, distance fog haze, slightly saturated colors, in-engine cinematic camera, 2006 open-world game aesthetic, no film grain, no text, vertical 9:16`

## 4. On-screen text

- Shot 1 **only** (0 to 1.79 s): `how [country] must feel like:`, all lowercase, ending with a colon.
- Position: centred horizontally at **y ≈ 13% of height** (y≈170 of 1280), over the sky.
- Font: small **pixel/bitmap font with lowercase** (TikTok-style), white fill with a 2 px black outline. Text height ≈ 22 px at 720 w.
- No captions anywhere else.

## 5. Watermark & outro

- Footage: small handle + icon at the top-right (x≈86%, y≈13–15%), white at ~85% opacity. It jumps position once mid-video (the original moves it to the left for a few frames) to fight cropping.
- Outro (last ~4 s): freeze the final frame → fade to ~25% brightness over 0.2 s → centred logo (≈70 px) at y≈36% with the handle below it. The icon cycles colours (gradient → white) like a story sticker.
- **notacoder.ai version:** use the `</>` badge + `@NOTACODER.AI` in place of the Instagram icon and handle.

## 6. Audio

- One music track: an upbeat, recognisably **national** genre (Brazil used a funk/samba-style track). It plays continuously under all shots, its accents line up with cuts, and it hard-stops at ~10.8 s.
- ~0.5 s of silence, then a **logo "whoosh-pop" sting** with a short tail (~11.3–13 s).
- No voiceover and no SFX in the footage section.
- Mastered loud: ~-15 dB mean, peaks at 0 dBFS.

## 7. Production pipeline

1. Pick 7 shots following the beat table (landmark in shot 1, POV ride in shot 2, ritual, play, nature thrill, sunset calm, community sunset).
2. Generate each as a 4–5 s 9:16 clip (Seedance 2.5 on Higgsfield, ~28 credits per 4 s clip at 720p) with the prompt stack.
3. Cut each clip to the shot lengths above (take the best 0.9–1.8 s).
4. In ffmpeg: hard-cut concat → title text on shot 1 → moving watermark → freeze + darken last frame → logo outro → music + sting → loudnorm.

---

## 8. Two production routes (learned on the Japan remake, Dec 2026)

**Route A: AI video (matches the reference look).** Generate the 7 shots with Seedance 2.5 on Higgsfield, using the prompt stack in §3. Needs ~200–300 credits per video. This is the only route that matches the original's dense, PS3-cutscene detail.

**Route B: code-rendered 3D (free, lower fidelity).** `tiktok/japan3d/`: three.js in headless Chromium (SwiftShader WebGL) → PNG frames → `edit.py`.
- `engine.js`: renders at 360x640 internally and upscales to 720x1280. The post shader adds a 5-tap softness blur (PS2 field-render feel), two-ring bloom, lift/gamma/gain grade, vignette, and a 4x4 Bayer dither to 6 bits. Also: gradient sky dome with an fbm cloud band, `THREE.Fog` distance haze, a capsule-limbed person rig with `pose()`, blob shadows, landmark builders (`fuji`, `pagoda`, `torii`, `tokyoTower`, `cherryTree`, `pine`), and an instanced `cityField` with `skip`/`hCap` to keep sightlines clear.
- `shots.js`: one builder per beat. Each returns `{scene, cam, dur, grade, update(t)}`.
- `render.js stills` gives one mid-frame per shot for quick checks. `render.js full [i…]` renders every frame at 24 fps.
- `edit.py`: hard cuts at the exact reference timestamps, the Pixelify Sans title, the watermark (jumps mid-left during the last shot), the freeze+darken colour-cycling logo outro, and a synthesized national-genre track that hits a drum on every cut, stops at 10.8 s and ends with a logo sting.

**Lessons for Route B:**
- Fuji must be wide and low: height ≈ 0.26 × radius with a concave flare. A steep cone reads as a grey wall.
- Hillside towns need a gentle slope (0.25) and height caps near the camera. Otherwise the nearest roofs block the view.
- Backlit sunset shots read best as silhouettes. Keep the sun disc small (size ≈ 0.005) and the bloom threshold ≥ 0.72, or the frame blows out.
- Exclude city blocks around rooftop and street sets (`skip`) so nothing intersects the camera.

### Detail pass (v2), what made the biggest difference
- **Never leave ground flat grey.** Every surface gets a 256px procedural texture in a warm palette (`textures.js`): stone tiles with moss, asphalt with cracks and patches, gravel, ishidatami paving, mown grass, dirt, sand, rice paddies, roof tiles, wood, plaster walls with grime.
- **Real soft shadow maps** (`lights(..., {c, s})` + `finalize(scene)`) ground everything. Keep the shadow box tight (14–60 m) around the action.
- **Set dressing sells the country** (`props.js`): hip-roofed houses with balconies, laundry and AC units; shops with Japanese signs; vending machines; utility poles with sagging wire tangles; traffic mirrors; bicycles; stone lanterns; festival stalls; nobori banners; chōchin lantern strings; neon signs; a 止まれ road marking. Text is set in IPAGothic on canvas textures.
- **People:** chunky PS2 proportions (thick capsule limbs, broad chest, head ×1.12) and outfit kits (`dress()`, `townsperson()`): yukata with obi, sailor uniform, happi coat, caps, backpacks, ponytails and buns.
- **Distant mountains need baked haze**: lerp the vertex colours toward the sky colour, and push the mountain far away. Otherwise its huge base flank sits close to the camera and renders as a dark wall.
- **The grade needs punch:** an S-curve contrast (≈1.12) after saturation 1.2.
- **Gotcha:** `o.tallFrac || 0.15` turns an explicit 0 into 0.15. Use `??`.
- **Honest ceiling:** Route B gets the structure, timing, palette and set dressing right. It cannot match AI-generated PS3-cutscene density (hundreds of unique detailed buildings, realistic people). Use Route A when credits are available.

## 9. Route C: v3 "beautiful game cinematic" (current best, `tiktok/japan3d/v3/`)
The user wants the scenery visible and pretty, not harsh PS2 crunch.
- **Assets** (`japan3d/fetch_assets.py`, CC0 from Poly Haven; needs the `cluade` environment that allows `api.polyhaven.com` and `dl.polyhaven.org`). Send a User-Agent header or the API returns 403.
  - Textures: japanese_stone_wall, grey_roof_tiles, japanese_cedar_planks, hinoki_planks, stone_pathway, asphalt_02, gravel_floor, grey_stone_path, leafy_grass, sparse_grass, park_dirt, coast_sand_01, concrete_floor_02, white_plaster_rough_01.
  - HDRIs: day = kloofendal_48d_partly_cloudy_puresky, day2 = kloppenheim_06_puresky, golden = qwantani_late_afternoon_puresky, sunset = belfast_sunset_puresky, dusk = qwantani_dusk_2_puresky.
  - Models: simplified with `npx gltfpack -si <ratio>`. Trees are 1–2M tris, so use ~0.03.
- **People**: the three.js example Mixamo rigs. Michelle.glb is the mesh (plus a Samba clip). Xbot.glb supplies idle, walk, run, agree and sneak_pose, **retargeted** per bone with `q = targetRest × inverse(sourceRest) × q_source`. Copying the clips raw flips the body. Measure height from the HeadTop_End and LeftToeBase bones. Outfits are recoloured in canvas: yellow trousers → a new colour, skin blended toward a target tone. Raising an arm overhead = `+X` on `LeftArm`/`RightArm`.
- **Animation library**: GSAP timelines (`gsap.timeline({paused:true})` + `seek(t)` each frame) for camera moves, the kite, the ball and the train. Mixamo clips via `AnimationMixer.setTime`. Birds: Stork.glb morph animation.
- **Look**: ACES filmic tone mapping, 4× MSAA HalfFloat target, UnrealBloom (strength 0.15–0.4, threshold ≥ 0.75), a soft grade (saturation 1.06–1.12, slight warmth, vignette 0.15–0.2). No dithering, no blur, no contrast crush.
- **Distance**: put Fuji ~9.5 km away with fog far ≈ 16 km. Closer than that, its huge base flank becomes a pale wall.
- **Render**: `node v3/render.js stills|full` serves the project over http on port 8765, because ES modules and the importmap don't work from file://. Then run `FRAMES_DIR=v3/frames OUT_NAME=... python3 edit.py`.
- **Known gaps**: one character mesh for everyone (needs more rigged characters for variety), and town density at a distance.

## 10. Route D: v4 "one world" (current best, `tiktok/japan3d/v4/`)
The user rejected borrowed rigs (glitchy retargeting) and disconnected per-shot sets.
- **One map** (`world.js`): a 4 km heightfield H(x,z). It has a valley sloping to the sea, gaussian hills plus fbm, a carved river and a flat rice plain, with flattened zones for the set pieces.
  - Terrain shader: a `splat` vertex attribute blends grass, forest floor, rock and town gravel. Tint the grass `(0.82, 1.0, 0.62)`; the raw Poly Haven leafy grass reads brown.
  - Town: 10 merged house kits (plaster walls, hip tile roofs with ridge caps, aluminium windows with reflective glass, balconies with laundry, doors, AC units), instanced along a street grid. Walls and roofs get instance-colour tints.
  - Trees: blob kits built with `mergeVertices` (otherwise icospheres shade faceted). Use cheap kits for the forests and smooth `hi` kits near cameras.
- **Landmarks** (`landmarks.js`): glass curtain-wall downtown (procedural window grid, metalness 0.55, roughness 0.18), Tokyo Tower, a pagoda, the shrine with stalls, the lookout terrace, the baseball field, a red arch bridge, the floating torii, the viaduct, the bike-street dressing and the rooftop set.
  - **Fuji**: base radius = 1150 × s × 1.55. Keep that well short of the distance to the town, or its pale flank covers the map. Set `fog: false`, and keep hills out of its sightline.
- **Characters** (`people.js`): fully original. Lathe torso, capsule limbs, a sculpted head (eyes, brows, nose, mouth, ears, blush), hair cap + back + fringe styles, and outfits: casual/stripe, sailor, yukata with flower or asanoha pattern and obi, happi, baseball.
  - Clips are keyframed in degrees with `QuaternionKeyframeTrack`s on named joints: idle, walk, run, drum, kite, wave, clap, cheer, swing, catchUp, crouch, sit, sitGround, bon-odori dance, photo, kick.
- **Skies**:
  - Day shots: HDRI, rotated with `scene.backgroundRotation` / `environmentRotation` (needs three r162+; we use 0.165).
  - Sunset and dusk: three's physical `Sky`, with the sun-disk term patched from 19000 down to 60, an fbm cloud dome lit by the sun, and an env map from a no-disk sky copy.
  - **Always run a NaN/clamp sanitize pass before UnrealBloom.** A sun specular on water overflows half-float, and bloom smears the NaN into a black frame.
- **Music** (`music.py`): composed in MIDI with mido, rendered by FluidSynth with the FluidR3 GM soundfont (`apt-get install fluidsynth fluid-soundfont-gm`).
  - City-pop × matsuri at 128 BPM in D yo-pentatonic: koto hook, shakuhachi answer, slap bass, e-piano 9th/7th chords, strings, shamisen fills, full kit, taiko + crash on every cut.
  - Hard stop at 10.8 s, celesta/glock sting at 11.3 s.
- **Build**: `node v4/render.js full` (~6 min), then `FRAMES_DIR=v4/frames OUT_NAME=... MUSIC_WAV=out/japan_theme.wav python3 edit.py`.
