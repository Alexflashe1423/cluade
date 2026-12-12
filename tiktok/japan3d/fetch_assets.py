"""Download CC0 assets from Poly Haven (textures, HDRIs, models) + animated characters from the three.js repo."""
import json, os, sys, urllib.request
UA = {"User-Agent": "asset-fetcher/1.0"}
def _open(url, timeout): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout)
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
def get(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0: return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with _open(url, 120) as r, open(path, "wb") as f: f.write(r.read())
def files(asset): return json.load(_open(f"https://api.polyhaven.com/files/{asset}", 60))

TEXTURES = ["japanese_stone_wall", "grey_roof_tiles", "clay_roof_tiles_02", "japanese_cedar_planks", "hinoki_planks", "stone_pathway",
            "asphalt_02", "gravel_floor", "leafy_grass", "sparse_grass", "coast_sand_01", "park_dirt", "white_plaster_rough_01",
            "concrete_floor_02", "grey_stone_path", "cobblestone_floor_04", "rock_wall_08", "forest_ground_04", "plastered_wall_02", "rice_field_placeholder"]
HDRIS = {"day": "kloofendal_48d_partly_cloudy_puresky", "day2": "kloppenheim_06_puresky", "sunset": "belfast_sunset_puresky",
         "dusk": "qwantani_dusk_2_puresky", "golden": "qwantani_late_afternoon_puresky", "sunset2": "qwantani_sunset_puresky", "dusk1": "qwantani_dusk_1_puresky", "sunset3": "rosendal_park_sunset_puresky", "evening": "evening_road_01_puresky"}
MODELS = ["modular_electricity_poles", "exterior_aircon_unit", "potted_plant_01", "potted_plant_02", "pine_tree_01", "island_tree_01",
          "island_tree_02", "grass_medium_01", "coast_rocks_01", "baseball_bat", "football", "Lantern_01", "fire_hydrant", "planter_box_01",
          "metal_trash_can", "shrub_01", "shrub_02", "tree_small_02", "street_lamp_01", "utility_box_01", "wooden_lantern_01", "water_manhole_cover",
          "boulder_01", "fir_tree_01", "jacaranda_tree", "wooden_crate_01", "painted_wooden_bench"]
CHARS = ["Michelle.glb", "Xbot.glb", "Soldier.glb", "Stork.glb", "Parrot.glb", "Flamingo.glb", "Horse.glb"]

for t in TEXTURES:
    try:
        f = files(t)
        for key, out in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("AO", "ao")):
            if key in f: get(f[key]["1k"]["jpg"]["url"], f"{A}/tex/{t}/{out}.jpg")
        print("tex", t)
    except Exception as e: print("skip tex", t, e)
for k, h in HDRIS.items():
    try: get(files(h)["hdri"]["2k"]["hdr"]["url"], f"{A}/hdri/{k}.hdr"); print("hdri", k, h)
    except Exception as e: print("skip hdri", h, e)
for m in MODELS:
    try:
        g = files(m)["gltf"]["1k"]["gltf"]
        get(g["url"], f"{A}/models/{m}/{m}.gltf")
        for rel, inc in g.get("include", {}).items(): get(inc["url"], f"{A}/models/{m}/{rel}")
        print("model", m)
    except Exception as e: print("skip model", m, e)
for c in CHARS:
    try: get(f"https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/models/gltf/{c}", f"{A}/chars/{c}"); print("char", c)
    except Exception as e: print("skip char", c, e)
