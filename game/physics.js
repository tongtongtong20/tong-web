// 保留固定步长入口，委托给各控制器；本阶段用路线探索取代跳跃/死亡。
globalThis.SurfacePhysics={
  createState(){
    const sceneManager=new SceneTransition(CONFIG.scenes),scene=CONFIG.scenes.surface;
    return {sceneId:'surface',sceneManager,player:new PlayerController(CONFIG.spawnX,sceneManager.paths.surface.height(CONFIG.spawnX)),
      animator:new PlayerAnimator(),camera:new CameraController(),transition:new CaveTransition()};
  },
  step(s,input,dt,jumpMultiplier=1,pathOverride=null){
    if(s.transition.active){
      const next=CONFIG.scenes[s.sceneId].next;
      if(s.transition.update(s.player,s.camera,dt,CONFIG.scenes[next],s.sceneManager.paths[next]))s.sceneId=next;
    }else{
      const scene=CONFIG.scenes[s.sceneId];s.player.update(input,dt,pathOverride||s.sceneManager.paths[s.sceneId],scene,s.interactiveObjects,jumpMultiplier);
      s.camera.update(s.player,scene,dt);
      if(scene.next&&s.player.x>=scene.x+scene.exit&&s.player.intent>0)s.transition.begin(s.player,s.camera);
    }
    s.animator.update(s.player,dt,s.transition.active);
  }
};
