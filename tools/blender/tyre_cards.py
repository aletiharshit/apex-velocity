# Product views of the original AV01 wheel.
import bpy, math
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[2]/'apps/client/public'
bpy.ops.import_scene.gltf(filepath=str(out/'models/AV01-hero.glb'))
s=bpy.context.scene
parts=[o for o in s.objects if o.type=='MESH']
for o in parts:o.hide_render=True
wheel=[o for o in parts if o.name.startswith(('WheelFL','WetFL','SlickFL'))]
assert wheel
bounds=[o.matrix_world@Vector(p) for o in wheel for p in o.bound_box]
center=Vector([(max(p[i] for p in bounds)+min(p[i] for p in bounds))/2 for i in range(3)])
sign=1 if center.x>0 else -1
print('Preview',center,len(wheel))
def aim(o):o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=center+Vector((sign*2.8,-2,.98)))
s.camera=bpy.context.object
aim(s.camera)
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=.91
for xyz,power in [((sign*2,-1,3),220),((-sign,1,1.6),400),((sign,-2,-1),60)]:
 bpy.ops.object.light_add(type='AREA',location=center+Vector(xyz))
 l=bpy.context.object;l.data.energy=power;l.data.size=2;aim(l)
bpy.ops.mesh.primitive_torus_add(location=center+Vector((sign*.163,0,0)),rotation=(0,math.pi/2,0),major_radius=.295,minor_radius=.009,major_segments=128)
ring=bpy.context.object
mat=bpy.data.materials.new('Band')
ring.data.materials.append(mat)
s.render.engine='CYCLES'
s.cycles.samples=8
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=192
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.view_settings.view_transform='Standard'
for i,color in enumerate([(1,.009,.02),(1,.7,.01),(.95,.96,1),(.01,.65,.09),(.01,.19,1)]):
 mat.diffuse_color=(*color,1)
 for o in wheel:o.hide_render=o.name.startswith('Wet') if i<3 else o.name.startswith('Slick')
 s.render.filepath=str(out/f'tyre-{i}.png')
 bpy.ops.render.render(write_still=True)
