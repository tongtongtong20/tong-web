class PlayerController {
  constructor(x,y){Object.assign(this,{x,y,vx:0,facing:1,intent:0,moving:false,grounded:true});}
  update(input,dt,path,scene){
    const C=CONFIG.player;this.intent=Number(input.right)-Number(input.left);
    // 转向立即改变方向并清除相反惯性，不会镜像后继续倒着滑。
    if(this.intent&&this.intent!==this.facing){this.facing=this.intent;this.vx=0;}
    const target=this.intent*C.moveSpeed,rate=this.intent?C.acceleration:C.deceleration;
    this.vx+=Math.sign(target-this.vx)*Math.min(Math.abs(target-this.vx),rate*dt);
    const old=this.x;this.x+=this.vx*dt;
    this.x=Math.max(scene.x+path.start,Math.min(scene.x+path.end,this.x));
    if(this.x===old)this.vx=0;
    this.y=scene.y+path.height(this.x-scene.x);this.moving=Math.abs(this.vx)>1;
  }
  get collider(){return {x:this.x-CONFIG.player.colliderWidth/2,y:this.y-CONFIG.player.colliderHeight,width:CONFIG.player.colliderWidth,height:CONFIG.player.colliderHeight};}
}
globalThis.PlayerController=PlayerController;
