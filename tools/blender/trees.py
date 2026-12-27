"""Pass the unpacked Poly Haven tree_small_02 glTF after --."""
import bpy,sys,math
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path(sys.argv[-1]).resolve()))
s=bpy.context.scene
corners=[o.matrix_world @ Vector(c) for o in s.objects if o.type=='MESH' for c in o.bound_box]
lo=Vector(min(c[k] for c in corners) for k in range(3))
hi=Vector(max(c[k] for c in corners) for k in range(3))
center=(lo+hi)/2
s.world=bpy.data.worlds.new('sky')
s.world.color=(.43,.49,.59)
s.render.engine='CYCLES'
s.cycles.samples=3
s.cycles.use_denoising=True
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=512
s.render.image_settings.color_mode='RGBA'
bpy.ops.object.light_add(type='SUN',rotation=(.6,-.65,.4))
bpy.context.object.data.energy=3
bpy.ops.object.camera_add()
s.camera=cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=max(hi-lo)*1.06
for i in range(2):
    cam.location=center+Vector((20*i,-20+20*i,0))
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=str(Path(__file__).resolve().parents[2]/f'apps/client/public/maps/oak{i}.png')
    bpy.ops.render.render(write_still=True)
