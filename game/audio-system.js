class AudioLibrary {
static bundled={'map:danxia':'音效/丹霞.mp3','map:glacier':'音效/冰川.mp3','map:surface':'音效/喀斯特.mp3','map:cave':'音效/喀斯特.mp3','map:desert':'音效/沙漠.mp3','map:coast':'音效/海峡.mp3','map:volcano':'音效/火山.mp3','map:yardang':'音效/雅丹.mp3','map:loess':'音效/黄土.mp3','fx:click':'音效/用鼠标点击(Clicking with mouse)_爱给网_aigei_com.mp3','fx:discover':'音效/鼠标点击-游戏提示_系统提示_爱给网_aigei_com.mp3'};
static effects={click:'按钮点击',open:'图鉴打开',close:'图鉴关闭',page:'图鉴翻页',discover:'探索点触发',transition:'地图切换'};
static slots(){return [...Object.entries(this.effects).map(([id,name])=>({id:'fx:'+id,name,group:'交互音效'})),...Object.entries(CONFIG.scenes).map(([id,s])=>({id:'map:'+id,name:id==='surface'?'喀斯特表层':id==='cave'?'喀斯特溶洞':s.name,group:'地图环境音'})),...GuidePages.ids.map(id=>({id:'page:'+id,name:(id.startsWith('surface.')?'喀斯特表层':id.startsWith('cave.')?'喀斯特溶洞':CONFIG.scenes[id.split('.')[0]].name)+' · 探索点 '+id.split('.')[1],group:'图鉴页面音频'}))];}
constructor(){this.data={};this.ready=this.load();}
async load(){this.db=await new Promise((resolve,reject)=>{const r=indexedDB.open('landform-audio-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('slots');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});this.data=await new Promise((resolve,reject)=>{const r=this.db.transaction('slots').objectStore('slots').get('all');r.onsuccess=()=>resolve(r.result||{});r.onerror=()=>reject(r.error);});for(const [id,src] of Object.entries(AudioLibrary.bundled))if(!this.data[id]?.src)this.data[id]={src,volume:id.startsWith('map:')?.16:.3,loop:id.startsWith('map:'),autoplay:true,fadeIn:.5,fadeOut:.5};}
async save(){await this.ready;const copy=structuredClone(this.data);await new Promise((resolve,reject)=>{const t=this.db.transaction('slots','readwrite');t.objectStore('slots').put(copy,'all');t.oncomplete=resolve;t.onerror=()=>reject(t.error);});}
}
class GameAudio {
constructor(ui){this.ui=ui;this.library=new AudioLibrary();this.unlocked=false;this.channels=new Map();this.tokens=new Map();this.retiring=new Set();this.scene=null;this.page=null;this.transitioning=false;this.suspended=false;
this.library.ready.then(()=>this.loaded=true).catch(()=>{});
const unlock=e=>{if(!e.isTrusted)return;this.unlocked=true;};addEventListener('pointerdown',unlock,true);addEventListener('keydown',unlock,true);
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#guide-editor-tools'))this.effect('click');},true);
document.addEventListener('visibilitychange',()=>{this.suspended=document.hidden;if(this.suspended)this.stopAll();else{this.scene=null;this.page=null;}});
addEventListener('pagehide',()=>this.stopAll());
}
fade(record,target,seconds,dispose=false){if(!record)return;cancelAnimationFrame(record.fade);const start=performance.now(),from=record.audio.volume;
const step=now=>{const t=seconds?Math.max(0,Math.min(1,(now-start)/(seconds*1000))):1;record.audio.volume=Math.max(0,Math.min(1,from+(target-from)*t));if(t<1)record.fade=requestAnimationFrame(step);else if(dispose){record.audio.pause();record.audio.removeAttribute('src');record.audio.load();this.retiring.delete(record);}};step(start);}
stop(channel,seconds=0){this.tokens.set(channel,(this.tokens.get(channel)||0)+1);const record=this.channels.get(channel);this.channels.delete(channel);if(record){this.retiring.add(record);this.fade(record,0,seconds,true);}}
stopAll(){for(const channel of new Set([...this.channels.keys(),...this.tokens.keys()]))this.stop(channel);for(const record of [...this.retiring])this.fade(record,0,0,true);}
async play(channel,id,fade=0){this.stop(channel);const token=this.tokens.get(channel);await this.library.ready.then(()=>this.loaded=true).catch(()=>{});const slot=this.library.data[id];if(!this.unlocked||this.suspended||this.ui.exited||!slot?.src||slot.autoplay===false||this.tokens.get(channel)!==token)return;
const audio=new Audio(slot.src),record={audio,slot,id};audio.loop=channel.startsWith('fx:')?false:!!slot.loop;audio.volume=fade?0:slot.volume;this.channels.set(channel,record);audio.onended=()=>{if(this.channels.get(channel)===record)this.stop(channel);};
try{await audio.play();if(this.channels.get(channel)!==record){audio.pause();return;}this.fade(record,slot.volume*(channel==='map'&&this.page ? .3 : 1),fade);}catch(error){if(this.channels.get(channel)===record)this.channels.delete(channel);audio.pause();if(error.name==='NotAllowedError'){this.unlocked=false;this.scene=null;this.page=null;}}
}
effect(name){if(['open','close','page','transition'].includes(name))return;const now=performance.now();if(now-(this.lastEffectAt||0)<120)return;this.lastEffectAt=now;const slot=this.library.data['fx:'+name];if(slot?.autoplay===false)return;this.play('fx:'+name,'fx:'+name);}
update(state){if(!this.unlocked||this.suspended||!this.loaded)return;if(this.ui.exited){this.stopAll();this.scene=null;this.page=null;return;}
const transitioning=state.levelTransition.active||state.transition.active;if(transitioning&&!this.transitioning)this.effect('transition');this.transitioning=transitioning;
if(this.scene!==state.sceneId){for(const old of [...this.retiring])this.fade(old,0,0,true);const old=this.channels.get('map');this.stop('map',old?.slot.fadeOut??.5);this.scene=state.sceneId;const slot=this.library.data['map:'+this.scene];if(slot?.autoplay!==false)this.play('map','map:'+this.scene,slot?.fadeIn??.5);}
const page=this.ui.modal&&!this.ui.closing?this.ui.book.dataset.contentId:null;
if(page!==this.page){const previous=this.page;this.stop('page');this.page=page;if(page){this.effect(previous?'page':'open');if(!previous)this.effect('discover');const slot=this.library.data['page:'+page];if(slot?.autoplay!==false)this.play('page','page:'+page);}else if(previous)this.effect('close');const map=this.channels.get('map');if(map)this.fade(map,map.slot.volume*(page?.3:1),.3);}
}
}
globalThis.AudioLibrary=AudioLibrary;globalThis.GameAudio=GameAudio;
