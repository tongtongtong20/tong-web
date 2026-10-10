class ExplorationUI {
constructor({state,navigate,clearInput,canvas}){
this.state=state;this.navigate=navigate;this.clearInput=clearInput;this.canvas=canvas;this.content=new Map();this.hover=null;this.time=0;this.modal=false;this.closing=false;this.exited=false;
const stage=document.querySelector('#stage');
stage.insertAdjacentHTML('beforeend',`<nav id="toolbar" aria-label="游戏菜单"><button id="back" aria-label="返回" title="返回"><svg viewBox="0 0 24 24"><path d="M15 5L8 12l7 7M8 12h13"/></svg></button><button id="settings" aria-label="设置" title="设置" aria-expanded="false"><span class="settings-art" aria-hidden="true"></span></button></nav><div id="settings-panel" hidden><button id="maps">地图</button><button id="exit">退出</button><div id="map-list" hidden></div></div><div id="discovery-access" aria-label="探索点"></div><div id="exit-screen" hidden><p>已退出探索</p><button id="resume">继续探索</button></div><div id="guide-overlay" hidden><section id="guide" role="dialog" aria-modal="true" aria-label="自然图鉴" tabindex="-1"><div class="page left-page"><div id="image-area" aria-label="图片区域"></div></div><div class="page right-page"><h2 id="title-area" aria-label="标题区域"></h2><div id="text-area" aria-label="正文区域"></div></div><div class="spine"></div><button id="guide-close" aria-label="关闭" title="关闭">×</button><button id="guide-prev" aria-label="上一页" title="上一页">‹</button><button id="guide-next" aria-label="下一页" title="下一页">›</button><span id="page-number"></span></section></div>`);
this.panel=document.querySelector('#settings-panel');this.overlay=document.querySelector('#guide-overlay');this.book=document.querySelector('#guide');
const list=[['glacier','冰川地貌'],['danxia','丹霞地貌'],['coast','海峡地貌'],['loess','黄土地貌'],['volcano','火山地貌'],['surface','喀斯特地貌'],['desert','沙漠地貌'],['yardang','雅丹地貌']];
for(const [id,name] of list){const b=document.createElement('button');b.textContent=name;b.dataset.scene=id;b.onclick=()=>{this.closeMenu();this.navigate(id);};document.querySelector('#map-list').append(b);}
document.querySelector('#back').onclick=()=>{const s=this.state(),id=['surface','cave'].includes(s.sceneId)?'karst':s.sceneId,index=CHAPTER_CONFIG.order.indexOf(id);if(index>0){let previous=CHAPTER_CONFIG.order[index-1];this.closeMenu();this.navigate(previous==='karst'?'surface':previous);}};
document.querySelector('#settings').onclick=()=>{if(this.busy)return;this.panel.hidden=!this.panel.hidden;document.querySelector('#settings').setAttribute('aria-expanded',String(!this.panel.hidden));this.clearInput();};
document.querySelector('#maps').onclick=()=>document.querySelector('#map-list').hidden=!document.querySelector('#map-list').hidden;
document.querySelector('#exit').onclick=()=>{this.closeMenu();this.exited=true;document.querySelector('#exit-screen').hidden=false;this.clearInput();document.querySelector('#resume').focus();};
document.querySelector('#resume').onclick=()=>{this.exited=false;document.querySelector('#exit-screen').hidden=true;canvas.focus();};
document.querySelector('#guide-close').onclick=()=>this.closeBook();document.querySelector('#guide-prev').onclick=()=>this.turn(-1);document.querySelector('#guide-next').onclick=()=>this.turn(1);
this.overlay.onclick=e=>{if(e.target===this.overlay)this.closeBook();};
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect(),s=this.state();this.hover=this.hit((e.clientX-r.left)/r.width*CONFIG.viewHeight*16/9+s.camera.x,(e.clientY-r.top)/r.height*CONFIG.viewHeight+s.camera.y);canvas.style.cursor=this.hover?'pointer':'';});
canvas.addEventListener('pointerleave',()=>{this.hover=null;canvas.style.cursor='';});
canvas.addEventListener('click',e=>{if(this.paused||this.busy)return;const r=canvas.getBoundingClientRect(),s=this.state(),point=this.hit((e.clientX-r.left)/r.width*CONFIG.viewHeight*16/9+s.camera.x,(e.clientY-r.top)/r.height*CONFIG.viewHeight+s.camera.y);if(point)this.openBook(point);});
addEventListener('keydown',e=>{if(this.layout?.handleKey(e))return;if(this.modal){if(e.code==='Escape')this.closeBook();if(e.code==='ArrowLeft')this.turn(-1);if(e.code==='ArrowRight')this.turn(1);if(e.code==='Tab'){const bs=[...this.book.querySelectorAll('button')].filter(b=>!b.disabled);let i=bs.indexOf(document.activeElement);i=(i+(e.shiftKey?-1:1)+bs.length)%bs.length;bs[i].focus();}e.preventDefault();e.stopImmediatePropagation();}else if(e.code==='Escape'){this.closeMenu();}},true);
this.layout=new GuidePages(this);this.help=new GameHelp(this);
}
get busy(){const s=this.state();return s.transition.active||s.levelTransition.active;}
get paused(){return this.modal||this.exited||!this.panel.hidden;}
closeMenu(){this.panel.hidden=true;document.querySelector('#map-list').hidden=true;document.querySelector('#settings').setAttribute('aria-expanded','false');this.clearInput();}
points(){return DISCOVERY_POINTS[this.state().sceneId]||[];}
hit(x,y){const sc=CONFIG.scenes[this.state().sceneId];return this.points().find(p=>Math.hypot(x-sc.x-p.x,y-sc.y-p.y)<28);}
openBook(point){if(this.busy||this.closing)return;this.closeMenu();this.modal=true;this.index=this.points().indexOf(point);this.overlay.hidden=false;this.overlay.classList.remove('closing');this.fill();this.clearInput();document.querySelector('#guide-close').focus();}
closeBook(){if(!this.modal||this.closing)return;this.layout?.editor?.finishText();this.closing=true;this.overlay.classList.add('closing');setTimeout(()=>{this.overlay.hidden=true;this.overlay.classList.remove('closing');this.modal=false;this.closing=false;this.canvas.focus();},560);}
turn(delta){if(this.closing)return;if(this.layout?.editor?.active){this.layout.editor.turn(delta);return;}this.index=Math.max(0,Math.min(this.points().length-1,this.index+delta));this.fill();}
fill(){const point=this.points()[this.index],data=this.content.get(point.contentId)||{};this.book.dataset.contentId=point.contentId;document.querySelector('#title-area').textContent=data.title||'';document.querySelector('#text-area').textContent=data.text||'';const area=document.querySelector('#image-area');area.replaceChildren();if(data.image){const image=new Image();image.src=data.image;image.alt=data.title||'';area.append(image);}document.querySelector('#guide-prev').disabled=this.index===0;document.querySelector('#guide-next').disabled=this.index===this.points().length-1;document.querySelector('#page-number').textContent=`${this.index+1} / ${this.points().length}`;this.layout?.render(point.contentId);}
register(contentId,data){this.content.set(contentId,{title:data.title||'',image:data.image||'',text:data.text||'',audio:data.audio||''});if(this.modal&&this.book.dataset.contentId===contentId)this.fill();}
draw(ctx,time){
this.time=time;const s=this.state(),sc=CONFIG.scenes[s.sceneId];
const disabled=this.busy||this.modal||this.exited;document.querySelector('#toolbar').inert=disabled;document.querySelector('#toolbar').style.visibility=s.levelTransition.active?'hidden':'visible';
const chapter=['surface','cave'].includes(s.sceneId)?'karst':s.sceneId;document.querySelector('#back').disabled=CHAPTER_CONFIG.order.indexOf(chapter)<=0;
if(this.busy)return;
ctx.save();ctx.translate(-s.camera.x,-s.camera.y);
for(const [i,p] of this.points().entries()){
const pulse=(Math.sin(time/1800*Math.PI*2+i)+1)/2,x=sc.x+p.x,y=sc.y+p.y+Math.sin(time/1800*Math.PI*2+i)*3,near=this.hover===p||Math.hypot(s.player.x-x,s.player.y-y)<100,r=20+pulse*5+(near?8:0);
const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.22,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,4.2+pulse*.6,0,Math.PI*2);ctx.fill();
}
ctx.restore();
// Keyboard-accessible hit targets follow the same camera coordinates as the glow.
const access=document.querySelector('#discovery-access');if(access.dataset.scene!==s.sceneId){access.replaceChildren();access.dataset.scene=s.sceneId;for(const [i,p]of this.points().entries()){const b=document.createElement('button');b.ariaLabel=`探索点 ${i+1}`;b.onclick=()=>{if(!this.paused&&!this.busy)this.openBook(p);};access.append(b);}}
[...access.children].forEach((b,i)=>{const p=this.points()[i],x=sc.x+p.x-s.camera.x,y=sc.y+p.y-s.camera.y;b.style.left=`${x/(CONFIG.viewHeight*16/9)*100}%`;b.style.top=`${y/CONFIG.viewHeight*100}%`;b.hidden=disabled||x<0||x>CONFIG.viewHeight*16/9||y<0||y>CONFIG.viewHeight;});
}
}
