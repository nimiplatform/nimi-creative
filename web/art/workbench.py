"""Small instruments for the people of Nimi. Still 1 at 30fps. RGBA, AgX, cm."""

import bpy, sys, math
from pathlib import Path
from mathutils import Vector
from math import radians, sin, cos, pi

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
bpy.ops.wm.read_factory_settings(use_empty=True)
from figures import *
from objects import group, area

name, w, n = sys.argv[sys.argv.index("--") + 1 :]
w, n = int(w), int(n)
sc = bpy.context.scene
sc.frame_start = sc.frame_end = 1
sc.render.engine = "CYCLES"
sc.render.resolution_x = w
sc.render.resolution_y = round(w * 0.8)
sc.render.resolution_percentage = 100
sc.unit_settings.scale_length = 0.01
sc.render.film_transparent = True
sc.render.image_settings.color_mode = "RGBA"
sc.render.fps = 30
sc.cycles.seed = 4414
sc.cycles.samples = n
sc.cycles.max_bounces = 6
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.world = bpy.data.worlds.new("Window")
sc.world.color = (0.52, 0.63, 0.95)
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    if any(d.use for d in prefs.devices):
        sc.cycles.device = "GPU"
except (ValueError, TypeError):
    pass
lilac = paint("9565F0")
blue = paint("2464EA")
tyre = paint("232532")
lime = paint("CAFD35")
butter = paint("FFD64D")
coral = paint("FF6A67")
metal = paint("DAE3FA", 0.23)
metal.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.82
cream = paint("FFF4DA")


def B(x, y, z, X, Y, Z, c, r=0.04, ang=0):
    o = solid_block((x, y, z), (X, Y, Z), c, r)
    o.rotation_euler.y = radians(ang)
    return o


def face(x, y, z, s, c):
    for i in (-1, 1):
        ball((x + i * 0.34 * s, y, z + 0.12 * s), (0.06 * s, 0.057 * s, 0.135 * s), c)
    line(
        [
            (x + cos(t) * s * 0.44, y, z - 0.07 * s + sin(t) * s * 0.25)
            for t in [pi + i * pi / 12 for i in range(13)]
        ],
        s * 0.049,
        c,
    )


def assemble(before, at, angles):
    obs = set(sc.objects) - before
    g = group("Component", at, angles)
    for o in obs:
        if o.parent == None:
            o.parent = g


def pencil(pos, ang, c, scale=1):
    before = set(sc.objects)
    tube((0, 0, 0), 0.139, 2.85, c)
    tube((0, 0, 1.59), 0.137, 0.36, sand, 0.01, 0.052)
    tube((0, 0, 1.83), 0.054, 0.161, ink, 0.009, 0.008)
    tube((0, 0, -1.52), 0.149, 0.29, metal)
    for z in [-1.61, -1.55, -1.45]:
        ring((0, 0, z), 0.146, 0.009, tyre)
    tube((0, 0, -1.775), 0.14, 0.25, coral, 0.04)
    assemble(before, pos, ang)


def kit():
    B(0, 0, -0.92, 5.12, 2.86, 1.93, orange, 0.31)
    B(0, 0, -0.034, 5.14, 2.91, 0.21, red, 0.094)
    B(0, 0, 0.061, 4.76, 2.55, 0.095, wood, 0.047)
    for side in [-1, 1]:
        x = side * 1.63
        B(x, -1.44, -0.51, 0.47, 0.19, 0.96, red, 0.08)
        B(x, -1.57, -0.305, 0.396, 0.14, 0.731, metal, 0.066)
        B(x, -1.66, -0.22, 0.25, 0.062, 0.395, tyre, 0.03)
        ball((x, -1.68, -0.53), 0.056, metal)
        for k in [-1, 1]:
            B(x + side * 0.589, k * 0.89, -1.91, 0.54, 0.45, 0.14, tyre, 0.065)
    face(0.06, -1.446, -0.944, 1.44, cream)
    for k in range(5):
        B(2.56, -0.45 + k * 0.214, -0.91, 0.067, 0.091, 0.88, red, 0.03)
    for k in range(2):
        line(
            [
                (-2.23, 0.96, -0.56),
                (-2.23, 0.96, 1.2),
                (-2.04, 0.96, 1.67),
                (0, 0.96, 1.76),
                (2.03, 0.96, 1.67),
                (2.23, 0.96, 1.2),
                (2.23, 0.96, -0.56),
            ],
            0.122,
            metal,
        )
    B(0, 0.96, 1.75, 2.27, 0.49, 0.48, tyre, 0.23)
    for j in range(9):
        B(-0.75 + j * 0.183, 0.96, 1.742, 0.085, 0.505, 0.505, ink, 0.042)
    for j, (x, c, r, h) in enumerate(
        [(-1.54, butter, -12, 0.4), (-0.22, mint, 9, 0.57), (1.17, lilac, 17, 0.45)]
    ):
        start = set(sc.objects)
        B(0, 0, 0, 1.36, 1.19, 1.56, c, 0.204)
        B(0, -0.025, 0.6, 1.09, 1.01, 0.461, c, 0.15)
        if j == 0:
            for a in [0, 60, 120]:
                B(0, -0.61, 0.16, 0.09, 0.04, 0.756, tyre, 0.02, a)
        elif j == 1:
            for side in [-1, 1]:
                for k in [-1, 1]:
                    B(
                        0.307 * side,
                        -0.61,
                        0.23 + 0.114 * k,
                        0.083,
                        0.04,
                        0.39,
                        tyre,
                        0.012,
                        side * k * -44,
                    )
        else:
            for k in range(5):
                B(
                    -0.4 + 0.20 * k,
                    -0.615,
                    0.11,
                    0.095,
                    0.05,
                    [0.25, 0.64, 0.456, 0.7, 0.29][k],
                    cream,
                    0.024,
                )
        assemble(start, (x, -0.42, h), (-12, r, 0))


def cup():
    for j, (c, r, off) in enumerate([(blue, -13, 0), (lilac, 6, 0.29)]):
        start = set(sc.objects)
        B(0, 0, 0, 3.37, 2.65, 0.48, c, 0.12)
        B(0.037, 0, 0, 3.39, 2.57, 0.31, cream, 0.067)
        B(-1.595, 0, 0, 0.32, 2.65, 0.48, c, 0.121)
        B(0.855, -1.47, 0.021, 0.24, 0.47, 0.045, orange, 0.016)
        assemble(start, (-0.08, 0, -2.0 + j * 0.482), (0, 0, r))
    for j, (x, y, c, a, z) in enumerate(
        [
            (-0.53, 0.2, orange, -23, 1.43),
            (0.19, 0.15, butter, 14, 1.27),
            (0.45, -0.13, blue, 28, 1),
            (-0.42, -0.23, mint, -8, 0.82),
        ]
    ):
        pencil((x, y, z), (-4, a, 0), c)
    start = set(sc.objects)
    B(0, 0, 0, 0.439, 0.212, 3.51, sand, 0.062)
    for j in range(18):
        B(
            -0.161 + (j % 2) * -0.023,
            -0.117,
            1.47 - j * 0.16,
            0.13 if j % 2 == 0 else 0.072,
            0.02,
            0.024,
            ink,
            0.01,
        )
    assemble(start, (0.755, 0.42, 1.02), (0, 29, 4))
    tube((0, 0, -0.19), 1.269, 2.12, mint, 0.165, 1.346)
    ring((0, 0, 0.828), 1.294, 0.085, jade)
    tube((0, 0, 0.838), 1.191, 0.075, teal)
    face(0, -1.299, -0.107, 1.44, ink)
    for sign in [-1, 1]:
        ball((sign * 0.7, -1.122, -0.21), (0.145, 0.069, 0.081), blush)
    line(
        [
            (1.206, 0, 0.423),
            (1.8, 0, 0.448),
            (2.042, 0, -0.13),
            (1.862, 0, -0.69),
            (1.145, 0, -0.756),
        ],
        0.207,
        mint,
    )
    line(
        [
            (-0.23, 0.59, 0.72),
            (-0.45, 0.56, 1.47),
            (-0.875, 0.44, 1.86),
            (-1.57, 0.24, 2.09),
        ],
        0.054,
        fir,
    )
    for k in range(8):
        a = k * pi / 4
        ball(
            (-1.725 + 0.354 * sin(a), 0.16, 2.126 + 0.36 * cos(a)),
            (0.177, 0.101, 0.323),
            foam,
            a,
        )
    ball((-1.725, 0.045, 2.126), (0.26, 0.152, 0.26), gold)


def plug():
    for j, (x, y, z, c) in enumerate(
        [
            (-1.45, 0.36, -1.172, lilac),
            (-1.45, 0.36, -0.168, mint),
            (-1.45, 0.36, 0.84, cream),
        ]
    ):
        B(x, y, z, 2.725, 2.43, 0.947, c, 0.21)
        for i in range(3):
            ball(
                (x - 0.82 + 0.34 * i, -0.86, z),
                0.096,
                [lime, gold, orange][i if j == 2 else j],
            )
        for i in range(5):
            B(x + 0.22 + i * 0.136, -0.865, z, 0.069, 0.034, 0.336, tyre, 0.021)
        for i in [1, 2, 3]:
            tube(
                (-0.025, y - 0.89 + i * 0.413, z), 0.243, 0.165, tyre
            ).rotation_euler.y = pi / 2
    for k, col in enumerate([teal, leaf, grass]):
        tube((-1.488, 0.33, 1.39 + k * 0.093), 0.366 - k * 0.054, 0.115, col, 0.051)
    line(
        [(-1.495, 0.33, 1.48), (-1.56, 0.33, 1.984), (-1.962, 0.34, 2.346)], 0.062, leaf
    )
    for i in [-1, 1]:
        ball(
            (-1.56 + 0.408 * i, 0.351, 2.149),
            (0.587, 0.157, 0.295),
            leaf if i == 1 else grass,
            -i * 0.61,
        )
    for j, c in enumerate([blue, orange, gold]):
        y = -0.126 + j * 0.402
        tube((0.238, y, 0.828 - j * 0.995), 0.18, 0.448, c, 0.058).rotation_euler.y = (
            pi / 2
        )
        line(
            [
                (0.4, y, 0.828 - j * 0.995),
                (1 + j * 0.17, y, 0.828 - j * 0.992),
                (1.42 + j * 0.27, y, 1 - j * 0.83),
                (2.47, -0.2, -0.3),
            ],
            0.106,
            c,
        )
    B(2.35, -0.28, -0.808, 1.738, 1.522, 1.575, blue, 0.264)
    B(2.35, -0.28, 0.063, 1.465, 1.266, 0.278, sky, 0.105)
    for dx in [-1, 1]:
        B(2.35 + dx * 0.358, -0.28, 0.629, 0.231, 0.494, 0.936, metal, 0.092)
    face(2.35, -1.059, -0.833, 1.0, cream)


sky = paint("82BEFF")


def parcel():
    B(0, 0, -0.2, 4.31, 3.28, 3.34, sand, 0.28)
    B(0, 0, 1.246, 4.479, 3.417, 0.827, butter, 0.177)
    B(0, 0, 1.664, 0.99, 3.406, 0.05, amber, 0.02)
    B(0, 0, 1.656, 4.375, 0.65, 0.05, orange, 0.02)
    B(2.147, 0, -0.467, 0.062, 0.65, 2.765, orange, 0.025)
    B(2.221, 0, 1.237, 0.059, 0.65, 0.7, orange, 0.026)
    B(0, -1.68, -0.416, 2.19, 0.228, 2.03, foam, 0.113)
    B(0, -1.82, -0.27, 0.24, 0.13, 1.21, blue)
    for i in [-1, 1]:
        B(i * 0.264, -1.82, -0.653, 0.237, 0.135, 0.949, blue, 0.05, i * 47)
    B(0, -1.82, -1.085, 1.472, 0.12, 0.141, blue)
    for i in [-1, 1]:
        line(
            [
                (0, 0, 1.73),
                (i * 0.643, 0.16, 2.52),
                (i * 1.319, 0.135, 2.233),
                (i * 0.7, 0, 1.82),
                (0, 0, 1.8),
            ],
            0.127,
            orange,
        )
    B(0, 0, 1.86, 0.497, 0.57, 0.47, red, 0.152)


{"kit": kit, "cup": cup, "plug": plug, "parcel": parcel}[name]()
bpy.ops.object.camera_add(location=(5, -11, 4.6))
cam = sc.camera = bpy.context.object
aim = Vector((0, 0, 0.25 if name != "cup" else 0.45))
cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.type = "ORTHO"
cam.data.ortho_scale = {"kit": 7.78, "cup": 8.15, "plug": 7.89, "parcel": 7.62}[name]
area("Key", (-3, -6, 8), (1, 0.96, 0.87), 1150, 4, 5)
area("Fill", (5, -4, 3), (0.77, 0.89, 1), 356, 4, 3)
area("Sky", (2, 3, 5), (0.94, 0.96, 1), 766, 3, 4)
(root / "output/render").mkdir(exist_ok=True, parents=True)
sc.render.filepath = str(root / f"output/render/{name}.png")
if w >= 1200:
    bpy.ops.wm.save_as_mainfile(filepath=str(root / f"art/{name}.blend"), compress=True)
bpy.ops.render.render(write_still=True)
