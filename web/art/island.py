"""禾罐的周末，海岛、山林、雪原。 Illustrative clay miniatures. Blender 5.3, Cycles transparent
1800 x 1440 at 30fps frames 1/2/3. Seed 4412. AgX Medium High Contrast.
Metric 1BU = 1 cm. Orthographic. Run with -- 640 8 0 for proof."""

from pathlib import Path
import bpy, math, random, sys
from math import sin, cos, pi, radians
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from objects import area, plastic

root = Path(__file__).resolve().parents[1]
out = root / "output/island"
out.mkdir(exist_ok=True, parents=True)
w, samples, variant = map(int, sys.argv[sys.argv.index("--") + 1 :])
random.seed(4412)
rand = random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.scale_length = 0.01
scene.frame_start = 1
scene.frame_end = 3
scene.render.fps = 30
scene.render.engine = "CYCLES"
scene.render.resolution_percentage = 100
scene.render.resolution_x = w
scene.render.resolution_y = round(w * 0.8)
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.cycles.samples = samples
scene.cycles.seed = 4412
scene.cycles.max_bounces = 6
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Sea mist")
scene.world.color = (0.56, 0.69, 0.92)
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"
except Exception:
    pass


def paint(color, rough=0.37, coat=0.09):
    return plastic("#" + color, color, rough, coat, True)


ink = paint("16132A", 0.22)
gold = paint("FFB124")
amber = paint("E97A20")
orange = paint("FF4C16")
red = paint("CE370F")
oat = paint("FFE9A3")
sand = paint("FFD17C")
foam = paint("FFFEF3")
sea = paint("19B7FB", 0.216, 0.27)
rim = paint("157BD9")
light = paint("50F4F5")
grass = paint("90DA33")
leaf = paint("35AD57")
fir = paint("098858")
mint = paint("42CCA9", 0.25, 0.24)
jade = paint("0A8676", 0.24, 0.32)
teal = paint("176782")
face = paint("FFEBC7", 0.26, 0.22)
blush = paint("FF8162")
wood = paint("874029")
rocks = [paint(v) for v in ["7A7381", "B0A097", "645E77"]]


def finish(name, m, b=0):
    ob = bpy.context.object
    ob.name = name
    ob.data.materials.append(m)
    for p in ob.data.polygons:
        p.use_smooth = True
    if b:
        mod = ob.modifiers.new("Soft edge", "BEVEL")
        mod.width = b
        mod.segments = 5
        mod.harden_normals = True
        ob.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return ob


def ball(p, r, m, tilt=0, name="Glaze"):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=p)
    ob = finish(name, m)
    ob.scale = r if type(r) == tuple else (r,) * 3
    ob.rotation_euler.y = tilt
    return ob


def tube(p, r, h, m, b=0.03, r2=None, name="Pottery"):
    bpy.ops.mesh.primitive_cone_add(
        vertices=80, radius1=r, radius2=r if r2 is None else r2, depth=h, location=p
    )
    return finish(name, m, b)


def ring(p, r, t, m):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=r, minor_radius=t, major_segments=96, minor_segments=16, location=p
    )
    return finish("Rim", m)


def line(pts, t, m, name="Trim", curved=True):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = t
    c.bevel_resolution = 4
    c.resolution_u = 16
    c.use_fill_caps = True
    sp = c.splines.new("BEZIER" if curved else "POLY")
    if curved:
        sp.bezier_points.add(len(pts) - 1)
        for v, co in zip(sp.bezier_points, pts):
            v.co = co
            v.handle_left_type = "AUTO"
            v.handle_right_type = "AUTO"
    else:
        sp.points.add(len(pts) - 1)
        for v, co in zip(sp.points, pts):
            v.co = (*co, 1)
    o = bpy.data.objects.new(name, c)
    scene.collection.objects.link(o)
    o.data.materials.append(m)


before_shore = set(scene.objects)
# A hand-thrown dish of water with a sandbar.
for z, r, h, m in [(-0.322, 3.41, 0.31, rim), (-0.15, 3.57, 0.34, sea)]:
    o = tube((0, 0, z), r, h, m, 0.148)
    o.scale.y = 0.786
ball((-0.62, 0.24, 0.018), (2.58, 2.235, 0.49), sand)
ball((-1.037, 0.884, 0.195), (1.907, 1.598, 0.58), grass)
for i in range(69):
    x = rand(-3, 3)
    y = rand(-2.45, 2.45)
    if (
        x * x + (y / 0.79) ** 2 >= 10
        or ((x + 0.62) / 2.57) ** 2 + ((y - 0.24) / 2.234) ** 2 < 1
    ):
        continue
    ball(
        (x, y, 0.022), (rand(0.063, 0.171), 0.035, 0.019), random.choice([foam, light])
    )
for x, y in [
    (-0.53, -2.281),
    (0.633, -2.173),
    (-2.03, -1.811),
    (2, -1.703),
    (2.54, 0.844),
    (2.25, -0.277),
]:
    line(
        [(x + k * 0.09, y + cos(k * pi / 2) * 0.061, 0.014) for k in range(-3, 4)],
        0.03,
        light,
        "Ripple",
    )
for k in range(35):
    x = rand(-1.97, 1.33)
    y = rand(-1.654, -0.73)
    v = ((x + 0.62) / 2.58) ** 2 + ((y - 0.24) / 2.235) ** 2
    if v > 0.95:
        continue
    z = 0.018 + 0.49 * math.sqrt(1 - v)
    ball((x, y, z), (rand(0.025, 0.061), 0.036, 0.022), random.choice([oat, amber]))
for x, y, r in [
    (-2.67, -0.5, 0.36),
    (-2.83, -0.91, 0.21),
    (-2.46, -0.911, 0.25),
    (1.52, 0.206, 0.491),
    (1.88, 0.15, 0.238),
    (1.8, -0.3, 0.23),
    (1.11, -1.367, 0.24),
    (1.48, -1.355, 0.142),
    (-1.86, 1.77, 0.45),
]:
    ball(
        (x, y, 0.171),
        (r, 0.86 * r, rand(0.6, 1.18) * r),
        random.choice(rocks),
        rand(-0.6, 0.6),
    )
for x, y, z, s in [
    (-2.49, -0.257, 0.37, 1),
    (-1.55, -0.68, 0.44, 0.84),
    (0.53, 1.02, 0.454, 1.18),
    (1.05, -0.02, 0.43, 1),
    (-2.42, 0.75, 0.55, 1.22),
    (1.2, -1, 0.24, 0.59),
]:
    for j in range(5):
        a = -1.19 + j * 0.565
        ball(
            (x + sin(a) * 0.316 * s, y + 0.08 * (j % 2), z + 0.32 * s * cos(a)),
            (0.14 * s, 0.115 * s, 0.48 * s),
            [fir, grass, leaf][j % 3],
            a,
            "Shore grass",
        )
# Beacon and gallery
X, Y = -1.885, 0.794


def tower(z, r, h, m, b=0.027, r2=None):
    tube((X, Y, z), r, h, m, b, r2, "Lighthouse")


tower(0.8, 0.62, 0.215, foam, 0.048)
tower(1.1, 0.545, 0.464, orange, 0.024, 0.477)
tower(1.558, 0.476, 0.454, foam, 0.015, 0.419)
tower(1.993, 0.421, 0.423, orange, 0.012, 0.365)
tower(2.38, 0.365, 0.363, foam, 0.021, 0.312)
tower(2.559, 0.478, 0.089, teal)
tower(2.616, 0.486, 0.066, foam)
tower(2.877, 0.275, 0.51, gold)
tower(3.135, 0.429, 0.079, red)
tower(3.284, 0.424, 0.29, orange, 0.03, 0.101)
ball((X, Y, 3.474), 0.104, gold)
ring((X, Y, 2.789), 0.44, 0.021, teal)
for j in range(12):
    a = j * pi / 6
    tube((X + 0.44 * cos(a), Y + 0.44 * sin(a), 2.707), 0.015, 0.169, teal, 0.004)
    if j % 2 == 0:
        tube((X + 0.284 * cos(a), Y + 0.284 * sin(a), 2.87), 0.025, 0.457, teal, 0.007)
for z, y in [(1.584, 0.337), (2.351, 0.442)]:
    ball((X, y, z), (0.076, 0.046, 0.124), ink)
shore = set(scene.objects) - before_shore
# A little celadon artist
X, Y = 0.012, -0.57


def part(x, y, z, r, m, tilt=0):
    return ball((X + x, Y + y, z), r, m, tilt, "He Guan")


for side in [-1, 1]:
    part(0.318 * side, -0.07, 0.582, (0.244, 0.335, 0.185), wood)
    part(0.311 * side, 0, 0.768, (0.17, 0.18, 0.275), jade)
tube((X, Y, 1.18), 0.721, 0.856, teal, 0.165, 0.488, "Smock")
ring((X, Y, 0.935), 0.679, 0.033, foam)
for side in [-1, 1]:
    part(0.611 * side, -0.036, 1.246, (0.198, 0.224, 0.393), mint, -0.584 * side)
    part(0.785 * side, -0.067, 0.988, 0.162, face)
part(0, 0, 1.582, (0.607, 0.612, 0.17), orange)
part(-0.206, -0.573, 1.494, (0.177, 0.101, 0.28), red, 0.621)
part(0.054, -0.597, 1.459, (0.118, 0.113, 0.242), orange, -0.331)
part(0, 0, 2.255, (0.986, 0.851, 0.857), mint)
part(0, -0.473, 2.225, (0.867, 0.549, 0.701), face)
for side in [-1, 1]:
    part(0.312 * side, -0.985, 2.315, (0.066, 0.041, 0.123), ink)
    part(0.513 * side, -0.883, 2.167, (0.12, 0.052, 0.065), blush)
    part(0.921 * side, 0.016, 2.2, (0.145, 0.158, 0.207), jade)
line(
    [(X + x, Y - 1.015, z) for x, z in [(-0.121, 2.19), (0, 2.125), (0.121, 2.19)]],
    0.026,
    ink,
    "Smile",
)
for side in [-1, 1]:
    part(0.117 * side, -1.017, 2.186, 0.025, ink)
# Woven straw hat with a small sprig.
part(0, 0, 2.933, (1.184, 1.071, 0.133), gold)
part(0, 0.02, 3.014, (0.776, 0.784, 0.461), gold)
for j in range(5):
    ring((X, Y, 3.177 + j * 0.046), 0.718 - j * 0.046, 0.018, oat)
ring((X, Y, 3.061), 0.773, 0.067, orange)
part(0, 0, 3.521, (0.04, 0.039, 0.137), fir)
part(-0.116, 0, 3.613, (0.211, 0.086, 0.09), leaf, 0.501)
part(0.151, 0, 3.669, (0.224, 0.096, 0.108), grass, -0.592)
before_star = set(scene.objects)
# Starfish
x, y = -1.146, -1.448
for j in range(5):
    a = j * pi * 0.4
    ball(
        (x + 0.127 * cos(a), y + 0.127 * sin(a), 0.333), (0.181, 0.077, 0.071), orange
    ).rotation_euler.z = a
ball((x, y, 0.363), (0.138, 0.147, 0.092), orange)


# Scene variants belong to the same file.
def group(name, build, frame):
    start = set(scene.objects)
    build()
    for ob in set(scene.objects) - start:
        ob.name = name
        for j in [1, 2, 3]:
            ob.hide_render = j != frame
            ob.hide_viewport = j != frame
            ob.keyframe_insert(data_path="hide_render", frame=j)
            ob.keyframe_insert(data_path="hide_viewport", frame=j)


def boat():
    x, y = 2.349, -0.731
    ball((x, y, 0.154), (0.678, 0.341, 0.203), red)
    ball((x, y, 0.26), (0.61, 0.31, 0.133), foam)
    tube((x, y, 0.974), 0.03, 1.53, wood)
    ball((x, y, 1.764), 0.062, orange)
    for s, h, m in [(-1, 1.62, orange), (1, 1.394, oat)]:
        verts = [
            (x + s * 0.058, y, 0.498),
            (x + s * 0.594, y, 0.498),
            (x + s * 0.058, y, h),
        ]
        mesh = bpy.data.meshes.new("Sail")
        mesh.from_pydata(verts, [], [(0, 1, 2)])
        ob = bpy.data.objects.new("Sail", mesh)
        scene.collection.objects.link(ob)
        ob.data.materials.append(m)
        ob.modifiers.new("Canvas", "SOLIDIFY").thickness = 0.091
        b = ob.modifiers.new("Hem", "BEVEL")
        b.width = 0.043
        b.segments = 6


def birds():
    for x, y, z, s in [(2.059, -0.423, 2.576, 1), (2.678, 0.121, 1.819, 0.63)]:
        ball((x, y, z), (0.27 * s, 0.226 * s, 0.193 * s), foam)
        ball((x - 0.273 * s, y - 0.161 * s, z + 0.09 * s), 0.182 * s, foam)
        ball((x - 0.337 * s, y - 0.328 * s, z + 0.135 * s), 0.033 * s, ink)
        ball(
            (x - 0.478 * s, y - 0.22 * s, z + 0.069 * s),
            (0.123 * s, 0.079 * s, 0.064 * s),
            gold,
        )
        for k in [-1, 1]:
            ball(
                (x + 0.13 * s + k * 0.271 * s, y - k * 0.31 * s, z + 0.221 * s),
                (0.362 * s, 0.135 * s, 0.084 * s),
                foam,
                -k * 0.541,
            )


boat()
birds()
for ob in shore.union(set(scene.objects) - before_star):
    for f in [1, 2, 3]:
        ob.hide_render = ob.hide_viewport = f != 1
        ob.keyframe_insert(data_path="hide_render", frame=f)
        ob.keyframe_insert(data_path="hide_viewport", frame=f)


# Alternate scenes. Each one lives on a different timeline frame.
def solid_block(p, size, material, edge=0.032):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    o = bpy.context.object
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, scale=True, rotation=False)
    return finish("Block", material, edge)


def base_plate(base, top):
    for z, r, h, m in [(-0.322, 3.41, 0.31, base), (-0.15, 3.57, 0.34, top)]:
        tube((0, 0, z), r, h, m, 0.148).scale.y = 0.786
    ball((-0.32, 0.16, 0), (2.77, 2.21, 0.49), top)
    for x, y, r in [(-2.51, 0.923, 1.001), (1.31, 1.29, 1.076), (-1.226, 1.318, 1.25)]:
        ball((x, y, 0.136), (r, r * 0.89, r * 0.456), top)
    for j in range(7):
        y = -2.44 + j * 0.284
        ball(
            (-0.018 + 0.12 * sin(j * 1.5), y, 0.055 + 0.425 * min(1, j / 6)),
            (0.306, 0.173, 0.064),
            random.choice([oat, sand, rocks[1]]),
        )


def trees(spec, snow=False):
    for x, y, k in spec:
        tube((x, y, 0.756), 0.21 * k, 1.244, wood)
        for i in range(3):
            z = 0.844 + k * (0.45 + i * 0.59)
            r = k * (0.79 - i * 0.113)
            tube((x, y, z), r, 1.32 * k, [fir, leaf, grass][i], 0.11, 0.081)
            if snow:
                tube((x, y, z + 0.255 * k), r * 0.844, 1.031 * k, foam, 0.128, 0.086)


def woods():
    base_plate(fir, grass)
    trees(
        [
            (-2.78, 0.47, 0.591),
            (-2.15, 0.93, 1.044),
            (-1.48, 1.41, 0.765),
            (1.15, 1.283, 0.716),
            (2.499, 0.863, 0.86),
            (2.878, 0.102, 0.51),
        ]
    )
    # Little field mushrooms, wildflowers, and a sign for the trail.
    for x, y, s in [
        (-2.01, -0.79, 1.3),
        (-1.44, -1.15, 0.87),
        (1.349, -1.11, 0.82),
        (2.31, -1.124, 0.673),
    ]:
        tube((x, y, 0.356), 0.142 * s, 0.655, oat, 0.05, 0.091 * s)
        ball((x, y, 0.652), (0.328 * s, 0.328 * s, 0.277 * s), orange)
        for a in [0, 2, 4, 6, 8]:
            ball(
                (x + 0.208 * s * sin(a), y + 0.208 * s * cos(a), 0.652 + s * 0.213),
                0.052 * s,
                foam,
            )
    for x, y in [
        (-2.724, -0.547),
        (-1.388, 0.55),
        (1.118, 0.338),
        (1.844, -1.396),
        (2.631, -0.859),
        (-1.21, -1.688),
    ]:
        for i in range(5):
            ball(
                (x + 0.096 * cos(i * 1.257), y + 0.088 * sin(i * 1.257), 0.203),
                0.09,
                foam,
            )
        ball((x, y, 0.285), 0.082, gold)
    solid_block((1.889, -0.222, 1), (0.184, 0.174, 1.721), wood)
    for z, c, d in [(1.23, gold, -1), (1.738, orange, 1)]:
        solid_block((1.888, -0.394, z), (1.25, 0.182, 0.372), c, 0.069)
        for i in range(2):
            solid_block(
                (1.81 + (i - 0.5) * 0.347 * d, -0.497, z), (0.215, 0.038, 0.049), foam
            )
        for j in [-1, 1]:
            solid_block(
                (1.86 + 0.372 * d, -0.495, z + j * 0.042),
                (0.142, 0.026, 0.047),
                foam,
                0.015,
            ).rotation_euler.y = j * d * 0.73
    for x, y, z in [
        (-1.402, -0.38, 1.71),
        (1.628, 0.182, 2.665),
        (-3.183, 0.172, 2.18),
    ]:
        ball((x, y, z), (0.045, 0.047, 0.146), wood)
        for d in [-1, 1]:
            ball((x + d * 0.144, y, z + 0.061), (0.114, 0.054, 0.19), gold, 0.73 * d)
            ball(
                (x + d * 0.116, y, z - 0.087), (0.086, 0.043, 0.107), orange, -0.74 * d
            )


ice = paint("AAD7FB")
blue = paint("5568EF")
violet = paint("9381EF")


def winter():
    base_plate(blue, ice)
    ball((-0.39, 0.555, 0.073), (2.821, 2.104, 0.462), foam)
    trees(
        [
            (-2.709, 0.177, 0.68),
            (-1.94, 0.961, 0.942),
            (-1.279, 1.477, 0.74),
            (1.501, 1.26, 0.804),
            (2.695, 0.637, 0.528),
        ],
        True,
    )
    for x, y, k in [(1.957, -0.58, 1), (-1.845, -0.878, 0.826)]:
        for z, r in [(0.571, 0.52), (1.182, 0.384)]:
            ball((x, y, z * k + 0.153), r * k, foam)
        ring((x, y, 0.153 + 0.914 * k), 0.328 * k, 0.076 * k, red)
        for j in [-1, 1]:
            ball((x + j * 0.136 * k, y - 0.36 * k, 0.153 + 1.24 * k), 0.042 * k, ink)
        ball(
            (x, y - 0.408 * k, 0.153 + 1.17 * k),
            (0.053 * k, 0.13 * k, 0.053 * k),
            orange,
        )
        tube((x, y, 0.153 + 1.566 * k), 0.296 * k, 0.22 * k, violet, 0.041, 0.249 * k)
        ball((x, y, 0.153 + 1.731 * k), 0.09 * k, gold)
    for x, y, z, k in [
        (2.267, -0.227, 2.98, 1),
        (2.877, -0.652, 2.551, 0.61),
        (-1.22, -0.434, 3.46, 0.54),
        (-3.085, -0.187, 2.506, 0.5),
    ]:
        for i in range(5):
            t = i * pi * 0.4
            ball(
                (x + k * 0.148 * sin(t), y, z + k * 0.148 * cos(t)),
                (0.12 * k, 0.104 * k, 0.236 * k),
                gold,
                t,
            )
        ball((x, y, z), 0.172 * k, gold)
    for x, y, t in [
        (1.165, -1.347, 0.15),
        (-2.308, -0.217, 0.29),
        (-1.318, -1.431, 0.22),
        (2.411, -0.136, 0.36),
    ]:
        ball((x, y, 0.207), t, foam)


group("Hills", woods, 2)
group("Snow", winter, 3)

area("Window", (-4, -5, 8), (1, 0.97, 0.89), 730, 5, 5)
area("Sky", (2, 3, 6), (0.79, 0.92, 1), 567, 3, 4)
area("Fill", (4, -4, 3), (0.87, 0.92, 1), 184, 3, 4)
bpy.ops.object.camera_add(location=(3, -16, 8.5))
cam = scene.camera = bpy.context.object
cam.rotation_euler = (
    (Vector((0, 0, 1.263)) - cam.location).to_track_quat("-Z", "Y").to_euler()
)
cam.data.type = "ORTHO"
cam.data.ortho_scale = 7.59
if w > 1000:
    bpy.ops.wm.save_as_mainfile(filepath=str(root / "art/Island.blend"))
for f in range(1, 4) if not variant else [variant]:
    scene.frame_set(f)
    scene.render.filepath = str(out / f"{f}.png")
    bpy.ops.render.render(write_still=True)
