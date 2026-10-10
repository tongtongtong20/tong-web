// 只增加章节入口、出场和交接；关卡内部仍调用已验证的 SurfacePhysics。
class ChapterController {
  static createState(){
    const s=SurfacePhysics.createState();s.levelTransition=new LevelTransition();s.departing=false;s.completed=false;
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
    if(s.completed)return;
    const sc=CONFIG.scenes[s.sceneId],path=s.sceneManager.paths[s.sceneId];
    if(s.departing){
      // 标注结束后的出画走廊只延续端点高度，不改动任何原路线节点。
      const endpointY=path.height(path.end),end=this.exitThreshold(sc)-sc.x+1;
      const corridor={start:path.start,end,height:x=>x<=path.end?path.height(x):endpointY};
      s.player.update(input,dt,corridor,sc);s.camera.update(s.player,sc,dt);s.animator.update(s.player,dt);
      if(s.player.x<=sc.x+path.end){s.departing=false;return;}
      if(s.player.x>=this.exitThreshold(sc)&&s.player.intent>0){
        const destination=CHAPTER_CONFIG.links[s.sceneId];
        if(destination)s.levelTransition.begin(s,destination);
        else{s.completed=true;s.player.vx=0;s.player.moving=false;}
      }
      return;
    }
    SurfacePhysics.step(s,input,dt);
    // surface.next='cave' 的原下洞分支完全由原更新函数处理。
    if(!s.transition.active&&Object.hasOwn(CHAPTER_CONFIG.links,s.sceneId)){
      const current=CONFIG.scenes[s.sceneId];
      if(s.player.x>=current.x+current.exit&&s.player.intent>0)s.departing=true;
    }
  }
}
globalThis.ChapterController=ChapterController;
