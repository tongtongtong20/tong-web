class CameraController {
  constructor(){this.x=0;this.y=0;this.look=CONFIG.camera.rightPosition;}
  update(player,scene,dt){
    const C=CONFIG.camera,w=CONFIG.viewHeight*16/9;
    const desired=player.facing>0?C.rightPosition:C.leftPosition;
    this.look+=(desired-this.look)*(1-Math.exp(-C.lookSpeed*dt));
    const error=player.x-this.x-w*this.look;
    let target=this.x;
    if(Math.abs(error)>C.deadZone)target+=error-Math.sign(error)*C.deadZone;
    target=Math.max(scene.x,Math.min(scene.x+scene.width-w,target));
    this.x+=(target-this.x)*(1-Math.exp(-C.followSpeed*dt));
    this.y=scene.y; // 普通坡度不改变镜头高度。
  }
}
globalThis.CameraController=CameraController;
