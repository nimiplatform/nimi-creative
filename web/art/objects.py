"""Nimi desktop accessories. Run from this site's directory.
    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
        --offline-mode --disable-autoexec --python-exit-code 1 -P art/objects.py
Add -- --preview for 400px stills only in output/objects; append e.g. --only code
after -- to work on a single asset. Requires Cycles and cwebp on PATH.
All shots are RGBA stills at frame 1, 24 fps, 1 BU = 1 cm, orthographic,
800px square, transparent world, AgX Medium High Contrast, fixed seed 4319.
"""

from pathlib import Path
from math import sin, cos, pi, radians, tan
import argparse
import subprocess
import sys

import bpy
from mathutils import Vector, Euler

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "objects"
PUBLIC = ROOT / "public" / "art"


def rgb(h):
    parts = [int(h[i : i + 2], 16) / 255 for i in range(0, 6, 2)]
    return tuple(
        v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in parts
    )


def plastic(name, h, rough=0.36, coat=0.1, grain=False):
    mat = bpy.data.materials.new(name)
    tree = mat.node_tree
    shader = tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*rgb(h), 1.0)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Coat Weight"].default_value = coat
    shader.inputs["Coat Roughness"].default_value = 0.21
    if grain:
        tex = tree.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = 150
        tex.inputs["Detail"].default_value = 2
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.105
        bump.inputs["Distance"].default_value = 0.003
        tree.links.new(tex.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return mat


def rot(x, y, z):
    return Euler(tuple(map(radians, (x, y, z))))


def group(name, at, angles, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot(*angles)
    obj.parent = parent
    return obj


def solid(name, rings, mat, parent, bevel=0):
    """Counter-clockwise contours parallel to XY, from back to front."""
    v = [p for r in rings for p in r]
    m = len(rings[0])
    quads = []
    for i in range(0, len(v) - m, m):
        for j in range(m):
            a, b = i + j, i + (j + 1) % m
            quads.append((a, b, b + m, a + m))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(
        v, [], [tuple(reversed(range(m))), *quads, tuple(range(len(v) - m, len(v)))]
    )
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    if bevel:
        edge = obj.modifiers.new("Rolled edge", "BEVEL")
        edge.width = bevel
        edge.segments = 10
        edge.limit_method = "ANGLE"
        edge.angle_limit = radians(23)
        edge.use_clamp_overlap = False
        edge.harden_normals = True
        normals = obj.modifiers.new("Planar faces", "WEIGHTED_NORMAL")
        normals.keep_sharp = True
    return obj


def extrude(name, xy, z, thick, mat, parent, bevel):
    return solid(
        name,
        [[(x, y, z + dz) for x, y in xy] for dz in (-thick / 2, thick / 2)],
        mat,
        parent,
        bevel,
    )


def rounded(w, h, r):
    pts = []
    for k, (dx, dy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(19):
            a = pi / 2 * (k + i / 18)
            pts.append(((w / 2 - r) * dx + r * cos(a), (h / 2 - r) * dy + r * sin(a)))
    return pts


def tile(name, center, size, radius, bevel, mat, parent):
    x, y, z = center
    w, h, t = size
    obj = extrude(name, rounded(w, h, radius), 0, t, mat, parent, bevel)
    obj.location = (x, y, z)
    return obj


def code():
    base = group("Developer key", (0, 0, 0), (-23, 18, 14))
    cap = plastic("Iris ABS", "A15EFF", 0.35, 0.1, True)
    dark = plastic("Violet ABS", "4C20A4", 0.34)
    ink = plastic("Graphite", "141021", 0.39, 0.02)
    tile("Switch housing", (0, 0, -0.536), (2.34, 2.34, 0.291), 0.28, 0.066, dark, base)
    tile("Switch gasket", (0, 0, -0.37), (2.2, 2.2, 0.12), 0.27, 0.03, ink, base)
    # The flared skirt rolls into the slightly dished key top.
    profile = [
        (2.15, 0.28, -0.355),
        (2.29, 0.32, -0.355),
        (2.342, 0.33, -0.345),
        (2.377, 0.34, -0.318),
        (2.393, 0.345, -0.28),
        (2.388, 0.345, -0.232),
        (2.313, 0.338, -0.024),
        (2.252, 0.332, 0.18),
        (2.212, 0.324, 0.352),
        (2.194, 0.32, 0.431),
        (2.169, 0.315, 0.486),
        (2.124, 0.304, 0.536),
        (2.064, 0.29, 0.57),
        (1.98, 0.26, 0.591),
        (1.908, 0.235, 0.594),
        (1.832, 0.204, 0.59),
        (1.58, 0.18, 0.573),
        (1.24, 0.155, 0.556),
        (0.9, 0.12, 0.542),
        (0.52, 0.09, 0.532),
        (0.1, 0.025, 0.529),
    ]
    solid(
        "Dished keytop",
        [[(x, y, z) for x, y in rounded(w, w, r)] for w, r, z in profile],
        cap,
        base,
    )
    # Double-shot graphic. The extrusion starts below the surface of the cap.
    left = [
        (-0.85, -0.077),
        (-0.42, -0.388),
        (-0.32, -0.238),
        (-0.65, 0),
        (-0.32, 0.238),
        (-0.42, 0.388),
        (-0.85, 0.077),
    ]
    left = [(x - 0.023, y) for x, y in left]
    slash = [(-0.31, -0.46), (-0.126, -0.46), (0.31, 0.46), (0.126, 0.46)]
    for name, outline in [
        ("Left", left),
        ("Solidus", slash),
        ("Right", [(-x, -y) for x, y in left]),
    ]:
        obj = extrude(name, outline, 0.515, 0.055, ink, base, 0.013)
        for v in obj.data.vertices:
            v.co.z += 0.054 * max(abs(v.co.x), abs(v.co.y)) ** 2
    return base


def folder():
    base = group("Project folder", (0, 0, 0), (22, -20, -12))
    amber = plastic("Saffron", "FFA200", 0.32, 0.12, True)
    yellow = plastic("Sunflower", "FFD007", 0.33, 0.14, True)
    paper = plastic("Paper", "FFFCF4", 0.57, 0)
    line = plastic("Printer ink", "748091", 0.52, 0)
    print_ink = plastic("Black ink", "442605", 0.45)
    # Continuous die-cut back and tab.
    back = [
        (-1.59, -1.07),
        (1.59, -1.07),
        (1.59, 0.963),
        (-0.1, 0.963),
        (-0.365, 1.5),
        (-1.59, 1.5),
    ]
    extrude("Tabbed back", back, -0.34, 0.204, amber, base, 0.097)
    tile("Spine", (0, -0.941, -0.02), (3.15, 0.272, 0.76), 0.122, 0.106, amber, base)
    for i, (roll, offset, y) in enumerate(
        [(6, -0.07, 0.29), (-5, 0.07, 0.183), (2, 0, 0.119)]
    ):
        page = group(
            "Sheet %d" % i, (offset, y, -0.168 + i * 0.117), (i * 2.45, 0, roll), base
        )
        tile(
            "Rounded stock", (0, 0, 0), (2.76, 2.045, 0.064), 0.083, 0.018, paper, page
        )
        for j, w in enumerate((1.22, 2.25, 1.9)):
            tile(
                "Rule",
                (-1.15 + w / 2, 0.805 - j * 0.165, 0.033),
                (w, 0.066, 0.006),
                0.031,
                0.002,
                line,
                page,
            )
    face = group("Cover", (0, -0.17, 0.412), (9, 0, 0), base)
    tile("Front panel", (0, 0, 0), (3.226, 1.872, 0.245), 0.211, 0.117, yellow, face)
    for i, x in enumerate(
        (-0.018, 0.034, 0.063, 0.123, 0.151, 0.203, 0.258, 0.296, 0.339, 0.403, 0.432)
    ):
        tile(
            "Spine mark",
            (-1.297 + x, -0.623, 0.123),
            (0.028 if i in (0, 3, 6, 9) else 0.012, 0.165, 0.005),
            0.004,
            0.001,
            print_ink,
            face,
        )
    return base


def burst():
    base = group("Six arms", (0, 0, 0), (16, -24, 18))
    tangerine = plastic("Tangerine enamel", "FF4808", 0.36, 0.165, True)
    # Offset arcs keep the six concave corner fillets tangent to the
    # extruded arm bevels, with an independent radius on each outer tip.
    radius, half, tip, root = 1.39, 0.33, 0.224, 0.069

    def contour(d, z):
        xy = []
        for k in range(6):
            a = k * pi / 3
            for cx, cy, r, start, sweep in (
                (radius - tip, -half + tip, tip - d, -90, 90),
                (radius - tip, half - tip, tip - d, 0, 90),
                ((half + root) / tan(pi / 6), half + root, root + d, -90, -120),
            ):
                for i in range(17):
                    b = radians(start + sweep * i / 16)
                    x, y = cx + r * cos(b), cy + r * sin(b)
                    xy.append((x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z))
        return xy

    angles = [i * pi / 32 for i in range(17)]
    face = [(0.192 * (1 - cos(a)), 0.124 + 0.192 * sin(a)) for a in angles] + [
        (0.213, 0.316)
    ]
    profile = [(d, -z) for d, z in reversed(face)] + face
    solid("Asterisk", [contour(d, z) for d, z in profile], tangerine, base)
    return base


def chat():
    base = group("Hello", (0, 0, 0), (14, -24, -12))
    grape = plastic("Grape", "974EFC", 0.26, 0.26, True)
    porcelain = plastic("Milk", "FFFCF2", 0.31, 0.1)
    pts = rounded(3.06, 2.21, 0.671)
    pts[57:57] = [(-0.71, -1.105), (-0.74, -1.71), (0.118, -1.105)]
    extrude("Bubble", pts, 0, 0.73, grape, base, 0.192)
    for x in [-0.758, 0, 0.758]:
        tile("Dot", (x, 0, 0.355), (0.391, 0.391, 0.102), 0.195, 0.05, porcelain, base)
    return base


def book():
    base = group("Field notes", (0, 0, 0), (14, -26, 13))
    blue = plastic("Binding", "2656F5", 0.36, 0.1, True)
    dark = plastic("Spine", "101023", 0.34)
    cream = plastic("Pages", "FFF7D9", 0.54)
    orange = plastic("Marker", "FF5116", 0.32)
    tile("Back", (0, 0, -0.345), (2.22, 2.837, 0.17), 0.19, 0.072, blue, base)
    tile("Pages", (0, 0, 0), (2.081, 2.696, 0.583), 0.162, 0.067, cream, base)
    tile("Spine", (-1.022, 0, 0), (0.329, 2.826, 0.849), 0.14, 0.12, blue, base)
    tile("Cover", (0, 0, 0.345), (2.22, 2.837, 0.17), 0.19, 0.072, blue, base)
    tile("Label", (0.008, 0.478, 0.432), (1.35, 0.874, 0.046), 0.098, 0.02, cream, base)
    for i, w in enumerate([0.82, 0.99, 0.61]):
        tile(
            "Text",
            (-0.51 + w / 2, 0.626 - i * 0.153, 0.455),
            (w, 0.052, 0.01),
            0.019,
            0.004,
            dark,
            base,
        )
    extrude(
        "Bookmark",
        [(0.373, -1.785), (0.54, -1.61), (0.707, -1.785), (0.707, -1), (0.373, -1)],
        0.172,
        0.053,
        orange,
        base,
        0.018,
    )
    return base


def tape():
    base = group("Tape", (0, 0, 0), (25, -20, -14))
    plum = plastic("Shell", "D0ACFF", 0.34, 0.16, True)
    ink = plastic("Black", "19152A", 0.38)
    yellow = plastic("Sunny", "FFB600", 0.36)
    tangerine = plastic("Orange", "FF5312", 0.37)
    white = plastic("White", "FFFBE3", 0.45)
    tile("Base", (0, 0, 0), (3.3, 2.114, 0.442), 0.195, 0.086, plum, base)
    tile("Label", (0, 0.132, 0.227), (2.897, 1.425, 0.06), 0.177, 0.029, white, base)
    tile("Bar", (0, 0.132, 0.266), (2.39, 0.712, 0.082), 0.355, 0.04, ink, base)
    for x in [-0.817, 0.817]:
        for w, z, m in [(0.5, 0.31, white), (0.286, 0.32, ink)]:
            tile("Spool", (x, 0.132, z), (w, w, 0.026), w * 0.499, 0.012, m, base)
        for j in range(6):
            a = pi * j / 3
            tile(
                "Gear",
                (x + 0.118 * cos(a), 0.132 + 0.118 * sin(a), 0.336),
                (0.067, 0.067, 0.017),
                0.03,
                0.008,
                white,
                base,
            )
    for y, m in [(-0.361, tangerine), (-0.482, yellow)]:
        tile("Trim", (0, y, 0.26), (2.644, 0.113, 0.022), 0.045, 0.009, m, base)
    for i, w in enumerate([0.53, 0.15, 0.21, 0.078, 0.386]):
        tile(
            "Mark",
            (-0.976 + i * 0.479, 0.659, 0.261),
            (w, 0.06, 0.017),
            0.025,
            0.007,
            ink,
            base,
        )
    extrude(
        "Trapezoid",
        [(-1.14, -1.044), (1.14, -1.044), (0.96, -0.697), (-0.96, -0.697)],
        0.25,
        0.131,
        plum,
        base,
        0.044,
    )
    for x in [-0.84, -0.461, 0.461, 0.84]:
        tile("Hole", (x, -0.88, 0.314), (0.146, 0.146, 0.016), 0.07, 0.007, ink, base)
    return base


def pencil():
    base = group("Draw", (0, 0, 0), (0, -28, -48))
    amber = plastic("Yellow", "FFB600", 0.31)
    cream = plastic("Cedar", "FFD7A6", 0.39)
    lead = plastic("Ink", "211626", 0.38)
    coral = plastic("Eraser", "FF4E27", 0.39)
    metal = plastic("Ferrule", "B7CCEE", 0.251)
    metal.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.81
    for n, y, r1, r2, h, m in [
        (8, 0.074, 0.428, 0.428, 2.51, amber),
        (8, -1.452, 0.151, 0.426, 0.58, cream),
        (8, -1.886, 0.019, 0.151, 0.298, lead),
        (64, 1.384, 0.437, 0.437, 0.395, metal),
        (64, 1.769, 0.394, 0.394, 0.417, coral),
        (64, 1.236, 0.456, 0.456, 0.077, metal),
        (64, 1.52, 0.456, 0.456, 0.077, metal),
    ]:
        bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r1, radius2=r2, depth=h)
        o = bpy.context.object
        o.parent = base
        o.location = (0, y, 0)
        o.rotation_euler.x = -pi / 2
        o.data.materials.append(m)
        b = o.modifiers.new("Edge", "BEVEL")
        b.segments = 4
        b.width = 0.061 if m == coral else 0.018
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return base


def area(name, point, color, watts, width, height):
    data = bpy.data.lights.new(name, type="AREA")
    data.shape = "RECTANGLE"
    data.energy, data.size, data.size_y = watts, width, height
    data.color = color
    light = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(light)
    light.location = point
    light.rotation_euler = (-Vector(point)).to_track_quat("-Z", "Y").to_euler()


def render(name, make, preview):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 0.01
    scene.frame_start = scene.frame_end = 1
    scene.render.fps = 24
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = scene.render.resolution_y = 400 if preview else 800
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.cycles.seed, scene.cycles.samples = 4319, 8 if preview else 28
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.world = bpy.data.worlds.new("Studio")
    env = scene.world.node_tree.nodes["Background"]
    env.inputs["Color"].default_value = (0.69, 0.7, 1, 1)
    env.inputs["Strength"].default_value = 0.39
    area("Softbox", (-2, 4.5, 6), (1, 0.95, 0.92), 640, 4.5, 4.5)
    area("Rim", (4.1, 3, -1.3), (1, 0.91, 0.8), 560, 2, 4)
    area("Blue bounce", (1.2, -4, 2), (0.63, 0.79, 1), 43, 5, 4)
    area("Strip", (-4, 1, -2.7), (0.84, 0.89, 1), 83, 1.4, 4)
    tree = bpy.data.node_groups.new("Color", "CompositorNodeTree")
    scene.compositor_effects.new("Color").node_group = tree
    tree.interface.new_socket(
        name="Image", in_out="OUTPUT", socket_type="NodeSocketColor"
    )
    source = tree.nodes.new("CompositorNodeRLayers")
    sat = tree.nodes.new("CompositorNodeHueSat")
    sat.inputs["Saturation"].default_value = {
        "code": 1.075,
        "folder": 1.165,
        "burst": 1.035,
    }.get(name, 1.115)
    output = tree.nodes.new("NodeGroupOutput")
    tree.links.new(source.outputs["Image"], sat.inputs["Image"])
    tree.links.new(sat.outputs["Image"], output.inputs[0])
    if name == "folder":
        area("Warm fill", (4, 0.8, 4.5), (1, 0.92, 0.77), 335, 3.8, 4)
    make()
    # Frame the evaluated silhouette, including bevels.
    graph = bpy.context.evaluated_depsgraph_get()
    points = [
        o.matrix_world @ v.co
        for o in graph.objects
        if o.type == "MESH"
        for v in o.data.vertices
    ]
    bounds = [(min(p[i] for p in points), max(p[i] for p in points)) for i in (0, 1)]
    lens = bpy.data.cameras.new("Product orthographic")
    lens.type = "ORTHO"
    lens.ortho_scale = max(b - a for a, b in bounds) / 0.92
    camera = bpy.data.objects.new("Camera", lens)
    bpy.context.collection.objects.link(camera)
    camera.location = (*(sum(b) / 2 for b in bounds), 12)
    scene.camera = camera
    png = OUT / (name + ("-preview.png" if preview else ".png"))
    scene.render.filepath = str(png)
    bpy.ops.render.render(write_still=True)
    if not preview:
        subprocess.run(
            [
                "cwebp",
                "-quiet",
                "-m",
                "6",
                "-q",
                "96",
                "-sharp_yuv",
                str(png),
                "-o",
                str(PUBLIC / (name + ".webp")),
            ],
            check=True,
        )


if __name__ == "__main__":
    assets = {
        "code": code,
        "folder": folder,
        "burst": burst,
        "chat": chat,
        "book": book,
        "tape": tape,
        "pencil": pencil,
    }
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--only", choices=assets)
    args = parser.parse_args(
        sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    )
    OUT.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    for key, maker in assets.items():
        if args.only in (None, key):
            render(key, maker, args.preview)
