// Loess effect dimensions are in map pixels.
CONFIG.loessWeather = {
  tornadoWidth:304, tornadoHeight:442, tornadoOpacity:.95,
  tornadoGroundAnchor:.89, sandOpacity:.55, sandFps:10, tornadoFps:30,
  travelSpeed:180, repeatDelay:3000,
  liftHeight:400, liftDistance:150, liftDuration:1.35
};
const OBSTACLE_MEMORY_KEY='surface-demo.destroyed-obstacles.v1';
const OBSTACLE_MEMORY_RESET_KEY='surface-demo.destroyed-obstacles.reset.v1';
globalThis.ObstacleMemory={
  has(id){try{return JSON.parse(localStorage.getItem(OBSTACLE_MEMORY_KEY)||'[]').includes(id);}catch{return false;}},
  mark(id){try{const saved=new Set(JSON.parse(localStorage.getItem(OBSTACLE_MEMORY_KEY)||'[]'));saved.add(id);localStorage.setItem(OBSTACLE_MEMORY_KEY,JSON.stringify([...saved]));}catch(error){console.warn('障碍记录保存失败',error);}},
  clear(){try{localStorage.removeItem(OBSTACLE_MEMORY_KEY);localStorage.setItem(OBSTACLE_MEMORY_RESET_KEY,'1');}catch(error){console.warn('障碍记录清除失败',error);}}
};

// Vine coordinates are shared by rendering and monkey attachment points.
globalThis.KarstMonkey=(()=>{
  const vines=[
    {x:170,length:270,kind:3,width:58,cap:1,capWidth:205,capY:-48},
    {x:325,length:445,kind:0,width:54,cap:0,capWidth:230,capY:-32},
    {x:510,length:320,kind:4,width:50,cap:3,capWidth:190,capY:-65},
    {x:675,length:495,kind:2,width:55,cap:2,capWidth:168,capY:-28},
    {x:845,length:575,kind:0,width:57,cap:0,capWidth:210,capY:-56},
    {x:1005,length:410,kind:3,width:66,cap:4,capWidth:154,capY:-20},
    {x:1160,length:485,kind:4,width:52,cap:1,capWidth:235,capY:-74},
    {x:1309,length:300,kind:1,width:65,cap:3,capWidth:185,capY:-36},
    {x:1403,length:605,kind:2,width:55,cap:4,capWidth:140,capY:-60},
    {x:1575,length:430,kind:3,width:62,cap:2,capWidth:200,capY:-22},
    {x:1760,length:555,kind:0,width:56,cap:0,capWidth:245,capY:-62},
    {x:1925,length:330,kind:4,width:52,cap:1,capWidth:170,capY:-31}
  ];

  const grips=[190,310,210,350,190,300,320,170,530,310,350,220];
  function anchor(index){const v=vines[index],sc=CONFIG.scenes.surface;return {x:sc.x+v.x,y:sc.y+grips[index]};}
  function activate(s){
    if(s.karstMonkey)return;
    const index=vines.reduce((best,v,i)=>Math.abs(v.x+CONFIG.scenes.surface.x-s.player.x)<Math.abs(vines[best].x+CONFIG.scenes.surface.x-s.player.x)?i:best,0);
    s.karstMonkey={index,frame:0,facing:s.player.facing||1,hop:null};
    Object.assign(s.player,anchor(index),{vx:0,vy:0,moving:false,jumpOffset:0,grounded:false});
  }
  function toggle(s){
    s.surfaceEffectEnabled=!s.surfaceEffectEnabled;
    if(s.surfaceEffectEnabled){activate(s);return;}
    const sc=CONFIG.scenes.surface,path=s.sceneManager.paths.surface,p=s.player;
    p.x=sc.x+Math.max(path.start,Math.min(path.end,p.x-sc.x));p.y=sc.y+path.height(p.x-sc.x);
    Object.assign(p,{vx:0,vy:0,moving:false,jumpOffset:0,grounded:true,jumpCount:0,onObject:null});s.karstMonkey=null;
  }
  function step(s,input,dt){
    activate(s);const m=s.karstMonkey,p=s.player,dir=(input.right?1:0)-(input.left?1:0);
    if(!m.hop&&dir){
      const target=m.index+dir;
      if(target>=0&&target<vines.length){m.hop={from:{x:p.x,y:p.y},to:anchor(target),target,elapsed:0};m.facing=dir;}
    }
    if(m.hop){
      const h=m.hop;h.elapsed+=dt;const t=Math.min(1,h.elapsed/.72),ease=t*t*(3-2*t);
      p.x=h.from.x+(h.to.x-h.from.x)*ease;p.y=h.from.y+(h.to.y-h.from.y)*ease-Math.sin(Math.PI*t)*65;
      m.frame=Math.min(7,Math.floor(t*8));p.moving=true;
      if(t===1){m.index=h.target;m.hop=null;m.frame=0;p.moving=false;}
    }else{m.frame=0;p.moving=false;}
    p.facing=m.facing;p.vx=0;p.vy=0;s.camera.update(p,CONFIG.scenes.surface,dt);
  }
  return {vines,anchor,activate,toggle,step};
})();

// 只增加章节入口、出场和交接；关卡内部仍调用已验证的 SurfacePhysics。
class ChapterController {
  static createState(){
    const s=SurfacePhysics.createState();s.levelTransition=new LevelTransition();s.departing=false;s.completed=false;
    s.interactiveObjects = [];s.yardangLizard=false; // 蜥蜴形态仅在雅丹关卡有效
    for(const [id,scene] of Object.entries(CONFIG.scenes)){
      if(!scene.pathPatches)continue;
      const base=s.sceneManager.paths[id],patches=scene.pathPatches.map(p=>({...p,path:new GroundPath(p.points)}));
      s.sceneManager.paths[id]={start:base.start,end:base.end,height:x=>{const p=patches.find(p=>x>=p.start&&x<=p.end);return p?p.path.height(x):base.height(x);}};
    }
    this.enter(s,CHAPTER_CONFIG.startScene,false);return s;
  }
  static enter(s,id,keepRunning=true){
    const sc=CONFIG.scenes[id],path=s.sceneManager.paths[id];s.sceneId=id;
    s.player=new PlayerController(sc.x+sc.spawn,sc.y+path.height(sc.spawn));
    s.player.vx=keepRunning?CONFIG.player.moveSpeed:0;s.player.moving=keepRunning;s.player.intent=keepRunning?1:0;
    s.camera=new CameraController();s.camera.x=sc.x;s.camera.y=sc.y;
    s.transition=new CaveTransition();s.departing=false;s.completed=false;
    s.yardangLizard=false;s.karstMonkey=null;
    s.volcanoBackgroundMode=0;
    s.volcanoFlowerActive=false;s.volcanoFlowerPosition=null;
    s.volcanoGlowTrail=[];s.volcanoPetalWake=[];s.volcanoFallingPetals=[];s.volcanoMotion=null;
    
    // 初始化关卡交互对象
    s.interactiveObjects = [];
    s.coastTide=null;
    if(id === 'coast') {
      const destroyed=ObstacleMemory.has('coast:coast_water_block');
      s.coastTide=null; // Only breaking the obstacle or pressing E starts a tide.
      s.coastWaterSplash=null;s.coastPlayerHiddenUntil=0;s.coastFall=null;s.coastDemoShown=destroyed;s.coastHintUntil=0;s.coastSplashPlayed=false;
      s.interactiveObjects.push({id:'coast_water_block',x:970,y:538,width:40,height:38,visible:!destroyed,smokeTriggered:destroyed,type:'block'});
    }
    if(id === 'yardang') {
      const destroyed=ObstacleMemory.has('yardang:yardang_lizard_block');
      s.yardangLizardUnlocked=destroyed;s.yardangLizard=destroyed;s.yardangHintRemaining=0;s.yardangLizardFrame=0;s.yardangLizardAngle=0;s.yardangLizardTime=0;s.yardangHintShown=destroyed;s.yardangHintUntil=0;
      s.interactiveObjects.push({id:'yardang_lizard_block',x:974,y:533,width:44,height:44,visible:!destroyed,smokeTriggered:destroyed,type:'block'});
    }
    if(id === 'glacier') {
      const destroyed=ObstacleMemory.has('glacier:glacier_ice_block');
      s.glacierWeatherActive=destroyed;s.glacierWeatherStartedAt=destroyed?performance.now():0;s.glacierWeatherEnabled=destroyed;s.glacierJumpReady=true;s.glacierBrickIndex=0;s.glacierBricksActive=[];s.glacierLastAirborne=false;s.glacierPreviousVy=0;s.glacierIceBlast=null;
      s.interactiveObjects.push({id:'glacier_ice_block',x:868,y:571,width:40,height:40,visible:!destroyed,smokeTriggered:destroyed,type:'block'});
    }
    const extraObstaclePositions={surface:[1070,539],cave:[1140,path.height(1140)-20],desert:[1080,606],volcano:[1040,path.height(1040)-20]};
    if(extraObstaclePositions[id]){
      const [x,y]=extraObstaclePositions[id],obstacleId=`${id}_breakable_block`,destroyed=ObstacleMemory.has(`${id}:${obstacleId}`);
      s[`${id}EffectUnlocked`]=destroyed;s[`${id}EffectEnabled`]=destroyed;
      if(id==='cave'){s.caveSelectionIndex=3;s.caveSelectionPrev=0;}
      if(id==='desert'){s.desertJerboaUnlocked=destroyed;s.desertJerboaActive=destroyed;s.desertJerboaHintUntil=0;s.desertJerboaHintShown=destroyed;s.desertBurrow=null;s.desertBurrowPrevDown=false;s.desertBurrowPrevUp=false;}
      s.interactiveObjects.push({id:obstacleId,x,y,width:40,height:40,visible:!destroyed,smokeTriggered:destroyed,type:'block'});
    }
    if(id === 'loess') {
      const destroyed=ObstacleMemory.has('loess:loess_tornado_block');
      s.loessStormActive=destroyed;s.loessStormEnabled=false;s.loessStormStartedAt=0;s.loessClock=0;s.loessNextTornadoAt=0;s.loessTornado=null;s.loessLift=null;
      s.interactiveObjects.push({id:'loess_tornado_block',x:1010,y:path.height(1010)-19,width:38,height:38,visible:!destroyed,smokeTriggered:destroyed,type:'block'});
    }
    if(id === 'danxia') {
      const destroyed=ObstacleMemory.has('danxia:magic_block');
      s.danxiaTransformed=false;s.danxiaGoatUnlocked=destroyed;s.danxiaHintUntil=0;s.danxiaTransformStartedAt=0;s.danxiaGoatRouteStage='inactive';s.danxiaRoutePoints=null;s.danxiaRouteIndex=0;s.danxiaRoutePrevDown=false;s.danxiaRoutePrevUp=false;
      s.interactiveObjects.push({
        id: 'magic_block',
        x: 1210, // 用户重新提供的地图块标注中的黑框中心。
        y: 542, // 贴合地面高度 566px (566 - 24)
        width: 48,
        height: 48,
        visible: !destroyed,
        smokeTriggered: destroyed,
        type: 'block'
      });
      DanxiaGameplay.init(s,destroyed);
    }
  }
  static cycleVolcanoBackground(s){
    if(s.sceneId!=='volcano'||!s.volcanoEffectUnlocked)return;
    s.volcanoBackgroundMode=((s.volcanoBackgroundMode||0)+1)%3;
    const p=s.player,sc=CONFIG.scenes.volcano,path=s.sceneManager.paths.volcano;
    p.x=Math.max(sc.x+path.start,Math.min(sc.x+path.end,p.x));
    p.y=sc.y+path.height(p.x-sc.x);
    p.vx=0;p.vy=0;p.jumpOffset=0;p.jumpCount=0;
    p.grounded=true;p.moving=false;p.onObject=null;p.pendingDestruction=null;
    p.jumpFromObject=null;p.intent=0;
    s.volcanoFlowerActive=s.volcanoBackgroundMode>0;
    if(s.volcanoFlowerActive&&!s.volcanoFlowerPosition){
      const block=s.interactiveObjects.find(o=>o.id==='volcano_breakable_block');
      s.volcanoFlowerPosition={x:block?sc.x+block.x:p.x,y:block?sc.y+block.y:p.y,vx:0,vy:0};
    }
    if(s.volcanoFlowerPosition){s.volcanoFlowerPosition.vx=0;s.volcanoFlowerPosition.vy=0;}
  }
  static updateVolcanoBackground(s){
    if(s.sceneId!=='volcano')return;
    const block=s.interactiveObjects.find(o=>o.id==='volcano_breakable_block');
    if(block&&!block.visible&&!block.smokeTriggered){
      block.smokeTriggered=true;
      ObstacleMemory.mark('volcano:volcano_breakable_block');
      s.volcanoEffectUnlocked=true;
      this.cycleVolcanoBackground(s);
    }
  }
  static toggleLizard(s){
    if(s.sceneId!=='yardang'||!s.yardangLizardUnlocked)return;
    const p=s.player,sc=CONFIG.scenes.yardang,path=s.sceneManager.paths.yardang;
    s.yardangLizard=!s.yardangLizard;
    p.vx=0;p.vy=0;p.moving=false;p.onObject=null;p.jumpOffset=0;p.jumpCount=0;
    if(s.yardangLizard){
      p.y-=24;
      p.grounded=false;
    }else{
      p.x=Math.max(sc.x+path.start,Math.min(sc.x+path.end,p.x));
      p.y=sc.y+path.height(p.x-sc.x);
      p.grounded=true;
    }
  }
  static exitThreshold(scene){
    // 使用全精灵画布的后缘，保证身体与披风均离开 EXIT 和右图边。
    if(scene.exitInside)return scene.x+scene.exit+8;
    return scene.x+Math.max(scene.width,scene.exit)+CONFIG.animation.footX*CONFIG.player.height/CONFIG.animation.artHeight+CHAPTER_CONFIG.exitClearance;
  }
  static step(s,input,dt){
    if(s.levelTransition.active){
      const t=s.levelTransition,done=t.update(dt);
      if(t.progress>=.5&&!t.switched){this.enter(s,t.destination,t.keepRunning);t.switched=true;}
      if(done)t.active=false;
      return;
    }
    this.updateVolcanoBackground(s);
    if(s.sceneId==='volcano'&&s.volcanoBackgroundMode>0)return;
    if(s.sceneId==='cave'&&s.caveEffectEnabled){CaveSelection.step(s,input,dt);return;}
    if(s.sceneId==='surface'&&s.surfaceEffectEnabled){KarstMonkey.step(s,input,dt);return;}
    if(s.completed)return;
    const sc=CONFIG.scenes[s.sceneId];
    if(s.sceneId==='danxia'&&DanxiaGameplay.step(s,input,dt))return;
    let path=s.sceneId==='danxia'?DanxiaGameplay.activePath(s):s.sceneManager.paths[s.sceneId];
    if(s.sceneId==='coast'&&s.coastTide){
      const water=s.coastTide,p=s.player;
      water.update(dt);
      const surface=x=>sc.y+water.getSurfaceY((x-sc.x)/sc.width*water.width)/water.height*sc.height;
      if(p.inWater||surface(p.x)+27<p.y){
        p.inWater=true;
        const direction=(input.right?1:0)-(input.left?1:0),target=direction*85;
        p.vx+=(target-p.vx)*(1-Math.exp(-dt*5));
        p.x=Math.max(sc.x+38,Math.min(sc.x+sc.width-38,p.x+p.vx*dt));
        if(direction)p.facing=direction;
        p.y=surface(p.x)+27+Math.sin(water.phase*.65)*1.0;
        p.vy=0;p.grounded=false;p.onObject=null;p.jumpFromObject=null;p.jumpCount=0;
        p.jumpOffset=p.y-(sc.y+path.height(p.x-sc.x));
        p.moving=Math.abs(p.vx)>1;p.intent=direction;
        p.prevInput={up:!!input.up,left:!!input.left,right:!!input.right};
        s.coastSwimClock=direction?(s.coastSwimClock||0)+dt:0;
        s.coastSwimAngle=Math.max(-.16,Math.min(.16,Math.atan2(surface(p.x+15)-surface(p.x-15),30)));
        s.camera.update(p,sc,dt);
        if(direction>0&&p.x>=sc.x+Math.min(sc.exit,sc.width-38)){
          const destination=CHAPTER_CONFIG.links[s.sceneId];if(destination)s.levelTransition.begin(s,destination,true);
        }
        return;
      }
    }
    if(s.sceneId==='desert'&&s.desertJerboaActive){
      const p=s.player,now=performance.now(),pressed=input.down&&!s.desertBurrowPrevDown;
      const upPressed=input.up&&!s.desertBurrowPrevUp;
      s.desertBurrowPrevDown=!!input.down;s.desertBurrowPrevUp=!!input.up;
      if(!s.desertBurrow&&pressed&&p.grounded){
        const holes=[{x:338,y:605},{x:800,y:707},{x:1171,y:745},{x:1612,y:700},{x:1835,y:738},{x:1869,y:453,leftReach:220}].map(h=>({...h,x:sc.x+h.x,y:sc.y+h.y}));
        const target=holes.reduce((best,hole)=>Math.hypot(hole.x-p.x,hole.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?hole:best,holes[0]);
        s.desertBurrow={mode:'to-hole',stage:'digging',startedAt:now,sourceX:p.x,sourceY:p.y,originX:p.x,originY:p.y,targetX:target.x,targetY:target.y,leftReach:target.leftReach??72};
      }else if(s.desertBurrow?.stage==='at-hole'){
        const burrow=s.desertBurrow;
        if(pressed&&p.grounded){
          burrow.mode='to-route';burrow.sourceX=p.x;burrow.sourceY=p.y;
          burrow.targetX=burrow.originX;burrow.targetY=burrow.originY;burrow.stage='digging';burrow.startedAt=now;
        }else{
          const dx=(input.right?1:0)-(input.left?1:0),speed=78,cx=burrow.targetX,baseY=burrow.targetY;
          p.x=Math.max(cx-burrow.leftReach,Math.min(cx+72,p.x+dx*speed*dt));
          const jumpMultiplier=CONFIG.player.jerboaJumpMultiplier;
          if(p.grounded&&upPressed){p.vy=-CONFIG.player.jumpForce*jumpMultiplier;p.grounded=false;p.jumpCount=1;}
          else if(!p.grounded&&upPressed&&p.jumpCount<2){p.vy=-CONFIG.player.doubleJumpForce*jumpMultiplier;p.jumpCount=2;}
          if(!p.grounded){p.vy+=CONFIG.player.gravity*dt;p.y+=p.vy*dt;if(p.y>=baseY){p.y=baseY;p.vy=0;p.grounded=true;p.jumpCount=0;}}
          else p.y=baseY;
          p.vx=dx*speed;p.intent=dx;p.jumpOffset=0;p.moving=dx!==0||!p.grounded;
          if(dx)p.facing=Math.sign(dx);
          s.camera.update(p,sc,dt);s.animator.update(p,dt);return;
        }
      }
      if(s.desertBurrow){
        const burrow=s.desertBurrow,elapsed=now-burrow.startedAt;
        p.vx=0;p.vy=0;p.intent=0;p.jumpOffset=0;p.grounded=true;p.moving=false;p.jumpCount=0;
        if(burrow.stage==='digging'&&elapsed>=560){burrow.stage='emerging';burrow.startedAt=now;}
        else if(burrow.stage==='emerging'&&elapsed>=560){
          if(burrow.mode==='to-hole')burrow.stage='at-hole';
          else s.desertBurrow=null;
        }
        const x=burrow.stage==='digging'?burrow.sourceX:burrow.targetX;
        const y=burrow.stage==='digging'?burrow.sourceY:burrow.targetY;
        p.x=x;p.y=y;p.jumpOffset=y-(sc.y+path.height(x-sc.x));
        s.camera.update(p,sc,dt);s.animator.update(p,dt);return;
      }
    }
    if(s.sceneId==='yardang')s.yardangHintRemaining=Math.max(0,(s.yardangHintRemaining||0)-dt);
    if(s.sceneId==='yardang'&&s.yardangLizard){
      const p=s.player,speed=100;
      let dx=(input.right?1:0)-(input.left?1:0),dy=(input.down?1:0)-(input.up?1:0);
      const magnitude=Math.hypot(dx,dy);if(magnitude>1){dx/=magnitude;dy/=magnitude;}
      p.x=Math.max(sc.x+60,Math.min(sc.x+sc.width-60,p.x+dx*speed*dt));
      p.y=Math.max(sc.y+60,Math.min(sc.y+sc.height-60,p.y+dy*speed*dt));
      p.vx=dx*speed;p.vy=dy*speed;p.jumpOffset=0;p.grounded=false;p.moving=magnitude>0;
      if(magnitude>0){s.yardangLizardAngle=Math.atan2(dy,dx)+Math.PI/2;s.yardangLizardTime+=dt;}
      else s.yardangLizardTime=0;
      s.yardangLizardFrame=magnitude>0?Math.floor(s.yardangLizardTime*12)%12:0;
      s.camera.update(p,sc,dt);
      if(dx>0&&p.x>=sc.x+Math.min(sc.exit,sc.width-60)){const destination=CHAPTER_CONFIG.links[s.sceneId];if(destination)s.levelTransition.begin(s,destination,true);else{s.completed=true;p.vx=0;p.moving=false;}}
      s.animator.update(p,dt);return;
    }
    if(s.departing){
      // 标注结束后的出画走廊只延续端点高度，不改动任何原路线节点。
      const endpointY=path.height(path.end),end=this.exitThreshold(sc)-sc.x+1;
      const corridor={start:path.start,end,height:x=>x<=path.end?path.height(x):endpointY};
      const jumpMultiplier=s.sceneId==='danxia'&&s.danxiaTransformed?1.16:(s.sceneId==='desert'&&s.desertJerboaActive?CONFIG.player.jerboaJumpMultiplier:1);
      s.player.update(input,dt,corridor,sc,s.interactiveObjects,jumpMultiplier);s.camera.update(s.player,sc,dt);s.animator.update(s.player,dt);
      if(s.player.x<=sc.x+path.end){s.departing=false;return;}
      if(s.player.x>=this.exitThreshold(sc)&&s.player.intent>0){
        const destination=CHAPTER_CONFIG.links[s.sceneId];
        if(destination)s.levelTransition.begin(s,destination);
        else{s.completed=true;s.player.vx=0;s.player.moving=false;}
      }
      return;
    }
    const jumpMultiplier=s.sceneId==='danxia'&&s.danxiaTransformed?1.16:(s.sceneId==='desert'&&s.desertJerboaActive?CONFIG.player.jerboaJumpMultiplier:1);
    const previousPlayerX=s.player.x;
    if(s.sceneId==='loess'&&s.loessStormEnabled)s.loessClock+=dt*1000;
    const glacierJump=s.sceneId==='glacier'&&input.up&&!s.player.prevInput.up&&(s.player.grounded||s.player.jumpCount<2);
    if(s.sceneId==='loess'&&s.loessLift){
      const lift=s.loessLift,p=s.player;
      lift.elapsed+=dt;
      const settings=CONFIG.loessWeather;
      const t=Math.min(1,lift.elapsed/settings.liftDuration);
      p.x=Math.min(sc.x+path.end,lift.x+settings.liftDistance*t);
      p.y=lift.y-settings.liftHeight*Math.sin(t*Math.PI/2);
      p.jumpOffset=p.y-(sc.y+path.height(p.x-sc.x));
      p.vx=0;p.vy=0;p.grounded=false;p.moving=true;p.onObject=null;
      p.jumpCount=2;p.prevInput={up:!!input.up,left:!!input.left,right:!!input.right};
      s.camera.update(p,sc,dt);
      s.animator.update(p,dt);
      if(t===1)s.loessLift=null;
    }else{
      SurfacePhysics.step(s,input,dt,jumpMultiplier,path);
      this.updateVolcanoBackground(s);
    }
    if(glacierJump){s.glacierJumpArmed=true;s.glacierDescendingFor=0;}
    if(s.player.grounded)s.glacierJumpArmed=false;
    if(s.sceneId==='glacier'&&s.glacierWeatherActive){
      const p=s.player,now=performance.now(),airborne=!p.grounded;
      if(airborne&&p.vy>0&&s.glacierJumpArmed)s.glacierDescendingFor=(s.glacierDescendingFor||0)+dt;
      if(airborne&&p.vy>0&&s.glacierJumpArmed&&s.glacierDescendingFor>=.1&&s.glacierWeatherEnabled){
        s.glacierJumpArmed=false;
        const n=s.glacierBrickIndex++%7,brick={id:`glacier_ice_platform_${now|0}`,type:'iceBrick',x:p.x-sc.x,y:p.y-sc.y+19,width:76,height:34,visible:true,frame:n,createdAt:now};
        s.interactiveObjects.push(brick);s.glacierBricksActive.push(brick);
      }
      s.glacierLastAirborne=airborne;s.glacierPreviousVy=p.vy;
      for(const brick of s.glacierBricksActive){
        const age=now-brick.createdAt;
        if(age>=5000&&brick.visible){brick.visible=false;s.glacierIceBlast={x:sc.x+brick.x,y:sc.y+brick.y,startedAt:now};}
      }
      s.glacierBricksActive=s.glacierBricksActive.filter(b=>b.visible||now-b.createdAt<5600);
      if(s.glacierIceBlast&&now-s.glacierIceBlast.startedAt>900)s.glacierIceBlast=null;
    }
    if(s.sceneId==='loess'&&s.loessStormEnabled){
      const now=s.loessClock,settings=CONFIG.loessWeather;
      const groundAt=x=>sc.y+path.height(Math.max(path.start,Math.min(path.end,x-sc.x)));
      if(!s.loessTornado&&now>=s.loessNextTornadoAt){
        const x=s.camera.x-settings.tornadoWidth;
        s.loessTornado={x,y:groundAt(x),startedAt:now,caught:false,exitX:sc.x+sc.width+settings.tornadoWidth/2};
      }
      const tornado=s.loessTornado;
      if(tornado){
        const previousX=tornado.x;
        tornado.x+=settings.travelSpeed*dt;
        tornado.y=groundAt(tornado.x);
        const crossed=(previousX-previousPlayerX)*(tornado.x-s.player.x)<=0;
        const overlapsHeight=s.player.y>=tornado.y-settings.tornadoHeight &&
          s.player.y-CONFIG.player.colliderHeight<=tornado.y;
        if(!tornado.caught&&crossed&&overlapsHeight){
          tornado.caught=true;
          s.loessLift={elapsed:0,x:s.player.x,y:s.player.y};
        }
        if(tornado.x>tornado.exitX){
          s.loessTornado=null;
          s.loessNextTornadoAt=now+settings.repeatDelay;
        }
      }
    }
    // surface.next='cave' 的原下洞分支完全由原更新函数处理。
    if(!s.transition.active&&Object.hasOwn(CHAPTER_CONFIG.links,s.sceneId)){
      const current=CONFIG.scenes[s.sceneId];
      if(s.player.x>=current.x+current.exit&&s.player.intent>0)s.departing=true;
    }
  }
}
globalThis.ChapterController=ChapterController;

