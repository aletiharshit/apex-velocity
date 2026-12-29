"""Original kneeling nut-gun operator. Blender 4.3.2, metric, 30 fps."""
import bpy, bmesh,json,sys
standby='--standby' in sys.argv
handler='--handler' in sys.argv
role='Handler' if handler else 'Operator'
if standby:role='Ready'+role
from math import sin,cos,tau,pi,sqrt
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.fps=30
s.frame_end=151
out=Path(__file__).resolve().parents[2]/'apps/client/public/models'
colors={'Suit':'981229','Kevlar':'222632','Cuff':'151621','Trim':'dce3e6','Visor':'20344b','Socket':'788391','Gun':'c02822'}
materials=[]
for name,h in colors.items():
    m=bpy.data.materials.new('Crew'+name)
    m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value=[(c/255)**2.2 for c in bytes.fromhex(h)]+[1]
    p['Metallic'].default_value=.67 if name in ('Socket','Visor') else .06
    p['Roughness'].default_value=.13 if name=='Visor' else .39 if name in ('Gun','Socket') else .85
    materials.append(m)
verts=[];faces=[];mats=[];groups={}
def V(x,y,z):return Vector((x,-z,y))
def tube(mat,a,b,profile,bone='Core',aspect=1,rings=16):
    if standby:rings=8
    delta=b-a
    d=delta.normalized()
    u=Vector((1,0,0)) if abs(d.x)<.95 else Vector((0,1,0))
    v=d.cross(u).normalized();u=v.cross(d)
    start=len(verts)
    for k,(f,r) in enumerate(profile):
        for j in range(rings):
            t=j*tau/rings
            verts.append(a+f*delta+r*(cos(t)*u+aspect*sin(t)*v))
            if k:
                i=start+k*rings+j;n=start+k*rings+(j+1)%rings
                faces.append((i-rings,n-rings,n,i))
                mats.append(list(colors).index(mat))
    faces.extend([tuple(reversed(range(start,start+rings))),tuple(range(len(verts)-rings,len(verts)))])
    mats.extend([list(colors).index(mat)]*2)
    groups.setdefault(bone,[]).extend(range(start,len(verts)))
def oval(mat,c,w,h,l,bone='Core'):
    tube(mat,c-V(0,h,0),c+V(0,h,0),[((1-cos(i*pi/14))/2,w*max(.02,sin(i*pi/14))) for i in range(15)],bone,l/w,24)

# Torso and stitched collar, boots and knee reinforcement
tube('Suit',V(0,.27,-.09),V(0,.83,.22),[(0,.123),(.13,.178),(.25,.156),(.29,.163),(.34,.15),(.55,.176),(.71,.207),(.845,.23),(.93,.20),(1,.095)],aspect=.68,rings=28)
tube('Kevlar',V(0,.354,-.045),V(0,.441,.006),[(0,.174),(1,.159)],aspect=.71)
tube('Trim',V(0,.68,.141),V(0,.713,.158),[(0,.223),(1,.231)],aspect=.696)
oval('Cuff',V(0,.833,.23),.119,.115,.127)
oval('Kevlar',V(0,.964,.292),.166,.18,.194,'Helmet')
oval('Gun',V(0,.992,.307),.17,.161,.193,'Helmet')
oval('Visor',V(0,.968,.377),.168,.085,.149,'Helmet')
oval('Cuff',V(0,.867,.396),.143,.066,.11,'Helmet')
for q in [-1,1]:
    oval('Socket',V(q*.164,.96,.326),.012,.034,.034,'Helmet')
    hip,knee,foot=V(q*.104,.322,-.065),V(q*.197,.108,.254),V(q*.219,.115,-.178)
    thigh='Thigh'+str(q) if standby else 'Core';shin='Shin'+str(q) if standby else 'Core'
    tube('Suit',hip,knee,[(-.11,.092),(.22,.113),(.48,.101),(.68,.099),(.78,.089),(.83,.096),(1,.09)],thigh)
    tube('Kevlar',knee,foot,[(0,.091),(.21,.084),(.43,.087),(.79,.062),(1,.065)],shin)
    oval('Cuff',knee,.096,.104,.105,shin)
    oval('Cuff',foot-V(0,0,.05),.077,.116,.127,'Boot'+str(q) if standby else shin)
    oval('Kevlar',foot-V(0,.02,.156),.057,.079,.023,'Boot'+str(q) if standby else shin)
    oval('Cuff',hip,.108,.099,.112)
# Elbow pole constrained by equal-length upper and lower arm links.
def joints(side,reach):
    shoulder=V(side*.191,.723,.165)
    wrist=V(side*.057,.405 if side>0 else .455,reach-(.238 if side>0 else .117))
    if handler:wrist=V(side*.146,.535,reach-.1)
    axis=(wrist-shoulder).normalized()
    pole=V(side*.8,-1,-.36)
    pole=(pole-axis*axis.dot(pole)).normalized()
    elbow=(shoulder+wrist)/2+pole*sqrt(max(0,.293**2-(wrist-shoulder).length_squared/4))
    return shoulder,elbow,wrist
rest=.468
bones={'Helmet':(V(0,.837,.239),V(0,1.03,.239)),'Core':(V(0,0,0),V(0,.3,0)),'Tool':(V(0,.46,rest),V(0,.46,rest+.2))}
for q in [-1,1]:
    if standby:
        hip,knee,foot=V(q*.104,.322,-.065),V(q*.197,.108,.254),V(q*.219,.115,-.178)
        bones['Thigh'+str(q)]=(hip,knee)
        bones['Shin'+str(q)]=(knee,foot)
        bones['Boot'+str(q)]=(foot,foot+V(0,.14,0))
    a,b,c=joints(q,rest);upper='Upper'+str(q);lower='Lower'+str(q)
    bones[upper]=(a,b);bones[lower]=(b,c)
    oval('Suit',a,.091,.086,.098,upper)
    tube('Suit',a,b,[(0,.089),(.34,.082),(.64,.074),(.7,.081),(.78,.069),(.89,.074),(1,.069)],upper)
    tube('Trim',a,b,[(.25,.087),(.34,.085)],upper)
    oval('Kevlar',b,.072,.073,.074,lower)
    tube('Suit',b,c,[(0,.065),(.21,.071),(.4,.068),(.69,.056),(.83,.058),(1,.044)],lower)
    tube('Cuff',b,c,[(.68,.059),(1,.051)],lower)
    oval('Cuff',c,.053,.065,.065,'Tool')
    for i in range(4):oval('Kevlar',c+V(-q*.029,.024-i*.016,.044),.034,.011,.019,'Tool')
def gun(mat,a,b,r):
    tube(mat,a,b,[(0,r*.86),(.1,r),(.9,r),(1,r*.88)],'Tool')
if not handler:
    gun('Gun',V(0,.46,rest-.31),V(0,.46,rest-.11),.067)
    gun('Cuff',V(0,.46,rest-.14),V(0,.46,rest-.067),.054)
    gun('Socket',V(0,.46,rest-.07),V(0,.46,rest),.037)
    gun('Kevlar',V(0,.46,rest-.238),V(0,.327,rest-.256),.031)
mesh=bpy.data.meshes.new('Fire suit')
mesh.from_pydata(verts,[],faces)
for m in materials:mesh.materials.append(m)
for p,i in zip(mesh.polygons,mats):
    p.material_index=i;p.use_smooth=len(p.vertices)==4
if standby:
    tint=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    for face in mesh.polygons:
        mat=face.material_index
        rgba=materials[mat].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
        for i in face.loop_indices:tint.data[i].color=(1,1,1,1) if mat in (0,6) else rgba
        face.material_index=0 if mat in (0,6) else 1
    materials[1].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(1,1,1,1)
obj=bpy.data.objects.new(role,mesh)
s.collection.objects.link(obj)
rig=bpy.data.armatures.new('Rig')
arm=bpy.data.objects.new('CrewRig',rig)
s.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm
bpy.ops.object.mode_set(mode='EDIT')
for name,(head,tail) in bones.items():
    b=rig.edit_bones.new(name)
    b.head=head;b.tail=tail
for b in rig.edit_bones:
    if b.name!='Core':b.parent=rig.edit_bones['Core']
bpy.ops.object.mode_set(mode='OBJECT')
for name,ids in groups.items():obj.vertex_groups.new(name=name).add(ids,1,'REPLACE')
obj.parent=arm
obj.modifiers.new('Deform','ARMATURE').object=arm
for frame in range(1,152,2):
    t=(frame-1)/30
    f=min(1,max(0,(min(t,5-t)-.76)/.91))
    f=f*f*(3-2*f)
    if standby:
        # First second blends kneeling into standing. Second is a stride loop.
        stand=min(1,t);stand=stand*stand*(3-2*stand)
        phase=tau*(t-1)
        stride=1<=t<=2
        rise=stand*(.552+(.036*sin(phase)**2 if stride else .008*sin(phase)))
        core=arm.pose.bones['Core']
        core.location=core.bone.matrix_local.to_3x3().inverted()@V(.023*sin(phase)*stand,rise,0)
        core.keyframe_insert('location',frame=frame)
        f=.12+.11*sin(t*4)
        for q in [-1,1]:
            hip,knee=bones['Thigh'+str(q)]
            foot=bones['Shin'+str(q)][1]
            step=q*sin(phase) if stride else 0
            ankle=foot.lerp(V(q*.16,.112-rise+(.145*max(0,q*cos(phase)) if stride else 0),-.09+.32*step),stand)
            boot=arm.pose.bones['Boot'+str(q)]
            boot.location=boot.bone.matrix_local.to_3x3().inverted()@(ankle-foot)
            boot.rotation_mode='XYZ'
            boot.rotation_euler[0]=-1.55*stand
            boot.keyframe_insert('location',frame=frame)
            boot.keyframe_insert('rotation_euler',frame=frame)
            axis=(ankle-hip).normalized()
            pole=V(q*.21,0,1);pole=(pole-axis*axis.dot(pole)).normalized()
            bend=knee.lerp((ankle+hip)/2+pole*sqrt(max(0,.411**2-(ankle-hip).length_squared/4)),stand)
            for name,h,tail in [('Thigh'+str(q),hip,bend),('Shin'+str(q),bend,ankle)]:
                joint=arm.pose.bones[name]
                base=joint.bone.matrix_local.to_quaternion()
                joint.rotation_quaternion=base.inverted()@(bones[name][1]-bones[name][0]).rotation_difference(tail-h)@base
                joint.location=base.inverted()@(h-bones[name][0])
                joint.keyframe_insert('rotation_quaternion',frame=frame)
                joint.keyframe_insert('location',frame=frame)
    # Follow the nut as the tool moves forward, then check the bay on release.
    neck=arm.pose.bones['Helmet']
    neck.rotation_mode='XYZ'
    neck.rotation_euler=(.18+.24*f,.105*sin(t*1.4)*(1-f),0)
    neck.keyframe_insert('rotation_euler',frame=frame)
    reach=rest+f*(.708-rest)
    tool=arm.pose.bones['Tool']
    tool.location=tool.bone.matrix_local.to_3x3().inverted()@V(0,0,reach-rest)
    tool.keyframe_insert('location',frame=frame)
    for q in [-1,1]:
        a,b,c=joints(q,reach)
        for name,h,tail in [('Upper'+str(q),a,b),('Lower'+str(q),b,c)]:
            joint=arm.pose.bones[name]
            base=joint.bone.matrix_local.to_quaternion()
            joint.rotation_quaternion=base.inverted()@(bones[name][1]-bones[name][0]).rotation_difference(tail-h)@base
            joint.location=base.inverted()@(h-bones[name][0])
            joint.keyframe_insert('rotation_quaternion',frame=frame)
            joint.keyframe_insert('location',frame=frame)
arm.animation_data.action.name='Ready' if standby else 'Grip' if handler else 'Torque'
bpy.ops.export_scene.gltf(filepath=str(out/(role+'.glb')),export_format='GLB',export_animations=True,export_vertex_color='ACTIVE')
(out/(role.lower()+'.json')).write_text(json.dumps(dict(name=(role+'.glb'),license='Original project asset',source='tools/blender/operator.py',triangles=sum(len(p.vertices)-2 for p in mesh.polygons),textures='Material factors',lod=[0],animation=('Ready' if standby else 'Grip' if handler else 'Torque')+', 150 frames at 30 fps, baked elbow IK and helmet tracking',optimization='One shared rig asset, uncompressed GLB'),indent=2))
