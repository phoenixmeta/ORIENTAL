"""Catalog one PO-R09-R02 candidate and verify its animation and model structure."""
from pathlib import Path
import numpy as np, struct, json, subprocess,hashlib,math
base=Path(__file__).resolve().parent.parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
report={}
def glb(p):
 blob=p.read_bytes()
 magic,ver,n,jlen,jtag=struct.unpack('<4sIIII',blob[:20]);offset=28+jlen
 assert n==len(blob) and magic==b'glTF' and ver==2 and jtag==0x4e4f534a
 g=json.loads(blob[20:20+jlen])
 assert g['buffers'][0]['byteLength']==len(blob)-offset
 def data(i):
  a=g['accessors'][i];b=g['bufferViews'][a['bufferView']]
  dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
  k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
  start=b.get('byteOffset',0)+a.get('byteOffset',0)
  assert a['count']*k*np.dtype(dt).itemsize+a.get('byteOffset',0)<=b['byteLength']
  return np.frombuffer(blob,dtype=dt,offset=offset+start,count=a['count']*k).reshape(-1,k)
 for i in range(len(g['accessors'])):assert np.isfinite(data(i)).all()
 count=0;tris=0
 for m in g['meshes']:
  for q in m['primitives']:
   att=q['attributes'];xyz=data(att['POSITION']);ids=data(q['indices'])
   assert len(ids)%3==0 and ids.max()<len(xyz)
   if 'NORMAL' in att:assert np.allclose(np.linalg.norm(data(att['NORMAL']),axis=1),1,atol=.0002)
   if 'JOINTS_0' in att:
    assert data(att['JOINTS_0']).max()<len(g['skins'][0]['joints'])
    assert np.allclose(data(att['WEIGHTS_0']).sum(1),1)
   count+=len(xyz);tris+=len(ids)//3
 times={}
 for a in g.get('animations',[]):
  times[a['name']]=round(max(float(data(t['input'])[-1,0]) for t in a['samplers']),4)
  for t in a['samplers']:
   x=data(t['input']);y=data(t['output'])
   assert (np.diff(x[:,0])>0).all() and len(x)==len(y)
  for c in a['channels']:
   assert c['target']['node']<len(g['nodes'])
   if c['target']['path']=='rotation':
    q=data(a['samplers'][c['sampler']]['output'])
    assert np.allclose(np.linalg.norm(q,axis=1),1,atol=2e-5)
 if p.name=='phoenix.glb':
  assert times==dict(Phoenix_Flight_7s2=7.2,Phoenix_Takeoff=.9,Phoenix_Orbit=2,Phoenix_Glide=1.9)
 if p.name=='TimeGate.glb':
  a=g['animations'][0]
  tNames=[g['nodes'][c['target']['node']]['name'] for c in a['channels']]
  assert 'G04_Hinge_L' in tNames and 'G04_Hinge_R' in tNames and 'G05_TravellingEmbroideryHoop' in tNames
  assert list(times.values())==[7.2]
  rot=[data(a['samplers'][i]['output'])[-1,1] for i in (0,1)]
  assert rot[0]>.71 and rot[1]<-.71 and abs(sum(rot))<1e-6
  assert data(a['samplers'][2]['output'])[-1,1]>3.0
 return {'sha256':sha(p),'vertices':count,'triangles':tris,'meshes':len(g['meshes']),'nodes':len(g['nodes']),'joints':sum(len(s['joints']) for s in g.get('skins',[])),'animations_s':times}
for file in sorted(base.rglob('*.glb')):report[file.relative_to(base).as_posix()]=glb(file)
pdf=base/'06_Reference/PO-R09-Art-Review.pdf';logo=base/'04_Brand/phoenix Oriental_logo.png'
assert sha(pdf)=='ef2f1e4a2a5078fa46ff1757ce6addae925aee7b7c1dd562a49798b740fa14c8'
assert sha(logo)=='a60a45010d5ecd854c553cc91c603a9136cd5654aac61064f4f89a6131a5f00c'
assert len(list((base/'07_Sources/rgba').glob('*.png')))==173
mp=base/'PO-R09-R02-Motion-Preview.mp4'
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=width,height,codec_name,r_frame_rate,time_base,nb_frames:format=duration,size:packet=pts,duration','-of','json',str(mp)]))
packets=info.pop('packets')
assert len(packets)==173 and info['streams'][0]['r_frame_rate']=='24/1'
assert all(int(p['pts'])==i*1000 and p['duration']==(800 if i==172 else 1000) for i,p in enumerate(packets))
assert info['format']['duration']=='7.200000'
assert info['streams'][0]['height']==480 and info['streams'][0]['width']==854
report['movie']=dict(info,sha256=sha(mp),pts_tick='1/24000',last_duration_ticks=800)
report['verified_originals']={'logo':sha(logo),'pdf':sha(pdf)}
print(json.dumps(report,indent=2,ensure_ascii=False))
