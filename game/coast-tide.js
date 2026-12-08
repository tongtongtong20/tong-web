// Approved screenshot preset. Uses the game's RAF, world transform and Canvas.
class CoastTide {
  constructor(complete=false){this.width=2048;this.height=768;this.level=complete?.653:0;this.alpha=.36;this.shimmer=.9;this.amplitude=18;this.speed=3;this.duration=9;this.phase=0;this.elapsed=complete?9:0;}
  update(dt){this.phase+=dt*this.speed;this.elapsed=Math.min(this.duration,this.elapsed+dt);const p=this.elapsed/this.duration;this.level=.653*p*p*(3-2*p);}
  getSurfaceY(x=this.width/2){const a=this.amplitude*Math.min(1,this.level*this.height/20),t=this.phase;
    return this.height*(1-this.level)+a*(.55*Math.sin(x/115-t*.65)+.3*Math.sin(x/61+t*.43+1.2)+.15*Math.sin(x/29-t*.32));}
  isPointUnderwater(x,y){return this.level>0&&x>=0&&x<=this.width&&y>=this.getSurfaceY(x)&&y<=this.height;}
  getCharacterWaterState({x,y,width,height}){const surfaceY=this.getSurfaceY(x+width/2);
    const submergedDepth=this.level>0?Math.max(0,Math.min(height,y+height-surfaceY)):0;
    return {surfaceY,inWater:submergedDepth>0,submergedDepth,submergedRatio:submergedDepth/Math.max(1,height)};}
  surfacePath(ctx){ctx.beginPath();ctx.moveTo(0,this.getSurfaceY(0));for(let x=4;x<this.width;x+=4)ctx.lineTo(x,this.getSurfaceY(x));ctx.lineTo(this.width,this.getSurfaceY(this.width));}
  draw(ctx,scene){const c=ctx,h=ctx,W=this.width,H=this.height;
    ctx.save();ctx.translate(scene.x,scene.y);ctx.scale(scene.width/W,scene.height/H);
    ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
    if(!this.level||!this.alpha){ctx.restore();return;}
    c.save();this.surfacePath(c);c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.clip();
    const g=c.createLinearGradient(0,H*(1-this.level),0,H);g.addColorStop(0,`rgba(97,224,211,${this.alpha*.65})`);g.addColorStop(.12,`rgba(29,182,192,${this.alpha*.85})`);g.addColorStop(.48,`rgba(15,155,176,${this.alpha*.72})`);g.addColorStop(1,`rgba(8,105,141,${this.alpha})`);c.fillStyle=g;c.fillRect(0,0,W,H);
    // Broad, translucent light ribbons; all clipped to the moving water silhouette.
    for(let i=0;i<7;i++){
      const yy=H*(1-this.level)+28+i*55;
      c.beginPath();c.moveTo(-40,yy);
      for(let x=-40;x<=W+40;x+=12)c.lineTo(x,yy+12*Math.sin(x/170+this.phase*.22+i));
      for(let x=W+40;x>=-40;x-=12)c.lineTo(x,yy+15+17*Math.sin(x/170+this.phase*.22+i+.3));
      c.closePath();c.fillStyle=`rgba(128,238,211,${this.alpha*.12})`;c.fill();
    }
    c.lineCap='round';
    for(let i=0;i<32;i++){const x=((i*173+Math.sin(this.phase*.17+i)*45)%(W+200))-100;
      const y=H*(1-this.level)+24+(i*47)%H;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+35,y-7,x+65,y+9,x+115,y-2);c.strokeStyle=`rgba(156,239,219,${this.alpha*.19})`;c.lineWidth=2+(i%3);c.stroke();}
    // Animated caustic cells: shared warped vertices create joined light filaments.
    const time=this.phase;
    const vertex=(col,row)=>({x:col*125+30*Math.sin(col*2.3+row*1.7+time*.28),y:H*(1-this.level)+row*65+16*Math.sin(col*1.6-row*2.1+time*.36)});
    for(let row=0;row<10;row++)for(let col=-1;col<18;col++){
      const a=vertex(col,row),b=vertex(col+1,row),d=vertex(col,row+1);
      const pulse=.35+.65*Math.pow(.5+.5*Math.sin(col*3.7+row*2.4+time*.65),3);
      for(const end of [b,d]){
        c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+end.x)/2+12*Math.sin(time*.3+row),(a.y+end.y)/2-9,end.x,end.y);
        c.strokeStyle=`rgba(151,249,202,${this.alpha*this.shimmer*pulse*.13})`;c.lineWidth=8;c.stroke();
        c.strokeStyle=`rgba(207,255,210,${this.alpha*this.shimmer*pulse*.38})`;c.lineWidth=1.4;c.stroke();
      }
    }
    for(let i=0;i<48;i++){
      const x=(i*239)%W+18*Math.sin(time*.2+i),y=H*(1-this.level)+18+(i*71)%Math.max(1,H);
      const pulse=Math.pow(Math.max(0,Math.sin(time*.7+i*2.39)),8)*this.shimmer;
      const glow=c.createRadialGradient(x,y,0,x,y,24);glow.addColorStop(0,`rgba(229,255,221,${pulse*this.alpha*.7})`);glow.addColorStop(1,'rgba(160,250,220,0)');
      c.save();c.translate(x,y);c.scale(2.3,.35);c.fillStyle=glow;
      c.translate(-x,-y);c.fillRect(x-24,y-24,48,48);c.restore();
    }
    c.restore();h.save();h.lineCap='round';this.surfacePath(h);h.strokeStyle=`rgba(166,245,230,${this.alpha*.5})`;h.lineWidth=4;h.stroke();this.surfacePath(h);h.strokeStyle=`rgba(231,255,248,${this.alpha*.8})`;h.lineWidth=1;h.stroke();
    for(let i=0;i<12;i++){const x=i*W/12+18+Math.sin(this.phase*.3+i)*18;h.beginPath();
      for(let j=0;j<=65;j+=3){const xx=x+j,yy=this.getSurfaceY(xx)+1;if(j===0)h.moveTo(xx,yy);else h.lineTo(xx,yy);}
      h.strokeStyle=`rgba(208,250,241,${this.alpha*.75})`;h.lineWidth=1.7;h.stroke();}h.restore();
    ctx.restore();
  }
}
