// 丹霞的最终玩法：形态、动作帧、烟雾、往返支路共用同一状态。
class DanxiaGameplay {
  // 羊专用路线：按标注黄线采样，独立于原角色的地面路线。
  static upperRoute=[[595,564],[680,561],[880,554],[1120,562],[1350,568],[1558,572],[1567,578],[1815,580],[1990,580]];
  static slopeRoute=[[680,561],[650,595],[620,625],[580,665],[520,715]];
  static activePath(s){return s.danxiaTransformed?s.danxiaUpperPath:s.sceneManager.paths.danxia;}
  static alignToPath(s){
    const p=s.player,path=this.activePath(s),sc=CONFIG.scenes.danxia;
    p.x=Math.max(sc.x+path.start,Math.min(sc.x+path.end,p.x));
    const ground=sc.y+path.height(p.x-sc.x);
    if(p.grounded||p.y>=ground){p.y=ground;p.jumpOffset=0;p.vy=0;p.grounded=true;}
    else p.jumpOffset=p.y-ground;
    p.onObject=null;
  }
  static frames=[[26,129,364,452],[13,109,366,451],[13,94,369,447],[11,68,363,371],[20,81,366,406],[43,86,372,405],[45,91,371,403],[44,94,372,405]];
  static init(s,unlocked){
    s.danxiaGoatUnlocked=unlocked;s.danxiaTransformed=unlocked;
    s.danxiaGoatRouteStage='seeking-rock';s.danxiaRoutePrevDown=false;s.danxiaRoutePrevUp=false;
    s.danxiaSmoke=null;s.danxiaHintShown=unlocked;s.danxiaHintRemaining=0;s.danxiaMotionTime=0;
    s.danxiaUpperPath=new GroundPath(this.upperRoute);
    if(unlocked)this.alignToPath(s);
  }
  static atRock(s){return s.danxiaTransformed&&s.player.grounded&&s.player.x>=595&&s.player.x<=775&&!['outbound','await-up','returning'].includes(s.danxiaGoatRouteStage);}
  static transform(s,toGoat){
    if(s.danxiaSmoke||['outbound','returning'].includes(s.danxiaGoatRouteStage))return;
    s.danxiaSmoke={elapsed:0,toGoat,switched:false};
  }
  static toggle(s){if(s.sceneId==='danxia'&&s.danxiaGoatUnlocked)this.transform(s,!s.danxiaTransformed);}
  static step(s,input,dt){
    const p=s.player,sc=CONFIG.scenes.danxia,path=s.sceneManager.paths.danxia;
    const down=input.down&&!s.danxiaRoutePrevDown,up=input.up&&!s.danxiaRoutePrevUp;
    s.danxiaRoutePrevDown=!!input.down;s.danxiaRoutePrevUp=!!input.up;
    s.danxiaHintRemaining=Math.max(0,s.danxiaHintRemaining-dt);
    const block=s.interactiveObjects.find(o=>o.id==='magic_block');
    if(block&&!block.visible&&!block.smokeTriggered){
      block.smokeTriggered=true;ObstacleMemory.mark('danxia:magic_block');s.danxiaGoatUnlocked=true;this.transform(s,true);
    }
    if(s.danxiaSmoke){
      const smoke=s.danxiaSmoke;smoke.elapsed+=dt;
      if(!smoke.switched&&smoke.elapsed>=.26){
        smoke.switched=true;s.danxiaTransformed=smoke.toGoat;s.danxiaMotionTime=0;
        if(!smoke.toGoat&&s.danxiaGoatRouteStage==='await-up'){
          p.y=sc.y+path.height(p.x-sc.x);p.jumpOffset=0;p.vy=0;p.grounded=true;p.onObject=null;
        }
        s.danxiaGoatRouteStage='seeking-rock';
        this.alignToPath(s);
      }
      if(smoke.elapsed>=.68){s.danxiaSmoke=null;if(!s.danxiaHintShown){s.danxiaHintShown=true;s.danxiaHintRemaining=3;}}
    }
    p.moveSpeedScale=s.danxiaTransformed?2:1;p.fixedMoveSpeed=s.danxiaTransformed;
    if(p.moving)s.danxiaMotionTime+=dt;else s.danxiaMotionTime=0;
    if(this.atRock(s)&&down){
      s.danxiaGoatRouteStage='outbound';s.danxiaRouteTop=[p.x,p.y];s.danxiaRoutePoints=[[p.x,p.y],[520,715]];s.danxiaRouteIndex=0;
    }
    const stage=s.danxiaGoatRouteStage;
    if(!s.danxiaTransformed||!['outbound','await-up','returning'].includes(stage))return false;
    p.onObject=null;p.jumpFromObject=null;p.pendingDestruction=null;p.jumpOffset=0;p.vy=0;p.jumpCount=0;p.grounded=true;
    if(stage==='await-up'){
      const direction=(input.right?1:0)-(input.left?1:0),old=p.x;
      p.x=Math.max(440,Math.min(590,p.x+direction*CONFIG.player.moveSpeed*2*dt));p.y=715+(p.x-520)*.22;
      p.vx=(p.x-old)/dt;p.intent=direction;p.moving=Math.abs(p.vx)>1;if(direction)p.facing=direction;
      if(up){s.danxiaGoatRouteStage='returning';s.danxiaRoutePoints=[[p.x,p.y],s.danxiaRouteTop||[680,561]];s.danxiaRouteIndex=0;}
    }else{
      p.moving=true;let remaining=300*dt;
      while(remaining>0&&s.danxiaRouteIndex<s.danxiaRoutePoints.length){
        const [x,y]=s.danxiaRoutePoints[s.danxiaRouteIndex],dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
        if(d<.001){s.danxiaRouteIndex++;continue;}
        const step=Math.min(remaining,d);p.x+=dx/d*step;p.y+=dy/d*step;remaining-=step;if(dx)p.facing=Math.sign(dx);
        if(step===d)s.danxiaRouteIndex++;
      }
      if(s.danxiaRouteIndex===s.danxiaRoutePoints.length){s.danxiaGoatRouteStage=stage==='outbound'?'await-up':'seeking-rock';p.moving=false;p.vx=0;p.prevInput={up:!!input.up,left:!!input.left,right:!!input.right};}
    }
    s.camera.update(p,sc,dt);s.animator.update(p,dt);return true;
  }
  static drawRider(ctx,s,still,action,opacity=1){
    const p=s.player,height=CONFIG.player.height/.43;
    ctx.save();ctx.globalAlpha=opacity;ctx.translate(p.x,p.y);ctx.scale(p.facing,1);
    if(p.moving&&action?.naturalWidth){
      const i=Math.floor(s.danxiaMotionTime/.110)%8,b=this.frames[i],w=b[2]-b[0],h=b[3]-b[1],scale=height*853/857/h;
      ctx.drawImage(action,i%4*384+b[0],Math.floor(i/4)*512+b[1],w,h,-w*scale/2,-h*scale,w*scale,h*scale);
    }else ctx.drawImage(still,-height*still.width/still.height/2,-height,height*still.width/still.height,height);
    ctx.restore();
  }
  static drawOverlay(ctx,s,map){
    const p=s.player,smoke=s.danxiaSmoke;
    if(smoke){
      // 与火山破障烟雾共用同样的范围、扩散和淡出参数，中心落在角色脚上方。
      const age=smoke.elapsed,life=Math.max(0,1-age*1.2),x=p.x,y=p.y-22;
      ctx.save();ctx.fillStyle='#fff';ctx.globalAlpha=life*.5;
      for(let i=0;i<30;i++){
        const seed=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
        const px=x+(seed(i*5)-.5)*64+(seed(i*5+1)-.5)*50*age;
        const py=y+(seed(i*5+2)-.5)*64-(seed(i*5+3)*80+20)*age;
        ctx.beginPath();ctx.arc(px,py,seed(i*5+4)*20+16+age*30,0,Math.PI*2);ctx.fill();
      }ctx.restore();
    }
    if(['outbound','await-up','returning'].includes(s.danxiaGoatRouteStage)&&map){
      const bush=[[267,653],[286,637],[318,632],[334,619],[397,616],[414,639],[445,655],[460,677],[471,717],[490,755],[443,738],[347,736],[323,749],[304,700],[278,682]];
      ctx.save();ctx.beginPath();bush.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();ctx.drawImage(map,0,0);ctx.restore();
    }
  }
  static routeHint(s){return s.danxiaTransformed&&s.danxiaGoatRouteStage==='await-up'?'按 ↑':this.atRock(s)?'按 ↓':'';}
  static drawHint(ctx,s,viewWidth){
    const lines=[this.routeHint(s),s.danxiaHintRemaining>0?'按 E 切换角色':''].filter(Boolean);
    if(!lines.length)return;
    // 提示位于标注的画面上方区域，独立于镜头和前景；上下提示不被变身提示顶掉。
    ctx.save();ctx.fillStyle='#fff';ctx.font='18px sans-serif';ctx.textAlign='center';ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=3;
    lines.forEach((text,i)=>ctx.fillText(text,viewWidth*.52,220+i*28));ctx.restore();
  }
}
globalThis.DanxiaGameplay=DanxiaGameplay;
