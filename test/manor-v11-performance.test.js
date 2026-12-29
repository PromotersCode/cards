const {test}=require('node:test'),assert=require('node:assert/strict');
const {isVersionedManorAsset,setManorAssetHeaders,manorAssetBase}=require('../lib/manor-assets');
test('Cache only immutable named public villa assets',()=>{
 for(const file of ['public/manor3d/hall-v7.glb.gz','public/manor3d/third-v7.glb','public/lab/manor-world-v11.js','public/lab/manor-ui-v11.css']){
  assert.ok(isVersionedManorAsset(file));let v;setManorAssetHeaders({setHeader:(k,n)=>{assert.equal(k,'Cache-Control');v=n;}},file);assert.equal(v,'public, max-age=31536000, immutable');
 }
 for(const file of ['public/lab/manor3d.js','public/lab/manor.js','public/index.html','public/manor3d/secret-v7.glb.gz','public/manor3d/library.glb','data/manor-world-v11.js','public/admin.html'])assert.equal(isVersionedManorAsset(file),false);
});
test('CDN configuration only accepts HTTPS and never includes credentials or query tokens',()=>{
 assert.equal(manorAssetBase('https://assets.example.com/manor3d'),'https://assets.example.com/manor3d/');
 for(const v of ['http://example.com/','https://user:pass@example.com','https://example.com/?token=hello','https://example.com/#foo','invalid',''])assert.equal(manorAssetBase(v),'');
});
test('Initial model groups and near-zone prefetch preserve all floors and avoid full download',async()=>{
 const {modelsForZone,nearbyModels,assetURLs}=await import('../tools/manor3d/manor-loading-v11.mjs');
 const N=await import('../tools/manor3d/manor-nav-v8.mjs');
 assert.deepEqual(modelsForZone('hall1'),['hall']);
 assert.deepEqual(modelsForZone('maproom'),['hall','maproom']);
 assert.deepEqual(modelsForZone('stairs'),['hall','upper']);
 assert.deepEqual(modelsForZone('stairs2'),['upper','third']);
 assert.deepEqual(modelsForZone('observatory'),['third']);
 for(const [room,pos] of Object.entries(N.SPAWN)){assert.ok(modelsForZone(room).length<=2);assert.equal(modelsForZone(room).every(k=>nearbyModels(pos,room,N.DOORS,N.PASSAGES).includes(k)),true);}
 assert.ok(nearbyModels({x:0,y:0},'hall2',N.DOORS,N.PASSAGES).includes('study'));
 assert.ok(nearbyModels({x:0,y:9},'hall2',N.DOORS,N.PASSAGES).includes('upper'));
 assert.ok(nearbyModels({x:0,y:24},'landing',N.DOORS,N.PASSAGES).includes('third'));
 assert.equal(assetURLs('library','https://assets.example.com/manor3d/')[0],'https://assets.example.com/manor3d/library-v7.glb.gz');
 assert.equal(assetURLs('library','https://assets.example.com/manor3d/')[1],'/manor3d/library-v7.glb.gz?v=7');
 assert.throws(()=>assetURLs('../secret'));assert.deepEqual(assetURLs('library','http://bad.test'),['/manor3d/library-v7.glb.gz?v=7']);
});
