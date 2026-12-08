// One shared coordinate transform for the player map and the independent editor.
class WorldMapView {
  constructor(container,{select=()=>{},start=()=>{},change=()=>{},view={},editing=false}={}){
    this.container=container;this.select=select;this.start=start;this.change=change;this.editing=editing;
    this.view={cx:.5,cy:.5,zoom:1,selected:null,...view};
    this.layer=document.createElement('div');this.layer.className='wm-world';container.append(this.layer);
    this.data=WorldMapStore.empty();
    if(this.editing){
    container.addEventListener('wheel',e=>{if(!this.editing)return;if(e.target.closest('.wm-card,.wm-entry-menu'))return;e.preventDefault();this.zoom(this.view.zoom*Math.exp(-e.deltaY*.001),e.clientX,e.clientY);},{passive:false});
    container.addEventListener('pointerdown',e=>{
      if(!this.editing||e.button!==0||e.target.closest('.wm-card,.wm-controls,.wm-entry-menu')||e.target.closest('.wm-item')&&(this.editing||e.target.closest('[data-type="start"]')))return;
      const {cx,cy}=this.view,x=e.clientX,y=e.clientY,scale=this.scale;
      container.setPointerCapture(e.pointerId);
      const move=ev=>{this.view.cx=Math.max(-.5,Math.min(1.5,cx-(ev.clientX-x)/(1920*scale)));this.view.cy=Math.max(-.5,Math.min(1.5,cy-(ev.clientY-y)/(1080*scale)));this.apply();};
      const end=()=>{container.removeEventListener('pointermove',move);container.removeEventListener('pointerup',end);container.removeEventListener('pointercancel',end);this.change(this.view);};
      container.addEventListener('pointermove',move);container.addEventListener('pointerup',end);container.addEventListener('pointercancel',end);
    });
    }
    this.observer=new ResizeObserver(()=>this.apply());this.observer.observe(container);
  }
  point(clientX,clientY){const r=this.container.getBoundingClientRect();return {x:(clientX-r.left-this.offsetX)/(1920*this.scale),y:(clientY-r.top-this.offsetY)/(1080*this.scale)};}
  zoom(value,clientX,clientY){
    const r=this.container.getBoundingClientRect(),px=clientX??r.left+r.width/2,py=clientY??r.top+r.height/2,before=this.point(px,py);
    this.view.zoom=Math.max(.25,Math.min(4,value));this.apply();const after=this.point(px,py);
    this.view.cx+=before.x-after.x;this.view.cy+=before.y-after.y;this.apply();this.change(this.view);
  }
  apply(){
    const w=this.container.clientWidth,h=this.container.clientHeight;if(!w||!h)return;
    this.scale=Math.min(w/1920,h/1080)*this.view.zoom*(this.editing?.9:1);this.offsetX=w/2-this.view.cx*1920*this.scale;this.offsetY=h/2-this.view.cy*1080*this.scale;
    if(this.editing)this.layer.style.transform=`translate(${this.offsetX}px,${this.offsetY}px) scale(${this.scale})`;
    else{
      Object.assign(this.layer.style,{width:1920*this.scale+'px',height:1080*this.scale+'px',left:this.offsetX+'px',top:this.offsetY+'px',transform:'none'});
      for(const item of this.data.elements){const el=this.items?.get(item.id);if(el&&['start','text'].includes(item.type))el.style.fontSize=item.fontSize*this.scale+'px';}
    }
    this.onTransform?.();
  }
  render(data){
    this.data=data;this.layer.classList.toggle('wm-editing',this.editing);this.layer.classList.toggle('wm-static-home',!this.editing);
    this.items??=new Map();
    if(this.editing&&data.background){
      if(!this.background){this.background=new Image();this.background.className='wm-background';this.background.draggable=false;this.layer.prepend(this.background);}
      if(this.backgroundSource!==data.background){this.background.src=data.background;this.backgroundSource=data.background;}
    }else{this.background?.remove();this.background=null;this.backgroundSource=null;}
    const elements=this.editing?data.elements:data.elements.filter(item=>['china-map','start'].includes(item.type));
    const ids=new Set(elements.map(item=>item.id));
    for(const [id,el] of this.items)if(!ids.has(id)){el.remove();this.items.delete(id);}
    let previous=this.background;
    for(const item of elements){
      let el=this.items.get(item.id);
      if(el&&el.dataset.type!==item.type){el.remove();this.items.delete(item.id);el=null;}
      if(!el){
        el=document.createElement(item.type==='start'?'button':'div');el.className='wm-item';el.dataset.id=item.id;el.dataset.type=item.type;
        if(item.type==='china-map'){const img=new Image();img.src='assets/china-home-small.webp';img.alt='中国地貌分布示意地图';img.draggable=false;el.append(img);}
        else if(item.type==='text'){const text=document.createElement('div');text.className='wm-text';el.append(text);}
        else if(item.type==='start'){el.classList.add('wm-start');el.setAttribute('aria-label','开始探索');el.onclick=()=>{if(!this.editing)this.start();};}
        this.items.set(item.id,el);
      }
      const anchor=previous?previous.nextSibling:this.layer.firstChild;
      if(anchor!==el)this.layer.insertBefore(el,anchor);
      previous=el;
      const signature=JSON.stringify(item);
      if(el.itemSignature!==signature){
        el.itemSignature=signature;this.position(el,item);
        if(item.type==='start'||item.type==='text'){
          const text=item.type==='text'?el.querySelector('.wm-text'):el;
          text.textContent=item.text;text.style.fontSize=item.fontSize+'px';text.style.color=item.color;
        }else if(item.type!=='china-map'){
          const src=item.src||item.icon;
          if(src){let img=el.querySelector('img');if(!img){img=new Image();img.alt='';img.draggable=false;el.append(img);}if(img.getAttribute('src')!==src)img.src=src;}
        }
      }

    }
    if(this.editing)this.markSelection();this.apply();
  }
  position(el,item){if(!this.editing){Object.assign(el.style,{left:item.x*100+'%',top:item.y*100+'%',width:item.w*100+'%',height:item.h*100+'%',opacity:item.opacity,transform:item.rotation?`rotate(${item.rotation}deg)`:'none'});return;}Object.assign(el.style,{left:item.x*1920+'px',top:item.y*1080+'px',width:item.w*1920+'px',height:item.h*1080+'px',opacity:item.opacity,transform:`rotate(${item.rotation}deg)`});}
  markSelection(){for(const el of this.layer.querySelectorAll('.wm-item'))el.classList.toggle('wm-selected',el.dataset.id===this.view.selected);}
}
globalThis.WorldMapView=WorldMapView;
