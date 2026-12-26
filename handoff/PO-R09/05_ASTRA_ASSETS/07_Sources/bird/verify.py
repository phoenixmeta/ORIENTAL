"""Decode glTF bytes and rebuild global pose and final vertex positions from independent skin traversal."""
import numpy as np, json,struct,sys
from scipy.spatial.transform import Rotation
from PIL import Image
from bird import skin,t
data=open('phoenix.glb','rb').read()
magic,ver,n,jlen,jtag=struct.unpack('<4sIIII',data[:20])
assert n==len(data) and magic==b'glTF' and ver==2 and jtag==0x4e4f534a
g=json.loads(data[20:20+jlen])
base=28+jlen
def read(ref):
 a=g['accessors'][ref]
 view=g['bufferViews'][a['bufferView']]
 dt={5126:'<f4',5123:'<u2',5121:'u1'}[a['componentType']]
 size={'SCALAR':1,'MAT4':16,'VEC3':3,'VEC4':4}[a['type']]
 return np.frombuffer(data,dtype=dt,count=a['count']*size,offset=base+view.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],size)
m=g['meshes'][0]['primitives'][0]
attrs={k:read(v) for k,v in m['attributes'].items()}
pts=np.c_[attrs['POSITION'],np.ones(len(attrs['POSITION']))]
indices=read(m['indices']).ravel()
assert indices.max()<len(pts) and np.allclose(attrs['WEIGHTS_0'].sum(1),1)
rig=g['skins'][0]
inverse=read(rig['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
master=g['animations'][0]
samples=read(master['samplers'][0]['input']).ravel()
num=len(samples)
nodes=g['nodes']
q=np.array([n.get('rotation',[0,0,0,1]) for n in nodes],float)
p=np.array([n.get('translation',[0,0,0]) for n in nodes],float)
s=np.array([n.get('scale',[1,1,1]) for n in nodes],float)
q,p,s=[np.tile(x[None],(num,1,1)) for x in [q,p,s]]
for act in g['animations']:
 times=read(act['samplers'][0]['input']).ravel()
 assert times[0]==0 and (np.diff(times)>0).all()
 print(act['name'],len(act['channels']),len(times),times[-1])
 start=act.get('extras',{}).get('timelineSeconds',[0])[0]
 a=np.argmin(np.abs(samples-start))
 assert np.allclose(samples[a:a+len(times)]-start,times,atol=.000001)
 for ch in act['channels']:
  sampler=act['samplers'][ch['sampler']]
  arr=read(sampler['output'])
  dst={'rotation':q,'translation':p,'scale':s}[ch['target']['path']]
  idx=ch['target']['node']
  if act is master:dst[:,idx]=arr
  else:assert np.array_equal(dst[a:a+len(times),idx],arr)
assert np.allclose(np.linalg.norm(q,axis=-1),1)
local=np.tile(np.eye(4),(num,len(nodes),1,1))
local[:,:,:3,:3]=Rotation.from_quat(q.reshape(-1,4)).as_matrix().reshape(num,len(nodes),3,3)*s[:,:,None,:]
local[:,:,:3,3]=p
for par,n in enumerate(nodes):
 for c in n.get('children',[]):
  assert c>par
  local[:,c]=local[:,par]@local[:,c]
err=0;boxes=[]
for i,ti in enumerate(t):
 k=np.argmin(np.abs(samples-ti))
 assert abs(samples[k]-ti)<.000001
 mat=local[k,rig['joints']]@inverse
 v=np.zeros((len(pts),4))
 for j in range(2):v+=np.einsum('nij,nj->ni',mat[attrs['JOINTS_0'][:,j]],pts)*attrs['WEIGHTS_0'][:,j,None]
 xyz=v[:,:3]*100
 err=max(err,np.linalg.norm(skin(i)-xyz,axis=1).max())
 if i<173:
  im=Image.open('rgba/%04d.png'%i)
  assert im.mode=='RGBA' and im.size==(1280,720)
  box=im.getchannel('A').getbbox()
  assert box[0]>0 and box[1]>0 and box[2]<1280 and box[3]<720
  boxes.append(box)
assert err<.005
print('Validated all subclip samples,',len(pts),'vertices,',len(indices)//3,'triangles,',len(rig['joints']),'joints')
print('Decoded master vs raster input, all frames maximum 3-D error in pixel units',err)
print('Alpha union',np.min(boxes,axis=0)[:2],np.max(boxes,axis=0)[2:])
