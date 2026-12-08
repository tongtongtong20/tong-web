// Map-local ceiling silhouettes, ordered from left to right.
class CaveSelection {
  static shapes=[[[487,141],[510,174],[529,278],[545,233],[570,159]],[[574,158],[600,198],[631,267],[654,213],[680,151]],[[892,69],[911,111],[930,153],[953,106],[971,64]],[[1183,113],[1205,187],[1225,262],[1246,337],[1264,273],[1277,176],[1263,116]],[[1426,142],[1450,213],[1477,272],[1498,213],[1519,135]],[[1592,79],[1623,132],[1649,189],[1665,139],[1683,88]],[[1726,71],[1743,110],[1759,146],[1777,103],[1793,61]]];
  static flowDuration=.45;
  static dropDuration=.9;
  static get normalStart(){return this.flowDuration+this.dropDuration;}
  static sheets=null;
  static load(){if(this.sheets)return;this.sheets=['七帧荧光水流精灵图.png','青绿色水滴中的斗篷角色动画序列.png'].map(name=>{const im=new Image();im.src='assets/'+name;return im;});}
  static start(s){
    this.load();if(s.caveDrop||!this.sheets.every(im=>im.complete&&im.naturalWidth))return;
    const tip=this.shapes[s.caveSelectionIndex??3].reduce((a,b)=>a[1]>b[1]?a:b);
    s.caveDrop={time:0,x:CONFIG.scenes.cave.x+tip[0],y:CONFIG.scenes.cave.y+tip[1]};
  }
  static restore(s){
    const p=s.player,sc=CONFIG.scenes.cave,path=s.sceneManager.paths.cave;
    s.caveDrop=null;s.caveEffectEnabled=false;s.caveSelectionPrev=0;
    p.x=Math.max(sc.x+path.start,Math.min(sc.x+path.end,p.x));
    p.y=sc.y+path.height(p.x-sc.x);p.vx=0;p.vy=0;p.jumpOffset=0;
    p.grounded=true;p.moving=false;p.intent=0;p.jumpCount=0;p.onObject=null;
    p.jumpFromObject=null;p.pendingDestruction=null;p.inWater=false;
    p.horizontalOrder=[];p.prevInput={up:false,left:false,right:false};
    s.animator.update(p,0);
  }
  static activate(s){s.caveEffectEnabled=true;s.caveSelectionIndex=3;s.caveSelectionPrev=0;s.player.vx=0;}
  static step(s,input,dt){
    this.load();
    if(s.caveDrop){
      const d=s.caveDrop;d.time+=dt;
      const fall=Math.max(0,d.time-this.flowDuration);
      s.player.x=d.x;s.player.y=d.y+30+280*fall*fall;
      s.player.vx=0;s.player.vy=560*fall;s.player.grounded=false;s.player.facing=1;
      // Return to selection only after the normal character has left the viewport.
      if(d.time>this.normalStart&&s.player.y>s.camera.y+CONFIG.viewHeight+100){s.caveDrop=null;s.caveSelectionPrev=0;}
      return;
    }
    const dir=(input.right?1:0)-(input.left?1:0);
    if(dir&&dir!==s.caveSelectionPrev)s.caveSelectionIndex=Math.max(0,Math.min(this.shapes.length-1,(s.caveSelectionIndex??3)+dir));
    s.caveSelectionPrev=dir;
    const sc=CONFIG.scenes.cave,shape=this.shapes[s.caveSelectionIndex??3];
    const x=shape.reduce((sum,p)=>sum+p[0],0)/shape.length;
    s.camera.update({x:sc.x+x,y:sc.y+400},sc,dt);
  }
  static draw(ctx,s){
    if(s.caveDrop){
      const d=s.caveDrop,t=d.time;if(t>=this.normalStart)return;
      const first=t<this.flowDuration,im=this.sheets[first?0:1];
      const edges=first?[70,310,620,930,1240,1550,1860,2172]:[40,140,250,375,515,680,870,1050,1325,1515,1710,1930,2172];
      const frame=first?6:Math.min(11,Math.floor(Math.pow(Math.max(0,(t-this.flowDuration)/this.dropDuration),1.6)*12));
      const sx=edges[frame],sw=edges[frame+1]-sx,sy=first?175:100,sh=first?285:440;
      const scale=first?.30:.24;
      // Source-sheet tip anchors: keep the luminous lower tip fixed on the rock tip.
      const tips=[[170,420],[465,420],[790,430],[1105,445],[1415,438],[1710,434],[2025,450]];
      const tip=tips[frame];
      const dx=first?d.x-(tip[0]-sx)*scale:d.x-sw*scale/2;
      const dy=first?d.y-(tip[1]-sy)*scale:s.player.y-sh*scale;
      ctx.save();ctx.drawImage(im,sx,sy,sw,sh,dx,dy,sw*scale,sh*scale);ctx.restore();return;
    }

    const sc=CONFIG.scenes.cave,shape=this.shapes[s.caveSelectionIndex??3];
    ctx.save();ctx.translate(sc.x,sc.y);ctx.beginPath();shape.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle='rgba(177,255,218,.28)';ctx.strokeStyle='rgba(220,255,190,.95)';ctx.lineWidth=2;ctx.shadowColor='#b8ffd2';ctx.shadowBlur=16;ctx.fill();ctx.stroke();ctx.restore();
  }
}
