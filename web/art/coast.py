"""The headland. Orthographic width 22 cm, 25:13 RGBA, 1 still at 30fps.
Run from this directory's parent. See README for proof and master commands."""

from pathlib import Path
import sys, bpy, random, math, json
from math import pi, sin, cos, radians, sqrt
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
import console as terminal
from figures import *
from objects import rgb, group

w = terminal.size
phase = terminal.args[2]
night = phase == "night"
scene.frame_start = scene.frame_end = 1
scene.render.resolution_x = w
scene.render.resolution_y = round(w * 13 / 25)
scene.cycles.seed = 4413
random.seed(4413)
rand = random.uniform
pick = random.choice
scene.world.color = (0.035, 0.064, 0.252) if night else (0.55, 0.77, 1.04)
scene.view_settings.exposure = -0.04 if night else 0.02


def assign(name, children, pos, s=1, rz=0, ry=0, rx=0):
    obj = group(name, pos, (rx, ry, rz))
    for child in children:
        if not child.parent:
            child.parent = obj
    obj.scale = (s, s, s)
    return obj


def place(fn, name, anchor, pos, s, rz=0, ry=0):
    before = set(scene.objects)
    fn()
    pivot = assign(name, set(scene.objects) - before, pos, s, rz, ry)
    for child in pivot.children:
        child.location -= Vector(anchor)
    return pivot


monitor = assign("NM-01", list(scene.objects), (4.42, 0.19, 4.46), 1.34, -24, -10, -3)
scene.camera = None
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
elev = radians(14)
cam.location = (0, -36 * cos(elev), 36 * sin(elev) + 4.32)
cam.rotation_euler.x = pi / 2 - elev
cam.data.type = "ORTHO"
cam.data.ortho_scale = 22
bpy.context.view_layer.update()


def uv(point):
    u, v, _ = world_to_camera_view(scene, cam, point)
    return [round(u * 100, 4), round(100 - v * 100, 4)]


mapping = dict(
    screen=[
        uv(monitor.matrix_world @ Vector((x, -1.414, 0.285 + z)))
        for x, z in [(-1.43, 0.86), (1.43, 0.86), (-1.43, -0.86)]
    ],
    keys=[
        uv(terminal.deck.matrix_world @ Vector((x, -0.48, 0))) for x in terminal.centers
    ],
    dial=uv(monitor.matrix_world @ Vector((1.273, -1.5, -1.094))),
)
(root / "output/render/screen.json").write_text(json.dumps(mapping))


# Soft felt turf, seed heads and leaves.
def glow(name, color, intensity):
    v = paint(color)
    v.name = name
    s = v.node_tree.nodes["Principled BSDF"]
    s.inputs["Emission Color"].default_value = (*rgb(color), 1)
    s.inputs["Emission Strength"].default_value = intensity
    return v


lawn = paint("91DC2A", 0.68, 0.02)
sunny = paint("B9E642", 0.55, 0.04)
olive = paint("60BB2B", 0.52, 0.03)
deep = paint("149857", 0.52)
aqua = paint("13BEAC")
berry = paint("FF4936")
petal = paint("FFFBEF")
pink = paint("FF84B2")
shallows = paint("21E8E4", 0.25, 0.32)
water = paint("00A3E9", 0.28, 0.25)
lit = glow("Lantern", "FFC347", 4.7 if night else 0.25)


# Broad headland and little skerries
def ground(x, y):
    return -1.54 + 3.23 * sqrt(
        max(0, 1 - ((x - 5.25) / 7.9) ** 2 - ((y + 0.42) / 6.04) ** 2)
    )


ball((5.25, -0.42, -1.54), (7.9, 6.04, 3.23), lawn, name="Meadow")
ball((5.24, -0.8, -1.66), (8.25, 6.3, 2.56), sand)
ball((5.24, -0.8, -1.88), (8.67, 6.87, 2.53), shallows)
ball((4.5, -0.8, -2.01), (9.14, 7.47, 2.51), sea)
# water, a low flat horizon
solid_block((0, -7.16, -0.5), (31, 22, 1), water, 0.10)
for i in range(95):
    x = rand(-12, 13)
    y = rand(-6, 3.7)
    if ground(x, y) > 0.1:
        continue
    ball(
        (x, y, 0.014),
        (rand(0.04, 0.43), rand(0.018, 0.075), rand(0.012, 0.035)),
        pick([foam, light, shallows]),
        name="Flecks",
    )
for i in range(6):
    x = rand(-12, -5)
    y = rand(3.14, 3.58)
    k = rand(0.35, 1.5)
    ball((x, y, -0.06), (1.26 * k, 0.5, 0.49 * k), pick([aqua, mint]), name="Far shore")


def tree(x, y, z, h):
    tube((x, y, z + 0.26 * h), h * 0.064, h * 0.49, wood, 0.038)
    for i, c in enumerate([fir, deep, leaf]):
        tube(
            (x, y, z + h * (0.42 + 0.195 * i)),
            (0.32 - 0.043 * i) * h,
            0.46 * h,
            c,
            0.12 * h,
            0.052 * h,
            "Woodland",
        )


def bush(x, y, z, r, colors):
    for i, (dx, s) in enumerate([(-0.56, 0.47), (0, 0.68), (0.52, 0.42)]):
        ball(
            (x + dx * r, y - i * 0.02, z + 0.16 * r),
            (s * r, s * r, s * r * rand(0.83, 1.3)),
            colors[i % len(colors)],
            name="Copse",
        )


def fan(x, y, z, h):
    for i in range(5):
        a = (i - 2) * 0.55
        ball(
            (x + 0.39 * h * sin(a), y - 0.085 * (i % 2), z + 0.37 * h * cos(a)),
            (0.143 * h, 0.13 * h, 0.46 * h),
            [leaf, deep, sunny, olive, deep][i],
            a,
            "Foliage",
        )


for x, y, h in [
    (10.79, 0.73, 3.68),
    (10.04, -0.1, 2.52),
    (-0.98, 1.44, 2.57),
    (-1.84, 0.28, 1.37),
    (1.82, 2.1, 1.8),
    (-10.4, 3.4, 0.92),
    (-9.88, 3.41, 0.69),
]:
    tree(x, y, max(0.2, ground(x, y)), h)
for x, y, h in [
    (1.84, 2, 1.5),
    (7.4, 2, 1.25),
    (9, 0.28, 0.96),
    (-0.1, 0.14, 1.2),
    (-1.32, -0.42, 1.15),
    (11.1, -0.2, 1.62),
]:
    bush(x, y, ground(x, y), h, [leaf, olive, deep])
for x, y, h in [
    (-0.93, -1.14, 1.42),
    (-0.42, -2.02, 0.78),
    (9.32, -1.27, 1.6),
    (7.44, -2.42, 1.25),
    (10.2, -1.62, 1.68),
    (2.6, -3.33, 0.48),
    (6.22, -3.22, 0.65),
]:
    fan(x, y, ground(x, y), h)
for x, y, h in [
    (-1.9, -1.51, 0.36),
    (-1.5, -2.06, 0.26),
    (-0.81, -2.35, 0.23),
    (9.55, -2.05, 0.72),
    (8.83, -2.58, 0.46),
]:
    ball((x, y, ground(x, y)), (h, h * 0.7, h * 0.92), pick(rocks))
for x, y, h in [
    (10.8, -3.5, 1.6),
    (9.32, -4, 1.07),
    (7.56, -4.63, 1.15),
    (0.49, -4.06, 0.58),
    (1.54, -4.53, 0.72),
]:
    bush(x, y, ground(x, y), h, [olive, leaf, deep])
for x, y, h in [
    (-9, -3.8, 0.3),
    (-9.36, -3.95, 0.24),
    (-2.35, -2.04, 0.26),
    (-2.05, -2.55, 0.17),
]:
    ball((x, y, 0.04), (h, h * 0.86, h * 0.9), pick(rocks))
# Standalone characters
potter = place(
    potter,
    "He Guan",
    (0.012, -0.57, 0.42),
    (0.65, -2.37, ground(0.65, -2.37) - 0.05),
    0.99,
    12,
)
beacon = place(
    beacon,
    "Daymark",
    (-1.885, 0.794, 0.71),
    (9.87, 3.03, ground(9.87, 3.03) - 0.03),
    1.875,
    -14,
)
for child in beacon.children:
    if child.data.materials[0] == gold:
        child.data.materials[0] = lit
place(sail, "Homeward", (2.349, -0.731, 0), (-3.79, -1.16, 0), 0.88, 13, -7)
# winding steps from the console
for i in range(5):
    y = -2.72 - i * 0.594
    x = 4.57 - sin(i * 0.69) * 0.96
    ob = ball(
        (x, y, ground(x, y) - 0.013),
        (0.716 - i * 0.018, 0.255, 0.096),
        pick([oat, sand, foam]),
        name="Steps",
    )
    ob.rotation_euler = (0.21 + 0.101 * i, 0, rand(-0.26, 0.26))


def flower(x, y, z, s, col):
    line(
        [(x, y, z - 0.05), (x + 0.03 * s, y, z + 0.23 * s), (x, y, z + 0.414 * s)],
        0.024 * s,
        deep,
        "Stem",
    )
    ball(
        (x - 0.06 * s, y, z + 0.178 * s), (0.121 * s, 0.043 * s, 0.046 * s), leaf, 0.558
    )
    for j in range(6):
        t = pi * j / 3
        ball(
            (
                x + sin(t) * 0.17 * s,
                y + 0.062 * cos(t) * s,
                z + (0.45 + 0.164 * cos(t)) * s,
            ),
            (0.085 * s, 0.077 * s, 0.132 * s),
            col,
            t,
            "Petal",
        )
    ball((x, y - 0.052 * s, z + 0.45 * s), 0.105 * s, orange if col == gold else gold)


for x, y, h in [
    (-1.04, -1.77, 0.78),
    (-0.45, -2.26, 0.61),
    (-0.12, -3.33, 0.8),
    (2.2, -3.6, 0.82),
    (2.54, -3.89, 0.56),
    (5.85, -3.43, 0.87),
    (6.46, -3.14, 1.02),
    (7.72, -3.17, 0.79),
    (8.14, -3.27, 1.3),
    (9.87, -2.94, 1.2),
    (10.49, -2.32, 1.07),
]:
    flower(x, y, ground(x, y), h, pick([gold, petal, petal, pink, berry]))
for i in range(100):
    x = rand(-1.6, 11.25)
    y = rand(-4.95, -1.52)
    z = ground(x, y)
    if z < 0 or abs(x - 4 + sin((-y - 2.72) * 1.17)) < 0.93:
        continue
    h = rand(0.05, 0.2)
    if i % 2:
        ball(
            (x, y, z),
            (h * 0.72, h * 0.71, h * 0.54),
            pick([sunny, foam, olive, gold]),
            name="Blossom",
        )
    else:
        for j in [-1, 0, 1]:
            ball(
                (x + 0.055 * j, y, z + 0.32 * h),
                (0.045, 0.052, h),
                olive,
                j * 0.54,
                "Blade",
            )


def light_source(loc, power, col, size, target=None):
    bpy.ops.object.light_add(type="AREA" if target else "POINT", location=loc)
    o = bpy.context.object
    o.data.energy = power
    o.data.color = rgb(col)
    if target:
        o.data.shape = "DISK"
        o.data.size = size
        o.rotation_euler = (
            (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()
        )
    else:
        o.data.shadow_soft_size = size


if night:
    light_source((-3, -3, 10), 680, "808AFF", 7, (3, 0, 2))
    light_source((4.4, -7, 3.58), 246, "FFB683", 4.1, (3, -1, 2))
    light_source((7, 5, 9), 1550, "8AAFFF", 5, (3, 0, 2))
    light_source((9.41, 2.06, 5.06), 172, "FF8A26", 1.22)
    light_source((2, -4, 3.7), 94, "D0FFE4", 1.53)
    light_source((-1.5, -5, 1.8), 66, "FF9C2A", 0.63)
else:
    light_source((-3, -5, 11), 2060, "FFF4DF", 5, (4, 0, 2))
    light_source((7, 4, 9), 1720, "FFF7EA", 4, (3, 0, 2))
    light_source((9, -6, 4.6), 431, "C1DEFF", 6, (3, 0, 2))
    light_source((-9, -1, 8), 1064, "FFF5DB", 5, (-8, 1, 1))
tree = bpy.data.node_groups.new("Print", "CompositorNodeTree")
scene.compositor_effects.new("Print").node_group = tree
tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
source = tree.nodes.new("CompositorNodeRLayers")
sat = tree.nodes.new("CompositorNodeHueSat")
sat.inputs["Saturation"].default_value = 1.16 if not night else 1.07
output = tree.nodes.new("NodeGroupOutput")
tree.links.new(source.outputs["Image"], sat.inputs["Image"])
tree.links.new(sat.outputs["Image"], output.inputs[0])
if w >= 2000:
    # Turn the wordmark into outlines so the .blend remains portable.
    bpy.ops.object.select_all(action="DESELECT")
    for o in list(scene.objects):
        if o.type == "FONT":
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.convert(target="MESH")
            bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.wm.save_as_mainfile(
        filepath=str(root / f"art/{phase}.blend"), compress=True
    )
scene.render.filepath = str(root / f"output/render/{phase}.png")
bpy.ops.render.render(write_still=True)
