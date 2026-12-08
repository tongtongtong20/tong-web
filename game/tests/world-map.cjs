const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
require('../world-map-data.js');
const data=WorldMapStore.empty();
assert.equal(data.version,2);assert.deepEqual(data.elements.map(e=>e.type),['china-map','start']);
assert.deepEqual(WorldMapStore.validate(data),data);
const legacy={version:1,width:1920,height:1080,background:null,elements:[{id:'old',type:'marker',chapter:'glacier'}]};
assert.deepEqual(WorldMapStore.validate(legacy).elements.map(e=>e.type),['china-map','start']);
for(const mutate of [d=>d.version=99,d=>d.elements[0].type='marker',d=>d.elements[1].id=d.elements[0].id,d=>d.elements[0].x=NaN,d=>d.elements[0].w=2,d=>d.elements[0].opacity=-1,d=>d.elements.pop(),d=>d.background='blob:temporary']){const bad=structuredClone(data);mutate(bad);assert.throws(()=>WorldMapStore.validate(bad));}
const text={id:'text',type:'text',x:.1,y:.1,w:.2,h:.1,rotation:30,opacity:.7,text:'sample',fontSize:36,color:'#F5F2E9'};
legacy.elements.push(text);assert.deepEqual(WorldMapStore.validate(legacy).elements[0],text);
require('../china-map-asset.js');assert.ok(ChinaMapAsset.regions.length>=80);assert.equal(new Set(ChinaMapAsset.regions.map(r=>r.color)).size,8);
assert.equal((ChinaMapAsset.svg.match(/data-landform=/g)||[]).length,ChinaMapAsset.regions.length);
assert.equal((ChinaMapAsset.svg.match(/id="province-/g)||[]).length,34);
const baseline=require('../references/world-map-protected.json'),root=path.join(__dirname,'..');
for(const [file,hash] of Object.entries(baseline))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,file+' unchanged');
console.log('PASS: v2 home migration preserves text/removes legacy chapter markers; unique map/start; invalid input rejected; 8 types, multiple regional patches and 34 boundaries; '+Object.keys(baseline).length+' original files unchanged, including guide/audio editors and all level art/logic');

assert.equal(new Set(ChinaMapAsset.regions.map(r=>r.type)).size,8);
assert.equal(new Set(ChinaMapAsset.regions.map(r=>r.id)).size,ChinaMapAsset.regions.length);
const customized=structuredClone(data),id=ChinaMapAsset.regions[0].id;
customized.landforms[id]={color:'#123abc',glow:{enabled:false,color:'#fedcba',intensity:.4,spread:5,blur:7,duration:2.7}};
assert.deepEqual(WorldMapStore.validate(customized),customized);
const oldV2=structuredClone(data);delete oldV2.landforms;assert.deepEqual(WorldMapStore.validate(oldV2).landforms,{});
for(const value of [{color:'url(evil)'},{glow:{intensity:NaN}},{glow:{spread:-1}},{glow:{blur:100}},{glow:{duration:0}},{glow:{enabled:'true'}}]){
 const bad=structuredClone(data);bad.landforms[id]=value;assert.throws(()=>WorldMapStore.validate(bad));
}
for(let i=0;i<ChinaMapAsset.regions.length;i++){
 const r=ChinaMapAsset.regions[i];assert.ok(r.path.startsWith('M'));assert.ok(r.geometry.coordinates[0].length>3);
 assert.ok(ChinaMapAsset.svg.includes('href="#shape-'+r.id+'"'));
 if(i)assert.ok(r.priority>=ChinaMapAsset.regions[i-1].priority);
}
console.log('PASS: appearance round trip; old v2 migration; invalid colors/glow rejected; unique paths and deterministic overlap priority');
