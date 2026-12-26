"""PO R09 R02 scenery. Right-handed glTF metres, Y vertical. Requires NumPy."""
from math import *
from pathlib import Path
import struct, json, random
import numpy as np
from collections import defaultdict
root=Path(__file__).resolve().parent
out=root/'assets' if (root/'assets').is_dir() else root.parent
v=lambda *p:np.array(p,float)
def unit(a):
 a=np.asarray(a);return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-10)
def bez(a,b,c,d,n=36):
 t=np.linspace(0,1,n)[:,None];r=1-t
 return r**3*v(*a)+3*r*r*t*v(*b)+3*r*t*t*v(*c)+t**3*v(*d)
def chain(*parts):return np.concatenate([p[:-1] for p in parts[:-1]]+[parts[-1]])
def mat(name,col,m,r,a=1):
 lin=np.array(list(bytes.fromhex(col)))/255
 vals=np.where(lin<.04045,lin/12.92,((lin+.055)/1.055)**2.4)
 obj=dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(metallicFactor=m,roughnessFactor=r,baseColorFactor=vals.tolist()+[a]))
 if a!=1:obj['alphaMode']='BLEND'
 return obj
mats=[mat(*r) for r in [
 ('Moon · honed porcelain','ede6d6',.02,.44),('Warm gilt · satin','c59a5f',.75,.30),('Edge · spun gold','f1d296',.71,.24),('Celadon · fired','9ebdb0',.08,.34),('Cloud gauze','ffffef',.01,.79,.34),('Jade glass','8aaf99',.05,.28,.39),('Silk · pale thread','f6e9cc',.14,.53),('Dark bronze','816748',.66,.42),('Old wood','a07d56',.05,.61),('Sunlit cane','90a976',.02,.57),('Mist cane','617e62',.01,.6),('Jade leaf','355e48',0,.57),('Porcelain petal','fffaf0',0,.42),('Stone','abb2a6',0,.86),('Stream','60887e',.18,.24,.81),('Foliage shadow','233e32',.04,.72),('Bark','594936',0,.89),('Flagstone','d9d5c6',.01,.65),('Bright leaf','a6b575',.01,.42),('Mist silk','a6c4b8',.02,.51,.57)]]
class Build:
 def __init__(self):
  self.g=dict(asset=dict(version='2.0',generator='PHOENIX ORIENTAL · R09 R02 Spatial'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],buffers=[],materials=mats)
  self.data=bytearray();self.parts=defaultdict(list);self.tracks=[]
 def group(self,name,loc=(0,0,0),parent=None):
  self.flush();i=len(self.g['nodes']);self.i=i
  self.g['nodes'].append(dict(name=name,translation=list(loc)))
  if parent==None:self.g['scenes'][0]['nodes'].append(i)
  else:self.g['nodes'][parent].setdefault('children',[]).append(i)
  return i
 def access(self,a,idx=False):
  data=np.ascontiguousarray(a,dtype='<u4' if idx else '<f4')
  g=self.g
  g['bufferViews'].append(dict(buffer=0,byteOffset=len(self.data),byteLength=data.nbytes))
  self.data.extend(data.tobytes());n=1 if data.ndim==1 else data.shape[1]
  aa=dict(bufferView=len(g['bufferViews'])-1,componentType=5125 if idx else 5126,count=len(a),type=['','SCALAR','VEC2','VEC3','VEC4'][n])
  if not idx:aa.update(min=data.reshape(-1,n).min(axis=0).tolist(),max=data.reshape(-1,n).max(axis=0).tolist())
  g['accessors'].append(aa);return len(g['accessors'])-1
 def patch(self,p,material):
  p=np.array(p);n,m,_=p.shape
  q=(np.arange(n-1)[:,None]*m+np.arange(m-1)).ravel()
  f=np.stack([q,q+m,q+1,q+1,q+m,q+m+1],1).reshape(-1,3)
  norm=unit(np.cross(np.gradient(p,axis=0),np.gradient(p,axis=1)))
  norm[np.linalg.norm(norm,axis=-1)<.5]=[0,1,0]
  self.parts[material].append((p.reshape(-1,3),norm.reshape(-1,3),f))
 def flush(self):
  if not self.parts:return
  parts=[]
  for m,li in self.parts.items():
   off=0;faces=[]
   for pos,_,f in li:faces.append(f+off);off+=len(pos)
   p=np.concatenate([i[0] for i in li]);norm=np.concatenate([i[1] for i in li])
   parts.append(dict(attributes=dict(POSITION=self.access(p),NORMAL=self.access(norm)),indices=self.access(np.concatenate(faces).ravel(),True),material=int(m)))
  N=self.g['nodes'][self.i];N['mesh']=len(self.g['meshes'])
  self.g['meshes'].append(dict(name=N['name'],primitives=parts));self.parts.clear()
 def tube(self,p,r,m,k=7):
  p=np.array(p);dr=unit(np.gradient(p,axis=0));base=np.eye(3)[np.argmin(np.max(np.abs(dr),axis=0))]
  u=unit(np.cross(dr,base));w=np.cross(u,dr)
  a=np.linspace(0,2*pi,k+1)[None,:,None]
  self.patch(p[:,None]+np.asarray(r).reshape(-1,1,1)*(np.cos(a)*u[:,None]+np.sin(a)*w[:,None]),m)
 def box(self,cen,whd,m):
  low=v(*cen)-v(*whd)/2;high=low+v(*whd)
  for k in range(3):
   for f in (0,1):
    pts=np.zeros((2,2,3));pts[:,:,k]=f;pts[:,:,(k+1)%3]=np.array([[1-f,1-f],[f,f]]);pts[:,:,(k+2)%3]=[[0,1],[0,1]]
    self.patch(low+pts*(high-low),m)
 def ell(self,c,r,m,n=10):
  a=np.linspace(.02,pi-.02,n)[:,None];b=np.linspace(0,2*pi,2*n)[None,:]
  self.patch(c+np.stack([np.sin(a)*np.sin(b),np.cos(a)+0*b,np.sin(a)*np.cos(b)],axis=-1)*r,m)
 def animation(self,name):
  sam=[];chan=[]
  for i,attr,t,val in self.tracks:
   chan.append(dict(sampler=len(sam),target=dict(node=i,path=attr)))
   sam.append(dict(input=self.access(t),output=self.access(val),interpolation='LINEAR'))
  self.g['animations']=[dict(name=name,samplers=sam,channels=chan)]
 def save(self,path):
  self.flush()
  self.g['buffers']=[{'byteLength':len(self.data)}]
  js=json.dumps(self.g,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
  file=out/path;file.parent.mkdir(parents=True,exist_ok=True)
  file.write_bytes(struct.pack('<4s4I',b'glTF',2,len(js)+len(self.data)+28,len(js),0x4E4F534A)+js+struct.pack('<I4s',len(self.data),b'BIN\0')+self.data)
  print(file.name,len(self.g['meshes']),len(self.data))
def s(a,b,t):
 x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)
def copy_parts(src,path,keys):
 b=Build();a=src.g
 def read(i):
  d=a['accessors'][i];vw=a['bufferViews'][d['bufferView']];ct=d['componentType']
  size={'SCALAR':1,'VEC3':3,'VEC4':4}[d['type']]
  ar=np.frombuffer(src.data,offset=vw['byteOffset'],count=size*d['count'],dtype='<u4' if ct==5125 else '<f4').copy()
  return ar if size==1 else ar.reshape(-1,size)
 for old,n in enumerate(a['nodes']):
  if not n['name'].startswith(keys):continue
  new=b.group(n['name'],n['translation'])
  for p in a['meshes'][n['mesh']]['primitives']:
   att=p['attributes']
   b.parts[p['material']].append((read(att['POSITION']),read(att['NORMAL']),read(p['indices']).reshape(-1,3)))
  for i,prop,t,val in src.tracks:
   if old==i:b.tracks.append((new,prop,t,val))
 if b.tracks:b.animation('R02_Open_Inward_7s2')
 b.save(path)

def genGate():
 g=Build();S=.00793
 def transform(p,z=0):return np.column_stack([(p[:,0]-846)*S,(451-p[:,1])*S+.18,np.zeros(len(p))+z])
 def path(p,z=.12):return transform(np.asarray(p),z)
 def stripe(top,bot,m,z,dep):
  f=path(top,z);b=path(bot,z);q=v(0,0,dep)
  for p,r in [(f,b),(b,b-q),(b-q,f-q),(f-q,f)]:g.patch(np.stack([p,r],1),m)
 def shape(points):return chain(*[bez(*points[i:i+4],n=33) for i in range(0,len(points)-1,3)])
 crown=shape([(0,329),(208,36),(365,291),(552,135),(728,-6),(957,-19),(1126,117),(1328,303),(1438,63),(1672,202)])
 arch=shape([(0,495),(90,248),(274,461),(506,279),(702,129),(769,284),(846,266),(1040,176),(1241,254),(1672,429)])
 inner=shape([(438,812),(207,465),(498,174),(750,247),(790,255),(817,272),(846,272),(889,272),(899,245),(980,238),(1303,219),(1470,518),(1275,812)])
 deep=shape([(277,812),(106,439),(442,100),(695,148),(767,158),(801,169),(846,169),(897,169),(952,151),(1012,146),(1344,120),(1641,453),(1443,812)])
 g.group('G01_MoonGate_Limestone')
 stripe(deep,inner,0,.079,.34)
 for edge,r,z,m in [(inner,.031,.096,1),(inner-[[0,6]],.009,.112,2),(deep,.03,.103,1),(deep+[[0,6]],.013,.11,2)]:
  g.tube(path(edge,z),r,m,12)
 g.group('G02_Ridge_CeladonAndGold')
 upper=crown-[0,13];lower=crown+[0,85];stripe(upper,lower,3,.11,.43)
 stripe(crown+[0,54],arch,0,.09,.30)
 for e,h,m,z in [(upper,.042,0,.106),(crown,.019,1,.152),(lower,.023,1,.14),(crown+[0,55],.008,2,.143),(arch,.011,2,.118)]:
  g.tube(path(e,z),h,m,12)
 for k in range(12):
  u=k/11
  b=shape([(460,274+30*u),(679,65+50*u),(680,278-100*u),(842,202-21*u),(986,151+90*u),(1002,180-99*u),(1168,259+u*12)])
  g.tube(path(b,.133),.0021,6,5)
 g.group('G03_SideScreens')
 for sign in [-1,1]:
  xs=np.linspace(202,554,65);ys=231+.00185*(xs-198)**2
  top=transform(np.stack([846+sign*xs,ys],-1),-.095)
  bottom=top.copy();bottom[:,1]=.18-(812-451)*S
  g.patch(np.stack([top,bottom],1),19)
  for x in [203,500]:
   pp=path([(846+sign*x,231+.00185*(x-198)**2),(846+sign*x,812)],-.06)
   g.tube(pp,.017,1,8)
  # Narrow satin edge at the foot of the side glass.
  g.tube(path([(846+sign*202,810),(846+sign*428,810)],-.077),.018,1)
  for i in range(16):
   u=i/15
   curve=bez((846+sign*202,738+49*u),(846+sign*396,680+34*u),(846+sign*387,755-142*u),(846+sign*496,446+113*u))
   g.tube(path(curve,-.065),.0021+u*.0014,6,5)
 ybase=.18-(812-451)*S;times=sorted(set([0.,3.7,5.3,7.2]+list(np.arange(89,128)/24.)))
 for side,x,sign,b in [('L',645,-1,201),('R',1056,1,210)]:
  pivot=((x-846)*S,ybase,0);w=S*b;h=(812-224)*S
  i=g.group('G04_Hinge_'+side,pivot)
  g.box((-sign*w/2,h/2,0),(w-.018,h-.04,.032),5)
  for u in [0,1]:
   g.box((-sign*u*w,h/2,0),(.021,h,.058),1)
   g.box((-sign*u*w,h/2,.033),(.007,h,.008),2)
   g.box((-sign*w/2,u*h,0),(w,.034,.064),1)
  for j in range(19):
   u=j/18
   p=bez((0,723+67*u),(.4,714+44*u),(.57,652+103*u),(.88,765+31*u))
   P=np.column_stack([-sign*p[:,0]*w,(812-p[:,1])*S,np.full(len(p),.019)])
   g.tube(P,.00136,6,4)
  for j in range(45):g.tube([(-sign*w*(j+1)/46,.03,.017),(-sign*w*(j+1)/46,h-.03,.017)],.00064,4,4)
  for y in (.16,h*.5,h-.16):g.tube([(0,y-.065,0),(0,y+.065,0)],.042,7,16)
  angles=[-sign*s(3.7,5.3,t)*pi*.562 for t in times]
  g.tracks.append((i,'rotation',times,[[0,sin(a/2),0,cos(a/2)] for a in angles]))
 ring=g.group('G05_TravellingEmbroideryHoop',(0,.18,.119))
 theta=np.linspace(0,2*pi,160);R=S*143
 for r,d,m,z in [(R,.009,1,0),(R-.013,.0035,2,.006),(R-.028,.0019,2,.003)]:
  g.tube(np.stack([np.cos(theta)*r,np.sin(theta)*r,theta*0+z],1),d,m,8)
 # Two half-disc cloth strips share a diameter. 
 a=np.linspace(-pi/2+.0005,pi/2-.0005,125)
 g.patch(np.stack([np.stack([np.cos(a)*R*sg,np.sin(a)*R,a*0],1) for sg in [-1,1]],1),4)
 for h in np.linspace(-R+.008,R-.008,103):
  w=sqrt(R*R-h*h)
  g.tube([(-w,h,.003),(w,h,.003)],.00065,4,4)
  g.tube([(h,-w,.003),(h,w,.003)],.00068,4,4)
 ts=sorted(set([0.,3.67,4.84,7.2]+list(np.arange(89,117)/24.)));up=[s(3.67,4.84,t) for t in ts];up=[a*a*(3-2*a) for a in up]
 g.tracks+=[(ring,'translation',ts,[[0,.18+2.928*a,.119-.179*s(.24,.48,a)] for a in up]),(ring,'scale',ts,[[1-.04*a,1-.27*a-.681*s(.65,1,a),1] for a in up])]
 g.group('G06_Sill');g.box((0,ybase-.05,0),(10,.1,1.04),0)
 g.group('G07_SilkLanterns')
 for si in (-1,1):
  x,z=si*4.43,.396
  for y,w,f,m in [(0,.68,.048,7),(.053,.604,.028,1),(.092,.537,.764,4),(.86,.585,.029,1),(.897,.63,.024,2)]:
   g.box((x,ybase+y+f*.5,z),(w,f,w),m)
  for a in [-1,1]:
   for b in [-1,1]:
    g.box((x+.279*a,ybase+.47,z+.279*b),(.016,.806,.016),1)
  for j in range(6):
   a=j*pi/3
   p=bez((0,0),(.05,.14),(.22,.096),(.225,0),14)
   p=chain(p,p[::-1]*[1,-1])
   g.tube(np.stack([x+p[:,0]*cos(a)-p[:,1]*sin(a),ybase+.459+p[:,0]*sin(a)+p[:,1]*cos(a),0*p[:,0]+z+.279],1),.004,1,5)
 g.animation('R02_Open_Inward_7s2')
 g.save('02_Gate/TimeGate.glb')
 # Export articulated pieces from the very same nodes, preserving world pivots.
 for suffix,keys in [('Body',('G01','G02','G03','G06','G07')),('Left',('G04_Hinge_L',)),('Right',('G04_Hinge_R',)),('Hoop',('G05',))]:
  copy_parts(g,'02_Gate/parts/'+suffix+'.glb',keys)
if __name__=='__main__':genGate()

def genForest():
 g=Build();rng=random.Random(227)
 rnd=rng.uniform
 h=-2.68273
 def ribbon(p,w,axis,m,fold=.16,n=3):
  pts=np.array(p)
  k=np.linspace(-1,1,n)
  axis=unit(axis)
  b=unit(np.cross(np.gradient(pts,axis=0),axis))
  grid=pts[:,None,:]+np.asarray(w).reshape(-1,1,1)*(k[None,:,None]*axis[None,None,:]+(1-k*k)[None,:,None]*b[:,None,:]*fold)
  g.patch(grid,m)
 def leaf(p,d,l,m,width=.076,drop=.12):
  d=unit(d);up=v(0,1,0)
  c=bez(p,p+l*d*.31+up*.12*l,p+l*d*.73,p+l*d-l*drop*up,7)
  ribbon(c,(.018+np.sin(np.linspace(.0,pi,7))**.85)*l*width,unit(np.cross(d,up))+.46*up,m)
 def flower(p,n,sz):
  n=unit(n);u=unit(np.cross(n,v(1,0,.2)));w=np.cross(n,u)
  for k in range(8):
   th=k*2.4;d=cos(th)*u+sin(th)*w
   pts=bez(p,p+(d*.42+n*.1)*sz,p+(d*.75+n*.83)*sz,p+(d*1.08+n*(.48+.087*k))*sz,10)
   ribbon(pts,sz*(.03+.29*np.sin(np.linspace(.02,pi-.01,10))**.7),np.cross(n,d),12,-.28,5)
   g.tube(pts,.00185,6,4)
  g.ell(p+.22*sz*n,v(.047,.066,.047)*sz*4.3,2,5)
  for k in range(10):
   th=k*.628;d=cos(th)*u+sin(th)*w
   g.tube([p,p+sz*(d*.25+n*.45)],.0047,1,4)
 def route(t):return v(1.27*sin(2*pi*t-.42)*sin(pi*t),h,-.06-22*t)
 g.group('F01_CurvedPath')
 for q in range(31):
  a=q/31;b=(q+1)/31-.0008
  rows=np.array([route(t) for t in np.linspace(a,b,4)])
  w=unit(np.cross(np.gradient(rows,axis=0),v(0,1,0)))
  l=rows-w*1.49;r=rows+w*1.49
  g.patch(np.stack([l,r],1),0 if q%5 in [1,2] else 17)
  for p in [l,r]:g.patch(np.stack([p,p-[0,.3,0]],1),13);g.tube(p,.012,2,5)
  g.patch(np.array([[l[0],r[0]],[l[0]-[0,.3,0],r[0]-[0,.3,0]]]),13)
 g.group('F02_StreamAndStone')
 g.box((0,h-.17,-11),(21,.07,22),14)
 for side in [-1,1]:
  for t in np.linspace(.12,.98,29):
   p=route(t)+v(side*rnd(2.56,3.88),-.21,0);r=rnd(.18,.61)
   g.ell(p,v(r*1.25,r*.81,r*1.12),rng.choice([13,13,10,15]),5)
   for q in range(6):
    leaf(p+v(.06,r*.61,.04),v(rnd(-1,1),rnd(.29,2),rnd(-1,1)),rnd(.23,.69),rng.choice([9,10,11]),.09,.29)
  for j in range(15):
   p=route(rnd(.1,.91))+v(side*rnd(1.82,2.9),-.129,0)
   th=np.linspace(0,pi*1.3,19)
   g.tube(p+np.stack([.31*np.cos(th),.0003*th,.19*np.sin(th)],1),.0023,6,4)
 for side in [-1,1]:
  g.group('F03_Bamboo_'+('E' if side>0 else 'W'))
  for i in range(25):
   depth=rnd(.15,.99);hh=rnd(5.4,11);r=rnd(.038,.095)
   a=route(depth)+v(side*rnd(3.7,8.3),-.29,0);d=v(rnd(-.88,.88),hh,rnd(-.7,.7))
   c=bez(a,a+d*.32,a+d*.63+v(-.32*side,0,.03),a+d,14)
   g.tube(c,np.linspace(r,r*.52,len(c)),rng.choice([10,10,11,9]),7)
   for j in range(1,13):
    u=c[j]
    g.tube([u,v(*u)+[0,.032,0]],r*(1.065-.48*j/13),9,7)
    if j<4 or rng.random()<.54:continue
    dr=v(rnd(-1.49,1.43),rnd(.14,.74),rnd(-1.23,1.2))
    g.tube([u,u+dr*.5+v(0,.11,0),u+dr],[.013,.008,.002],10,4)
    for k in range(5):
     pp=u+dr*(.48+k*.13)+[0,.03,0]
     leaf(pp,dr*.52+v(rnd(-.56,.56),rnd(-.53,.38),rnd(-.51,.51)),rnd(.33,.66),rng.choice([9,10,11,18]),.057,.52)
 g.group('F04_WhiteMagnolia')
 b=v(-4.03,h-.12,-5.6)
 c=bez(b,b+v(.31,1.86,.54),b+v(-.7,2.6,0),b+v(.19,4.89,-.21),20);g.tube(c,np.linspace(.38,.123,20),16,10)
 for k in range(9):
  u=c[9+k];z=u+v(rnd(.4,4.2),rnd(.92,3.24),rnd(-2.39,2.88))
  stem=bez(u,u+v(.4,.62,.06),z+v(-.55,-.16,.21),z,13)
  g.tube(stem,np.linspace(.102,.013,13),16,8)
  for i in range(3):
   e=stem[6+i*2];vec=v(rnd(-.4,.65),rnd(.26,.81),rnd(-.54,.71))
   g.tube([e,e+vec*.58,e+vec],[.022,.014,.004],16,6)
   flower(e+vec,v(rnd(-1,.97),rnd(.17,.8),rnd(.16,1.2)),rnd(.12,.21))
   for j in range(3):leaf(e+vec*(.72-j*.11),v(rnd(-1,1),rnd(-.17,.7),rnd(-1,1)),rnd(.18,.35),rng.choice([10,11,18]),.16,.16)
 # Loom pieces positioned on the bank. Warp and weft are separate geometry.
 g.group('F05_WoodenFrameAndWarp',(-3.42,h,-8.45))
 g.g['nodes'][g.i]['rotation']=[0,sin(.44),0,cos(.44)]
 for x in [-1.08,1.08]:
  g.box((x,1.565,0),(.135,3.13,.14),8);g.box((x,.02,0),(.21,.15,1.37),8)
  for z in [-.61,.61]:
   g.tube([(x,.07,z),(x,.78,0)],.043,8)
   g.box((x,.09,z),(.216,.044,.074),1)
 for y,r in [(.49,.067),(.73,.089),(2.71,.086),(2.98,.047)]:
  g.tube([(-1.31,y,0),(1.31,y,0)],r,8,12)
  for a in [-1,1]:g.ell([1.31*a,y,0],[.048,r*1.16,r*1.16],1,6)
 for j,x in enumerate(np.linspace(-.89,.89,99)):
  g.tube([(x,.74,.065),(x,2.71,.065)],.0034 if j%9 else .0045,6 if j%9 else 2,4)
 for y in np.linspace(.81,1.15,21):g.tube([(-.9,y,.069),(.9,y,.069)],.0032,6,4)
 g.box((0,1.73,0),(1.786,1.93,.004),4)
 for j in range(3):
  g.group('F06_Gauze_'+str(j+1),(3.35-.11*j,h,-6.82-j*3.5))
  g.g['nodes'][g.i]['rotation']=[0,sin(-.475),0,cos(-.475)]
  g.box((0,2.48,0),(2.72,4.43,.014),19)
  for y in [.27,4.69]:g.tube([(-1.37,y,0),(1.37,y,0)],.018,1,7)
  for sgn in [-1,1]:g.tube([(1.36*sgn,.27,0),(1.36*sgn,4.69,0)],.012,1,5)
  for m in range(3):
   a=v(.98,.4,.064);z=v(-1+1.01*m,2.23+m*.72,.062)
   pts=bez(a,v(.2,.96,.075),z-v(.12,.68,0),z)
   g.tube(pts,.008,2,6);flower(z,v(0,.6,1),.33)
 g.group('F06b_ForestCrown')
 for m in range(38):
  si=(-1)**m;pt=v(si*rnd(1.66,6.64),rnd(2.6,4.8),-rnd(2,20))
  end=pt+v(-si*rnd(.4,2.8),rnd(-.69,.21),rnd(-1.23,1.38))
  p=bez(pt,pt+v(0,-.33,.43),end+v(.3*si,.2,.24),end,12)
  g.tube(p,np.linspace(.042,.003,12),11,6)
  for j in range(9):
   axis=v(-si*rnd(.12,.49),rnd(-.5,.23),(-1)**j*rnd(.13,.59))
   leaf(p[3+j],axis,rnd(.41,.8),rng.choice([9,9,10,11,18]),.128,.29)
  if m%4==1:flower(end,v(.3,.08,.71),.23)
 g.group('F07_ThresholdAndCanopy',(0,h,-20.7))
 t=np.linspace(-.32*pi,1.32*pi,130)
 g.tube(np.stack([2.47*np.cos(t),2.092+2.47*np.sin(t),t*0],axis=1),.026,1,9)
 for j in range(39):
  t=j/38
  h0=5.3+.28*sin(t*2*pi)
  p=bez((-4.8,h0,.35),(-1.4,7.4+t,-.34),(-.1,4.1+.28*cos(t*pi),.17),(6.34,6.1+t,.16*sin(9*t)))
  g.tube(p,.0047 if j%4 else .006,6 if j%4 else 2,5)
 g.save('03_Forest/TimeForest.glb')
if __name__=='__main__':genForest()
