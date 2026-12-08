(()=>{
'use strict';

const TAU = Math.PI * 2;
const TRAVELER_Z = 66;
const TERRAIN_RADIUS = 121;
const TERRAIN_MAGNIFICATION = 225;
// Each pose uses the front-facing station as its reference.
const TERRAIN_POSES = [
  {"scale":1.01, "side":1, "distance":0, "facing":87, "sink":-3, "tilt":8}, // 丹霞
  {"scale":1.29, "side":3.25, "distance":8, "facing":49, "sink":-0.7, "tilt":3.5}, // 冰川
  {"scale":1.04, "side":-2, "distance":0, "facing":208.5, "sink":2.8, "tilt":8}, // 黄土
  {"scale":1.13, "side":-4.25, "distance":3.5, "facing":108, "sink":-0.8, "tilt":7.7}, // 海峡
  {"scale":1, "side":0.75, "distance":4, "facing":82, "sink":-0.7, "tilt":8}, // 风蚀
  {"scale":1.02, "side":-0.75, "distance":5.25, "facing":187, "sink":-1.4, "tilt":8}, // 火山
  {"scale":1.14, "side":-1, "distance":5.75, "facing":192, "sink":-0.3, "tilt":5.2}, // 喀斯特上层
  {"scale":1.16, "side":0.25, "distance":0, "facing":224, "sink":0.4, "tilt":4.6}, // 喀斯特下层
  {"scale":1.09, "side":0, "distance":3.25, "facing":90, "sink":2.4, "tilt":8}, // 沙漠
];
const TERRAIN_COUNT = TERRAIN_POSES.length;
const DEGREE = Math.PI / 180;
const TERRAIN_STEP = TAU / TERRAIN_COUNT;
const SPIN_MS = 245;
const TERRAIN_NAMES=['丹霞','冰川','黄土','海峡','风蚀','火山','喀斯特上层','喀斯特下层','沙漠'];
const POSE_FIELDS=[
  {key:'scale',label:'等比缩放 ×',min:.65,max:1.35,step:.01,initial:1},
  {key:'side',label:'左右位置',min:-18,max:18,step:.25,initial:0},
  {key:'distance',label:'前后位置（远为正）',min:-14,max:24,step:.25,initial:0},
  {key:'facing',label:'朝向 °',min:0,max:359.5,step:.5,initial:0},
  {key:'sink',label:'下沉（下为正）',min:-3,max:8,step:.1,initial:0},
  {key:'tilt',label:'倾斜 °',min:-8,max:8,step:.1,initial:0}
];
const POSE_STORAGE='atlas-terrain-poses-v2';
const PREVIOUS_FACINGS={1:95,2:210,7:223,8:88};

function loadPoses(){
  let saved;
  try {
    saved=JSON.parse(localStorage.getItem(POSE_STORAGE));
    if(!saved){
      saved=JSON.parse(localStorage.getItem('atlas-terrain-poses-v1'));
      // Update previous defaults while preserving angles saved by the user.
      for(const [index,facing] of Object.entries(PREVIOUS_FACINGS)){
        if(saved?.[index]?.facing===facing) delete saved[index].facing;
      }
    }
  } catch {}
  return TERRAIN_POSES.map((defaults,i)=>{
    const pose={};
    for(const field of POSE_FIELDS){
      const value=saved?.[i]?.[field.key];
      pose[field.key]=Number.isFinite(value)?clamp(value,field.min,field.max):defaults[field.key]??field.initial;
    }
    return pose;
  });
}
const STARTING_TERRAIN = 6;
const CHAPTERS=['danxia','glacier','loess','coast','yardang','volcano','surface','cave','desert'];
const BACKGROUND_LIGHTS=[
  [.108,.044,.020], // 丹霞 · 赭红
  [.026,.065,.109], // 冰川 · 霜蓝
  [.089,.064,.034], // 黄土 · 土金
  [.018,.076,.091], // 海峡 · 海蓝
  [.089,.050,.023], // 风蚀 · 蜜棕
  [.123,.036,.021], // 火山 · 暗红
  [.037,.080,.048], // 喀斯特上层 · 苔绿
  [.049,.048,.087], // 喀斯特下层 · 灰紫
  [.095,.075,.035]  // 沙漠 · 琥珀
];
function terrainTransition(angle){
  const step=STARTING_TERRAIN-angle/TERRAIN_STEP;
  const wrapped=((step%TERRAIN_COUNT)+TERRAIN_COUNT)%TERRAIN_COUNT;
  const i=Math.floor(wrapped);
  return {first:i,next:(i+1)%TERRAIN_COUNT,blend:ease(wrapped-i)};
}

const home=document.getElementById('atlas-home');
const canvas=document.getElementById('scene');
let gl, started=false;

const clamp = (value,min=0,max=1) => Math.max(min,Math.min(max,value));
const lerp = (a,b,t) => a+(b-a)*t;
const ease = t => { t=clamp(t); return t*t*t*(10+t*(-15+6*t)); };
const mix = (a,b,t) => a.map((value,i)=>lerp(value,b[i],t));
const sub = (a,b) => a.map((value,i)=>value-b[i]);
const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => a.map(value=>value/(Math.hypot(...a)||1));
let anisotropy,anisotropyLevel;
const arrivals = new Map();
window.receiveAtlasAsset = (name,payload) => arrivals.get(name)?.(payload);
function showAtlas(chapter){
  if(started) return;
  started=true;
  gl=canvas.getContext('webgl',{antialias:true,alpha:false});
  if(!gl){
    // Preserve access to the 2D game on devices without WebGL.
    home.dataset.unavailable='true';
    return;
  }
  anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
  anisotropyLevel=anisotropy?Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
  start(chapter).catch(error=>{
    home.dataset.unavailable='true';
    dispatchEvent(new CustomEvent('atlas:failed',{detail:error.message}));
  });
}
addEventListener('atlas:prepare',event=>showAtlas(event.detail));
addEventListener('atlas:shown',event=>showAtlas(event.detail));
if(!home.hidden) showAtlas(new URLSearchParams(location.search).get('terrain'));

function cameraAt(progress,aspect) {
  const tall = aspect < .9;
  const topFov = 46;
  const topHeight = Math.max(415,177/(Math.tan(topFov*Math.PI/360)*aspect));
  const top = {eye:[0,topHeight,0],aim:[0,0,0],fov:topFov};
  const opening = {eye:[-.8,.89,TRAVELER_Z+2.35],aim:[0,.52,TRAVELER_Z],fov:37};
  const high = {eye:[16,89,TRAVELER_Z+12],aim:[0,0,36],fov:43};
  const approach = {eye:[0,44,TRAVELER_Z-18],aim:[0,6,113],fov:tall?70:60};
  const close = {eye:[2.8,2.6,TRAVELER_Z-11.4],aim:[0,9.5,TERRAIN_RADIUS],fov:tall?77:49};

  if (progress < .47) return interpolateView(opening,high,ease(progress/.47));
  if (progress < 1) return interpolateView(high,top,ease((progress-.47)/.53));
  if (progress < 1.63) return interpolateView(top,approach,ease((progress-1)/.63));
  return interpolateView(approach,close,ease((progress-1.63)/.37));
}
function interpolateView(a,b,t) {
  return {eye:mix(a.eye,b.eye,t),aim:mix(a.aim,b.aim,t),fov:lerp(a.fov,b.fov,t)};
}
function basisAt(view,progress) {
  const forward = unit(sub(view.aim,view.eye));
  // At the vertical shot the horizontal forward vector has no direction.
  // Roll to the outgoing heading while still looking down and hold it at 90 degrees.
  if (progress > .58 && progress < 1) {
    const yaw = Math.atan2(forward[0],forward[2]);
    const turn = lerp(yaw,0,ease((progress-.58)/.40));
    const right = unit(cross(forward,[Math.sin(turn),0,Math.cos(turn)]));
    const horizontal = [-Math.cos(turn),0,Math.sin(turn)];
    const stableRight = unit(cross(cross(forward,horizontal),forward));
    return {forward,right:stableRight,up:unit(cross(stableRight,forward))};
  }
  const horizontal = Math.hypot(forward[0],forward[2]);
  const right = horizontal<1e-7 ? [-1,0,0] : unit(cross(forward,[0,1,0]));
  return {forward,right,up:unit(cross(right,forward))};
}

async function start(chapter) {
  const models=globalThis.atlasGeometry;
  delete globalThis.atlasGeometry;
  const renderer = makeRenderer();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const portraits = {low: await readMesh(models[0]), high: null, texture: await readTexture(0)};
  const terrains = models.slice(1).map(() => ({low:null,texture:null}));
  const returnIndex=CHAPTERS.indexOf(chapter);
  let goalView=returnIndex<0?0:2, view=goalView;
  let position=returnIndex<0?0:returnIndex-STARTING_TERRAIN, angle=-position*TERRAIN_STEP;
  let turnFrom=0, turnTime=0, turning=false, lastArrow=-Infinity;
  let previous=0, redraw=true, detail=null, detailPending=false;
  let lastWheel=-Infinity, wheelDirection=0, wheelDistance=0, wheelUsed=false;
  let gesture=null;
  const poses=loadPoses();
  let editor=null;

  const selected=()=>((STARTING_TERRAIN+position)%TERRAIN_COUNT+TERRAIN_COUNT)%TERRAIN_COUNT;
  const angleGoal=()=>-position*TERRAIN_STEP;
  function turnTo(target){
    position=target;
    turnFrom=angle;
    turnTime=performance.now();
    turning=true;
    redraw=true;
    editor?.sync();
  }

  function turnBy(amount){
    if(amount) turnTo(position+amount);
  }
  function chooseTerrain(index){
    const delta=(index-selected()+TERRAIN_COUNT)%TERRAIN_COUNT;
    turnBy(delta>Math.floor(TERRAIN_COUNT/2)?delta-TERRAIN_COUNT:delta);
  }
  function layoutAt(index){
    const heading=(index-STARTING_TERRAIN)*TERRAIN_STEP+angle;
    const pose=poses[index], radius=TERRAIN_RADIUS+pose.distance;
    const sin=Math.sin(heading), cos=Math.cos(heading);
    return {heading,pose,x:sin*radius-cos*pose.side,z:cos*radius+sin*pose.side};
  }
  function pickTerrain(clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    const aspect=rect.width/rect.height;
    const shot=cameraAt(1,aspect);
    const planeFactor=Math.tan(shot.fov*DEGREE/2);
    const screenX=2*(clientX-rect.left)/rect.width-1;
    const screenY=1-2*(clientY-rect.top)/rect.height;
    let hit=-1, nearest=Infinity;
    terrains.forEach(({low,texture},i)=>{
      if(!low || !texture) return;
      const {heading,pose,x,z}=layoutAt(i);
      const width=low.size*TERRAIN_MAGNIFICATION*pose.scale;
      const distance=shot.eye[1]-low.height*width*.35;
      const dx=-screenX*planeFactor*aspect*distance-x;
      const dz=screenY*planeFactor*distance-z;
      const yaw=heading+pose.facing*DEGREE;
      const localX=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/width;
      const localZ=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/width;
      const score=localX**2+localZ**2;
      if(Math.abs(localX)<.54 && Math.abs(localZ)<.54 && score<nearest){
        hit=i;
        nearest=score;
      }
    });
    if(hit>=0) chooseTerrain(hit);
  }

  const preview=document.querySelector('#atlas-particle-preview');
  const hint=document.querySelector('#atlas-controls');
  let hintTimer;
  function showHint(){
    clearTimeout(hintTimer);
    hint.hidden=false;
    hintTimer=setTimeout(()=>{hint.hidden=true;},4200);
  }
  if(goalView===2) showHint();

  function openParticles(index){
    const transition=terrainTransition(angle);
    const light=mix(BACKGROUND_LIGHTS[transition.first],BACKGROUND_LIGHTS[transition.next],transition.blend);
    const center=[.90,.851,.774].map((value,i)=>Math.round(clamp(value+light[i]*.62,0,1)*255));
    const params=new URLSearchParams({terrain:CHAPTERS[index],glow:center.join(','),embedded:'1'});
    hint.hidden=true;
    preview.src='terrain-particles/index.html?'+params;
    preview.hidden=false;
    preview.focus();
  }

  addEventListener('message',event=>{
    if(preview.hidden || event.source!==preview.contentWindow) return;
    const {type,terrain}=event.data||{};
    if(type!=='particles:close' && !(type==='particles:play' && CHAPTERS.includes(terrain))) return;
    preview.hidden=true;
    preview.removeAttribute('src');
    canvas.focus({preventScroll:true});
    if(type==='particles:play') dispatchEvent(new CustomEvent('atlas:chapter',{detail:terrain}));
  });

  function openClickedModel(clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    const aspect=rect.width/rect.height;
    const shot=cameraAt(view,aspect);
    const basis=basisAt(shot,view);
    const size=Math.tan(shot.fov*DEGREE/2);
    const sx=(2*(clientX-rect.left)/rect.width-1)*aspect*size;
    const sy=(1-2*(clientY-rect.top)/rect.height)*size;
    const ray=unit(basis.forward.map((value,i)=>value+sx*basis.right[i]+sy*basis.up[i]));
    const placement=ease((view-1.30)/.70);
    let distance=ray[1]<0?(-.026-shot.eye[1])/ray[1]:Infinity;
    let selectedChapter=null;
    terrains.forEach(({low,texture},i)=>{
      if(!low?.pick || !texture) return;
      const {heading,pose,x,z}=layoutAt(i);
      const scale=low.size*TERRAIN_MAGNIFICATION*pose.scale;
      const offset=[x,-pose.sink*placement,z];
      const centerDelta=sub([x,offset[1]+low.height*scale*.5,z],shot.eye);
      const along=dot(centerDelta,ray);
      const radius=scale*.85;
      if(along+radius<0 || along-radius>distance || dot(centerDelta,centerDelta)-along*along>radius*radius) return;
      const tilt=pose.tilt*DEGREE*placement;
      const origin=terrainLocalRay(sub(shot.eye,offset),heading,tilt,pose.facing*DEGREE,scale);
      const direction=terrainLocalRay(ray,heading,tilt,pose.facing*DEGREE,scale);
      const hit=closestTerrainTriangle(low.pick,origin,direction,distance);
      if(hit<distance){distance=hit;selectedChapter=CHAPTERS[i];}
    });
    if(selectedChapter) openParticles(CHAPTERS.indexOf(selectedChapter));
  }

  function toggleEditor(){
    editor??=createPoseEditor(poses,selected,index=>{
      goalView=2;
      chooseTerrain(index);
    },()=>{redraw=true;},()=>canvas.focus({preventScroll:true}));
    if(editor.toggle()) goalView=2;
  }
  function stepView(direction) { if(editor?.isOpen()) return;
    const old=goalView;
    goalView=clamp(goalView+direction,0,2);
    if(old!==2 && goalView===2) showHint();
    if(goalView!==2) hint.hidden=true; }

  addEventListener('wheel', event => {
    if (home.hidden || home.inert || event.ctrlKey || !event.deltaY || event.target?.closest?.("#pose-editor")) return;
    event.preventDefault();
    const direction=Math.sign(event.deltaY);
    if (event.timeStamp-lastWheel>175 || direction!==wheelDirection) {
      wheelUsed=false;
      wheelDistance=0;
    }
    lastWheel=event.timeStamp;
    wheelDirection=direction;
    wheelDistance+=Math.abs(event.deltaY)*(event.deltaMode===0?1:event.deltaMode===1?16:innerHeight);
    if (!wheelUsed && wheelDistance>=22) {
      stepView(direction);
      wheelUsed=true;
    }
  },{passive:false});

  addEventListener('keydown', event => {
    if(home.hidden||home.inert||!preview.hidden) return;
    if (event.key.toLowerCase()==='e' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey){
      event.preventDefault();
      toggleEditor();
      return;
    }
    if (event.target?.closest?.('#pose-editor')) return;
    if (event.code==='Space' && !event.altKey && !event.ctrlKey && !event.metaKey){
      event.preventDefault();
      if(!event.repeat) dispatchEvent(new CustomEvent('atlas:chapter',{detail:CHAPTERS[selected()]}));
      return;
    }
    if (event.key!=='ArrowLeft' && event.key!=='ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (event.repeat && event.timeStamp-lastArrow<190) return;
    lastArrow=event.timeStamp;
    turnBy(event.key==='ArrowRight'?1:-1);
  },{capture:true});
  canvas.addEventListener('pointerdown',event=>{
    if(home.hidden || home.inert || event.button!==0 || gesture) return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(event.pointerId);
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,angle,axis:null};
  });
  canvas.addEventListener('pointermove',event=>{
    if(gesture?.id!==event.pointerId) return;
    const dx=event.clientX-gesture.x, dy=event.clientY-gesture.y;
    if(!gesture.axis && Math.max(Math.abs(dx),Math.abs(dy))>7){
      gesture.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
      if(gesture.axis==='x' && goalView>0){
        gesture.angle=angle;
        turning=false;
      }
    }
    if(gesture.axis==='x' && goalView>0){
      const dragDistance=clamp(canvas.getBoundingClientRect().width*.14,90,190);
      angle=gesture.angle-dx*TERRAIN_STEP/dragDistance;
      redraw=true;
    }
  });
  function finishGesture(event){
    if(gesture?.id!==event.pointerId) return;
    const start=gesture;
    gesture=null;
    if(canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if(start.axis==='x' && goalView>0){
      turnTo(Math.round(-angle/TERRAIN_STEP));
      return;
    }
    if(event.type!=='pointerup') return;
    const dy=start.y-event.clientY;
    if(event.pointerType==='touch' && start.axis==='y' && Math.abs(dy)>40){
      stepView(Math.sign(dy));
    }else if(!start.axis && goalView===1 && Math.abs(view-1)<.015){
      pickTerrain(event.clientX,event.clientY);
    }else if(!start.axis && !editor?.isOpen() && goalView===2 && Math.abs(view-2)<.015){
      openClickedModel(event.clientX,event.clientY);
    }
  }
  canvas.addEventListener('pointerup',finishGesture);
  canvas.addEventListener('pointercancel',finishGesture);
  canvas.addEventListener('lostpointercapture',finishGesture);

  function resize(){
    const density=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(innerWidth*density);
    canvas.height=Math.round(innerHeight*density);
    gl.viewport(0,0,canvas.width,canvas.height);
    redraw=true;
  }
  addEventListener('resize',resize);
  resize();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt=Math.min(.095,(now-(previous||now))/1000);
    previous=now;
    if(home.hidden) return;
    if (!redraw && view===goalView && !turning) return;
    view=motion.matches||Math.abs(goalView-view)<.001 ? goalView : lerp(view,goalView,1-Math.exp(-dt*7.2));
    if (turning) {
      const t=motion.matches?1:clamp((now-turnTime)/SPIN_MS);
      angle=lerp(turnFrom,angleGoal(),t*(2-t));
      turning=t<1;
    }
    redraw=false;
    const aspect=canvas.width/Math.max(1,canvas.height);
    const shot=cameraAt(view,aspect);
    const transition=terrainTransition(angle);
    const light=mix(BACKGROUND_LIGHTS[transition.first],BACKGROUND_LIGHTS[transition.next],transition.blend);
    const background=light.map(channel=>channel*ease((view-1.18)/.82));
    renderer.begin(shot,basisAt(shot,view),aspect,1-ease((view-.08)/.48),background,ease((view-1.65)/.35));
    const opacity=ease((view-.12)/.48);
    // Keep the top-down silhouettes intact. Ease the shallow ground placement
    // in only on the final approach to the traveler's viewpoint.
    const groundPlacement=ease((view-1.30)/.70);
    if (opacity>.002) {
      const alpha=opacity<.999;
      if (alpha) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      }
      terrains.forEach(({low,texture},i)=>{
        if (!low || !texture) return;
        const {heading,pose,x,z}=layoutAt(i);
        const mesh=view===2 && !turning && gesture?.axis!=='x' && detail?.index===i ? detail.mesh : low;
        const offset=[x,-pose.sink*groundPlacement,z];
        renderer.model(mesh,texture,offset,heading,mesh.size*TERRAIN_MAGNIFICATION*pose.scale,
          opacity,pose.facing*DEGREE,pose.tilt*DEGREE*groundPlacement);
      });
      if (alpha) gl.disable(gl.BLEND);
    }
    const portrait=view===0?portraits.high||portraits.low:portraits.low;
    renderer.model(portrait,portraits.texture,[0,0,TRAVELER_Z],-Math.PI/2,1/portrait.height,1);
    if (view===2 && !turning && gesture?.axis!=='x' && !detailPending && detail?.index!==selected()) loadDetail(selected());
  }

  async function loadDetail(index) {
    detailPending=true;
    try {
      if (detail) {
        gl.deleteBuffer(detail.mesh.vertices);
        gl.deleteBuffer(detail.mesh.indices);
        detail=null;
      }
      const mesh=await readMesh(await loadAsset('mesh',index+1));
      detail={index,mesh};
      redraw=true;
    } catch (error) {
      console.error(error);
    } finally {
      detailPending=false;
    }
  }

  addEventListener('atlas:shown',event=>{
    const index=CHAPTERS.indexOf(event.detail);
    if(index>=0){
      position=index-STARTING_TERRAIN;
      angle=angleGoal();
      turning=false;
      goalView=2;
      view=2;
      editor?.sync();
    }
    redraw=true;
  });
  requestAnimationFrame(frame);
  loadDetail(selected());
  loadAsset('mesh',0).then(readMesh).then(mesh=>{portraits.high=mesh;redraw=true;}).catch(console.error);

  // Decode original textures in pairs to avoid holding all uncompressed images in memory.
  const order=[STARTING_TERRAIN,...terrains.map((_,i)=>i).filter(i=>i!==STARTING_TERRAIN)];
  async function loadTerrain(i) {
    const [low,texture]=await Promise.all([readMesh(models[i+1]),readTexture(i+1)]);
    terrains[i]={low,texture};
    if(i===selected()) home.dataset.ready='true';
    redraw=true;
  }
  for (let i=0;i<order.length;i+=2) {
    await Promise.allSettled(order.slice(i,i+2).map(loadTerrain));
  }
}

function createPoseEditor(poses,selected,choose,onChange,onClose){
  const panel=document.getElementById('pose-editor');
  const menu=panel.querySelector('select');
  const fields=panel.querySelector('[data-fields]');
  const status=document.getElementById('pose-status');
  function save(){
    try {
      localStorage.setItem(POSE_STORAGE,JSON.stringify(poses));
      status.textContent='已保存';
    } catch {
      status.textContent='仅本次有效';
    }
    onChange();
  }
  TERRAIN_NAMES.forEach((name,index)=>menu.add(new Option(name,index)));
  menu.addEventListener('change',()=>choose(Number(menu.value)));
  for(const button of panel.querySelectorAll('[data-step]')){
    button.addEventListener('click',()=>choose((selected()+Number(button.dataset.step)+TERRAIN_COUNT)%TERRAIN_COUNT));
  }
  const controls=POSE_FIELDS.map(field=>{
    const label=document.createElement('label');
    const input=document.createElement('input');
    input.type='number';
    for(const key of ['min','max','step']) input[key]=field[key];
    label.append(field.label,input);
    fields.append(label);
    input.addEventListener('input',()=>{
      if(Number.isFinite(input.valueAsNumber)){
        poses[selected()][field.key]=clamp(input.valueAsNumber,field.min,field.max);
        save();
      }
    });
    input.addEventListener('change',()=>{input.value=poses[selected()][field.key];});
    return {input,key:field.key};
  });
  function sync(){
    const i=selected();
    menu.value=i;
    for(const {input,key} of controls) input.value=poses[i][key];
  }
  panel.querySelector('[data-reset]').addEventListener('click',()=>{
    const i=selected();
    for(const field of POSE_FIELDS) poses[i][field.key]=TERRAIN_POSES[i][field.key]??field.initial;
    sync();
    save();
  });
  function close(){panel.hidden=true;onClose();}
  const exportField=panel.querySelector('#pose-export');
  panel.querySelector('[data-export]').addEventListener('click',()=>{
    exportField.value=JSON.stringify(poses);
    exportField.hidden=false;
    exportField.focus();
    exportField.select();
  });
  panel.querySelector('[data-close]').addEventListener('click',close);
  panel.addEventListener('keydown',event=>{if(event.key==='Escape') close();});
  return {
    sync,
    isOpen:()=>!panel.hidden,
    toggle(){
      if(!panel.hidden){close();return false;}
      panel.hidden=false;
      sync();
      return true;
    }
  };
}

function terrainLocalRay(vector,orbit,tilt,facing,scale){
  const unyaw=([x,y,z],angle)=>[x*Math.cos(angle)-z*Math.sin(angle),y,x*Math.sin(angle)+z*Math.cos(angle)];
  const [x,y,z]=unyaw(vector,orbit);
  const untilted=[x,y*Math.cos(tilt)-z*Math.sin(tilt),y*Math.sin(tilt)+z*Math.cos(tilt)];
  return unyaw(untilted,facing).map(value=>value/scale);
}

function closestTerrainTriangle({points,elements},origin,direction,maxDistance){
  const vertex=index=>{
    const i=index*8;
    return [points[i]/32767,points[i+1]/32767,points[i+2]/32767];
  };
  let distance=maxDistance;
  for(let i=0;i<elements.length;i+=3){
    const a=vertex(elements[i]);
    const edge1=sub(vertex(elements[i+1]),a);
    const edge2=sub(vertex(elements[i+2]),a);
    const rayCross=cross(direction,edge2);
    const determinant=dot(edge1,rayCross);
    if(Math.abs(determinant)<1e-10) continue;
    const delta=sub(origin,a);
    const u=dot(delta,rayCross)/determinant;
    if(u<0||u>1) continue;
    const normal=cross(delta,edge1);
    const v=dot(direction,normal)/determinant;
    if(v<0||u+v>1) continue;
    const hit=dot(edge2,normal)/determinant;
    if(hit>0&&hit<distance) distance=hit;
  }
  return distance;
}

function loadAsset(kind,index) {
  const name=kind+'-'+String(index).padStart(2,'0');
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='models/'+name+'.js';
    const finish=()=>{
      arrivals.delete(name);
      script.remove();
    };
    arrivals.set(name,payload=>{finish();resolve(payload);});
    script.onerror=()=>{finish();reject(Error('Missing model asset '+name));};
    document.head.append(script);
  });
}
function decode(data) {
  return Uint8Array.fromBase64 ? Uint8Array.fromBase64(data) : Uint8Array.from(atob(data),c=>c.charCodeAt(0));
}
async function readMesh(model) {
  const raw=decode(model.data);
  const unpacked=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const vertexBytes=model.vertices*16;
  const elements=model.wide?new Uint32Array(unpacked,vertexBytes,model.indices):new Uint16Array(unpacked,vertexBytes,model.indices);
  if (model.delta) for (let i=1;i<elements.length;i++) elements[i]=(elements[i]+elements[i-1])>>>0;
  const vertices=gl.createBuffer(), indices=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(unpacked,0,vertexBytes),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,elements,gl.STATIC_DRAW);
  const pick=model.delta?null:{points:new Int16Array(unpacked,0,model.vertices*8),elements};
  return {vertices,indices,count:model.indices,size:model.size,height:model.height,type:model.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,pick};
}
async function readTexture(index) {
  const source=decode(await loadAsset('color',index));
  const image=await createImageBitmap(new Blob([source],{type:'image/jpeg'}),{colorSpaceConversion:'none'});
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  if (anisotropy) gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,anisotropyLevel);
  image.close();
  return texture;
}

function makeRenderer() {
  gl.getExtension('OES_element_index_uint');
  const vertexSource=`
    attribute vec3 position, normal;
    attribute vec2 uv;
    uniform highp vec3 camera;
    uniform vec3 right, up, forward, offset;
    uniform vec2 projection, turn, heading, pitch;
    uniform float scale;
    uniform highp float isGround;
    varying vec3 point, surfaceNormal;
    varying vec2 texcoord;
    vec3 yaw(vec3 p,vec2 r){return vec3(p.x*r.y+p.z*r.x,p.y,p.z*r.y-p.x*r.x);}
    vec3 rotate(vec3 p){
      p=yaw(p,heading);
      p=vec3(p.x,p.y*pitch.y+p.z*pitch.x,p.z*pitch.y-p.y*pitch.x);
      return yaw(p,turn);
    }
    void main(){
      if(isGround>1.5){
        gl_Position=vec4(position.xz/1300.,0.,1.);
        return;
      }
      point=rotate(position*scale)+offset;
      surfaceNormal=rotate(normal);
      texcoord=uv;
      vec3 relative=point-camera;
      float d=dot(relative,forward);
      gl_Position=vec4(dot(relative,right)*projection.x,dot(relative,up)*projection.y,1.00025*d-.40005,d);
    }`;
  const fragmentSource=`
    precision mediump float;
    uniform sampler2D albedo;
    uniform float floorProjection;
    uniform highp vec3 camera;
    uniform float opacity, portrait;
    uniform highp float isGround;
    uniform vec2 resolution;
    uniform vec3 backgroundLight;
    varying vec3 point, surfaceNormal;
    varying vec2 texcoord;
    vec3 background(){
      vec2 screen=gl_FragCoord.xy/resolution;
      vec2 center=(screen-vec2(.51,.58))*vec2(1.42,1.);
      float glow=exp(-dot(center,center)*5.8);
      vec3 base=mix(vec3(.73,.695,.638),vec3(.90,.851,.774),glow);
      return base+backgroundLight*glow*.62;
    }
    void main(){
      vec3 sky=background();
      if(isGround>1.5){
        gl_FragColor=vec4(sky,1.);
        return;
      }
      float distanceToEye=length(camera.xz-point.xz);
      float fog=smoothstep(108.,570.,distanceToEye);
      vec3 paint;
      if(isGround>.5){
        float floorLight=1.-smoothstep(6.,138.,length(point.xz-vec2(0.,79.)));
        float shadow=1.-smoothstep(.05,.66,length((point.xz-vec2(.09,66.04))*vec2(1.,1.26)));
        float terrainShadow=1.-smoothstep(8.,38.,length((point.xz-vec2(0.,121.))*vec2(1.,1.45)));
        vec3 floorColor=sky-floorLight*vec3(.085,.075,.063)-shadow*.10-terrainShadow*.055;
        vec3 studio=sky-vec3(.055,.050,.045)*(1.-smoothstep(.8,5.6,distanceToEye))-shadow*.095;
        vec2 beam=(point.xz-vec2(1.,79.))/vec2(18.,10.);
        float lightFalloff=1.-smoothstep(.06,1.,dot(beam,beam));
        vec3 projectedLight=vec3(.99,.965,.922)+backgroundLight*.12;
        paint=mix(mix(floorColor,studio,portrait),projectedLight,
          lightFalloff*floorProjection*.47);
      }else{
        vec3 n=normalize(surfaceNormal);
        float key=max(dot(n,normalize(vec3(-.43,.79,-.45))),0.);
        float rim=max(dot(n,normalize(vec3(.44,.46,.71))),0.);
        vec3 pigment=texture2D(albedo,texcoord).rgb;
        paint=pigment*(.79+.25*key+.11*rim)+vec3(.008,.011,.017)*(1.-key);
      }
      gl_FragColor=vec4(mix(paint,sky,fog),opacity);
    }`;
  const program=gl.createProgram();
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.clearColor(.064,.083,.11,1);
  gl.enable(gl.DEPTH_TEST);
  const attrs=['position','normal','uv'].map(name=>gl.getAttribLocation(program,name));
  attrs.forEach(attribute=>gl.enableVertexAttribArray(attribute));
  const uniforms=Object.fromEntries(['camera','right','up','forward','offset','projection','turn','heading','pitch','scale','opacity','isGround','albedo','portrait','resolution','backgroundLight','floorProjection'].map(name=>[name,gl.getUniformLocation(program,name)]));
  const floor=gl.createBuffer();
  const groundTexture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,groundTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.uniform1i(uniforms.albedo,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,floor);
  const corners=[[-1,-1],[-1,1],[1,-1],[-1,1],[1,1],[1,-1]];
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(corners.flatMap(([x,z])=>[x*1300,-.026,z*1300,0,1,0,0,0])),gl.STATIC_DRAW);
  function pose(offset,orbit,scale,opacity,isGround,facing=0,tilt=0) {
    gl.uniform3fv(uniforms.offset,offset);
    gl.uniform2f(uniforms.turn,Math.sin(orbit),Math.cos(orbit));
    gl.uniform2f(uniforms.heading,Math.sin(facing),Math.cos(facing));
    gl.uniform2f(uniforms.pitch,Math.sin(tilt),Math.cos(tilt));
    gl.uniform1f(uniforms.scale,scale);
    gl.uniform1f(uniforms.opacity,opacity);
    gl.uniform1f(uniforms.isGround,isGround);
  }
  function attributes(buffer,type,normalized,stride){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for (let i=0;i<attrs.length;i++){
      gl.vertexAttribPointer(attrs[i],i===2?2:3,type,normalized,stride,i*stride*3/8);
    }
  }
  return {
    begin(shot,basis,aspect,portrait,backgroundLight=[0,0,0],floorProjection=0){
      gl.uniform1f(uniforms.portrait,portrait);
      gl.uniform2f(uniforms.resolution,canvas.width,canvas.height);
      gl.uniform3fv(uniforms.backgroundLight,backgroundLight);
      gl.uniform1f(uniforms.floorProjection,floorProjection);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(uniforms.camera,shot.eye);
      gl.uniform3fv(uniforms.right,basis.right);
      gl.uniform3fv(uniforms.up,basis.up);
      gl.uniform3fv(uniforms.forward,basis.forward);
      const f=1/Math.tan(shot.fov*Math.PI/360);
      gl.uniform2f(uniforms.projection,f/aspect,f);
      gl.bindTexture(gl.TEXTURE_2D,groundTexture);
      attributes(floor,gl.FLOAT,false,32);
      gl.depthMask(false);
      pose([0,0,0],0,1,1,2);
      gl.drawArrays(gl.TRIANGLES,0,6);
      gl.depthMask(true);
      pose([0,0,0],0,1,1,1);
      gl.drawArrays(gl.TRIANGLES,0,6);
    },
    model(asset,texture,offset,orbit,scale,opacity,facing=0,tilt=0){
      pose(offset,orbit,scale,opacity,0,facing,tilt);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      attributes(asset.vertices,gl.SHORT,true,16);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,asset.indices);
      gl.drawElements(gl.TRIANGLES,asset.count,asset.type,0);
    }
  };
}

})();
