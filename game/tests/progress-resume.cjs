const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const saved=new Map();global.localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
for(const n of ['config','chapter-config','annotation-updates','ground-path','player-controller','player-animator','camera-controller','scene-transition','cave-transition','physics','level-transition','danxia-gameplay','chapter-controller'])require('../'+n+'.js');
const node=()=>({focus(){},insertAdjacentHTML(){},classList:{toggle(){},add(){},remove(){}},hidden:false,dataset:{}});
const elements=Object.fromEntries(['#stage','#atlas-home','#world-cloud','#chapter-loading','#world-map-button','#game','#scene'].map(id=>[id,node()]));
elements['#atlas-home'].dataset.ready='true';
global.document={body:node(),querySelector:id=>elements[id]};
global.addEventListener=()=>{};
global.dispatchEvent=()=>{};
global.location={search:'?play=1'};
const World=vm.runInThisContext(fs.readFileSync(require.resolve('../world-map-system.js'),'utf8')+'\nWorldMapSystem;');
function boot(){
  const route=new URLSearchParams(location.search);
  elements['#atlas-home'].hidden=route.get('editor')==='1'||route.get('play')==='1'||route.has('chapter');
  const s=ChapterController.createState();
  const w=new World({ui:{busy:false,modal:false,closeMenu(){},help:{start(){}}},state:()=>s,clearInput(){},audio:{stopAll(){},effect(){}}});
  w.setReady();
  return {s,w};
}
let {s,w}=boot();ChapterController.enter(s,'loess',false);s.player.x=1020;s.camera.x=650;w.step(1.1);
let reload=boot();assert.equal(reload.s.sceneId,'loess');assert.equal(reload.s.player.x,1020);assert.equal(reload.s.camera.x,650);
reload.s.levelTransition.active=true;reload.s.sceneId='desert';reload.w.checkpoint();assert.equal(JSON.parse(saved.get('landform-world-progress')).lastSceneId,'loess');
global.location.search='?play=1';assert.equal(boot().s.sceneId,'loess');
// Chapter order calls the two actual karst scenes "karst"; both must restore.
for(const id of Object.keys(CONFIG.scenes)){
  global.location.search='?play=1';
  const current=boot();ChapterController.enter(current.s,id,false);
  current.w.checkpoint();
  for(const search of ['?play=1','?chapter='+id]){
    global.location.search=search;
    const restored=boot();assert.equal(restored.s.sceneId,id,'refresh restores '+id);
    assert.equal(restored.w.blocked,false,'the chapter opens ready to play');
  }
}
global.location.search='?editor=1';assert.equal(boot().s.sceneId,CHAPTER_CONFIG.startScene);
saved.clear();
global.location.search='?play=1';
const savedLoess=boot();
ChapterController.enter(savedLoess.s,'loess',false);
savedLoess.s.player.x=1020;
savedLoess.w.checkpoint();
for(const id of Object.keys(CONFIG.scenes)){
  global.location.search='?chapter='+id;
  const clicked=boot();
  assert.equal(clicked.s.sceneId,id,'explicit homepage selection takes priority over the last checkpoint');
  if(id==='loess')assert.equal(clicked.s.player.x,1020,'restore only the selected chapter checkpoint');
}
const returnTarget=boot();
returnTarget.w.returnToMap();
for(let i=0;i<16;i++)returnTarget.w.step(.1);
assert.equal(returnTarget.w.visible,true);
assert.equal(returnTarget.w.overlay.hidden,true);
returnTarget.w.ready=false;
returnTarget.w.enterChapter('glacier');
for(let i=0;i<16;i++)returnTarget.w.step(.1);
assert.equal(returnTarget.w.cloud.progress,.5);
assert.equal(returnTarget.w.visible,true);
assert.equal(returnTarget.w.loadingLabel.hidden,false);
returnTarget.w.setReady();
for(let i=0;i<9;i++)returnTarget.w.step(.1);
assert.equal(returnTarget.s.sceneId,'glacier');
assert.equal(returnTarget.w.visible,false);
assert.equal(returnTarget.w.overlay.hidden,true);
global.location.search='?chapter=invalid';
assert.equal(boot().s.sceneId,JSON.parse(saved.get('landform-world-progress')).lastSceneId,'an unknown chapter falls back to the saved chapter');
console.log('PASS: autosave, legacy resume, all nine explicit chapter routes, checkpoint position, transition guard, editor, in-document return, and cloud loading hold');


