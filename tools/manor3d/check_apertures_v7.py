import json,struct,numpy as np
from pathlib import Path
def read(name):
 f=open('art/'+name+'-v7-raw.glb','rb');f.read(12);l,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(l));l,_=struct.unpack('<II',f.read(8));b=f.read(l)
 def arr(idx):
  a=j['accessors'][idx];v=j['bufferViews'][a['bufferView']];d={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];n=3 if a['type']=='VEC3' else 1;return np.frombuffer(b,dtype=d,count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 ts=[]
 for n in j['nodes']:
  if 'mesh' not in n or '_static_' not in n.get('name',''):continue
  for p in j['meshes'][n['mesh']]['primitives']:
   v=arr(p['attributes']['POSITION']);v=v[:,[0,2,1]];v[:,1]*=-1;ts.append(v[arr(p['indices']).reshape(-1,3)])
 return np.concatenate(ts)
cache={k:read(k) for k in ['hall','library','maproom','study','upper','third']}
def hits(ts,o,d):
 e1=ts[:,1]-ts[:,0];e2=ts[:,2]-ts[:,0];p=np.cross(d,e2);det=np.sum(e1*p,axis=1);ok=abs(det)>1e-7
 inv=np.zeros_like(det);inv[ok]=1/det[ok];t=o-ts[:,0];u=np.sum(t*p,axis=1)*inv;q=np.cross(t,e1);v=np.sum(d*q,axis=1)*inv;r=np.sum(e2*q,axis=1)*inv
 return r[ok&(u>=0)&(v>=0)&(u+v<=1)&(r>0)&(r<1)]
for d in json.load(open('lib/lab/manor-doors.json')):
 ts=np.concatenate([cache['hall'],cache[d['to']]]) if d['floor']==0 else cache['upper' if d['floor']==3.2 else 'third']
 for offset in [-.43,0,.43]:
  for z in [.65,1.5,2.1]:
   x,y=d['x'],d['y'];o=np.array([x-.5 if d['axis']=='x' else x+offset,y+offset if d['axis']=='x' else y-.5,d['floor']+z]);dr=np.array([1,0,0] if d['axis']=='x' else [0,1,0])
   h=hits(ts,o,dr)
   if h.size:raise SystemExit(f'Blocked aperture: {d["id"]} at {offset}/{z}: {h}')
 print('Actual Blender mesh opening verified:',d['id'])
