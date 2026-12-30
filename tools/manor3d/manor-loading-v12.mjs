// Geometry packages follow the Blender V7 exports. The stairs belong to the
// floor they lead to, so preserve both ends before allowing a crossing.
export const MODEL_IDS=Object.freeze(['courtyard','recital','hall','library','maproom','study','upper','third']);
export function modelsForZone(zone){
 if(['scripts','garden'].includes(zone))return ['courtyard','hall','study'];
 if(['music','timehall'].includes(zone))return ['recital','upper'];
 if(['library','maproom','study'].includes(zone))return ['hall',zone];
 if(zone==='stairs')return ['hall','upper'];
 if(zone==='stairs2')return ['upper','third'];
 if(['landing','upperstudy','salon'].includes(zone))return ['upper'];
 if(['landing2','observatory','relicroom','workshop'].includes(zone))return ['third'];
 return ['hall'];
}
export function nearbyModels(pos,zone,doors,passages){
 const result=new Set(modelsForZone(zone));
 if(zone==='hall1'||zone==='hall2'){
  for(const d of doors)if(d.active&&Math.hypot(pos.x-d.x,pos.y-d.y)<5.4)result.add(d.id);
  for(const p of passages)if(['library','maproom','study'].includes(p.to)&&Math.hypot(pos.x-p.x,pos.y-p.y)<5.4)result.add(p.to);
  if(pos.y>5.5)result.add('upper');
 }
 if(zone==='stairs'||zone==='landing'||zone==='upperstudy'||zone==='salon'){
  if(pos.y<21.5&&Math.abs(pos.x)<5.8)result.add('hall');
  if(pos.y>20.5&&Math.abs(pos.x)<5.8)result.add('third');
 }
 if(['stairs2','landing2'].includes(zone)&&pos.y<36)result.add('upper');
 if((zone==='study'&&pos.y>-.8)||(zone==='hall2'&&pos.y>3))result.add('courtyard');
 if(['upperstudy','landing'].includes(zone)&&pos.y>21&&pos.x<1)result.add('recital');
 return [...result];
}
// CDN is optional. Do not forward session cookies or game credentials.
export function assetURLs(zone,base=''){
 if(!MODEL_IDS.includes(zone))throw new Error('Invalid model ID');
 if(['recital','courtyard'].includes(zone))return ['/manor3d/'+zone+'-v12.glb.gz'];
 const filename=zone+'-v7.glb.gz',local='/manor3d/'+filename+'?v=7';
 if(!base)return [local];
 try{
  const url=new URL(base);
  if(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash)
   return [new URL(filename,url.href.replace(/\/+$/,'')+'/').href,local];
 }catch{}
 return [local];
}
