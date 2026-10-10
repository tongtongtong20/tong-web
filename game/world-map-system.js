class WorldMapSystem {
  constructor({ui,state,clearInput,audio}){
    Object.assign(this,{ui,state,clearInput,audio});this.store=new WorldMapStore();this.cloud=new LevelTransition();
    this.visible=!['editor','play'].some(key=>new URLSearchParams(location.search).get(key)==='1');this.stage=document.querySelector('#stage');
    this.progress=this.read('landform-world-progress',{seen:[],checkpoints:{}});
    this.stage.insertAdjacentHTML('beforeend','<section id="world-map" class="wm-viewport" aria-label="中国地貌首页"></section><button id="world-map-button" title="返回首页" aria-label="返回首页"><span></span></button><canvas id="world-cloud" hidden></canvas>');
    this.root=document.querySelector('#world-map');this.card=this.root.querySelector('.wm-card');this.overlay=document.querySelector('#world-cloud');this.button=document.querySelector('#world-map-button');
    this.view=new WorldMapView(this.root,{view:{cx:.5,cy:.5,zoom:1},start:()=>this.resumeGame(),change:v=>this.write('landform-home-view-v2',v)});
    this.view.render(this.store.data);
    this.button.onclick=()=>this.returnToMap();this.refreshHome();this.setVisible(this.visible);
    this.store.ready.then(()=>{this.view.render(this.store.data);this.refreshHome();}).catch(e=>{this.refreshHome();document.querySelector('#error').textContent='首页存档读取失败，已显示默认首页：'+e.message;});
    this.store.subscribe(()=>{this.view.render(this.store.data);this.refreshHome();});
    addEventListener('pagehide',()=>this.checkpoint());
  }
  refreshHome(){
    this.homeEnter=this.root.querySelector('[data-type="start"]');this.homeEnter.id='home-enter';this.homeEnter.disabled=!globalThis.surfaceDemo?.ready;
  }
  resumeGame(){
    if(!this.visible||this.cloud.active||this.homeEnter.disabled)return;
    this.transition(()=>{this.setVisible(false);this.audio.scene=null;this.audio.page=null;});
  }
  read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
  write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{document.querySelector('#error').textContent='浏览器存储已满，进度无法保存。';}}
  get blocked(){return this.visible||this.cloud.active;}
  setVisible(value){this.visible=value;this.root.hidden=!value;this.stage.classList.toggle('world-active',value);document.querySelector('#game').inert=value;if(value)this.view?.apply();}
  checkpoint(){if(this.visible||this.ui.busy)return;const s=this.state();this.progress.checkpoints[s.sceneId]={x:s.player.x,y:s.player.y,facing:s.player.facing,cameraX:s.camera.x,cameraY:s.camera.y,look:s.camera.look,departing:s.departing,completed:s.completed};this.write('landform-world-progress',this.progress);}
  transition(action){if(this.cloud.active)return;this.clearInput();this.audio.stopAll();this.audio.effect('transition');this.cloud.begin(null,null,false);this.action=action;this.overlay.hidden=false;this.root.inert=true;this.stage.classList.add('world-switching');}
  returnToMap(){if(this.visible||this.cloud.active||this.ui.busy||this.ui.modal||this.ui.exited)return;this.checkpoint();this.ui.closeMenu();this.transition(()=>this.setVisible(true));}
  step(dt){
    const enterDisabled=this.cloud.active||!globalThis.surfaceDemo?.ready;
    if(this.homeEnter.disabled!==enterDisabled)this.homeEnter.disabled=enterDisabled;
    this.button.disabled=this.ui.busy||this.ui.modal||this.ui.exited||this.cloud.active;
    if(!this.visible&&this.ui.modal&&new URLSearchParams(location.search).get('editor')!=='1'){const id=this.ui.book.dataset.contentId;if(id&&!this.progress.seen.includes(id)){this.progress.seen.push(id);this.write('landform-world-progress',this.progress);}}
    if(!this.cloud.active)return;const done=this.cloud.update(dt);if(this.cloud.progress>=.5&&!this.cloud.switched){this.cloud.switched=true;this.action();}if(done){this.cloud.active=false;this.overlay.hidden=true;this.root.inert=false;this.stage.classList.remove('world-switching');if(!this.visible){this.ui.help.start();document.querySelector('#game').focus();}}
  }
  draw(){if(!this.cloud.active)return;const dpr=Math.min(devicePixelRatio||1,2),w=this.stage.clientWidth,h=this.stage.clientHeight;this.overlay.width=w*dpr;this.overlay.height=h*dpr;const ctx=this.overlay.getContext('2d');ctx.scale(dpr,dpr);this.cloud.draw(ctx,w,h);}
}
