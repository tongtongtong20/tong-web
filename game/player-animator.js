class PlayerAnimator {
  constructor(){this.state='idle';this.time=0;this.frame=CONFIG.animation.idle;}
  update(player,dt){
    const A=CONFIG.animation;
    if(!player.moving){this.state='idle';this.time=0;this.frame=A.idle;return;}
    if(this.state!=='run'){this.state='run';this.time=0;}else this.time+=dt;
    // 世界速度独立，顺序严格为 1→2→3→4→5→6→7→8→1。
    this.frame=A.run[Math.floor((this.time+1e-9)*A.runFPS)%A.run.length];
  }
  draw(ctx,image,p){
    const A=CONFIG.animation,s=CONFIG.player.height/A.artHeight;
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.facing*s,s);
    ctx.drawImage(image,this.frame*A.cellWidth,0,A.cellWidth,A.cellHeight,-A.footX,-A.footY,A.cellWidth,A.cellHeight);ctx.restore();
  }
}
globalThis.PlayerAnimator=PlayerAnimator;
