class ExplorationUI {
constructor({state,navigate,clearInput,canvas}){
    this.state=state;this.navigate=navigate;this.clearInput=clearInput;this.canvas=canvas;this.content=new Map();this.hover=null;this.time=0;this.modal=false;this.closing=false;this.lastPointTriggered=null;this.lastPointTriggerPosition=null;
    this.discoveredSet = new Set(JSON.parse(localStorage.getItem('discovered_points') || '[]'));
    const stage=document.querySelector('#stage');
    stage.insertAdjacentHTML('beforeend',`
      <nav id="toolbar" aria-label="游戏菜单">
        <button id="back" aria-label="返回" title="返回"><svg viewBox="0 0 24 24"><path d="M15 5L8 12l7 7M8 12h13"/></svg></button>
        <button id="settings" aria-label="设置" title="设置" aria-expanded="false"><span class="settings-art" aria-hidden="true"></span></button>
      </nav>
      <button id="discovery-index-button" title="图鉴索引" aria-label="打开图鉴索引">
        <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
      </button>
      <div id="discovery-index-panel" hidden>
        <h3><span>图鉴</span><span id="index-total-progress">0/0</span></h3>
        <div id="index-content"></div>
      </div>
      <div id="settings-panel" hidden><button id="maps">地图</button><div id="map-list" hidden></div></div>
      <div id="discovery-access" aria-label="探索点"></div>
      <div id="guide-overlay" hidden>
        <section id="guide" role="dialog" aria-modal="true" aria-label="自然图鉴" tabindex="-1">
          <div class="page left-page"><div id="image-area" aria-label="图片区域"></div></div>
          <div class="page right-page"><h2 id="title-area" aria-label="标题区域"></h2><div id="text-area" aria-label="正文区域"></div></div>
          <div class="spine"></div>
          <button id="guide-close" aria-label="关闭" title="关闭">×</button>
          <button id="guide-prev" aria-label="上一页" title="上一页">‹</button>
          <button id="guide-next" aria-label="下一页" title="下一页">›</button>
          <span id="page-number"></span>
        </section>
      </div>`);
    this.panel=document.querySelector('#settings-panel');
    this.indexPanel=document.querySelector('#discovery-index-panel');
    this.overlay=document.querySelector('#guide-overlay');
    this.book=document.querySelector('#guide');
    const names={danxia:'丹霞',glacier:'冰川',desert:'沙漠',surface:'喀斯特 · 地表',cave:'喀斯特 · 溶洞',yardang:'雅丹',coast:'海峡',loess:'黄土',volcano:'火山'};
    this.mapOrder=CHAPTER_CONFIG.order.flatMap(id=>id==='karst'?['surface','cave']:[id]).map(id=>[id,names[id]]);
    const list=this.mapOrder;
    for(const [id,name] of list){const b=document.createElement('button');b.textContent=name;b.dataset.scene=id;b.onclick=()=>{this.closeMenu();this.navigate(id);};document.querySelector('#map-list').append(b);}
    document.querySelector('#back').onclick=()=>{const s=this.state(),id=['surface','cave'].includes(s.sceneId)?'karst':s.sceneId,index=CHAPTER_CONFIG.order.indexOf(id);if(index>0){let previous=CHAPTER_CONFIG.order[index-1];this.closeMenu();this.navigate(previous==='karst'?'surface':previous);}};
    document.querySelector('#settings').onclick=()=>{if(this.busy)return;this.panel.hidden=!this.panel.hidden;document.querySelector('#map-list').hidden=false;this.indexPanel.hidden=true;document.querySelector('#settings').setAttribute('aria-expanded',String(!this.panel.hidden));this.clearInput();};
    document.querySelector('#discovery-index-button').onclick=()=>{if(this.busy)return;this.toggleIndex();};
    document.querySelector('#maps').onclick=()=>document.querySelector('#map-list').hidden=!document.querySelector('#map-list').hidden;
    document.querySelector('#guide-close').onclick=()=>this.closeBook();document.querySelector('#guide-prev').onclick=()=>this.turn(-1);document.querySelector('#guide-next').onclick=()=>this.turn(1);
    this.overlay.onclick=e=>{if(e.target===this.overlay)this.closeBook();};
    canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect(),s=this.state();this.hover=this.hit((e.clientX-r.left)/r.width*CONFIG.viewHeight*16/9+s.camera.x,(e.clientY-r.top)/r.height*CONFIG.viewHeight+s.camera.y);});
    canvas.addEventListener('pointerleave',()=>{this.hover=null;});
    addEventListener('keydown',e=>{if(this.layout?.handleKey(e))return;if(this.modal){if(e.code==='Escape')this.closeBook();if(e.code==='ArrowLeft')this.turn(-1);if(e.code==='ArrowRight')this.turn(1);if(e.code==='Tab'){const bs=[...this.book.querySelectorAll('button')].filter(b=>!b.disabled);let i=bs.indexOf(document.activeElement);i=(i+(e.shiftKey?-1:1)+bs.length)%bs.length;bs[i].focus();}e.preventDefault();e.stopImmediatePropagation();}else if(e.code==='Escape'){this.closeMenu();}},true);
    document.addEventListener('pointerdown',e=>{
      if(!e.target.closest('#settings-panel,#discovery-index-panel,#settings,#discovery-index-button'))this.closeMenu();
    });
    this.layout=new GuidePages(this);this.help=new GameHelp(this);
  }
get busy(){const s=this.state();return s.transition.active||s.levelTransition.active;}
  get paused(){return !this.panel.hidden||!this.indexPanel.hidden||!!this.help?.open;}
  closeMenu(){this.panel.hidden=true;this.indexPanel.hidden=true;document.querySelector('#map-list').hidden=true;document.querySelector('#settings').setAttribute('aria-expanded','false');this.clearInput();}
  points(){return DISCOVERY_POINTS[this.state().sceneId]||[];}
  pointAvailable(point){
    const s=this.state();
    if(s.sceneId!=='volcano'||!s.volcanoBackgroundMode)return true;
    const ordered=[...(DISCOVERY_POINTS.volcano||[])].sort((a,b)=>a.x-b.x);
    return s.volcanoBackgroundMode===1?point!==ordered[1]:point===ordered[1];
  }
  hit(x,y){const sc=CONFIG.scenes[this.state().sceneId];return this.points().find(p=>this.pointAvailable(p)&&Math.hypot(x-sc.x-p.x,y-sc.y-p.y)<28);}
  openBook(point){
    if(this.busy||this.closing)return;
    this.closeMenu();
    this.modal=true;
    this.index=this.points().indexOf(point);
    this.discoveredSet.add(point.contentId);
    localStorage.setItem('discovered_points', JSON.stringify([...this.discoveredSet]));
    this.overlay.hidden=false;
    this.overlay.classList.remove('closing');
    this.fill();
    document.querySelector('#guide-close').focus();
  }
  closeBook(){if(!this.modal||this.closing)return;this.layout?.editor?.finishText();this.closing=true;this.overlay.classList.add('closing');setTimeout(()=>{this.overlay.hidden=true;this.overlay.classList.remove('closing');this.modal=false;this.closing=false;this.canvas.focus();},560);}
  turn(delta){if(this.closing)return;if(this.layout?.editor?.active){this.layout.editor.turn(delta);return;}this.index=Math.max(0,Math.min(this.points().length-1,this.index+delta));this.fill();}
  fill(){const point=this.points()[this.index],data=this.content.get(point.contentId)||{};this.book.dataset.contentId=point.contentId;document.querySelector('#title-area').textContent=data.title||'';document.querySelector('#text-area').textContent=data.text||'';const area=document.querySelector('#image-area');area.replaceChildren();if(data.image){const image=new Image();image.src=data.image;image.alt=data.title||'';area.append(image);}document.querySelector('#guide-prev').disabled=this.index===0;document.querySelector('#guide-next').disabled=this.index===this.points().length-1;document.querySelector('#page-number').textContent=`${this.index+1} / ${this.points().length}`;this.layout?.render(point.contentId);}
  register(contentId,data){this.content.set(contentId,{title:data.title||'',image:data.image||'',text:data.text||'',audio:data.audio||''});if(this.modal&&this.book.dataset.contentId===contentId)this.fill();}
  toggleIndex(){
    this.indexPanel.hidden = !this.indexPanel.hidden;
    if(!this.indexPanel.hidden) {
      this.panel.hidden = true;
      this.updateIndexPanel();
      this.clearInput();
    }
  }
  updateIndexPanel(){
    const content = document.querySelector('#index-content');
    content.innerHTML = '';
    let totalFound = 0, totalPoints = 0;
    const order = this.mapOrder;
    for(const [id, name] of order) {
      const points = DISCOVERY_POINTS[id] || [];
      if(points.length === 0) continue;
      const cat = document.createElement('div');
      cat.className = 'index-category';
      cat.innerHTML = `<span class="index-category-title">${name}</span>`;
      points.forEach((p, i) => {
        totalPoints++;
        const isFound = this.discoveredSet.has(p.contentId);
        if(isFound) totalFound++;
        const item = document.createElement('a');
        item.className = `index-item ${isFound ? '' : 'locked'}`;
        item.href = '#';
        item.textContent = isFound ? (this.content.get(p.contentId)?.title || `探索点 ${i+1}`) : `未发现 ${i+1}`;
        if(isFound) {
          item.onclick = (e) => {
            e.preventDefault();
            this.closeMenu();
            if(this.state().sceneId !== id) this.navigate(id);
            // Wait for scene transition if necessary, but for now just open
            setTimeout(() => {
              const targetPoint = (DISCOVERY_POINTS[id] || []).find(pt => pt.contentId === p.contentId);
              if(targetPoint) this.openBook(targetPoint);
            }, this.state().sceneId !== id ? 1500 : 0);
          };
        } else {
          item.onclick = (e) => e.preventDefault();
        }
        cat.appendChild(item);
      });
      content.appendChild(cat);
    }
    document.querySelector('#index-total-progress').textContent = `${totalFound}/${totalPoints}`;
  }
draw(ctx,time){
    this.time=time;const s=this.state(),sc=CONFIG.scenes[s.sceneId];
    const disabled=this.busy||this.modal||!!this.help?.open;
    document.querySelector('#toolbar').inert=disabled;
    document.querySelector('#toolbar').style.visibility=s.levelTransition.active?'hidden':'visible';
    document.querySelector('#discovery-index-button').style.visibility=s.levelTransition.active?'hidden':'visible';
    document.querySelector('#discovery-index-button').disabled=disabled;
    const chapter=['surface','cave'].includes(s.sceneId)?'karst':s.sceneId;document.querySelector('#back').disabled=CHAPTER_CONFIG.order.indexOf(chapter)<=0;
  if(this.busy)return;
  ctx.save();ctx.translate(-s.camera.x,-s.camera.y);
  let touchingPoint = null;
  const flowerMode=s.sceneId==='volcano'&&s.volcanoBackgroundMode>0;
  const actor=flowerMode?(s.volcanoFlowerPosition||s.player):s.player;
  for(const [i,p] of this.points().entries()){
    if(!this.pointAvailable(p))continue;
    const pulse=(Math.sin(time/1800*Math.PI*2+i)+1)/2,x=sc.x+p.x,y=sc.y+p.y+Math.sin(time/1800*Math.PI*2+i)*3;
    const dx=actor.x-x,dy=actor.y-y,dist=Math.hypot(dx,dy);
    const lizardMode=s.sceneId==='yardang'&&s.yardangLizard;
    const near=this.hover===p||dist<100,r=20+pulse*5+(near?8:0);
    let touching=false;
    if(s.sceneId==='surface'&&s.surfaceEffectEnabled&&s.karstMonkey){
      touching=Math.hypot(dx,dy+28)<=29;
    }else if(flowerMode){
      touching=dist<=35;
    }else if(lizardMode){
      const angle=s.yardangLizardAngle||0;
      const localX=dx*Math.cos(angle)+dy*Math.sin(angle);
      const localY=-dx*Math.sin(angle)+dy*Math.cos(angle);
      const gapX=Math.max(0,Math.abs(localX)-12);
      const gapY=Math.max(0,Math.abs(localY)-42);
      touching=Math.hypot(gapX,gapY)<=7;
    }else{
      const halfWidth=s.player.collider?.width? s.player.collider.width/2 : CONFIG.player.colliderWidth/2;
      const bodyHeight=CONFIG.player.colliderHeight;
      const gapX=Math.max(0,Math.abs(dx)-halfWidth),gapY=Math.max(0,Math.abs(dy)-bodyHeight);
      const triggerMargin=p.contentId==='danxia.1'?25:11;
      touching=Math.hypot(gapX,gapY)<=triggerMargin;
    }
    if(touching)touchingPoint=p;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.22,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,4.2+pulse*.6,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  if(touchingPoint){
    if(this.lastPointTriggered!==touchingPoint&&!this.modal&&!this.closing){
      this.openBook(touchingPoint);this.lastPointTriggered=touchingPoint;this.lastPointTriggerPosition={x:actor.x,y:actor.y};
    }
  }else if(this.lastPointTriggered&&this.lastPointTriggerPosition){
    const moved=Math.hypot(actor.x-this.lastPointTriggerPosition.x,actor.y-this.lastPointTriggerPosition.y);
    if(moved>=36){this.lastPointTriggered=null;this.lastPointTriggerPosition=null;}
  }
  // Keyboard-accessible hit targets follow the same camera coordinates as the glow.
const access=document.querySelector('#discovery-access');if(access.dataset.scene!==s.sceneId){access.replaceChildren();access.dataset.scene=s.sceneId;for(const [i,p]of this.points().entries()){const b=document.createElement('button');b.ariaLabel=`探索点 ${i+1}`;b.onclick=()=>{if(!this.paused&&!this.busy&&this.pointAvailable(p))this.openBook(p);};access.append(b);}}
[...access.children].forEach((b,i)=>{const p=this.points()[i],x=sc.x+p.x-s.camera.x,y=sc.y+p.y-s.camera.y;b.style.left=`${x/(CONFIG.viewHeight*16/9)*100}%`;b.style.top=`${y/CONFIG.viewHeight*100}%`;b.hidden=disabled||!this.pointAvailable(p)||x<0||x>CONFIG.viewHeight*16/9||y<0||y>CONFIG.viewHeight;});
}
}
