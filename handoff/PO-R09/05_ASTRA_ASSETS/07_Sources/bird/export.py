from bird import *
data=bytearray()
segments=[
 {'name':'Rest','start':0,'end':.8,'first':0,'last':19},
 {'name':'Takeoff','start':.8,'end':1.7,'first':20,'last':40},
 {'name':'Orbit','start':1.7,'end':3.7,'first':41,'last':88},
 {'name':'Return','start':3.7,'end':5.3,'first':89,'last':127},
 {'name':'Glide','start':5.3,'end':7.2,'first':128,'last':172}]
dct={'asset':{'version':'2.0','generator':'Phoenix Oriental | PO-R09-R02 · silk feather rig'},'scene':0,'scenes':[{'name':'Phoenix Oriental','nodes':[0,1,2]}],'nodes':[],'accessors':[],'bufferViews':[],'extensionsUsed':['KHR_materials_unlit'],'materials':[{'name':'Gilt silk · jade and gold','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.66},'extensions':{'KHR_materials_unlit':{}}}],'animations':[{'name':'Phoenix_Flight_7s2','samplers':[],'channels':[],'extras':{'segments':segments,'fps':24}}],'cameras':[{'type':'orthographic','orthographic':{'xmag':6.4,'ymag':3.6,'znear':.01,'zfar':45},'name':'Gate 1280 x 720'}]}
def access(a,ty=None,ct=5126,target=None,limits=False):
 a=np.asarray(a,{5126:'<f4',5123:'<u2',5121:'u1'}[ct])
 assert np.isfinite(a).all()
 length=len(a);size=a.size//length
 typ=ty or {1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[size]
 view={'buffer':0,'byteOffset':len(data),'byteLength':a.nbytes}
 if target:view['target']=target
 data.extend(a.tobytes())
 data.extend(bytes(-len(data)%4))
 acc={'bufferView':len(dct['bufferViews']),'componentType':ct,'count':len(a),'type':typ}
 if limits:
  acc['min']=a.reshape(length,-1).min(0).tolist()
  acc['max']=a.reshape(length,-1).max(0).tolist()
 dct['bufferViews'].append(view);dct['accessors'].append(acc)
 return len(dct['accessors'])-1
def quats(a):
 q=Rotation.from_matrix(a.reshape(-1,3,3)).as_quat().reshape(*a.shape[:-2],4)
 sign=np.where(np.sum(q[1:]*q[:-1],axis=-1,keepdims=True)<0,-1,1)
 q[1:]*=np.cumprod(sign,axis=0)
 return q
nodes=dct['nodes']
nodes.extend([{'name':'Phoenix_Root'},{'name':'Embroidered_Phoenix','mesh':0,'skin':0},{'name':'Gate_Ortho','camera':0,'translation':[0,0,20]}])
T=np.unique(np.concatenate([t,[.8,1.7,3.7,5.3]]))
time=access(T,limits=True)
subclips=[]
for k in [1,2,4]:
 seg=segments[k]
 st,ed=np.searchsorted(T,[seg['start'],seg['end']])
 anim={'name':'Phoenix_'+seg['name'],'samplers':[],'channels':[],'extras':{'timelineSeconds':[seg['start'],seg['end']],'fps':24}}
 dct['animations'].append(anim)
 subclips.append((anim,int(st),int(ed),access(T[st:ed+1]-T[st],limits=True)))
def extended(points):
 vals=np.empty((len(T),points.shape[-1]))
 vals[np.searchsorted(T,t)]=points
 for cut in [.8,1.7,3.7,5.3]:
  i=np.searchsorted(t,cut)
  f=(cut-t[i-1])/(t[i]-t[i-1])
  a,b=points[i-1],points[i]
  v=a+(b-a)*f
  if len(a)==4:
   ang=np.arccos(np.clip(np.dot(a,b),-1,1))
   if ang>1e-6:v=(a*sin((1-f)*ang)+b*sin(f*ang))/sin(ang)
   v=v/np.linalg.norm(v)
  vals[np.searchsorted(T,cut)]=v
 return vals
def track(idx,path,vals):
 nodes[idx][path]=vals[0].tolist()
 if np.amax(abs(vals-vals[0]))<1e-9:return
 anim=dct['animations'][0]
 anim['channels'].append({'sampler':len(anim['samplers']),'target':{'node':idx,'path':path}})
 ref=access(extended(vals))
 anim['samplers'].append({'input':time,'output':ref,'interpolation':'LINEAR'})
 for seg,st,ed,ts in subclips:
  acc=dict(dct['accessors'][ref])
  acc.update({'byteOffset':st*vals.shape[1]*4,'count':ed-st+1})
  seg['channels'].append({'sampler':len(seg['samplers']),'target':{'node':idx,'path':path}})
  seg['samplers'].append({'input':ts,'output':len(dct['accessors']),'interpolation':'LINEAR'})
  dct['accessors'].append(acc)
track(0,'translation',C/100)
track(0,'rotation',quats(rootrot))
track(0,'scale',np.repeat(sz,3,axis=1))
n=len(names)
par=np.array(parents)
localr=keeprots.copy()
localp=keeptrans.copy()
for j,p in enumerate(par):
 if p:
  localr[:,j]=keeprots[:,p-1].transpose(0,2,1)@keeprots[:,j]
  localp[:,j]=np.einsum('tji,tj->ti',keeprots[:,p-1],keeptrans[:,j]-keeptrans[:,p-1])
q=quats(localr)
for j,p in enumerate(par):
 idx=3+j
 nodes.append({'name':names[j]})
 nodes[0 if p==0 else p+2].setdefault('children',[]).append(idx)
 track(idx,'translation',localp[:,j]/100)
 track(idx,'rotation',q[:,j])
# Populate inverse bind matrices from the actual rest key
bind=np.tile(np.eye(4),(n,1,1))
bind[:,:3,:3]=(rootrot[0]@keeprots[0])*size[0]
bind[:,:3,3]=(keeptrans[0]@rootrot[0].T*size[0]+C[0])/100
inv=access(np.linalg.inv(bind).transpose(0,2,1))
dct['skins']=[{'name':'Silk plumage rig','skeleton':0,'joints':list(range(3,3+n)),'inverseBindMatrices':inv}]
zeros=np.zeros_like(J1)
joint4=np.stack([J1,np.where(mixw[:,0]==0,0,J2),zeros,zeros],axis=-1)
w4=np.stack([1-mixw[:,0],mixw[:,0],zeros,zeros],axis=-1)
srgb=color/255
linear=np.where(srgb<=.04045,srgb/12.92,((srgb+.055)/1.055)**2.4)
attrs={'POSITION':access(skin(0)/100,target=34962,limits=True),'COLOR_0':access(linear,target=34962),'JOINTS_0':access(joint4,ct=5123,target=34962),'WEIGHTS_0':access(w4,target=34962)}
dct['meshes']=[{'name':'Phoenix · woven surface','primitives':[{'attributes':attrs,'indices':access(faces.ravel(),ct=5123,target=34963),'material':0}]}]
dct['buffers']=[{'byteLength':len(data)}]
desc=json.dumps(dct,ensure_ascii=False,separators=(',',':')).encode('utf8')
desc+=b' '*(-len(desc)%4)
with open('phoenix.glb','wb') as f:
 f.write(struct.pack('<4sIIII',b'glTF',2,len(data)+len(desc)+28,len(desc),0x4e4f534a))
 f.write(desc)
 f.write(struct.pack('<II',len(data),0x004e4942));f.write(data)
print('Bytes, channels',os.path.getsize('phoenix.glb'),len(dct['animations'][0]['channels']))
