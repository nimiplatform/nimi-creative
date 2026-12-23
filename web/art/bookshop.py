"""A bookshop at the other end of the evening. Still 1, RGBA, AgX."""

from pathlib import Path
from math import radians
from mathutils import Vector
import sys, random, bpy

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
bpy.ops.wm.read_factory_settings(use_empty=True)
from figures import *

w, n = map(int, sys.argv[sys.argv.index("--") + 1 :])
scene.render.engine = "CYCLES"
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
scene.render.resolution_x = scene.render.resolution_y = w
scene.render.resolution_percentage = 100
scene.unit_settings.scale_length = 0.01
scene.render.fps = 30
scene.frame_start = scene.frame_end = 1
scene.cycles.samples = n
scene.cycles.seed = 4413
scene.cycles.max_bounces = 5
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Moonlight")
scene.world.color = (0.074, 0.124, 0.33)
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
except (TypeError, ValueError):
    pass
for d in prefs.devices:
    d.use = d.type == "METAL"
if any(d.use for d in prefs.devices):
    scene.cycles.device = "GPU"
random.seed(4413)
violet = paint("5357A6")
pine = paint("03586C")
sky = paint("79AEF0")
lilac = paint("977DEC")
night = paint("1B2554")
copper = paint("CC541F")
glow = paint("FFCC63")
shader = glow.node_tree.nodes["Principled BSDF"]
shader.inputs["Emission Color"].default_value = (1, 0.47, 0.11, 1)
shader.inputs["Emission Strength"].default_value = 4


def block(x, y, z, w, d, h, c, b=0.035, angle=0):
    o = solid_block((x, y, z), (w, d, h), c, b)
    o.rotation_euler.y = radians(angle)
    return o


def lamp(pos, power, r=0.37, color=(1, 0.4, 0.084)):
    bpy.ops.object.light_add(type="POINT", location=pos)
    a = bpy.context.object.data
    a.energy = power
    a.shadow_soft_size = r
    a.color = color


for z, r, h, c in [
    (-0.6, 4.52, 0.36, night),
    (-0.32, 4.73, 0.32, violet),
    (-0.147, 4.78, 0.12, gold),
    (0, 4.81, 0.32, sky),
    (0.16, 4.76, 0.18, foam),
]:
    tube((0, 0, z), r, h, c, 0.12).scale.y = 0.79
# Deep blue timber and a high, sloping copper roof.
block(0, 0.42, 2.18, 4.75, 3.44, 3.87, pine, 0.12)
for x in [-2.34, 2.34]:
    block(x, -1.27, 2.06, 0.2, 0.18, 3.6, teal)
block(0, 0.42, 3.87, 4.97, 3.68, 0.31, gold, 0.09)
for i in range(24):
    block(0, 0.42, 4 + i * 0.087, 4.76 - i * 0.195, 3.41, 0.144, teal, 0.038)
for j in [-1, 1]:
    block(j * 1.36, 0.38, 5.13, 3.81, 4.04, 0.32, copper, 0.105, 42 * j)
    for i in range(12):
        block(
            j * 1.36, -1.51 + 0.346 * i, 5.284, 3.89, 0.14, 0.208, orange, 0.069, 42 * j
        )
    block(j * 1.36, -1.603, 5.203, 3.82, 0.21, 0.22, oat, 0.07, 42 * j)
block(0, 0.4, 6.489, 0.42, 4.26, 0.35, orange, 0.139)
block(1.66, 1.33, 5.25, 0.59, 0.61, 1.67, red, 0.061)
block(1.66, 1.33, 6.08, 0.74, 0.73, 0.26, amber, 0.056)
for x, y, z, s in [
    (1.67, 1.37, 6.54, 0.222),
    (1.9, 1.4, 6.97, 0.32),
    (2.35, 1.4, 7.52, 0.41),
]:
    ball((x, y, z), s, foam)
# Window bays, clock and entrance
for x in [-0.76, 0.76]:
    block(x, -1.354, 1.724, 1.33, 0.18, 2.47, glow)
for x in [-1.95, 1.95]:
    block(x, -1.35, 1.68, 0.72, 0.24, 2.82, wood)
for x in [0, -1.5, 1.5]:
    block(x, -1.55, 1.61, 0.174, 0.26, 2.72, gold)
for j in [-1, 1]:
    for z in [1.41, 2.32]:
        block(0.78 * j, -1.5, z, 1.43, 0.14, 0.094, wood)
    block(0.785 * j, -1.5, 1.76, 0.063, 0.09, 2.2, wood)
block(0, -1.58, 0.605, 3.07, 0.56, 0.38, teal)
block(0, -1.515, 0.868, 3.11, 0.45, 0.144, amber)
for j in [0, 1, 2]:
    block(2.393, 0.48, 1.79 + j * 0.71, 0.148, 2.3, 0.604, glow)
for y in [-0.69, 0.067, 0.91, 1.66]:
    block(2.505, y, 2.39, 0.151, 0.111, 2.31, gold)
block(2.49, 0.48, 1.317, 0.42, 2.55, 0.19, amber)
for z, r, d, c in [(4.924, 0.679, 0.125, wood), (4.924, 0.573, 0.195, glow)]:
    tube((0, -1.347, z), r, d, c).rotation_euler.x = pi / 2
ball((0, -1.49, 4.924), 0.075, ink)
line(
    [(-0.27, -1.477, 5.19), (0, -1.477, 4.924), (0.304, -1.477, 5.074)],
    0.043,
    wood,
    curved=False,
)
for i in range(13):
    x = (i - 6) * 0.378
    c = foam if i % 2 else red
    block(x, -1.84, 3.208, 0.382, 1.207, 0.173, c, 0.051).rotation_euler.x = 0.44
    ball((x, -2.391, 2.933), (0.192, 0.097, 0.197), c)
for x in [-1.94, 1.94]:
    for row in range(4):
        z = 0.65 + row * 0.56
        for i in range(5):
            h = random.uniform(0.308, 0.454)
            block(
                x - 0.27 + 0.136 * i,
                -1.537,
                z + h / 2,
                0.128,
                0.28,
                h,
                random.choice([lilac, mint, orange, oat, gold]),
                0.012,
            )
        block(x, -1.55, z, 0.848, 0.432, 0.109, amber)
for x in [-1.22, 0.72, 1.11]:
    for j, c in enumerate([jade, red, oat]):
        block(
            x, -1.72, 1.011 + j * 0.112, 0.37, 0.32, 0.108, c, 0.012
        ).rotation_euler.z = j * 0.4
# Round table and open book
tube((1.87, -2.29, 0.65), 0.07, 0.88, wood)
tube((1.87, -2.29, 0.298), 0.41, 0.1, red)
tube((1.87, -2.29, 1.09), 0.69, 0.13, amber)
for j in [-1, 1]:
    block(1.87 + j * 0.23, -2.29, 1.239, 0.47, 0.6, 0.126, oat, 0.026, -15 * j)
    for i in range(4):
        block(
            1.87 + j * 0.23,
            -2.47 + i * 0.116,
            1.31,
            0.311,
            0.015,
            0.019,
            copper,
            0,
            -15 * j,
        )
for x, y, k in [
    (-3.27, -0.24, 1.03),
    (-3.83, -0.97, 0.63),
    (3.63, 1, 0.97),
    (3.67, -0.35, 0.67),
]:
    tube((x, y, 0.71), 0.203, 1, wood)
    for j in range(3):
        h = (1.205 + j * 0.83) * k
        r = (1.02 - 0.15 * j) * k
        tube((x, y, h), r, 1.65 * k, [fir, jade, mint][j], 0.137, 0.08)
        tube((x, y, h + 0.344 * k), r * 0.805, 1.36 * k, foam, 0.131, 0.062)
for x, y in [(-2.77, -2.15), (3.25, -1.35)]:
    tube((x, y, 1.411), 0.058, 2.46, night)
    tube((x, y, 0.442), 0.16, 0.46, teal)
    tube((x, y, 2.641), 0.248, 0.498, glow, 0.028, 0.319)
    tube((x, y, 3.021), 0.401, 0.281, night, 0.029, 0.057)
    ball((x, y, 3.19), 0.08, amber)
    lamp((x, y - 0.282, 2.712), 68)
before = set(scene.objects)
potter()
parts = set(scene.objects) - before
obj = bpy.data.objects.new("Potter", None)
scene.collection.objects.link(obj)
obj.location = (-0.53, -2.49, 0.017)
obj.rotation_euler.z = 0.56
obj.scale = (0.631,) * 3
for ob in parts:
    ob.parent = obj
for j in range(26):
    a = random.uniform(0, 2 * pi)
    ball((4.16 * cos(a), 3.123 * sin(a), 0.242), random.uniform(0.057, 0.19), foam)
lamp((-4, -6, 9), 1432, 2.3, (0.73, 0.79, 1))
lamp((2, 4, 10), 1772, 2.2, (0.46, 0.77, 1))
lamp((7, -3, 5), 711, 3, (0.52, 0.64, 1))
lamp((0.27, -2.02, 2.275), 57, 0.73)
lamp((-0.08, -3.79, 2.398), 56, 1.5, (1, 0.77, 0.47))
lamp((2.86, 0.23, 2.38), 31)
bpy.ops.object.camera_add(location=(8, -19, 10.2))
camera = scene.camera = bpy.context.object
camera.rotation_euler = (
    (Vector((0, 0, 3.11)) - camera.location).to_track_quat("-Z", "Y").to_euler()
)
camera.data.type = "ORTHO"
camera.data.ortho_scale = 10.48
if w > 1000:
    bpy.ops.wm.save_as_mainfile(
        filepath=str(root / "art/bookshop.blend"), compress=True
    )
scene.render.filepath = str(root / "output/render/bookshop.png")
bpy.ops.render.render(write_still=True)
