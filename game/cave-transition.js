class CaveTransition {
  constructor(){this.active=false;this.progress=0;}
  begin(player,camera){this.active=true;this.progress=0;this.from={x:player.x,y:player.y,cx:camera.x,cy:camera.y};player.vx=0;player.grounded=false;}
  update(player,camera,dt,destination,path){
    const C=CONFIG.caveTransition;this.progress=Math.min(1,this.progress+dt/C.duration);
    const t=this.progress,e=t*t*(3-2*t),horizontal=1-(1-t)**3;
    player.x=this.from.x+(destination.x+destination.spawn-this.from.x)*horizontal;
    player.y=this.from.y+(destination.y+path.height(destination.spawn)-this.from.y)*e;
    player.vx=0;player.intent=0;player.moving=false;
    camera.x=this.from.cx+(destination.x-this.from.cx)*e;
    camera.y=this.from.cy+(destination.y-this.from.cy)*e;
    if(t===1){this.active=false;player.grounded=true;return true;}return false;
  }
}
globalThis.CaveTransition=CaveTransition;
