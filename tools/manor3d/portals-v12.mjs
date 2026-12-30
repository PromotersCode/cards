import * as T from 'three';
// Subtract axis-aligned apertures from the baked, quantized V7 wall meshes.
// Keep the original vertices and indices for all unaffected triangles.
const openings={
 hall:[[-3.15,-1.86,.012,2.46,-8.18,-6.52]],
 study:[[-12.83,-11.17,.012,2.46,-4.04,-2.93]],
 upper:[[-9.83,-8.17,3.212,5.66,-26.28,-25.02],[-3.48,-1.82,3.212,5.66,-26.28,-25.02]]
};
export function openPortals(zone,root){
 if(!openings[zone])return;
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh)return;
  for(const b of openings[zone]){
   const box=new T.Box3(new T.Vector3(b[0],b[2],b[4]),new T.Vector3(b[1],b[3],b[5]));
   box.applyMatrix4(o.matrixWorld.clone().invert());
   const g=o.geometry;g.computeBoundingBox();if(!g.boundingBox.intersectsBox(box))continue;
   const attrs=Object.entries(g.attributes),pos=g.attributes.position,idx=g.index.array;
   const planes=[0,1,2].flatMap(i=>[[i,box.min.getComponent(i),1],[i,box.max.getComponent(i),-1]]);
   const out=[],extra=[];
   const row=i=>attrs.flatMap(([,a])=>Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j)));
   const pt=i=>({xyz:[pos.getX(i),pos.getY(i),pos.getZ(i)],data:row(i),i});
   const emit=v=>{if(v.i==null){v.i=pos.count+extra.length;extra.push(v.data);}return v.i;};
   const p=new T.Vector3(),bounds=new T.Box3();let changed=false;
   for(let n=0;n<idx.length;n+=3){
    bounds.makeEmpty();for(let j=0;j<3;j++)bounds.expandByPoint(p.fromBufferAttribute(pos,idx[n+j]));
    if(!bounds.intersectsBox(box)){out.push(idx[n],idx[n+1],idx[n+2]);continue;}
    changed=true;let face=[pt(idx[n]),pt(idx[n+1]),pt(idx[n+2])];
    for(const [axis,value,sign] of planes){
     if(face.length<3)break;
     const keep=[],inside=[];
     for(let j=0;j<face.length;j++){
      const a=face[j],b=face[(j+1)%face.length],da=(a.xyz[axis]-value)*sign,db=(b.xyz[axis]-value)*sign;
      (da<0?keep:inside).push(a);
      if((da<0)!==(db<0)){
       const t=da/(da-db),lerp=(u,v)=>u.map((x,i)=>x+t*(v[i]-x));
       const edge={xyz:lerp(a.xyz,b.xyz),data:lerp(a.data,b.data)};
       keep.push(edge);inside.push(edge);
      }
     }
     for(let j=2;j<keep.length;j++)out.push(emit(keep[0]),emit(keep[j-1]),emit(keep[j]));
     face=inside;
    }
   }
   if(!changed)continue;
   let offset=0;
   for(const [name,a] of attrs){
    const size=a.itemSize,dst=new T.Float32BufferAttribute(new Float32Array((a.count+extra.length)*size),size);
    for(let i=0;i<a.count;i++)for(let j=0;j<size;j++)dst.setComponent(i,j,a.getComponent(i,j));
    extra.forEach((r,i)=>dst.array.set(r.slice(offset,offset+size),(a.count+i)*size));
    g.setAttribute(name,dst);offset+=size;
   }
   g.setIndex(out);
  }
 });
}
