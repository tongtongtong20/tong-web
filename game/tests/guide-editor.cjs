const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
for(const n of ['config','chapter-config','annotation-updates','guide-pages'])require('../'+n+'.js');
assert.equal(GuidePages.ids.length,27);assert.equal(new Set(GuidePages.ids).size,27);
assert.deepEqual(GuidePages.validate({version:1,pages:{}}),{version:2,pages:{}});
const text={id:'test-text',type:'text',x:.1,y:.1,w:.4,h:.2,text:'<script>plain text</script>',fontSize:24,color:'#123456'};
const doc={version:1,pages:{'danxia.1':{left:[text],right:[]}}};
assert.equal(GuidePages.validate(doc).pages['danxia.1'].items[0].text,text.text);
for(const mutation of [d=>d.version=99,d=>d.pages['unknown']={left:[],right:[]},d=>d.pages['danxia.1'].left[0].x=2,d=>d.pages['danxia.1'].right.push({...text}),d=>d.pages['danxia.1'].left[0]={...text,type:'image',src:'javascript:alert(1)'}]){
 const copy=structuredClone(doc);mutation(copy);assert.throws(()=>GuidePages.validate(copy));
}
const root=path.join(__dirname,'..'),manifest=require('../references/editor-protected-baseline.json');
for(const [name,hash]of Object.entries(manifest))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex'),hash,name+' must stay unchanged');
console.log('PASS: 27 stable bindings, blank initial document, validated bounds/IDs/media, rejected invalid imports, preserved '+Object.keys(manifest).length+' map/player/camera/transition/style files');

const spread={version:2,pages:{'danxia.1':{items:[{...text,x:.4,w:.3,rotation:45}]}}};
assert.equal(GuidePages.validate(spread).pages['danxia.1'].items[0].rotation,45);
const migrated=GuidePages.validate(doc).pages['danxia.1'].items[0];assert.equal(migrated.x,.045+text.x*.41);
require('../audio-system.js');assert.equal(AudioLibrary.slots().length,42);assert.equal(AudioLibrary.slots().filter(s=>s.id.startsWith('map:')).length,9);
console.log('PASS: legacy layout migration, cross-spread coordinates and rotation, 42 audio slots / 9 independent map environments');
