"""Run in Blender background mode with factory settings."""
import bpy
from pathlib import Path

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
paint = bpy.data.materials.new("Body_Red")
paint.diffuse_color = (0.9, 0.005, 0.02, 1)
rubber = bpy.data.materials.new("Slick")
rubber.diffuse_color = (0.01, 0.01, 0.015, 1)

def body(name, position, size):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    obj.data.materials.append(paint)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

body("Chassis", (0, 0, .36), (.8, 3.9, .5))
body("Wing_F", (0, -2.3, .16), (2, .55, .08))
body("Wing_R", (0, 2.1, .92), (1.85, .42, .12))
for axle, y, width in [('F', -1.64, .34), ('R', 1.66, .43)]:
    for side, x in [('L', .84), ('R', -.84)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.36, depth=width,
            location=(x, y, .36), rotation=(0, 1.57079633, 0))
        obj = bpy.context.object
        obj.name = f"Wheel_{axle}{side}"
        obj.data.materials.append(rubber)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
out = Path(__file__).resolve().parents[2] / "assets/models/AV01.glb"
out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True)
