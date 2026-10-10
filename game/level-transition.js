class LevelTransition {
constructor(){this.active=false;this.progress=0;this.switched=false;}
begin(state,destination,keepRunning=true){if(this.active)return;this.active=true;this.progress=0;this.switched=false;this.destination=destination;this.keepRunning=keepRunning;}
update(dt){this.progress=Math.min(1,this.progress+dt/1.4);return this.progress===1;}
draw(ctx,w,h){
if(!this.active)return;
const p=this.progress,t=p<.45?p/.45:p>.55?(1-p)/.45:1,e=t*t*(3-2*t);
ctx.save();
for(let i=0;i<20;i++){
const a=i*Math.PI*2/20,r=1.1-e*.92,x=w/2+Math.cos(a)*w*r,y=h/2+Math.sin(a)*h*r,radius=w*(.25+.025*Math.sin(i*2.7));
const g=ctx.createRadialGradient(x,y,0,x,y,radius);
g.addColorStop(0,'rgba(242,243,235,1)');g.addColorStop(.65,'rgba(237,240,236,.99)');g.addColorStop(1,'rgba(222,232,233,0)');
ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}
// Fully opaque plateau before and after the midpoint scene swap.
ctx.globalAlpha=Math.max(0,Math.min(1,(e-.78)/.22));ctx.fillStyle='#eef1ec';ctx.fillRect(0,0,w,h);ctx.restore();
}
}
globalThis.LevelTransition=LevelTransition;
