import numpy as np, os, sys, ctypes as ct,json,struct
from numpy import sin, cos, pi, sqrt
from scipy.interpolate import CubicHermiteSpline as Herm
from scipy.spatial.transform import Rotation
from PIL import Image
from multiprocessing import Pool
tau=2*pi
t=np.arange(174)/24;t[-1]=7.2
def V(x,y,z):return np.stack(np.broadcast_arrays(x,y,z),-1)
def blend(a,b,u):return a+(b-a)*u
def S(a,b,x):
 x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def unit(x):return x/np.linalg.norm(x,axis=-1,keepdims=True).clip(.000001)
def dot(a,b):return np.sum(a*b,axis=-1,keepdims=True)
def cubic(a,b,c,d,u):return (1-u)**3*a+3*u*(1-u)**2*b+3*u*u*(1-u)*c+u**3*d
def curve(a,b,c,d,u):return cubic(a[:,None],b[:,None],c[:,None],d[:,None],u)
def key(rows):
 a=np.array(rows);x=a[:,0];y=a[:,1:];m=np.gradient(y,x,axis=0); m[0]=0;m[-1]=0
 return Herm(x,y,m)
def travel(t):
 p=spl(t);return (p[:,:3]-[640,360,0])*[1,-1,1]
# time x y z yaw pitch bank size
paths=[[0,657,334,0,.04,.02,0,.91],[.7,657,334,0,.04,.02,0,.91],[.88,657,334,0,.04,.02,.02,.91],[1.08,654,341,0,.03,.09,.04,.94],[1.35,609,254,-60,-.37,.61,.16,1.19],[1.55,589,187,-165,-.21,.28,.1,1.16]]
for k in range(13):
 a=tau*k/12;paths.append([1.7+2*k/12,640+331*sin(a),346-166*cos(a)+24*max(0,-cos(a)), -232*cos(a),a,-.39*sin(a),-.42-.21*sin(a+.3),1.16-.2*cos(a)])
paths+= [[3.92,832,238,-60,7.18,-.42,-.44,1.27],[4.1,889,384,110,7.98,-.29,-.48,1.55],[4.34,767,495,226,8.96,-.05,-.18,1.79],[4.57,570,486,260,9.55,.22,.31,1.85],[4.86,400,376,171,10.04,.33,.55,1.54],[5.1,431,306,26,11.36,.23,.3,1.36],[5.32,545,279,-110,11.89,.14,.16,1.12],[5.67,721,284,-245,11.41,.05,-.37,.82],[6.04,718,329,-390,10.61,-.12,-.09,.62],[6.52,624,369,-600,10.91,-.08,.32,.33],[6.92,645,363,-745,11.27,.12,.04,.16],[7.2,650,365,-810,10.96,.11,.04,.07]]
spl=key(paths)
C=travel(t)
C[:,1]-=45*np.exp(-((t-3.81)/.2)**2)
yaw,pitch,bank,size=spl(t)[:,3:].T
B=V(-cos(yaw)*sin(pitch),cos(pitch),-sin(yaw)*sin(pitch));W=V(-sin(yaw),0,cos(yaw))
F=V(cos(yaw)*cos(pitch),sin(pitch),sin(yaw)*cos(pitch))
U=B*cos(bank[:,None])-W*sin(bank[:,None]);R=W*cos(bank[:,None])+B*sin(bank[:,None])
rootrot=np.stack([F,U,R],-1)
sz=size[:,None]
def D(x,y,z=0):return (F*np.asarray(x).reshape(-1,1)+U*np.asarray(y).reshape(-1,1)+R*np.asarray(z).reshape(-1,1))*sz
def P(x,y,z=0):return C+D(x,y,z)
def local(p):return np.einsum('tij,tni->tnj',rootrot,p-C[:,None])/sz[:,None]
def rgb(s):return np.array([[int(k[i:i+2],16) for i in [0,2,4]] for k in s.split()])
gold=rgb('844020 d9943f ffe59c bb712e ffd684 fff6cb')
silk=rgb('a8571b eab160 fff4c5 ce8b44 ffe9a0 ffffee')
amber=rgb('733914 b66b21 e9ab54 914419 f3b64b ffe399')
jade=rgb('915219 177466 32a297 004854 026665 a0cdb3')
dark=rgb('112820 042f37 09333d 021c28 043935 105453')
cream=rgb('e0a048 fff1af ffffe9 e2a457 fffdd3 fffff9')
positions=[];colors=[];tri=[];bone=[];bones=[];N=0
def grid(name,pos,mat,coords,col,wrap=False):
 global N
 l,w,_=coords.shape
 loc=local(pos)
 rot=np.einsum('tij,tnik->tnjk',rootrot,mat)
 ids=np.arange(l)+len(bones)
 for j in range(l):bones.append((name+'.%02d'%j,loc[:,j],rot[:,j]))
 positions.append(coords.reshape(-1,3))
 colors.append(col.reshape(-1,3).clip(0,255))
 bone.append(ids.repeat(w))
 a=np.arange(l*w).reshape(l,w)[:-1,:]
 b=np.roll(a,-1,axis=1)
 if not wrap:a=a[:,:-1];b=b[:,:-1]
 tri.append(N+np.stack([a,b,a+w,b,b+w,a+w],-1).reshape(-1,3));N+=l*w
def mesh(name,line,axis,width,palette=gold,n=19,tube=0,warp=.065,shift=0,mode=0):
 l=line.shape[1]
 v=unit(np.gradient(line,axis=1))
 if axis.ndim==2:axis=axis[:,None]
 if mode==0:r=unit(np.cross(axis,v))
 else:r=unit(axis-dot(axis,v)*v)
 b=np.cross(v,r);mat=np.stack([r,b,v],-1)
 u=np.linspace(0,1,l)[:,None]
 if tube:
  a=np.arange(n)[None,:]*tau/n
  x=cos(a);y=sin(a)*tube
  pattern=.93+.145*sin(26*a+u*7)+.09*sin(17*a-u*5)+.08*cos(2*a)
 else:
  x=np.linspace(-1,1,n)[None]
  y=(1-x*x)*warp
  pattern=.91+.16*cos(x*pi*5.1+u*1.9)+.09*sin(x*pi*8-u*3.1)+.07*cos(x*pi*2)
 w=np.asarray(width).reshape(-1,1)
 pts=V(w*x,w*y,0)
 phase=np.clip(.02+.97*u+x*.068+shift,0,1)*5
 col=np.stack([np.interp(phase,np.arange(6),pal) for pal in palette.T],-1)*pattern[...,None]
 if not tube:
  if n>=7:
   col[:,0]=[131,66,23];col[:,-1]=[255,245,181]
   col[:,n//2]=[255,238,167] if palette is jade else [255,253,214]
   if n>=13:col[:,1]=[255,209,125];col[:,-2]*=.77;col[:,n//2-1]*=.76
  else:col*=1.18
 grid(name,line,mat,pts,col,tube!=0)
def ugrid(n):return np.linspace(0,1,n)[None,:,None]
def feather(n,w,a=.78): 
 u=ugrid(n).ravel();return w*(.012+sin(pi*u)**a*(.68+.59*u))
wake=S(.8,1.21,t)
take=S(1.08,1.68,t)
phase=tau*(1.29*(t-1.285)+.092*sin((t-1.285)*2.32)-.27*S(3.5,4.56,t)-.36*S(5.3,7,t))
flap=cos(phase)
breath=.78*sin(t*4.1)*(1-take)+1.82*sin(phase-.45)*take
H=P(34+9*wake+2*take*cos(phase-.36),48+9*wake+breath)
def HP(x,y,z=0):return H+D(x,y,z)
rump=P(-32-11*take,-24+17*take)
from scipy.interpolate import CubicSpline
u=ugrid(45)
anchors=np.stack([rump,P(-14,-16+9*take),P(4,-7+4*take),P(17,5),P(21,17+4*wake),HP(-14,-7),HP(-8,-1),H],1)
sp=[0,.194,.376,.53,.66,.846,.91,1]
body=CubicSpline(sp,anchors,axis=1)(u.ravel())
radii=CubicSpline(sp,[1.3,12.4,16,14.7,10.6,7.35,7.42,7.8])(u.ravel())
mesh('Sternum',body,R,radii,silk,72,.85)
for A in [-1,1]:
 for j in range(7):
  v=unit(np.gradient(body,axis=1))
  r=unit(np.cross(R[:,None],v))
  b=np.cross(v,r)
  a=(.13+.126*j+.135*sin(u*6.6+1.1*j))*pi
  fil=body+(r*cos(a)+.85*b*sin(a)*A)*radii[None,:,None]*1.018
  mesh('Rachis',fil,R,feather(45,.51),cream if j%2 else amber,3)
u=ugrid(15)
mesh('Crown',curve(HP(-13,-2),HP(-5,2),HP(3,1),HP(12,-1),u),R,9.2*sin(pi*u.ravel())**.55,silk,38,.82)
u=ugrid(11)
mesh('Beak',curve(HP(7,.2),HP(14,1.2),HP(21,0),HP(24,-6.2),u),R,4.2*(1-u.ravel())**.95,amber,18,.64)
for A in [-1,1]:
 op=.09+.91*S(.80,1.02,t)
 def eye(name,dx,dy,dz,rx,ry,pal):
  a=np.linspace(0,tau,17)[None,:]
  # elliptical concentric rings, skin spreads vertically
  L=9
  uu=np.linspace(-1,1,L)
  line=np.stack([HP(dx,dy+ry*op*j,A*dz) for j in uu],1)
  mat=np.broadcast_to(rootrot[:,None],(len(t),L,3,3))
  z=(1-uu[:,None]**2)**.69
  grid(name,line,mat,V(rx*z*cos(a),0,.46*z*sin(a)),np.broadcast_to(pal,(L,17,3)).copy(),True)
 eye('Gold eyelid',4,.67,7.5,4.4,2.63,[255,233,152])
 eye('Jade iris',4.4,.72,8,3.34,1.79,[2,44,50])
 eye('Pupil',5,.7,8.3,1.74,1.65,[1,18,19])
 eye('Reflection',5.56,.71+.69*op,8.68,.69,.71,[255,255,235])
 u=ugrid(9)
 mesh('Brow',curve(HP(8,1,A*6),HP(4,5,A*8),HP(0,4,A*8),HP(-9,7,A*5),u),R,feather(9,1.22),amber,7)
for k in range(5):
 u=ugrid(16);wave=sin(phase*.62+k*.72)*take+sin(4*t)*.18
 mesh('Coronet',curve(HP(5,4),HP(-3,18+k*1.75,(k-2)*2),HP(-19-k*2,4+k*2+wave*7,(k-2)*4),HP(-33-k*4-24*take,12+k*5+wave*8,(k-2)*6),u),R,feather(16,1.65 if k%2==0 else .8),gold if k%2==0 else cream,9)
for side in [-1,1]:
 A=side
 wingOpen=S(.95,1.36,t)
 hover=S(3.72,4.2,t)*(1-S(4.45,4.94,t))
 damping=1-.55*hover-.64*S(5.17,6.92,t)
 a0=.29+.68*flap*damping+.18*hover
 a1=.26+.85*cos(phase-.54)*damping+.24*hover
 a2=.31+.95*cos(phase-1.05)*damping+.22*hover
 def joint(o,x,l,a):return o+D(x,l*sin(a),l*A*cos(a))
 base=P(3,6,A*7)
 elbow=joint(base,-12,32,a0);wrist=joint(elbow,16,36,a1)
 def rest(f,lay):
  root=P(-4-16*(1-f),5-18*(1-f),A*(7+4*lay))
  end=P(-106+82*f**1.62-8*(A<0),-6+94*f+.8*breath+(A<0)*8,A*(6+8*f))
  mid=P(-85-21*(1-f),-2+60*f,A*11)
  r=1-.48*lay
  return [root,root+D(-26-7*f,-10-22*f,A*5),blend(root,mid,r),blend(root,end,r)]
 for lay,total in [(0,14),(1,10),(1.46,8)]:
  for k in range(total):
   f=k/(total-1);primary=S(.42,.81,f)
   x=blend(blend(base,elbow,S(0,.52,f)),wrist,S(.46,.94,f))
   ang=a2+.04*sin(phase+f*4)+.15*(f-.5)
   end=joint(blend(elbow,wrist,primary),-54+13*f-14*sin(pi*f)-9*f**3,-18+98*f+9*f**3,ang)
   end+=D(0,6+16*f**4+7*cos(phase-.9)*f)
   rib=1-.43*lay
   root=blend(x,base,lay*.18)+D(-4*lay,4.6*lay,A*3*lay)
   dest=blend(root,end,rib)+D(1*lay,5*lay,A*4*lay)
   mid1=blend(root,dest,.28)+D(10,6+13*f,A*8*f)
   mid2=blend(root,dest,.7)+D(-8,-11+7*f,A*9*(1-f))
   flying=[root,mid1,mid2,dest]
   parked=rest(f,lay)
   a=S(.9+.17*f,1.39+.06*f,t)[:,None]
   points=[blend(i,j,a) for i,j in zip(parked,flying)]
   axis=blend(R,-A*cos(ang[:,None])*U+sin(ang[:,None])*R,a)
   pal=jade if ((k==10 and lay==0) or k==6 and lay==1) else (gold if k%3==1 else silk if k%3==2 else cream) if lay<1.45 else amber
   w=(9.8-2.5*lay)*(1-.28*f)
   n=14 if not lay else 11
   curve1=curve(*points,ugrid(n))
   mesh(('L' if A<0 else 'R')+['Primary','Covert','Alula'][round(lay*1.3)]+'.%02d'%k,curve1,axis,feather(n,w),pal,21 if not lay else 15,warp=.17,shift=.07*cos(k*2.5))
   if lay==0 and k%2==1:
    h=points.copy()
    h[1]=h[1]+D(-3,6,A*3)
    h[2]=h[2]+D(-11,7,A*5)
    h[3]=h[3]+D(-5,5,A*6)
    mesh('Barb',curve(*h,ugrid(12)),axis,feather(12,.62,.55),cream,4)
 # Scapula
 arch=[P(-25,-9,A*9),P(1,21,A*13),elbow,wrist]
 points=[blend(i,j,wingOpen[:,None]) for i,j in zip(rest(.81,1.41),arch)]
 mesh('Shoulder',curve(*points,ugrid(12)),R,feather(12,5.5),gold,17,.8)
resttips=[[-86,-56],[-65,-74],[-46,-87],[-18,-95],[13,-89],[38,-80],[56,-66],[60,-53],[55,-44]]
bend1=[[-66,-18],[-63,-34],[-60,-42],[-57,-47],[-50,-59],[-44,-71],[-32,-73],[-28,-60],[-16,-60]]
bend2=[[-104,-23],[-91,-50],[-77,-71],[-67,-91],[-41,-102],[-16,-112],[13,-108],[41,-88],[35,-22]]
def stream(k,span,N):
 q=k/4;z=q*31
 f=ugrid(N);u=f*span
 liquid=S(4.67,5.31,t)[:,None,None]
 fly=(S(1.32,1.68,t)*(1-S(5.07,5.44,t)))[:,None,None]
 tids=t[:,None,None]
 root=rump+D(3,2,q*3)
 free=root[:,None]+sz[:,None]*(-F[:,None]*u*(182+q*16)+U[:,None]*(u*(-42+q*29+21*sin(u*tau-3.2*tids+q))-34*sin(u*4.9)*u*(1-liquid)+liquid*u*4)+R[:,None]*(z*u+30*sin(u*5-tids*3)*u))
 from scipy.ndimage import gaussian_filter1d
 history=(tids-.39*u).ravel()
 h=travel(history).reshape(len(t),N,3)
 h[:,:,1]-=45*np.exp(-((history.reshape(len(t),N)-3.81)/.2)**2)
 h[:,:,0]-=65*np.exp(-((history.reshape(len(t),N)-1.43)/.26)**2)*u[:,:,0]
 h=gaussian_filter1d(h,1.8,axis=1,mode='nearest')
 curved=h+(root-C)[:,None]*(1-u*.48)
 curved[:,:,1]+=u[:,:,0]*(27*sin(tids[:,:,0]*3.8-8*u[:,:,0]+q)+26*q-15)
 curved[:,:,0]+=u[:,:,0]*19*cos(tids[:,:,0]*3.2-7*u[:,:,0]+q)
 p=blend(free,curved,fly*(.21+.6*S(.02,.6,u)))
 # Curled fan below breast. Gold/green layers at different depths
 dx,dy=(np.interp(k,np.arange(-4,5),np.array(resttips)[:,j]) for j in [0,1])
 def frombend(coords):
  return [np.interp(k,np.arange(-4,5),np.array(coords)[:,j]) for j in [0,1]]
 parked=curve(root,P(*frombend(bend1),5*q),P(*frombend(bend2),9*q),P(dx,dy+breath,7*q),f)
 unfurl=curve(root,root+V(-27+16*q,-38,-13*q),root+V(-36+62*q,-130,10*q),root+V(64*span+37*q,-196*span,18*q),f)
 unfurl2=curve(root,root+V(-56+10*q,-33,2*q),root+V(-68+22*q,-124,3*q),root+V(-72*span+43*q,-163*span,18*q),f)
 p=blend(unfurl2,p,S(1.58,1.99,tids))
 p=blend(unfurl,p,S(1.28,1.74,tids))
 p=blend(parked,p,S(1.095,1.37,tids))
 p=gaussian_filter1d(p,1.04,axis=0,mode='nearest')
 offset=root-p[:,0]
 p+=offset[:,None]*(1-f)**2
 return p
for k in range(-4,5):
 n=k+4
 span=.94+.18*sin(k*2.2+1.35)+(.14 if k==0 else 0)
 p=stream(k,span,27)
 teal=k in [-3,-1,2,4]
 u=ugrid(27).ravel()
 w=7.1 if teal else 5 if k==0 else 4.8
 widths=w*(.016+sin(pi*u)**.72*(.61+u*.78+.26*cos(u*8+k*.26)))
 axis=unit(blend(R,unit(R*.56+U*.84),S(.38,1,abs(sin(yaw)))[:,None]))
 mesh('Train.%02d'%n,p,axis,widths,jade if teal else silk if n%3==1 else gold,21,warp=.12)
for k in range(11):
 q=-4+k*.8
 p=stream(q,1.09+.23*sin(k*7.1),23)
 u=ugrid(23)
 p+=D(6*cos(k*2),sin(k*8)*12,5)[:,None]*sin(pi*u)
 mesh('Filament.%02d'%k,p,R,feather(23,.45+(.27 if k%2 else 0),.32),cream if k%2 else gold,4)
position=np.vstack(positions)
color=np.vstack(colors)
faces=np.vstack(tri).astype(np.int32)
joints=np.concatenate(bone)
rotations=np.stack([b[2] for b in bones],1)
translations=np.stack([b[1] for b in bones],1)
print('Joints',len(bones),'Vertices',N,'Triangles',len(faces),flush=True)
# Re-use spinal joints for fine filigree and compress each strip into a chain.
starts=[j for j,(name,*_) in enumerate(bones) if name.endswith('.00')]+[len(bones)]
kept=[]; parents=[]; lo=np.zeros(len(bones),int);hi=np.zeros(len(bones),int);wts=np.zeros(len(bones));names=[]
for num,(start,end) in enumerate(zip(starts,starts[1:])):
 name=bones[start][0][:-3];length=end-start
 if name=='Rachis':
  for arr in [lo,hi,wts]:arr[start:end]=arr[:length]
  continue
 step=3 if name.startswith(('Train','Filament')) else 2
 if name.startswith(('LPrimary','RPrimary','LCovert','RCovert','Sternum','LAlula','RAlula')):step=1
 if name.startswith(('Crown','Beak','Brow')):step=length
 if name in ['Gold eyelid','Jade iris','Pupil','Reflection']:step=length-1
 kept_idx=sorted(set(list(range(start,end,step))+[end-1]))
 first=len(kept)
 for j,idx in enumerate(kept_idx):
  parents.append(0 if j==0 else len(kept))
  kept.append(idx);names.append(f'{name}.{num:03d}.{j:02d}')
 weights=np.interp(np.arange(start,end),kept_idx,np.arange(len(kept_idx)))
 lo[start:end]=np.floor(weights)+first; hi[start:end]=np.ceil(weights)+first;wts[start:end]=weights%1
keeprots=rotations[:,kept];keeptrans=translations[:,kept]
J1=lo[joints];J2=hi[joints];mixw=wts[joints,None]
bindpts=np.einsum('nij,nj->ni',rotations[0,joints],position)+translations[0,joints]
def bind_local(J):
 return np.einsum('nji,nj->ni',keeprots[0,J],bindpts-keeptrans[0,J])
v1=bind_local(J1);v2=bind_local(J2)
def skin(i):
 def part(J,v):
  return np.einsum('nij,nj->ni',keeprots[i,J],v)+keeptrans[i,J]
 return ((part(J1,v1)*(1-mixw)+part(J2,v2)*mixw)@rootrot[i].T)*size[i]+C[i]
print('Control joints',len(kept),'plus animated breast root',flush=True)

lib=ct.CDLL('./render.so')
lib.paint.argtypes=[ct.c_int]*3+[ct.c_void_p]*4
def draw(i,S=4):
 jm=np.einsum('ij,bjk->bik',rootrot[i],rotations[i])
 tr=translations[i]@rootrot[i].T
 xyz=skin(i)
 xyz=xyz*[1,-1,1]+[640,360,0]
 x0,y0=np.maximum(0,np.floor(xyz[:,:2].min(0))-3).astype(int)
 x1,y1=np.minimum([1280,720],np.ceil(xyz[:,:2].max(0))+3).astype(int)
 w=(x1-x0)*S;h=(y1-y0)*S
 xyz[:,:2]=(xyz[:,:2]-[x0,y0])*S-.5
 canvas=np.zeros((h,w,4),'uint8')
 depth=np.full((h,w),-1e5,np.float32)
 sh=np.ones(len(joints))
 src=np.asarray(np.hstack([xyz,np.minimum(color*sh[:,None],255)]),dtype=np.float32,order='C')
 lib.paint(w,h,len(faces),src.ctypes.data,faces.ctypes.data,canvas.ctypes.data,depth.ctypes.data)
 img=Image.fromarray(canvas)
 return img,(x0,y0,x1,y1)
def render(i):
 img,box=draw(i,4)
 out=Image.new('RGBA',(1280,720))
 out.paste(img.resize((box[2]-box[0],box[3]-box[1]),Image.Resampling.LANCZOS),box)
 out.save('rgba/%04d.png'%i,compress_level=2)
def proof(frames):
 for i in frames:
  img,box=draw(i,3)
  print(i,box,flush=True)
  bg=Image.new('RGB',img.size,'#213c3d');bg.paste(img,(0,0),img)
  bg.resize((bg.width*2//3,bg.height*2//3),Image.Resampling.LANCZOS).save('p%d.png'%i)
if __name__=='__main__': 
 if 'render' in sys.argv:
  os.makedirs('rgba',exist_ok=True)
  with open('track.json','w') as f:json.dump((C[:173]*[1,-1,1]+[640,360,0]).round(3).tolist(),f)
  with Pool(4) as pool:pool.map(render,range(173),chunksize=3)
 else:proof([0,25,32,41,48,54,64,73,88,98,107,120,133,151])
