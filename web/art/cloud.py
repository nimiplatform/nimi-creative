"""Standalone morning cloud. Orthographic, RGBA, AgX, scale 1 BU/cm."""

import bpy
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.unit_settings.scale_length = 0.01
sc.render.engine = "CYCLES"
sc.render.film_transparent = True
sc.render.image_settings.color_mode = "RGBA"
sc.frame_start = sc.frame_end = 1
sc.render.fps = 30
sc.cycles.seed = 4413
sc.cycles.samples = 12
sc.render.resolution_x = 640
sc.render.resolution_y = 280
sc.render.resolution_percentage = 100
sc.world = bpy.data.worlds.new("Blue bounce")
sc.world.color = (0.65, 0.94, 1.35)
bpy.ops.object.camera_add(location=(0, -15, 0.24), rotation=(1.570796, 0, 0))
sc.camera = bpy.context.object
sc.camera.data.type = "ORTHO"
sc.camera.data.ortho_scale = 6.4
data = bpy.data.metaballs.new("Cumulus")
cloud = bpy.data.objects.new("Cumulus", data)
sc.collection.objects.link(cloud)
data.resolution = data.render_resolution = 0.025
for x, y, z, r in [
    (-2.25, 0, -0.32, 0.79),
    (-1.48, 0, -0.07, 1.22),
    (-0.42, 0, 0.4, 1.815),
    (0.9, 0, 0.1, 1.32),
    (1.83, 0, -0.22, 1),
    (2.44, 0, -0.33, 0.59),
    (0.31, -0.6, -0.2, 0.95),
    (-0.8, -0.45, -0.36, 0.8),
    (1.3, -0.2, -0.32, 0.75),
]:
    point = data.elements.new()
    point.co = (x, y, z)
    point.radius = r
mat = bpy.data.materials.new("Salt")
mat.use_nodes = True
mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.87
data.materials.append(mat)
bpy.ops.object.light_add(type="AREA", location=(-1, -3, 5), rotation=(0.45, 0.2, 0))
bpy.context.object.data.energy = 940
bpy.context.object.data.size = 5
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.filepath = str(
    Path(__file__).resolve().parents[1] / "output/render/cloud.png"
)
bpy.ops.render.render(write_still=True)
