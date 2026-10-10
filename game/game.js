(() => {
  const C=CONFIG,canvas=document.querySelector('#game'),ctx=canvas.getContext('2d'),viewWidth=C.viewHeight*16/9;
  const keys=new Set(),images={};let state=ChapterController.createState(),previousTime=0,accumulator=0,ready=false,completionLogged=false;
  const sprite=new Image();
  const ui=new ExplorationUI({state:()=>state,canvas,clearInput:()=>clearInput(),navigate:id=>{if(!ready||ui.busy)return;clearInput();state.levelTransition.begin(state,id,false);}});
  const audioSystem=new GameAudio(ui);
  const world=new WorldMapSystem({ui,state:()=>state,clearInput,audio:audioSystem});
  function load(img,url){return new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('无法加载 '+url));img.src=url;});}
  function reportLoadError(e){document.querySelector('#error').textContent='关卡加载失败：'+e.message;}
  function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr);draw();}
  function restart(){ChapterController.enter(state,state.sceneId,false);accumulator=0;completionLogged=false;keys.clear();}
  addEventListener('keydown',e=>{if(world.blocked||ui.paused||ui.busy)return;if(['KeyA','KeyD','ArrowLeft','ArrowRight','Space','KeyR'].includes(e.code))e.preventDefault();if(e.code==='KeyR'&&!e.repeat)restart();keys.add(e.code);});
  addEventListener('keyup',e=>keys.delete(e.code));
  function clearInput(){keys.clear();accumulator=0;previousTime=0;state.player.vx=0;}
  addEventListener('blur',clearInput);document.addEventListener('visibilitychange',clearInput);
  function drawView(sceneId,cam,player,offset=0,playerOpacity=1,caveActive=false){
    ctx.save();ctx.translate(offset,0);ctx.beginPath();ctx.rect(0,0,viewWidth,C.viewHeight);ctx.clip();
    ctx.translate(-cam.x,-cam.y);
    const karst=sceneId==='surface'||sceneId==='cave';
    const ids=karst?['surface','cave']:[sceneId];
    for(const id of ids)state.sceneManager.drawMap(ctx,images[id],C.scenes[id]);
    if(caveActive)state.sceneManager.drawSeam(ctx,cam,images.cave,state.transition.progress);
    // 局部冷色环境随下降渐变，不额外添加太阳光或暖色光束。
    const cool=sceneId==='cave'?1:(caveActive?state.transition.progress:0);
    if(caveActive){ctx.fillStyle=`rgba(5,37,49,${Math.sin(cool*Math.PI)*0.12})`;ctx.fillRect(cam.x,cam.y,viewWidth,C.viewHeight);}
    ctx.save();ctx.globalAlpha=playerOpacity;state.animator.draw(ctx,sprite,player,cool);ctx.restore();
    if(!karst)ForegroundLayer.draw(ctx,images[sceneId],C.scenes[sceneId]);
    if(C.debug){
      ctx.lineWidth=2;ctx.strokeStyle='#ff507a';
      for(const id of ids){const path=state.sceneManager.paths[id],sc=C.scenes[id];ctx.beginPath();for(let x=path.start;x<=path.end;x+=2){const y=path.height(x);x===path.start?ctx.moveTo(x+sc.x,y+sc.y):ctx.lineTo(x+sc.x,y+sc.y);}ctx.stroke();}
      const b=player.collider;ctx.strokeStyle='#fff';ctx.strokeRect(b.x,b.y,b.width,b.height);ctx.fillStyle='#fff';ctx.fillRect(player.x-2,player.y-2,4,4);
    }
    ctx.restore();
  }
  function draw(){
    if(!ready||world.visible)return;
    const scale=canvas.width/viewWidth;ctx.setTransform(scale,0,0,scale,0,0);ctx.fillStyle='#051e26';ctx.fillRect(0,0,viewWidth,C.viewHeight);
    const t=state.levelTransition;
    drawView(state.sceneId,state.camera,state.player,0,1,state.transition.active);
    ui.draw(ctx,performance.now());t.draw(ctx,viewWidth,C.viewHeight);
  }
  function tick(time){
    if(previousTime)accumulator+=Math.min((time-previousTime)/1000,.1);previousTime=time;
    while(accumulator>=C.fixedStep){world.step(C.fixedStep);if(!world.blocked&&!ui.paused)ChapterController.step(state,{left:keys.has('KeyA')||keys.has('ArrowLeft'),right:keys.has('KeyD')||keys.has('ArrowRight')},C.fixedStep);accumulator-=C.fixedStep;}
    if(state.completed&&!completionLogged){completionLogged=true;console.log('journey complete');}
    if(!world.blocked)audioSystem.update(state);draw();world.draw();requestAnimationFrame(tick);
  }
  globalThis.surfaceDemo={worldMap:world,get ready(){return ready;},get state(){return {...state.player,scene:state.sceneId,animation:state.animator.state,frame:state.animator.frame,cameraX:state.camera.x,cameraY:state.camera.y,transition:state.transition.active,progress:state.transition.progress,levelTransition:state.levelTransition.active,levelProgress:state.levelTransition.progress,departing:state.departing,completed:state.completed};},restart,guide:{register:(id,data)=>ui.register(id,data)},points:DISCOVERY_POINTS,config:C};
  function loadGameAssets(){
    const tasks=Object.entries(C.scenes).map(([id,sc])=>{const img=images[id]=new Image();return load(img,sc.image).then(()=>{if(img.naturalWidth!==sc.width||img.naturalHeight!==sc.height)throw Error(id+' 地图尺寸不符');});});
    Promise.all([...tasks,load(sprite,'assets/player-atlas.png')]).then(()=>{ready=true;resize();world.refreshHome();if(!world.visible)ui.help.start();addEventListener('resize',resize);if(!world.visible)canvas.focus();requestAnimationFrame(tick);}).catch(reportLoadError);
  }
  // Give the homepage a paint before starting the large chapter image downloads.
  if(world.visible)requestAnimationFrame(()=>requestAnimationFrame(loadGameAssets));
  else loadGameAssets();
})();