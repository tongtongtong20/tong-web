class WorldMapSystem {
  constructor({ui,state,clearInput,audio}){
    Object.assign(this,{ui,state,clearInput,audio});
    this.cloud=new LevelTransition();
    this.stage=document.querySelector('#stage');
    this.home=document.querySelector('#atlas-home');
    this.overlay=document.querySelector('#world-cloud');
    this.loadingLabel=document.querySelector('#chapter-loading');
    const route=new URLSearchParams(location.search);
    this.editor=route.get('editor')==='1';
    this.ready=false;
    this.progress=this.read('landform-world-progress',{seen:[],checkpoints:{}});
    this.progress.checkpoints ||= {};
    this.progress.seen ||= [];
    this.setHomeVisible(!this.home.hidden && this.home.dataset.unavailable!=='true');
    if(!this.editor&&!this.visible) this.restoreCheckpoint(route.get('chapter'));
    this.stage.insertAdjacentHTML('beforeend','<button id="world-map-button" title="返回首页" aria-label="返回首页"><span></span></button>');
    this.button=document.querySelector('#world-map-button');
    this.button.onclick=()=>this.returnToMap();
    addEventListener('atlas:chapter',event=>this.enterChapter(event.detail));
    addEventListener('atlas:failed',event=>{
      document.querySelector('#error').textContent=event.detail;
      if(this.cloud.active) this.finishTransition();
      if(this.visible&&this.ready){this.setHomeVisible(false);this.focusGame();}
    });
    addEventListener('pagehide',()=>this.checkpoint());
  }
  setHomeVisible(visible){
    this.visible=visible;
    this.home.hidden=!visible;
    this.home.inert=!visible||this.cloud.active;
    this.stage.inert=visible||this.cloud.active;
    document.body.classList.toggle('atlas-visible',visible);
  }
  setReady(){
    this.ready=true;
    if(this.visible&&this.home.dataset.unavailable==='true') this.setHomeVisible(false);
    if(!this.visible&&!this.cloud.active) this.focusGame();
  }
  focusGame(){
    this.ui.help.start();
    document.querySelector('#game').focus();
  }
  restoreCheckpoint(chapter){
    const s=this.state(),restoreScene=Object.hasOwn(CONFIG.scenes,chapter)?chapter:Object.hasOwn(CONFIG.scenes,this.progress.lastSceneId)?this.progress.lastSceneId:s.sceneId,saved=this.progress.checkpoints?.[restoreScene];
    ChapterController.enter(s,restoreScene,false);
    if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){
      s.player.x=Math.max(CONFIG.scenes[restoreScene].x,saved.x);s.player.y=saved.y;s.player.facing=saved.facing===-1?-1:1;s.player.grounded=true;s.player.vy=0;s.player.vx=0;s.player.moving=false;
      s.camera.x=Number.isFinite(saved.cameraX)?saved.cameraX:CONFIG.scenes[restoreScene].x;s.camera.y=Number.isFinite(saved.cameraY)?saved.cameraY:CONFIG.scenes[restoreScene].y;
      if(Number.isFinite(saved.look))s.camera.look=saved.look;s.departing=!!saved.departing;s.completed=!!saved.completed;
    }
  }
  read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
  write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{document.querySelector('#error').textContent='浏览器存储已满，进度无法保存。';}}
  get blocked(){return this.visible||!this.ready||this.cloud.active;}
  checkpoint(){if(this.visible||!this.ready||this.editor||this.ui.busy||this.cloud.active||this.state().levelTransition.active)return;const s=this.state();this.progress.lastSceneId=s.sceneId;this.progress.checkpoints[s.sceneId]={x:s.player.x,y:s.player.y,facing:s.player.facing,cameraX:s.camera.x,cameraY:s.camera.y,look:s.camera.look,departing:s.departing,completed:s.completed};this.write('landform-world-progress',this.progress);}
  enterChapter(chapter){
    if(!this.visible||this.cloud.active||this.failed||!Object.hasOwn(CONFIG.scenes,chapter)) return;
    this.startTransition(()=>this.ready,()=>{
      this.restoreCheckpoint(chapter);
      this.setHomeVisible(false);
    });
  }
  returnToMap(){
    if(this.visible||this.home.dataset.unavailable==='true'||this.cloud.active||this.ui.busy||this.ui.modal||this.ui.exited) return;
    const chapter=this.state().sceneId;
    this.checkpoint();
    this.ui.closeMenu();
    this.startTransition(()=>this.home.dataset.ready==='true',()=>{
      this.setHomeVisible(true);
      dispatchEvent(new CustomEvent('atlas:shown',{detail:chapter}));
    });
    dispatchEvent(new CustomEvent('atlas:prepare',{detail:chapter}));
  }
  startTransition(canReveal,reveal){
    this.clearInput();
    this.audio.stopAll();
    this.audio.effect('transition');
    this.cloud.begin(null,null,false);
    this.canReveal=canReveal;
    this.reveal=reveal;
    this.overlay.hidden=false;
    this.stage.classList.add('world-switching');
    this.setHomeVisible(this.visible);
  }
  finishTransition(){
    this.cloud.active=false;
    this.overlay.hidden=true;
    this.loadingLabel.hidden=true;
    this.stage.classList.remove('world-switching');
    this.setHomeVisible(this.visible);
    if(this.visible) document.querySelector('#scene').focus();
    else if(this.ready) this.focusGame();
  }
  failLoading(){
    this.failed=true;
    if(this.cloud.active&&this.visible) this.finishTransition();
  }
  step(dt){
    this.saveElapsed=(this.saveElapsed||0)+dt;
    if(this.saveElapsed>=1){this.saveElapsed=0;this.checkpoint();}
    this.button.disabled=this.visible||this.ui.busy||this.ui.modal||this.ui.exited||this.cloud.active;
    if(!this.visible&&this.ui.modal&&!this.editor){
      const id=this.ui.book.dataset.contentId;
      if(id&&!this.progress.seen.includes(id)){
        this.progress.seen.push(id);
        this.write('landform-world-progress',this.progress);
      }
    }
    if(!this.cloud.active)return;
    if(!this.visible&&this.home.dataset.unavailable==='true'){this.finishTransition();return;}
    const done=this.cloud.update(dt);
    if(this.cloud.progress>=.5&&!this.cloud.switched){
      if(!this.canReveal()){
        this.cloud.progress=.5;
        this.loadingLabel.hidden=false;
        return;
      }
      this.cloud.switched=true;
      this.loadingLabel.hidden=true;
      this.reveal();
    }
    if(done) this.finishTransition();
  }
  draw(){
    if(!this.cloud.active)return;
    const dpr=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight;
    this.overlay.width=w*dpr;
    this.overlay.height=h*dpr;
    const ctx=this.overlay.getContext('2d');
    ctx.scale(dpr,dpr);
    this.cloud.draw(ctx,w,h);
  }
}
