"""AV-01. Design space in metres, right/up/forward. Export Y-up glTF."""
import bpy, bmesh, json
from pathlib import Path
from math import cos,sin,tau,pi,copysign
from mathutils import Vector
from collections import defaultdict

out=Path(__file__).resolve().parents[2]/'apps/client/public/models'
out.mkdir(parents=True,exist_ok=True)
manifest=[]
palette={
'Rosso':('bd061a',.36,.23),'Oxide':('740b19',.4,.27),
'Carbon':('22252a',.26,.39),'Weave':('32353a',.33,.36),
'Rubber':('27272a',0,.69),'Velvet':('0c1015',0,.88),
'Machined':('b8bec4',.82,.27),'Titanium':('565b64',.72,.31),
'Ice':('e7e9ed',.27,.28),'Amber':('f6c436',.1,.41),
'Glaze':('234259',.58,.13),'Signal':('fe172c',0,.24)}

def surface(mat,rows,close=True,end=True):
    verts,faces=parts[group,mat]
    start=len(verts)
    n=len(rows[0])
    for i,row in enumerate(rows):
        verts.extend(row)
        if i:
            k=start+i*n
            for j in range(n if end else n-1):
                a=k+j;b=k+(j+1)%n
                faces.append((a-n,b-n,b,a))
    if close:
        faces.extend([tuple(range(start,start+n)),tuple(range(len(verts)-1,len(verts)-n-1,-1))])

def power(a,p):return copysign(abs(a)**p,a)
def angles(n):return [i*tau/n for i in range(n)]
# Cross sections are longitudinal station, centre height, half beam, half height, lateral centre.
def hull(mat,sections,p=.58,side=1,n=None):
    rows=[]
    for z,y,w,h,*x in sections:
        rows.append([(side*((x or [0])[0]+w*power(cos(t),p)),y+h*power(sin(t),p),z) for t in angles(n or R)])
    surface(mat,rows)

def link(mat,a,b,r,aspect=1,n=None):
    axis=(Vector(b)-Vector(a)).normalized()
    u=axis.orthogonal().normalized()
    if abs(axis.y)<.9:u=axis.cross(Vector((0,1,0))).normalized()
    v=axis.cross(u)
    surface(mat,[[tuple(Vector(c)+r*(cos(t)*u+sin(t)*v*aspect)) for t in angles(n or 10)] for c in (a,b)])

def pipe(mat,path,r):
    rows=[]
    for i,c in enumerate(path):
        d=(Vector(path[min(i+1,len(path)-1)])-Vector(path[max(i-1,0)])).normalized()
        u=d.cross(Vector((0,1,0))).normalized()
        v=d.cross(u)
        rows.append([tuple(Vector(c)+r*(cos(t)*u+sin(t)*v)) for t in angles(12)])
    surface(mat,rows)

def rim(mat,x,y,z,profile,count=None,cap=False):
    rows=[[(x+d,y+r*cos(t),z+r*sin(t)) for t in angles(count or W)] for d,r in profile]
    surface(mat,rows,cap)

def wing(mat,z,y,width,chord,lift,bend):
    rows=[]
    for k in range(-12,13):
        f=k/12
        rows.append([(width*f,y+bend*f*f+lift*(1-cos(t))**2/4+.014*sin(t),z+chord*cos(t)/2-.075*f*f) for t in angles(16)])
    surface(mat,rows)

def design(low):
    global group
    group='Body'
    hull('Carbon',[(-2.15,.225,.52,.035),(-1.48,.102,.63,.047),(-.96,.086,.92,.045),(.95,.089,.89,.037),(1.26,.132,.48,.018)],.24)
    for j in range(-4,5):
        link('Weave',(j*.132,.11,-1.48),(j*.145,.115,-2.16),.012,8)
    hull('Rosso',[(-2.05,.38,.14,.09),(-1.38,.45,.24,.25),(-.76,.49,.36,.31),(-.4,.46,.385,.31),(.36,.448,.365,.286),(.9,.46,.345,.284),(1.28,.443,.264,.23),(1.84,.395,.17,.161),(2.39,.278,.135,.112),(2.58,.216,.112,.069),(2.625,.208,.068,.038)],.67)
    hull('Rosso',[(-1.91,.48,.084,.08),(-1.4,.606,.155,.224),(-.91,.765,.234,.297),(-.625,.826,.235,.354),(-.44,.949,.169,.237)],.8)
    hull('Oxide',[(-1.9,.68,.009,.184),(-.71,.969,.012,.19)],.25)
    hull('Carbon',[(-.68,1.078,.153,.115),(-.43,1.073,.165,.119),(-.396,1.07,.15,.103)],.78)
    hull('Velvet',[(-.397,1.072,.132,.088),(-.391,1.072,.132,.088)],.8)
    hull('Carbon',[(-.48,.699,.31,.094),(-.21,.691,.326,.093),(.38,.682,.304,.08),(.82,.691,.172,.058)],.63)
    hull('Velvet',[(-.31,.745,.251,.06),(.24,.749,.254,.044),(.69,.741,.184,.037)],.59)
    # Helmet and visor, hidden from driver camera.
    group='Driver'
    hull('Ice',[(-.22,.881,.048,.068),(-.17,.89,.147,.152),(-.06,.9,.18,.176),(.065,.88,.15,.146),(.101,.86,.1,.088)],.82)
    hull('Glaze',[(-.123,.918,.184,.053),(.031,.918,.178,.066),(.118,.918,.106,.035)],.77)
    group='Body'
    pipe('Carbon',[(.31*cos(t*pi/36),1.082+.05*sin(t*pi/36),.02+.729*sin(t*pi/36)) for t in range(37)],.026)
    link('Weave',(0,.729,.88),(0,1.132,.746),.019)
    for side in (-1,1):
        def P(x,y,z):return (side*x,y,z)
        link('Carbon',P(.29,.742,-.28),P(.31,1.082,.034),.037)
        hull('Rosso',[(-1.54,.262,.06,.078,.31),(-1.1,.315,.144,.14,.37),(-.66,.386,.257,.195,.479),(-.19,.467,.307,.203,.535),(.37,.495,.302,.192,.561),(.64,.525,.284,.139,.557),(.744,.585,.22,.081,.54)],.66,side)
        hull('Velvet',[(.733,.574,.210,.072,.54),(.756,.58,.192,.057,.54)],.5,side)
        hull('Carbon',[(-1.2,.171,.092,.065,.365),(-.12,.235,.211,.117,.492),(.51,.275,.188,.157,.465),(.72,.33,.076,.087,.401)],.59,side)
        hull('Ice',[(-.96,.372,.012,.012,.57),(-.66,.448,.016,.023,.734),(-.19,.532,.019,.026,.837),(.37,.552,.02,.028,.859),(.65,.564,.012,.019,.836)],.59,side)
        for j in range(8 if not low else 4):
            z=.32-j*.058
            link('Carbon',P(.453,.686+.033*(z-.3),z),P(.676,.678+.033*(z-.3),z-.026),.011,.49)
        link('Carbon',P(.35,.644,.69),P(.692,.799,.567),.019)
        hull('Rosso',[(.519,.806,.128,.048,.696),(.606,.806,.139,.056,.696),(.68,.808,.065,.032,.696)],.6,side)
        hull('Glaze',[(.512,.806,.114,.035,.696),(.519,.806,.115,.036,.696)],.48,side)
        for i in range(3):
            link('Weave',P(.826-i*.041,.113,.414),P(.891-i*.038,.237,1.09),.013,4)
        hull('Carbon',[(1.94,.184,.015,.118,.967),(2.35,.16,.019,.114,.987),(2.639,.134,.013,.052,.988)],.3,side)
        hull('Rosso',[(-2.386,.758,.019,.213,.609),(-2.14,.74,.024,.241,.61),(-1.901,.63,.018,.159,.61)],.37,side)
        link('Carbon',P(.168,.277,-1.86),P(.143,.866,-2.191),.041)
    for j in range(4):
        wing(['Carbon','Rosso','Carbon','Ice'][j],2.566-j*.148,.123+j*.039,.984,.238-j*.018,.052,.048)
    wing('Weave',-2.066,.71,.61,.337,.077,.069)
    wing('Carbon',-2.168,.396,.558,.21,.065,.053)
    group='Flap'
    wing('Carbon',-2.25,.81,.61,.228,.144,.006)
    group='Body'
    for r,mat,z in [(.076,'Titanium',-2.116),(.064,'Velvet',-2.12)]:
        link(mat,(0,.516,-1.888),(0,.516,z),r,1,32)
    hull('Carbon',[(-2.21,.275,.073,.103),(-2.06,.277,.082,.116)],.28)
    for j in range(4):
        link('Signal',(-.046,.22+.035*j,-2.214),(.046,.22+.035*j,-2.214),.009)
    # Split rear beam tips, endplate cap and floor fences.
    for side in (-1,1):
        hull('Ice',[(-2.382,.952,.021,.016,.61),(-2.14,.967,.026,.014,.61),(-1.93,.782,.02,.01,.61)],.52,side)
        for k in range(3):
            hull('Weave',[(-1.27,.122,.008,.024,.83-k*.044),(-.83,.126,.009,.041,.91-k*.045),(-.49,.116,.006,.018,.92-k*.045)],.43,side)
        for k in range(4):
            z=-.42+k*.084
            link('Ice',(side*(.831+k*.008),.477,z),(side*(.816+k*.01),.394,z-.065),.012,.44)
        link('Machined',(side*.299,.748,.18),(side*.299,.756,.18),.009)
    group='Yoke'
    hull('Weave',[(.518,.827,.152,.086),(.572,.827,.149,.084)],.32)
    for i in [-1,1]:
        link('Rubber',(i*.16,.738,.533),(i*.166,.904,.526),.027)
        for j in range(3):
            link('Machined',(i*.125,.782+.04*j,.503),(i*.125,.782+.04*j,.518),.016,1,16)
            link(['Signal','Amber','Ice'][j],(i*.125,.782+.04*j,.497),(i*.125,.782+.04*j,.521),.012)
    group='Body'
    for side in (-1,1):
        for front in (True,False):
            code=('F' if front else 'R')+('L' if side>0 else 'R')
            x=side*(.841 if front else .795)
            z=1.696 if front else -1.854
            w=.151 if front else .199
            group='Body'
            for h in [.235,.469]:
                for d in [-1,1]:
                    link('Carbon',(side*.257,h+.04,z+d*.406),(x,h,z),.038,.37)
            link('Titanium',(side*.263,.591,z+.17),(x,.245,z),.014)
            group='Hub'+code
            rim('Titanium',x,.36,z,[(-.053,.158),(.053,.158)],cap=True)
            rim('Weave',x,.36,z,[(-.017,.192),(.017,.192)],cap=True)
            hull('Carbon',[(z-.095,.33,.054,.087,abs(x)-w-.035),(z+.11,.34,.062,.115,abs(x)-w-.04)],.5,side)
            for wet in [False,True]:
                group=('Wet' if wet else 'Slick')+code
                profile=[(-w,.22),(-w-.005,.297),(-w,.332),(-w+.012,.35),(-w+.033,.358)]
                if wet:
                    for j in range(-2,3):
                        d=j*w*.29
                        profile.extend([(d-.008,.36),(d-.005,.349),(d+.005,.349),(d+.008,.36)])
                else:profile.append((0,.36))
                profile.extend([(-a,b) for a,b in reversed(profile[:5])])
                rim('Rubber',x,.36,z,profile)
            group='Wheel'+code
            def hoop(m,r,b,d):
                rim(m,x,.36,z,[(side*(w+d),r-b),(side*(w+d+.002),r+b)])
            # Dished composite shroud with a centre-lock recess.
            rim('Weave',x,.36,z,[(side*(w+d),r) for d,r in [(-.014,.052),(.004,.078),(.008,.162),(.005,.202),(-.004,.218)]])
            hoop('Titanium',.177,.002,.01)
            hoop('Ice',.326,.0015,.005)
            for a in angles(8):
                y0,z0=.36+.193*cos(a),z+.193*sin(a)
                link('Velvet',(x+side*(w+.005),y0,z0),(x+side*(w+.01),y0,z0),.009,1,8)
            for a in angles(3):
                surface('Oxide', [[(x+side*(w+.011),.36+r*cos(a+t),z+r*sin(a+t)) for t in [b,b+width]] for r,b,width in [(.081,0,.46),(.149,.24,.26),(.174,.49,.036)]],False,False)
            hoop('Machined',.227,.007,.006)
            hoop('Carbon',.249,.006,.007)
            rim('Carbon',x,.36,z,[(-w,.22),(w,.22)])
            rim('Machined',x,.36,z,[(0,.046),(side*(w+.019),.046)],cap=True)
            hoop('Oxide',.031,.013,.023)
            for a in angles(12):
                link('Titanium',(x+side*w,.36+.038*cos(a),z+.038*sin(a)),(x+side*(w-.018),.36+.22*cos(a+.18),z+.22*sin(a+.18)),.011,1,6)
            for a in [0,pi]:
                for j in range(6):
                    b=a+.052*j
                    link('Ice',(x+side*(w+.007),.36+.272*cos(b),z+.272*sin(b)),(x+side*(w+.007),.36+.288*cos(b),z+.288*sin(b)),.004,1,5)

for low in [False,True]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    R,W=(12,36) if low else (32,88)
    parts=defaultdict(lambda:([],[]))
    design(low)
    materials={}
    for name,(color,metal,rough) in palette.items():
        m=materials[name]=bpy.data.materials.new(name)
        m.use_nodes=True
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=[(c/255)**2.2 for c in bytes.fromhex(color)]+[1]
        bs.inputs['Roughness'].default_value=rough
        bs.inputs['Metallic'].default_value=metal
        if name in ('Rosso','Oxide'):
            bs.inputs['Coat Weight'].default_value=.83
            bs.inputs['Coat Roughness'].default_value=.137
    tris=0
    for (name,material),(verts,faces) in parts.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        uv=mesh.uv_layers.new()
        for poly in mesh.polygons:
            poly.use_smooth=len(poly.vertices)==4
            tris+=len(poly.vertices)-2
            for k in poly.loop_indices:
                x,z,y=mesh.vertices[mesh.loops[k].vertex_index].co
                uv.data[k].uv=(x+y*.67,z+y*.73)
        mesh.materials.append(materials[material])
        obj=bpy.data.objects.new(name+'_'+material,mesh)
        bpy.context.collection.objects.link(obj)
    filename='AV01-'+('mobile' if low else 'hero')+'.glb'
    bpy.ops.export_scene.gltf(filepath=str(out/filename),export_format='GLB',export_yup=True,export_materials='EXPORT')
    manifest.append(dict(name=filename,source='tools/blender/av01.py',license='Original project asset',triangles=tris,lod=int(low),textures='Runtime weave, paint and telemetry',animation='Hub, Wheel, Wet, Slick, Flap, Driver and Yoke nodes, runtime transforms',optimization='Material batches, uncompressed GLB'))
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))

