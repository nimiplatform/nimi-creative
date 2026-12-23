"""Nimi keyboard console. See README.md for dimensions, camera and export settings."""

import bpy, math, sys, json, os
from pathlib import Path
from mathutils import Vector, Quaternion
from bpy_extras.object_utils import world_to_camera_view
from math import sin, cos, pi, radians, sqrt

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/render"
OUT.mkdir(parents=True, exist_ok=True)
args = sys.argv[sys.argv.index("--") + 1 :]
size, samples = map(int, args[:2])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.fps = 30
scene.unit_settings.scale_length = 0.01
scene.frame_start = 0
scene.frame_end = 36
scene.render.resolution_x = size * 3 // 2
scene.render.resolution_y = size
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.cycles.samples = samples
scene.cycles.seed = 4412
scene.cycles.max_bounces = 5
scene.cycles.use_denoising = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Skylight")
scene.world.color = (0.5, 0.63, 0.88)
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "METAL"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"
except Exception:
    pass


def mat(name, rgb, rough=0.34, metal=0, grain=0, glow=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    links = m.node_tree.links
    s = nodes["Principled BSDF"]
    s.inputs["Base Color"].default_value = (*rgb, 1)
    s.inputs["Roughness"].default_value = rough
    s.inputs["Metallic"].default_value = metal
    if grain:
        tex = nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = 235
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = grain
        bump.inputs["Distance"].default_value = 0.0016
        links.new(tex.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], s.inputs["Normal"])
    if glow:
        s.inputs["Emission Color"].default_value = (*rgb, 1)
        s.inputs["Emission Strength"].default_value = glow
    return m


milk = mat("Warm porcelain ABS", (0.88, 0.83, 0.704), 0.34, 0, 0.20)
back = mat("Putty", (0.68, 0.62, 0.53), 0.36, 0, 0.23)
edge = mat("Stone", (0.42, 0.39, 0.33), 0.41, 0, 0.13)
dark = mat("Charcoal", (0.022, 0.024, 0.025), 0.35, 0, 0.11)
ink = mat("Silkscreen black", (0.01, 0.011, 0.016), 0.57)
gap = mat("Joint", (0.006, 0.006, 0.008), 0.65)
blue = mat("Vermilion PVC", (1, 0.086, 0.006), 0.3, 0.01, 0.14)
red = mat("Tangerine enamel", (1, 0.113, 0.005), 0.265, 0.10, 0.12)
chrome = mat("Chrome", (0.67, 0.69, 0.71), 0.22, 1)
rubber = mat("Rubber", (0.099, 0.092, 0.084), 0.65)
led = mat("LED", (0.4, 1, 0.015), 0.14, 0, 0, 2)
white = mat("Enamel", (1, 0.96, 0.89), 0.25)
glass = mat("Curved display", (0.011, 0.018, 0.024), 0.24, 0.14)


def apply(obj, m, bev=0):
    obj.data.materials.append(m)
    if bev:
        mod = obj.modifiers.new("Soft machined edge", "BEVEL")
        mod.segments = 5
        mod.width = bev
        mod.harden_normals = True
        mod = obj.modifiers.new("Normals", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
    return obj


def obj(name, verts, faces, material, smooth=True):
    geom = bpy.data.meshes.new(name)
    geom.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, geom)
    scene.collection.objects.link(o)
    if smooth:
        for f in geom.polygons:
            f.use_smooth = True
    return apply(o, material)


def box(name, center, dims, m, b=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.object
    o.name = name
    o.dimensions = dims
    bpy.ops.object.transform_apply(location=False, scale=True, rotation=False)
    return apply(o, m, b)


def cylinder(p, r, d, m, bev=0.003, axis="y", name="Button"):
    rot = (
        (pi / 2, 0, 0)
        if axis == "y"
        else ((0, pi / 2, 0) if axis == "x" else (0, 0, 0))
    )
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=84, radius=r, depth=d, location=p, rotation=rot
    )
    o = bpy.context.object
    o.name = name
    for f in o.data.polygons:
        f.use_smooth = len(f.vertices) == 4
    return apply(o, m, bev)


def line(pts, r, m, name="Cord", bezier=False):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = r
    curve.bevel_resolution = 6
    curve.resolution_u = 20
    curve.use_fill_caps = True
    spline = curve.splines.new("BEZIER" if bezier else "POLY")
    if bezier:
        spline.bezier_points.add(len(pts) - 1)
        for p, co in zip(spline.bezier_points, pts):
            p.co = co
            p.handle_left_type = "AUTO"
            p.handle_right_type = "AUTO"
    else:
        spline.points.add(len(pts) - 1)
        for p, co in zip(spline.points, pts):
            p.co = (*co, 1)
    o = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(o)
    return apply(o, m)


# Profiles use front-facing depth, width, height, corner radius, vertical center.
def shell(name, profiles, m, cap=True):
    verts = []
    faces = []
    count = 24
    n = 4 * count
    for k, (y, w, h, r, z) in enumerate(profiles):
        for j in range(4):
            sx = 1 if j in [0, 3] else -1
            sz = 1 if j < 2 else -1
            for i in range(count):
                t = (j + i / (count - 1)) * pi / 2
                verts.append(
                    (
                        sx * (w / 2 - r) + r * cos(t),
                        -y,
                        z + sz * (h / 2 - r) + r * sin(t),
                    )
                )
        if k:
            for i in range(n):
                u = (k - 1) * n + i
                v = (k - 1) * n + (i + 1) % n
                faces.append((u, v, v + n, u + n))
    if cap:
        faces.append(tuple(range(n - 1, -1, -1)))
        faces.append(tuple(range(len(verts) - n, len(verts))))
    o = obj(name, verts, faces, m)
    if cap:
        for f in o.data.polygons[-2:]:
            f.use_smooth = False
    return o


def arc(y, w, h, r, z, b, front=True):
    ts = [i * pi / 24 for i in range(13)]
    if not front:
        ts.reverse()
    return [
        (
            y + ((1 if front else -1) * b * sin(t)),
            w - 2 * b * (1 - cos(t)),
            h - 2 * b * (1 - cos(t)),
            r - b * (1 - cos(t)),
            z,
        )
        for t in ts
    ]


shell(
    "Shell rear",
    arc(-0.89, 3.90, 3.38, 0.46, 0, 0.33, False)
    + arc(0.28, 3.94, 3.42, 0.47, 0, 0.036),
    back,
)
shell("Gasket", [(0.29, 3.88, 3.36, 0.45, 0), (0.364, 3.88, 3.36, 0.45, 0)], rubber)
shell(
    "Enclosure",
    arc(0.38, 3.94, 3.42, 0.47, 0, 0.034, False)
    + arc(1.056, 3.94, 3.42, 0.47, 0, 0.22),
    milk,
)
# Rounded inset bevel, dark gasket and a convex sheet of polished CRT glass.
cy = 0.285


def rim(items, col):
    return shell("Fascia", [(y, w, h, r, cy) for y, w, h, r in items], col, False)


rim(
    [
        (1.272, 3.56, 2.412, 0.398),
        (1.281, 3.54, 2.39, 0.39),
        (1.317, 3.48, 2.33, 0.367),
        (1.347, 3.388, 2.238, 0.338),
        (1.35, 3.324, 2.174, 0.313),
        (1.34, 3.28, 2.13, 0.292),
        (1.3, 3.21, 2.06, 0.28),
    ],
    back,
)
rim(
    [
        (1.299, 3.24, 2.09, 0.29),
        (1.322, 3.2, 2.05, 0.285),
        (1.326, 3.14, 1.99, 0.274),
        (1.303, 3.074, 1.924, 0.258),
        (1.289, 3.04, 1.89, 0.254),
    ],
    dark,
)
shell(
    "Convex CRT",
    [
        (1.28 + 0.132 * (1 - k * k), 3.07 * k, 1.924 * k, 0.26 * k, cy)
        for k in [1 - i / 40 for i in range(40)]
    ],
    glass,
)


# Small Nimi emblem and type on the face.
def label(text, x, y, z, size, m=ink, bold=False):
    f = bpy.data.curves.new(text, "FONT")
    f.body = text
    f.size = size
    f.align_y = "CENTER"
    if bold:
        f.font = bpy.data.fonts.load(
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
        )
    ob = bpy.data.objects.new(text, f)
    ob.location = (x, -y, z)
    ob.rotation_euler = (pi / 2, 0, 0)
    scene.collection.objects.link(ob)
    return apply(ob, m)


def logo(x, z, s):
    pts = [(0, -0.2)] + [
        (0.22 - 0.22 * cos(i * pi / 30), 0.02 + 0.22 * sin(i * pi / 30))
        for i in range(31)
    ]
    pts += (
        [(0.44, -0.08)]
        + [
            (0.59 - 0.15 * cos(i * pi / 30), -0.08 - 0.15 * sin(i * pi / 30))
            for i in range(31)
        ]
        + [(0.74, 0.036)]
    )
    line([(x + u * s, -1.277, z + v * s) for u, v in pts], 0.105 * s, ink, "Nimi")
    for u, v in [pts[0], pts[-1], (0.74, 0.30)]:
        cylinder((x + u * s, -1.279, z + v * s), 0.11 * s, 0.016, ink)


logo(-1.583, -1.108, 0.395)
label("Nimi", -1.193, 1.28, -1.099, 0.338, ink, True)
# Front speaker and tiny status light
for j in range(8):
    x = -0.344 + j * 0.088
    box("Speaker recess", (x, -1.274, -1.11), (0.052, 0.019, 0.318), edge, 0.009)
    box("Speaker", (x, -1.284, -1.11), (0.038, 0.016, 0.293), gap, 0.007)
for r, d, m in [(0.065, 1.283, edge), (0.051, 1.293, dark), (0.036, 1.302, led)]:
    cylinder((0.725, -d, -1.098), r, 0.019, m, 0.007)
start = set(scene.objects)
# Detented dial
cx, cz = 1.273, -1.149
for y, r, d, c, be in [
    (1.28, 0.332, 0.015, back, 0.007),
    (1.296, 0.302, 0.032, gap, 0.01),
    (1.33, 0.276, 0.078, dark, 0.015),
    (1.41, 0.26, 0.19, blue, 0.025),
    (1.506, 0.237, 0.042, red, 0.019),
]:
    cylinder((cx, -y, cz), r, d, c, be)
for i in range(40):
    t = i * pi / 20
    cylinder(
        (cx + 0.258 * cos(t), -1.415, cz + 0.258 * sin(t)), 0.008, 0.135, red, 0.004
    )
for i in range(13):
    t = -0.46 + 4.08 * i / 12
    o = box(
        "Dial index",
        (cx + 0.356 * cos(t), -1.281, cz + 0.356 * sin(t)),
        (0.046, 0.009, 0.013),
        ink,
        0.003,
    )
    o.rotation_euler.y = -t
o = box("Pointer", (cx + 0.061, -1.53, cz + 0.126), (0.039, 0.016, 0.136), white, 0.007)
o.rotation_euler.y = 0.45
for part in set(scene.objects) - start:
    part.location = Vector((cx, -1.28, cz + 0.055)) + 0.815 * (
        part.location - Vector((cx, -1.28, cz))
    )
    part.scale *= 0.815
# Sloped, integrated four-key console. Use fascia-local coordinates.
deck = bpy.data.objects.new("Keyboard", None)
scene.collection.objects.link(deck)
deck.location = (0, -1.41, -1.964)
deck.rotation_euler.x = radians(-40)


def put(o, x=0):
    o.parent = deck
    o.location.x += x
    return o


shell(
    "Keyboard base",
    arc(-0.93, 3.79, 0.59, 0.214, -1.937, 0.16, False)
    + arc(1.18, 3.79, 0.59, 0.214, -1.937, 0.13),
    back,
)
put(
    shell(
        "Wrist",
        arc(-0.38, 3.82, 0.92, 0.211, 0, 0.16, False)
        + arc(0.053, 3.82, 0.92, 0.211, 0, 0.114),
        milk,
    )
)
put(
    shell(
        "Key well",
        arc(0.14, 3.47, 0.695, 0.119, 0, 0.016, False)
        + arc(0.177, 3.47, 0.695, 0.119, 0, 0.028),
        gap,
    )
)
iris = mat("Iris", (0.422, 0.163, 1), 0.4, 0.03, 0.16)
mint = mat("Mint", (0.08, 0.732, 0.38), 0.41, 0.03, 0.16)
yellow = mat("Custard", (1, 0.585, 0.016), 0.41, 0.04, 0.16)
centers = [-1.223, -0.459, 0.305, 1.176]
for j, (x, material) in enumerate(zip(centers, [iris, yellow, mint, red])):
    width = 0.74 if j < 3 else 0.928
    put(
        shell(
            "Switch",
            arc(0.184, width, 0.637, 0.125, 0, 0.015, False)
            + arc(0.254, width, 0.637, 0.125, 0, 0.025),
            dark,
        ),
        x,
    )
    put(
        shell(
            "Keycap",
            arc(0.227, width, 0.62, 0.115, 0, 0.022, False)
            + arc(0.388, width - 0.067, 0.584, 0.132, 0, 0.088),
            material,
        ),
        x,
    )


def mark(j, coords, r=0.027, m=ink, smooth=False):
    put(line([(x, -0.456, z) for x, z in coords], r, m, "Legend", smooth), centers[j])


# Burst, glint, wave and return
for angle in [0, pi / 3, 2 * pi / 3]:
    mark(
        0,
        [
            (-0.168 * cos(angle), -0.168 * sin(angle)),
            (0.168 * cos(angle), 0.168 * sin(angle)),
        ],
        0.036,
    )


def star(x, y, z, r, m):
    p = [
        (x + r * cos(t * pi / 24) ** 3, y, z + r * sin(t * pi / 24) ** 3)
        for t in range(48)
    ]
    put(obj("Spark", p, [list(range(48))], m, False))


star(centers[1], -0.478, 0, 0.203, ink)
mark(
    2,
    [(-0.184, -0.075), (-0.09, 0.073), (0.098, -0.068), (0.18, 0.08)],
    0.035,
    ink,
    True,
)
mark(3, [(0.18, 0.136), (0.18, -0.046), (-0.175, -0.046)], 0.039, white)
mark(3, [(-0.064, -0.156), (-0.178, -0.046), (-0.064, 0.064)], 0.039, white)

for x in [-1.31, 1.31]:
    for y in [-0.66, 0.66]:
        cylinder((x, y, -2.23), 0.19, 0.103, dark, 0.027, "z")
# Ventilation louvers
for i in range(11):
    y = -0.155 + 0.100 * i
    box("Side vent trim", (1.965, y, 0.678), (0.022, 0.066, 0.818), edge, 0.01)
    box("Side vent shadow", (1.978, y, 0.683), (0.016, 0.044, 0.774), dark, 0.007)
for i in range(19):
    x = -1.134 + 0.126 * i
    box("Exhaust trim", (x, 0.52, 1.701), (0.073, 0.78, 0.021), edge, 0.01)
    box("Exhaust", (x, 0.52, 1.712), (0.057, 0.742, 0.013), dark, 0.006)
for y, z in [(0.90, -1.082), (-0.81, -1.082), (-0.81, 0.969)]:
    cylinder((1.969, y, z), 0.062, 0.023, edge, 0.007, "x")
    cylinder((1.978, y, z), 0.049, 0.015, chrome, 0.004, "x")
    for rot in [0, pi / 2]:
        ob = box("Screw", (1.987, y, z), (0.005, 0.011, 0.066), dark, 0.002)
        ob.rotation_euler.x = rot
# Connector
cy, cz = -0.006, -0.618
for x, r, d, m in [
    (1.963, 0.295, 0.036, edge),
    (1.99, 0.264, 0.062, gap),
    (2.045, 0.218, 0.095, chrome),
    (2.09, 0.209, 0.032, dark),
    (2.113, 0.21, 0.029, chrome),
    (2.225, 0.186, 0.189, blue),
    (2.367, 0.133, 0.15, red),
]:
    cylinder((x, cy, cz), r, d, m, 0.012, "x")
for i in range(4):
    cylinder((2.35 + 0.05 * i, cy, cz), 0.142 - i * 0.009, 0.032, blue, 0.008, "x")
# Flexible coiled patch lead in world coordinates
R = 0.328
turns = 5.0
# Curl down, around and behind the computer. A smooth spline joins the helix.
spiral = []
for j in range(169):
    t = j / 168
    th = turns * 2 * pi * t + 1.5 * pi
    spiral.append(
        (
            3.09 + R * cos(th) + 0.125 * sin(t * pi) - 0.11 * t,
            -0.18 + R * sin(th),
            -0.385 - 1.235 * t,
        )
    )
lead = [(2.45, cy, cz), (2.874, -0.224, -0.53), spiral[0], spiral[1]]
tail = [
    (3.49, -0.54, -1.78),
    (3.76, -0.55, -2.29),
    (3.85, -0.28, -2.59),
    (2.89, 0.3, -2.65),
    (2.14, 0.8, -2.19),
    (1.51, 1.41, -1.61),
    (0.0, 1.0, -0.73),
]
line(lead[:2] + spiral + tail, 0.098, blue, bezier=True)
# Serial badge and printed identification
box("Serial sticker", (1.974, 0.632, -0.428), (0.018, 0.544, 0.274), milk, 0.008)
for i in range(18):
    box(
        "Bar code",
        (1.985, 0.418 + i * 0.025, -0.405),
        (0.006, 0.008 + 0.012 * ((i**2 + 3 * i) % 5) / 5, 0.118),
        ink,
        0.001,
    )
l = label("NM-01     REV.B", 1.984, -0.41, -0.493, 0.055)
l.rotation_euler.z = pi / 2


sys.path.insert(0, str(ROOT / "art"))
from sprout import grow

grow(mat, cylinder, line, obj, Vector)
