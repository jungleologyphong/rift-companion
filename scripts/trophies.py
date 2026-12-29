"""Build T1's display models with Blender 5 (bpy), from the project root."""
from math import cos,sin,pi,sqrt
from pathlib import Path
import bpy, bmesh
from mathutils import Vector
from collections import defaultdict

out=Path('public/assets/t1/cups').resolve()
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
T=2*pi
def finish(name,color,metal=.94,rough=.21):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    m.diffuse_color=(*color,1)
    return m
silver=finish('Sterling',(.79,.84,.92))
chrome=finish('Mirror',(.91,.94,1),.98,.105)
antique=finish('Pewter',(.135,.161,.207),.96,.29)
night=finish('Obsidian',(.012,.017,.03),.56,.23)
gold=finish('Gold',(.94,.53,.125),.94,.18)
bronze=finish('Bronze',(.39,.157,.05),.9,.26)
rose=finish('Rose gold',(.86,.426,.25))
blue=finish('Sapphire',(.008,.045,.52),.42,.115)
ice=finish('Ice',(.012,.41,.86),.54,.12)
fire=finish('Flame',(.96,.05,.006),.52,.17)
for mat in (blue,ice,fire):
    node=mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Emission Color'].default_value=mat.diffuse_color
    node.inputs['Emission Strength'].default_value=.32

def radial(x,r,z,a=0):
    return Vector((x*cos(a)+r*sin(a),x*sin(a)-r*cos(a),z))

def surface(grid,m,smooth=True,wrap=True,closed=False):
    vs,fs=parts[m,smooth]
    n=len(grid[0]);base=len(vs)
    vs.extend(p for line in grid for p in line)
    for j in range(len(grid)-1+closed):
        l=base+j*n;u=base+(j+1)%len(grid)*n
        for i in range(n-1+wrap):
            k=(i+1)%n
            fs.append((l+i,l+k,u+k,u+i))

def lathe(profile,m=silver,n=64,flat=False):
    surface([[radial(0,r,z,T*i/n+pi/n) for i in range(n)] for r,z in profile],m,not flat)

def block(z,h,r,b=None,m=silver,n=64):
    if b is None:b=r
    d=min(h*.18,.014)
    lathe([(.001,z),(r-d,z),(r,z+d),(b,z+h-d),(b-d,z+h),(.001,z+h)],m,n,n<20)

def rim(r,z,d=.018,m=chrome,n=56):
    lathe([(r+d*cos(i*T/8),z+d*sin(i*T/8)) for i in range(9)],m,n)

def rail(points,r,m=chrome,n=7,faceted=False):
    v=[Vector(p) for p in points]
    grid=[]
    for i,p in enumerate(v):
        tangent=(v[min(i+1,len(v)-1)]-v[max(0,i-1)]).normalized()
        axis=Vector((0,1,0)) if not grid else axis
        if abs(tangent.dot(axis))>.999:axis=Vector((1,0,0))
        across=tangent.cross(axis).normalized()
        axis=across.cross(tangent).normalized()
        radius=r if isinstance(r,(float,int)) else r[i]
        grid.append([p+radius*(axis*cos(j*T/n)+across*sin(j*T/n)) for j in range(n)])
    surface(grid,m,not faceted)

def scroll(path,r,m=chrome,a=0,steps=5):
    vs=[radial(x,d,z,a) for x,z,d in path]
    points=[]
    for i in range(len(vs)-1):
        p,q=vs[i:i+2]
        u=(q-vs[max(0,i-1)])*.5
        v=(vs[min(len(vs)-1,i+2)]-p)*.5
        for j in range(steps):
            t=j/steps
            points.append(p+(u+((q-p)*3-2*u-v+(2*(p-q)+u+v)*t)*t)*t)
    points.append(vs[-1])
    radii=[r*(.22+.78*sin(pi*i/(len(points)-1))**.45) for i in range(len(points))]
    rail(points,radii,m)

def jewel(a,z,depth,size,m=blue,frame=chrome,scale=1):
    def circle(r,d,n=12):
        return [radial(size*r*cos(T*j/n),depth+size*d,z+size*r*sin(T*j/n)*scale,a) for j in range(n)]
    surface([circle(r,d) for r,d in [(1.2,-.35),(1.18,.08),(1.09,.2),(.97,.19),(.9,.02)]],frame)
    surface([circle(r,d,8) for r,d in [(1,0),(.95,.22),(.54,.55),(0,.55)]],m,False)

def lettering(text,z,r,size,m,angle=0):
    font=bpy.data.curves.new(text,'FONT')
    font.body=text;font.align_x='CENTER';font.align_y='CENTER'
    font.size=size;font.extrude=.002;font.bevel_depth=.0008;font.bevel_resolution=0
    obj=bpy.data.objects.new(text,font);collection.objects.link(obj)
    obj.location=radial(0,r,z,angle);obj.rotation_euler=(pi/2,0,angle)
    font.materials.append(m)

def cup(r,z,h,m=silver,n=64):
    lathe([(r*x,z+h*y) for x,y in [(.05,0),(.3,.02),(.53,.095),(.72,.22),(.86,.39),(.95,.65),(.98,.9),(1,1),(.954,1),(.91,.65),(.78,.4),(.55,.18),(.001,.09)]],m,n,n<20)
    rim(r,z+h,.024,m)

def worlds(modern):
    # Layered cast-metal bands, gem-set waist, chased relief around the bowl.
    if not modern:
        lathe([(.001,.01),(.78,.01),(.8,.045),(.8,.105),(.73,.15),(.635,.49)],silver)
        rim(.775,.12);rim(.687,.318,.011);rim(.656,.485)
        lettering('LEAGUE',.286,.72,.082,antique)
    else:
        block(0,.08,.78,.76,antique)
        block(.08,.4,.75,.66,silver,12)
        rim(.74,.093);rim(.655,.47,.03)
        for i in range(6):
            a=i*T/6
            jewel(a,.264,.705,.15,antique,silver)
            jewel(a,.264,.782,.087,chrome,antique)
    lathe([(.67,.49),(.63,.54),(.59,.59),(.53,.71),(.45,.82),(.39,1.02),(.39,1.12),(.3,1.19),(.215,1.4),(.21,1.61),(.285,1.72),(.3,1.82)],chrome)
    for r,z,d in [(.635,.54,.03),(.533,.7,.018),(.41,.97,.034),(.39,1.09,.026),(.31,1.18,.023),(.26,1.35,.024),(.23,1.56,.024),(.31,1.7,.035),(.33,1.8,.03)]:
        rim(r,z,d)
    for j in range(10):
        a=j*T/10
        jewel(a,1.055,.406,.057,blue)
        scroll([(-.13,.56,.62),(-.16,.73,.48),(0,.92,.424),(.16,.73,.48),(.13,.56,.62)],.018,silver,a)
        scroll([(0,1.13,.35),(.058,1.33,.235),(0,1.63,.23)],.026,silver,a)
    if not modern:
        lathe([(.25,1.15),(.414,1.26),(.39,1.34),(.22,1.45)],blue,12,True)
    cup(.875,1.79,1.29,antique if modern else silver,48)
    for r,z in [(.42,1.87),(.69,2.16),(.84,2.61),(.87,2.9),(.882,3.02)]:rim(r,z,.022)
    for j in range(6):
        a=T*j/6
        jewel(a,3.015,.885,.143,blue,chrome,.86)
        jewel(a,2.388,.825,.145,blue,chrome,.85)
        jewel(a,2.72,.89,.054,blue)
        jewel(a,2.085,.67,.055,antique)
        for side in [-1,1]:
            scroll([(side*.09,2.74,.896),(side*.15,2.68,.91),(side*.295,2.71,.868),(side*.263,2.79,.87),(side*.19,2.746,.9)],.025,silver,a)
            scroll([(0,2.56,.893),(side*.25,2.41,.85),(side*.285,2.22,.812),(side*.122,2.145,.79),(0,2.2,.811)],.03,silver,a)
        jewel(a,1.75,.315,.06,blue)
        for side in (-1,1):
            def relief(path,width,mat=chrome):
                scroll([(side*x,z,r) for x,z,r in path],width,mat,a)
            relief([(0,2.09,.68),(.28,2.35,.79),(.19,2.5,.843),(0,2.63,.9)],.038)
            relief([(0,2.74,.9),(.24,2.84,.88),(.21,3.025,.89),(.14,3.14,.923)],.03)
            relief([(.04,2.66,.92),(.24,2.59,.857),(.39,2.83,.864),(.36,3.16,.834)],.064,silver)
            relief([(.09,2.18,.724),(.27,2.12,.684),(.39,2.45,.769),(.365,3.16,.84)],.04)
            relief([(.09,2.35,.91),(.23,2.28,.85),(.29,2.34,.828),(.21,2.42,.86)],.019)
            if not modern:
                relief([(0,2.79,.878),(.191,2.582,.874),(.26,2.441,.858),(.22,2.208,.791),(.093,2.26,.82),(.11,2.327,.829)],.042)
            relief([(.02,2.04,.62),(.13,2.03,.609),(.21,2.13,.68)],.025)
        # raised shoulder struts between the decorated panels
        b=a+pi/6
        scroll([(0,1.87,.38),(0,2.07,.75),(0,2.21,1),(0,2.76,1.06),(0,3.13,.958)],.096,silver,b)
        for sign in [-1,1]:
            scroll([(0,1.94,.52),(.088*sign,2.12,.91),(.09*sign,2.65,1.01),(0,3.14,.99)],.027,chrome,b)
        jewel(b,2.94,1.055,.074,blue)
        jewel(b,2.545,1.135,.093,blue)
        for side in [-1,1]:
            scroll([(0,2.07,.72),(side*.14,2.26,1.01),(side*.14,2.58,1.10),(side*.023,2.77,1.11)],.047,chrome,b)

def tiffany():
    block(0,.05,.835,m=night,n=10)
    block(.05,.48,.825,.63,chrome,10)
    block(.53,.05,.63,m=night,n=10)
    lathe([(.62,.58),(.49,.84),(.39,1.15),(.34,1.48),(.34,1.57),(.25,1.69),(.29,1.83),(.42,2.03),(.71,2.65),(.87,2.86),(.87,3.05),(.82,3.05),(.68,2.71),(.01,1.89)],silver,10,True)
    for i in range(5):
        a=(i+.5)*T/5
        path=[(0,1.57,.23),(0,1.86,.62),(0,2.26,.9),(0,2.69,.99),(0,3.12,1.02)]
        scroll(path,.078,chrome,a)
        rail([radial(0,r,z,a) for z,r in [(2.78,1),(3.14,1.03)]],[.109,.142],silver,5,True)
        jewel(a,1.77,.57,.084,ice)
        b=i*T/5
        scroll([(0,1.89,.316),(-.23,2.31,.51),(-.49,2.81,.68)],.046,chrome,b)
        scroll([(0,1.89,.316),(.23,2.31,.51),(.49,2.81,.68)],.046,chrome,b)
        for r,mat,w in [(.813,chrome,.29),(.831,blue,.23)]:
            surface([[radial(w*x,r+y*.017,z,b) for x,z in [(-1,2.89),(1,2.89),(0,2.31)]] for y in [0,1]],mat,False)
            vs,fs=parts[mat,False]
            ix=len(vs);vs.extend(radial(w*x,r+.018,z,b) for x,z in [(-1,2.89),(1,2.89),(0,2.31)])
            fs.append((ix,ix+1,ix+2))
        jewel(b,2.72,.868,.06,silver)
    rim(.84,3.04,.02)
    lettering('W O R L D S',.29,.735,.085,night)

def wings(z,r,w,mat):
    for side in [-1,1]:
        points=[(0,0),(.23,.19),(1,.29),(.52,-.02),(.12,-.24),(0,-.44)]
        vs,fs=parts[mat,False];i=len(vs)
        vs.extend(radial(side*x*w,r,z+y*w) for x,y in points)
        fs.append(tuple(range(i,i+len(points))))

def lck():
    block(0,.08,.86,m=antique)
    block(.08,.35,.84,.62,rose)
    rim(.802,.16,.012,bronze)
    rim(.653,.395,.012,gold)
    lettering('L C K',.23,.78,.112,night)
    for k in range(144):
        a=k*T/144
        grid=[]
        for i in range(21):
            t=i/20
            r=.19+.42*max(1-t/.24,0)**1.75+.87*sin(max(0,t-.20)*pi*.61)**1.5
            phi=a+1.38*(t-.5)
            h=.42+t*(2.32+.46*abs(sin(phi))**6)
            grid.append([radial(x*r/3,r+y*.48,h,phi) for x,y in [(-.064,0),(-.049,.018),(.05,.018),(.064,.001),(.057,-.035),(-.06,-.035),(-.064,0)]])
        surface(grid,chrome if k%4==0 else silver,True,False)
    wings(2.38,1.05,.407,rose)

def handles(style):
    old=style=='lck-old'
    iem=style=='iem'
    base=night if old else silver
    block(0,.12,.69,.66,base)
    block(.12,.25,.63,.57,base)
    rim(.62,.16,.012)
    lathe([(.58,.37),(.56,.42),(.34,.49),(.22,.58),(.175,.77),(.23,.93),(.39,1.02)],silver)
    rim(.24,.91,.036)
    cup(.744,.91,1.96,silver)
    for i in range(4):rim(.744-i*.003,2.875-i*.037,.012,chrome)
    for sign in [-1,1]:
        scroll([(sign*x,z,0) for x,z in [(.43,1.14),(.98,1.57),(1.19,2.15),(1.18,2.66),(.986,2.98),(.78,2.9),(.71,2.52)]],.052 if iem else .076)
    if old:
        wings(2.28,.73,.42,night)
        lettering('CHAMPIONS',2.02,.703,.1,night)
    if iem:
        block(2.88,.06,.76,.734)
        lathe([(.73,2.94),(.54,3.01),(.4,3.15),(.11,3.21),(.01,3.22)],chrome)
        lettering('INTEL',2.55,.744,.096,night)
        lettering('EXTREME MASTERS',2.40,.743,.070,night)
        for j in range(6):
            z=2.16-.072*j
            r=.714-.013*j
            for i in [-1,1]:
                lettering(['KATOWICE','WORLD','CHAMPIONSHIP','COLOGNE','MASTERS','INTEL'][j],z,r,.043,antique,i*.425)
        jewel(0,1.53,.592,.084,ice)
    if style=='kespa':
        for i in range(24):
            a=i*T/24
            scroll([(0,1.09,.39),(0,1.3,.529),(0,1.61,.635),(0,2,.69)],.025,chrome,a)
        lettering('KeSPA CUP',2.39,.749,.115,night)
        rim(.746,2.23,.015,gold)
        rim(.736,2.65,.015,gold)

def msi():
    block(0,.12,.75,.71,gold)
    lathe([(.71,.12),(.65,.21),(.54,.32),(.51,.44),(.49,1.07),(.54,1.16),(.48,1.24),(.3,1.46),(.2,1.76),(.21,2.18)],gold)
    block(.44,.66,.515,m=bronze)
    for z in [.435,.49,1.035,1.10]:rim(.523,z,.023,gold)
    for j in range(14):
        a=T*j/14
        scroll([(-.18,.57,.503),(0,.9,.537),(.11,.83,.52),(.05,.735,.54),(-.03,.81,.54)],.025,gold,a)
    for sign in [-1,1]:
        scroll([(sign*x,z,0) for x,z in [(.19,1.44),(.46,1.87),(.91,2.18),(1.05,2.47),(.925,2.77),(.68,2.76),(.62,2.56),(.755,2.48),(.83,2.59)]],.098,gold)
    cup(.705,1.95,1.03,gold)
    for k in range(10):
        a=k*T/10
        scroll([(-.05,1.92,.18),(.17,2.18,.506),(0,2.48,.68),(-.14,2.8,.692),(0,3.08,.72)],.064,gold,a)
    lettering('M S I',.265,.624,.104,bronze)

def ewc():
    # Tournament shield (distinct from the tall club championship trophy).
    block(0,.1,1.0,.94,night,4)
    block(.10,.54,.86,.38,gold,4)
    for j in range(4):
        a=j*pi/2
        rail([radial(x,d,z,a) for x,d,z in [(-.45,.53,.18),(0,.27,.61),(.45,.53,.18),(-.45,.53,.18)]],.023,bronze)
    for radius,z,dep,m in [(1.24,0,.08,gold),(1.15,.08,.025,antique),(1.10,.105,.013,night),(.79,.118,.025,gold),(.75,.143,.01,night)]:
        surface([[Vector((r*cos(i*T/96),-d,1.76+r*sin(i*T/96))) for i in range(96)] for r,d in [(.001,-z-dep),(radius-.018,-z-dep),(radius,-z),(radius,z),(radius-.018,z+dep),(.001,z+dep)]],m)
    for a in [0,pi]:
        for s,m in [(.58,gold),(.46,antique),(.355,gold)]:
            rail([radial(s*sin(i*T/3),.18,s*cos(i*T/3)+1.81,a) for i in range(4)],.034,m,6,True)
        lettering('E W C   2 0 2 4',1.32,.177,.095,gold,a)
        lettering('T 1',1.73,.19,.138,gold,a)
    for i in range(48):
        a=i*T/48
        rail([radial(r*sin(a),.112,1.76+r*cos(a)) for r in [.88,1.03]],.006,bronze)

def star():
    block(0,.12,.9,m=antique,n=8)
    block(.12,.64,.86,.62,silver,8)
    rim(.74,.43,.05,gold)
    block(.7,.095,.67,m=gold,n=8)
    for i in range(8):
        a=i*T/8
        scroll([(-.29,.14,.77),(0,.3,.78),(.22,.7,.59)],.059,chrome,a)
    block(.755,.16,.51,.35,bronze,n=8)
    for side in [-1,1]:
        for i in range(5):
            x=.32+i*.06
            rail([radial(side*x,.12,.67),radial(side*(x+.13),.1,1+i*.095),radial(side*(x+.27),.06,1.2+i*.087)],[.05,.146,.006],ice if side>0 else fire,6,True)
    rail([radial(.03,.58,.68),radial(.19,.54,.95),radial(.48,.41,1.25)],[.11,.126,.02],fire,6,True)
    for k in range(2):
        for j in range(4):
            pts=[];width=[]
            for i in range(52):
                t=i/51
                z=.73+2.46*t
                a=2*pi*t+k*pi+.21*j+.87+.08*sin(t*13+j)
                rad=(.49-.24*t)*(1-t**9)+.052*sin(9*t+j)*sin(pi*t)
                pts.append(radial(0,rad,z,a))
                width.append((.02+.172*(1-t**3))*(.79+.21*sin(11*t)))
            rail(pts,width,([fire,gold,gold,bronze],[blue,ice,ice,chrome])[k][j],7,True)
    lettering('ALL-STAR',.515,.76,.178,night)
    lettering('PARIS 2014',.314,.812,.082,night)

def build(name,fn):
    global collection,parts
    parts=defaultdict(lambda:([],[]))
    collection=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    fn()
    for (mat,smooth),(vertices,polygons) in parts.items():
        mesh=bpy.data.meshes.new(name+' '+mat.name)
        mesh.from_pydata(vertices,[],polygons)
        mesh.materials.append(mat)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00005)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh);bm.free()
        mesh.update()
        if smooth:
            for p in mesh.polygons:p.use_smooth=True
        obj=bpy.data.objects.new(mesh.name,mesh)
        collection.objects.link(obj)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in collection.objects:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_texcoords=False,export_apply=True)
    for obj in collection.objects:obj.location.x+=3.5*((len(bpy.data.collections)-1)%5);obj.location.y+=4*((len(bpy.data.collections)-1)//5)

for name,fn in [('world25',lambda:worlds(True)),('classic',lambda:worlds(False)),('worlds',tiffany),('lck',lck),('lck-old',lambda:handles('lck-old')),('msi',msi),('ewc',ewc),('kespa',lambda:handles('kespa')),('iem',lambda:handles('iem')),('allstar',star)]:
    build(name,fn)
Path('outputs').mkdir(exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.wm.save_as_mainfile(filepath=str(Path('outputs/t1-cups.blend').resolve()),compress=True)
