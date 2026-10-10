// Developer-only direct manipulation. Model positions are normalized to each safe page area.
class GuideEditor {
  constructor(layout){
    this.layout=layout;this.ui=layout.ui;this.selection=null;this.side='items';this.preview=false;this.undoStack=[];this.redoStack=[];
    this.launch=document.createElement('button');this.launch.id='editor-launch';this.launch.textContent='图鉴编辑器';const home=document.createElement('a');home.id='editor-home';home.href='index.html';home.textContent='返回首页';home.style.cssText='position:absolute;left:2%;bottom:3%;z-index:5;color:#F5F2E9;font:14px sans-serif';document.querySelector('#stage').append(home);document.querySelector('#stage').append(this.launch);
    this.launch.onclick=()=>{if(!this.ui.busy)this.ui.openBook(this.ui.points()[0]);};
    this.panel=document.createElement('div');this.panel.id='guide-editor-tools';this.panel.setAttribute('aria-label','图鉴编辑工具');
    this.panel.innerHTML=`<div class="editor-row"><strong>图鉴编辑</strong><a href="index.html" style="color:inherit">返回首页</a><a href="audio-editor.html?dev=1" style="color:inherit">Audio Editor</a><select id="editor-page" aria-label="选择图鉴页面"></select><span>整本书自由排版</span><button data-action="text">文字</button><button data-action="media">图片 / 透明贴纸 / GIF</button><button data-action="preview">实时预览</button></div><div class="editor-row"><button data-action="undo">撤销</button><button data-action="redo">重做</button><button data-action="up">上移一层</button><button data-action="down">下移一层</button><button data-action="delete">删除</button><label>字号 <input id="editor-font" type="number" min="10" max="80" value="24" aria-label="字号"></label><input id="editor-color" type="color" value="#555348" aria-label="文字颜色"><button data-action="save">保存</button><button data-action="import">导入 JSON</button><button data-action="export">导出 JSON</button><span id="editor-status" role="status">自动保存到本机</span></div><small>点击选择 · 拖动排版 · 右下角缩放 · 顶部圆点旋转 · 双击编辑文字 · Ctrl+Z / Ctrl+Shift+Z 撤销重做</small><input id="editor-media" type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden multiple><input id="editor-json" type="file" accept=".json,application/json" hidden>`;
    this.ui.overlay.append(this.panel);
    const names={danxia:'丹霞',glacier:'冰川',desert:'沙漠',surface:'喀斯特表层',cave:'喀斯特溶洞',yardang:'雅丹',coast:'海峡',loess:'黄土',volcano:'火山'};
    this.picker=this.panel.querySelector('#editor-page');
    for(const id of GuidePages.ids){const option=document.createElement('option');option.value=id;const [scene,index]=id.split('.');option.textContent=names[scene]+' · 探索点 '+index;this.picker.append(option);}
    this.picker.onchange=()=>this.open(this.picker.value);
    this.panel.addEventListener('click',e=>{const action=e.target.closest('[data-action]')?.dataset.action;if(action)this.action(action);});
    this.panel.querySelector('#editor-media').onchange=async e=>{const files=[...e.target.files];e.target.value='';await this.addFiles(files);};
    this.panel.querySelector('#editor-json').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(file)await this.importFile(file);};
    this.panel.querySelector('#editor-font').onchange=e=>this.setTextStyle('fontSize',Math.max(10,Math.min(80,Number(e.target.value)||24)));
    this.panel.querySelector('#editor-color').onchange=e=>this.setTextStyle('color',e.target.value);
    for(const [side,surface] of Object.entries(layout.surfaces)){
      surface.addEventListener('pointerdown',e=>this.pointerDown(e,side));
      surface.addEventListener('dblclick',e=>this.editText(e));
      surface.addEventListener('dragover',e=>{if(!this.preview){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
      surface.addEventListener('drop',e=>{if(this.preview)return;e.preventDefault();const r=surface.getBoundingClientRect();this.side=side;this.addFiles([...e.dataTransfer.files],{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height});});
    }
    addEventListener('beforeunload',e=>{if(layout.savedRevision<layout.revision){e.preventDefault();e.returnValue='';}});
    this.observer=new MutationObserver(()=>{this.launch.hidden=this.ui.modal;});this.observer.observe(this.ui.overlay,{attributes:true,attributeFilter:['hidden']});
    if(layout.id)layout.render(layout.id);
    if(layout.loadError)this.status('本机数据读取异常：'+layout.loadError+'；可导入 JSON 恢复。',true);
    globalThis.guideEditor=this;
  }
  get active(){return this.ui.modal;}
  status(message,error=false){const el=this.panel.querySelector('#editor-status');el.textContent=message;el.classList.toggle('error',error);}
  snapshot(){return JSON.stringify(this.layout.data);}
  checkpoint(before){if(before===this.snapshot())return;this.undoStack.push(before);if(this.undoStack.length>60)this.undoStack.shift();this.redoStack=[];this.layout.changed();this.decorate();}
  page(){return this.layout.data.pages[this.layout.id]??={items:[]};}
  find(){for(const side of ['items']){const items=this.layout.data.pages[this.layout.id]?.[side]||[],index=items.findIndex(i=>i.id===this.selection);if(index>=0)return {side,items,index,item:items[index]};}return null;}
  open(id){this.finishText();this.selection=null;this.layout.render(id);}
  turn(delta){const index=GuidePages.ids.indexOf(this.layout.id);this.open(GuidePages.ids[Math.max(0,Math.min(GuidePages.ids.length-1,index+delta))]);}
  decorate(){
    const selected=this.find();this.picker.value=this.layout.id;
    this.ui.book.classList.toggle('editing-layout',!this.preview);
    this.panel.querySelector('[data-action="preview"]').textContent=this.preview?'返回编辑':'实时预览';
    this.panel.querySelector('[data-action="undo"]').disabled=!this.undoStack.length;
    this.panel.querySelector('[data-action="redo"]').disabled=!this.redoStack.length;
    for(const action of ['up','down','delete'])this.panel.querySelector(`[data-action="${action}"]`).disabled=!selected||this.preview;
    for(const action of ['text','media'])this.panel.querySelector(`[data-action="${action}"]`).disabled=this.preview;
    for(const input of this.panel.querySelectorAll('#editor-font,#editor-color'))input.disabled=selected?.item.type!=='text'||this.preview;
    if(selected?.item.type==='text'){this.panel.querySelector('#editor-font').value=selected.item.fontSize;this.panel.querySelector('#editor-color').value=selected.item.color;}
    for(const [side,surface]of Object.entries(this.layout.surfaces)){
      surface.classList.toggle('active-page',side===this.side&&!this.preview);
      for(const el of surface.children){
        const isSelected=el.dataset.id===this.selection&&!this.preview;
        el.classList.toggle('selected',isSelected);
        if(!isSelected){el.querySelector('.resize-handle')?.remove();el.querySelector('.rotate-handle')?.remove();}
        if(isSelected&&!el.querySelector('.resize-handle')){const handle=document.createElement('span');handle.className='resize-handle';handle.title='拖动缩放';el.append(handle);const rotate=document.createElement('span');rotate.className='rotate-handle';rotate.title='拖动旋转';el.append(rotate);}
      }
    }
    const index=GuidePages.ids.indexOf(this.layout.id);
    document.querySelector('#guide-prev').disabled=index<=0;document.querySelector('#guide-next').disabled=index>=GuidePages.ids.length-1;
    document.querySelector('#page-number').textContent=(index+1)+' / '+GuidePages.ids.length;
  }
  action(action){
    this.finishText();
    if(action==='text'){const before=this.snapshot();const item={id:crypto.randomUUID(),type:'text',x:.08,y:.1,w:.32,h:.22,rotation:0,text:'双击编辑文字',fontSize:24,color:'#555348'};this.page()[this.side].push(item);this.selection=item.id;this.checkpoint(before);this.layout.render(this.layout.id);return;}
    if(action==='media'){this.panel.querySelector('#editor-media').click();return;}
    if(action==='import'){this.panel.querySelector('#editor-json').click();return;}
    if(action==='save'){this.layout.save();return;}
    if(action==='export'){this.exportJSON();return;}
    if(action==='preview'){this.preview=!this.preview;this.layout.render(this.layout.id);return;}
    if(action==='undo'||action==='redo'){
      const from=action==='undo'?this.undoStack:this.redoStack,to=action==='undo'?this.redoStack:this.undoStack;if(!from.length)return;
      to.push(this.snapshot());this.layout.data=JSON.parse(from.pop());this.selection=null;this.layout.changed();this.layout.render(this.layout.id);return;
    }
    const selected=this.find();if(!selected)return;const before=this.snapshot(),{items,index}=selected;
    if(action==='delete'){items.splice(index,1);this.selection=null;}
    if(action==='up'&&index<items.length-1)[items[index],items[index+1]]=[items[index+1],items[index]];
    if(action==='down'&&index>0)[items[index],items[index-1]]=[items[index-1],items[index]];
    this.checkpoint(before);this.layout.render(this.layout.id);
  }
  setTextStyle(key,value){const s=this.find();if(s?.item.type!=='text')return;const before=this.snapshot();s.item[key]=value;this.checkpoint(before);this.layout.render(this.layout.id);}
  finishText(){const editing=this.ui.book.querySelector('[contenteditable="true"]');if(editing)editing.blur();}
  editText(e){
    if(this.preview)return;const text=e.target.closest('.element-text')||e.target.closest('.guide-element')?.querySelector('.element-text');if(!text)return;
    const el=text.closest('.guide-element');this.selection=el.dataset.id;const selected=this.find(),before=this.snapshot();
    text.contentEditable='true';text.spellcheck=false;text.focus();this.decorate();
    text.oninput=()=>{selected.item.text=text.innerText.slice(0,20000);this.layout.changed();};
    text.onpaste=event=>{event.preventDefault();const value=event.clipboardData.getData('text/plain');document.execCommand('insertText',false,value);};
    text.onblur=()=>{selected.item.text=text.innerText.slice(0,20000);text.contentEditable='false';text.onblur=null;this.checkpoint(before);this.layout.render(this.layout.id);};
  }
  pointerDown(e,side){
    if(this.preview||e.button!==0||e.target.closest('[contenteditable="true"]'))return;
    const targetId=e.target.closest('.guide-element')?.dataset.id,resize=e.target.classList.contains('resize-handle'),rotate=e.target.classList.contains('rotate-handle');
    this.finishText();this.side=side;const el=[...this.layout.surfaces[side].children].find(el=>el.dataset.id===targetId);
    if(!el){this.selection=null;this.decorate();return;}
    this.selection=el.dataset.id;this.decorate();
    const selected=this.find(),item=selected.item,before=this.snapshot(),initial={...item},r=this.layout.surfaces[side].getBoundingClientRect(),startX=e.clientX,startY=e.clientY;
    el.setPointerCapture(e.pointerId);e.preventDefault();
    const move=event=>{
      const wx=event.clientX-startX,wy=event.clientY-startY,angle=(initial.rotation||0)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
      const dx=(resize?wx*cos+wy*sin:wx)/r.width,dy=(resize?-wx*sin+wy*cos:wy)/r.height;
      if(rotate){const cx=r.left+(initial.x+initial.w/2)*r.width,cy=r.top+(initial.y+initial.h/2)*r.height;item.rotation=(initial.rotation||0)+(Math.atan2(event.clientY-cy,event.clientX-cx)-Math.atan2(startY-cy,startX-cx))*180/Math.PI;}else if(resize){
        if(item.type==='image'){
          const scale=Math.max(.05,Math.min(Math.max(1+dx/initial.w,1+dy/initial.h),(1-item.x)/initial.w,(1-item.y)/initial.h));
          item.w=Math.max(.02,initial.w*scale);item.h=Math.max(.02,initial.h*scale);
        }else{item.w=Math.max(.04,Math.min(1-item.x,initial.w+dx));item.h=Math.max(.04,Math.min(1-item.y,initial.h+dy));}
      }else{item.x=Math.max(0,Math.min(1-item.w,initial.x+dx));item.y=Math.max(0,Math.min(1-item.h,initial.y+dy));}
      if(resize){const dw=(item.w-initial.w)*r.width,dh=(item.h-initial.h)*r.height;item.x=Math.max(0,Math.min(1-item.w,initial.x+(cos*dw-sin*dh-dw)/(2*r.width)));item.y=Math.max(0,Math.min(1-item.h,initial.y+(sin*dw+cos*dh-dh)/(2*r.height)));}
      Object.assign(el.style,{left:item.x*100+'%',top:item.y*100+'%',width:item.w*100+'%',height:item.h*100+'%',transform:`rotate(${item.rotation||0}deg)`});
    };
    const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',cancel);this.checkpoint(before);};
    const cancel=()=>{Object.assign(item,initial);end();this.layout.render(this.layout.id);};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',cancel);
  }
  async addFiles(files,position){
    const id=this.layout.id,side=this.side;
    try{
      const items=[];
      for(const file of files){
        if(!['image/png','image/jpeg','image/gif','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('请选择 10 MB 以内的 PNG、JPEG、GIF 或 WebP。');
        const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
        const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('图片无法读取'));image.src=src;});
        const r=this.layout.surfaces[side].getBoundingClientRect();let w=.5,h=w*r.width/r.height*image.naturalHeight/image.naturalWidth;
        if(h>.7){w*=.7/h;h=.7;}w=Math.max(.02,w);h=Math.max(.02,h);
        items.push({id:crypto.randomUUID(),type:'image',x:Math.max(0,Math.min(1-w,position?.x??.15)),y:Math.max(0,Math.min(1-h,position?.y??.15)),w,h,src,name:file.name});
      }
      if(!items.length)return;
      const before=this.snapshot(),page=this.layout.data.pages[id]??={items:[]};
      if(page[side].length+items.length>100)throw Error('每页最多 100 个元素。');
      page[side].push(...items);this.selection=items.at(-1).id;this.checkpoint(before);this.layout.render(this.layout.id);
    }catch(error){this.status(error.message,true);}
  }
  async importFile(file){
    try{
      if(file.size>64*1024*1024)throw Error('JSON 文件过大（最多 64 MB）。');
      const value=GuidePages.validate(JSON.parse(await file.text())),before=this.snapshot();
      this.layout.data=value;this.selection=null;this.checkpoint(before);this.layout.render(this.layout.id);
    }catch(error){this.status('导入失败，原内容未改变：'+error.message,true);}
  }
  exportJSON(){
    const blob=new Blob([JSON.stringify(this.layout.data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='landform-guide.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.status('已导出 JSON（包含图片和 GIF）');
  }
  handleKey(e){
    if(!this.active)return false;
    if(e.code==='Tab'){e.stopImmediatePropagation();return true;}
    if(e.target.closest('input,select,[contenteditable="true"]')){if(e.code==='Escape')this.finishText();e.stopImmediatePropagation();return true;}
    if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY','KeyS'].includes(e.code)){
      e.preventDefault();this.action(e.code==='KeyS'?'save':e.code==='KeyY'||e.shiftKey?'redo':'undo');e.stopImmediatePropagation();return true;
    }
    if(!this.preview&&['Delete','Backspace'].includes(e.code)){e.preventDefault();this.action('delete');e.stopImmediatePropagation();return true;}
    return false;
  }
}
