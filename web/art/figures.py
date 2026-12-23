# Adapted from the Web 02 island study. Local coordinates for three reusable miniatures.
import bpy
from math import sin, cos, pi
from objects import plastic

scene = bpy.context.scene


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
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, location=p)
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


def solid_block(p, size, material, edge=0.032):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    o = bpy.context.object
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, scale=True, rotation=False)
    return finish("Block", material, edge)


def beacon():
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
            tube(
                (X + 0.284 * cos(a), Y + 0.284 * sin(a), 2.87),
                0.025,
                0.457,
                teal,
                0.007,
            )
    for z, y in [(1.584, 0.337), (2.351, 0.442)]:
        ball((X, y, z), (0.076, 0.046, 0.124), ink)


def potter():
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


def sail():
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
