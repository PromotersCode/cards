# Run from repo root: blender -b -t 2 -P tools/manor3d/wing-v12.py
import bpy,math,random,json,os,gzip
from mathutils import Vector,Euler
from math import pi,sin,cos
random.seed(716)
spots=json.load(open('lib/lab/manor-wing-spots.json'))
gold='d8a95c'; wood='643e2a'; dark='30201c'; ivory='f4e0b8'; black='1b1720'
def add(v,f,col):
 i=len(verts);verts.extend(v)
 for poly in f:
  faces.append(tuple(i+j for j in poly));colors.append(col)
def box(x,y,z,w,d,h,col,rot=(0,0,0)):
 m=Euler(rot).to_matrix()
 add([tuple(m@Vector((a*w/2,b*d/2,e*h/2))+Vector((x,y,z+base))) for e in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],col)
def cyl(x,y,z,r,h,col,rot=(0,0,0),top=None,N=20):
 m=Euler(rot).to_matrix()
 add([tuple(m@Vector((cos(i*2*pi/N)*radius,sin(i*2*pi/N)*radius,e*h/2))+Vector((x,y,z+base))) for e,radius in [(-1,r),(1,r if top==None else top)] for i in range(N)],[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)],col)
def frame(x,y,side=False):
 for k in (-1,1):
  for width,col in [(.16,wood),(.05,gold)]:
   box(x if side else x+.895*k,y+.895*k if side else y,1.23,.52 if side else width,width if side else .52,2.46,col)
 for z,d,h,col in [(2.51,.52,.18,wood),(2.61,.57,.055,gold),(2.68,.49,.09,dark)]:
  box(x,y,z,d if side else 2.1,2.1 if side else d,h,col)
def room(k,l,r,s,n,wall,rug,door):
 c=(l+r)/2;mid=(s+n)/2;w=r-l;d=n-s
 for i in range(24):
  box(l+w*(i+.5)/24,mid,-.06,w/24-.002,d,.12,random.choice(['976645','89583e','81543c','a16d47']) if k!='garden' else random.choice(['bea982','d7c7a7']))
 box(c,mid,3.56,w,d,.12,'d7bf98')
 for i in range(6):box(c,s+.4+i*(d-.8)/5,3.43,w,.13,.16,wood)
 # North wall, inset luminous leaded windows and panelling
 box(c,n,1.75,w,.16,3.5,wall)
 for h,a,col in [(.13,.24,dark),(.83,.06,gold),(3.2,.14,wood),(3.31,.05,gold)]:
  box(c,n-.1,h,w,.12,a,col)
 for dx in [-1.77,1.77]:
  x=c+dx;box(x,n-.13,2.05,1.4,.12,2.16,wood);box(x,n-.206,2.05,1.23,.05,2,'b6dcdc')
  for j in range(4):box(x-.61+j*.407,n-.25,2.05,.036,.05,2.04,ivory)
  for j in range(5):box(x,n-.26,1.05+j*.5,1.3,.045,.038,ivory)
  box(x,n-.26,1,1.54,.36,.1,ivory)
  if k=='music':
   for j in range(8):cyl(x-.82+j*.05,n-.34,.1+1.52,.067,3.04,['8e1d37','b82d44'][j%2])
 for x in [l,r]:
  opening=s+3.05 if x==-8.7 or x==-7.4 else 7.35 if x==-2.67 else None
  spans=[(s,n)] if not opening else [(s,opening-.83),(opening+.83,n)]
  # Slightly offset the two finishes on opposite sides of a partition.
  a=1 if x==l else -1
  for lo,hi in spans:
   box(x+a*.04,(lo+hi)/2,1.75,.08,hi-lo,3.5,wall)
   for j in range(math.ceil(hi-lo)):
    yy=lo+(hi-lo)*(j+.5)/math.ceil(hi-lo)
    box(x+a*.1,yy,.49,.07,(hi-lo)/math.ceil(hi-lo)-.025,.92,wood)
    box(x+a*.146,yy,.49,.025,(hi-lo)/math.ceil(hi-lo)-.15,.7,dark)
   for z,h,col in [(.09,.15,dark),(.97,.075,gold),(3.25,.19,wood),(3.37,.04,gold)]:box(x+a*.13,(lo+hi)/2,z,.13,hi-lo,h,col)
  if opening:
   box(x+a*.04,opening,2.97,.08,1.68,1.06,wall)
   if x==r:frame(x,opening,True)
 if door:
  for lo,hi in [(l,door-.83),(door+.83,r)]:box((lo+hi)/2,s+.07,1.75,hi-lo,.14,3.5,wall)
  box(door,s+.07,2.97,1.66,.14,1.06,wall);frame(door,s)
 else:box(c,s+.07,1.75,w,.14,3.5,wall)
 for i,col in enumerate([dark,gold,rug,ivory,rug]):box(c,mid,.01+i*.004,3.2-i*.14,4.6-i*.15,.006,col)
 for j in range(9):box(c,mid,.034,.89-j*.09,.89-j*.09,.003,[gold,rug][j%2],(0,0,pi/4))
 for a in [-1,1]:
  for i in range(13):box(c+a*1.23,mid-1.8+i*.3,.036,.1,.1,.01,gold,(0,0,pi/4))
 cyl(c,mid,3.19,.045,.6,gold);cyl(c,mid,2.89,.45,.24,'ffe6ab',top=.28);cyl(c,mid,2.77,.46,.04,gold)
 # Side-wall landmarks repeat the room theme when looking away from the entrance.
 for x,sign in [(l,1),(r,-1)]:
  for yy in [s+1.19,n-1.47]:
   if k=='timehall':
    for j,(size,col) in enumerate([(.62,wood),(.55,gold),(.50,ivory)]):
     cyl(x+sign*(.11+.025*j),yy,2.12,size,.05,col,(0,pi/2,0),N=32)
    for a in range(12):
     angle=a*pi/6
     box(x+sign*.20,yy+.42*sin(angle),2.12+.42*cos(angle),.025,.035,.097,black,(-angle,0,0))
    for a,length in [(sign*1.75,.38),(.37,.29)]:box(x+sign*.22,yy+length*sin(a)/2,2.12+length*cos(a)/2,.04,.035,length,black,(-a,0,0))
   if k=='scripts':
    for xx,width,height,col in [(.13,1.36,1.64,wood),(.16,1.27,1.55,gold),(.18,1.18,1.46,ivory)]:
     box(x+sign*xx,yy,2.08,.035,width,height,col)
    for j in range(12):
     length=.59+.29*abs(sin(j*12.3))
     box(x+sign*.21,yy+.46-length/2,2.61-j*.09,.012,length,.019,wood)
    cyl(x+sign*.23,yy-.28,1.57,.11,.04,'902d29',(0,pi/2,0))
   if k=='music':
    for j in range(5):box(x+sign*.135,yy,1.89+j*.11,.026,1.8,.018,gold)
    for j in range(4):
     z=1.945+[0,.165,.11,.275][j]
     cyl(x+sign*.16,yy-.64+j*.38,z,.072,.036,ivory,(0,pi/2,0))
     box(x+sign*.16,yy-.58+j*.38,z+.18,.03,.03,.36,ivory)
 for p in [p for p in spots if p['room']==k]:
  x,y=p['x'],p['y']
  for z,rad,h,col in [(.08,.34,.15,dark),(.17,.29,.04,gold),(.55,.21,.72,wood),(.93,.31,.06,gold),(1,.34,.09,dark)]:cyl(x,y,z,rad,h,col,N=8)
  if k=='garden':plant(x,y,1.04,.47)
  if k=='scripts':
   for j in range(3):cyl(x,y-.11+j*.11,1.12,.055,.47,ivory,(0,pi/2,0))
  if k=='timehall':clock(x,y,1.24,.19)
  if k=='music':
   cyl(x,y,1.19,.16,.25,rug);cyl(x,y,1.33,.17,.026,ivory)
   for j in [-1,1]:cyl(x,y+j*.05,1.36,.014,.4,gold,(0,pi/2,j*.3))
 y=n-.52
 if k=='scripts':
  box(c,y,1.54,2.5,.45,3.08,dark)
  for i in range(7):
   z=.14+i*.41;box(c,y-.1,z,2.6,.6,.055,wood)
   for j in range(19):
    x=c-1.14+j*.126;h=random.uniform(.24,.37)
    box(x,y-.24,z+.03+h/2,.113,.31,h,random.choice(['8b3233','295044','ac763b','5d3c32','334356']))
    box(x,y-.4,z+.1,.1,.015,.017,gold)
 if k=='garden':
  for i in range(5):plant(c-1+i*.5,y-.2,0,1.2+random.random())
  for x in [l+.2,r-.2]:
   for j in range(11):
    yy=s+.36+j*.6
    cyl(x,yy,3.15,.012,.62,gold)
    plant(x,yy,2.61,.55)
 if k=='timehall':
  box(c,y,1.46,1.35,.64,2.92,dark);box(c,y-.35,1.04,.98,.06,1.69,'392e2a')
  for j in [-1,1]:cyl(c+j*.59,y-.39,1.45,.066,2.86,gold)
  clock(c,y-.4,2.34,.56);cyl(c,y-.45,1.26,.021,1.22,gold);cyl(c,y-.45,.61,.205,.08,gold,(pi/2,0,0))
 if k=='music':
  box(c,y,1.02,2.44,.69,1.96,black);box(c,y-.4,1.46,2.24,.14,.58,'48262d')
  for dx in [-1.1,1.1]:box(c+dx,y-.48,.53,.13,.48,1,black)
  box(c,y-.46,.92,2.55,.7,.17,black)
  for j in range(35):
   x=c-1.12+.066*j;box(x,y-.59,1.03,.061,.4,.06,ivory)
   if j%7 in [0,1,3,4,5]:box(x+.032,y-.49,1.085,.034,.25,.07,black)
  box(c,y,2.05,2.59,.84,.09,gold)
def plant(x,y,z,h):
 cyl(x,y,z+h*.14,h*.113,h*.28,'a45636',top=h*.155)
 for i in range(14):
  angle=i*2.4;rad=h*(.1+.08*sin(i))
  cyl(x+rad*cos(angle),y+rad*sin(angle),z+h*.47,h*.089,h*(.43+.19*cos(i)),['417c42','689a4b','214f39'][i%3],(0,.54,angle),.003,7)
def clock(x,y,z,r):
 for j,(size,col) in enumerate([(1,gold),(.9,ivory)]):cyl(x,y-j*.04,z,r*size,.07,col,(pi/2,0,0),N=40)
 for j in range(12):
  a=j*pi/6;box(x+r*.74*sin(a),y-.09,z+r*.74*cos(a),.045*r,.02,.18*r,black,(0,a,0))
 for a,length in [(-.87,.45),(1.05,.67)]:box(x+r*length*sin(a)/2,y-.115,z+r*length*cos(a)/2,.06*r,.022,length*r,black,(0,a,0))
for name,base in [('courtyard',0),('recital',3.2)]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 verts=[];faces=[];colors=[]
 if base==0:
  room('scripts',-14.7,-8.7,3.55,10.8,'a57651','763026',-12)
  room('garden',-8.7,-2.67,3.55,10.8,'729780','265848',0)
 else:
  room('music',-13,-7.4,25.76,32.7,'7c3045','9a2834',-9)
  room('timehall',-7.4,-1.65,25.76,32.7,'325477','274367',-2.65)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
 for p,col in zip(mesh.polygons,colors):
  shade=.75+.21*p.normal.z-.09*p.normal.y+.07*p.normal.x
  for j in p.loop_indices:
   v=mesh.vertices[mesh.loops[j].vertex_index].co
   bright=shade*(.88+.1*cos(v.y*1.6)+.055*cos(v.x*2)) if v.z>base+.08 else .73+.13*cos(v.x*2)
   attr.data[j].color_srgb=tuple(min(1,int(col[i:i+2],16)/255*bright) for i in (0,2,4))+(1,)
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
 out=os.path.abspath('public/manor3d/'+name+'-v12.glb')
 bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_materials='NONE',export_normals=False)
 open(out+'.gz','wb').write(gzip.compress(open(out,'rb').read(),mtime=0))
