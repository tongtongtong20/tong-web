// Shared read-only renderer and local persistence. Editing tools load only via ?editor=1.
class GuidePages {
  static key='landform-guide-layout-v1';
  static ids=CHAPTER_CONFIG.order.flatMap(id=>id==='karst'?['surface','cave']:[id]).flatMap(id=>DISCOVERY_POINTS[id].map(p=>p.contentId));
  static empty(){return {version:2,pages:{}};}
  static validate(value){
    if(!value||![1,2].includes(value.version)||!value.pages||typeof value.pages!=='object'||Array.isArray(value.pages))throw Error('不是有效的图鉴 JSON（需要 version: 1 和 pages）。');
    if(value.version===1){
value=structuredClone(value);value.version=2;
for(const page of Object.values(value.pages)){
if(!page||!Array.isArray(page.left)||!Array.isArray(page.right))throw Error("旧版页面数据不完整");
page.items=['left','right'].flatMap((side,index)=>(page[side]||[]).map(item=>({...item,x:index*.5+.045+item.x*.41,y:.09+item.y*.77,w:item.w*.41,h:item.h*.77,fontSize:(item.fontSize||24)*.82,rotation:0})));delete page.left;delete page.right;
}
}
const result=this.empty(),seen=new Set();
    for(const [id,page] of Object.entries(value.pages)){
      if(!this.ids.includes(id))throw Error('未知页面：'+id);
      if(!page||!Array.isArray(page.items))throw Error(id+' 缺少左右页。');
      result.pages[id]={items:[]};
      for(const side of ['items']){
        if(page[side].length>100)throw Error('每页最多 100 个元素。');
        for(const item of page[side]){
          if(!item||!['text','image'].includes(item.type)||typeof item.id!=='string'||seen.has(item.id))throw Error('元素类型或 ID 无效。');
          seen.add(item.id);
          for(const k of ['x','y','w','h'])if(!Number.isFinite(item[k]))throw Error('元素边界无效。');
          if(item.x<0||item.y<0||item.w<.005||item.h<.005||item.x+item.w>1.00001||item.y+item.h>1.00001)throw Error('元素超出书页安全区域。');
          const clean={id:item.id,type:item.type,x:item.x,y:item.y,w:item.w,h:item.h,rotation:Number.isFinite(item.rotation)?item.rotation%360:0};
          if(item.type==='text'){
            if(typeof item.text!=='string'||item.text.length>20000)throw Error('文字内容无效或过长。');
            clean.text=item.text;clean.fontSize=Math.max(5,Math.min(80,Number(item.fontSize)||24));
            clean.color=/^#[\da-f]{6}$/i.test(item.color)?item.color:'#555348';
          }else{
            if(typeof item.src!=='string'||!/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(item.src))throw Error('图片需为内嵌的 PNG、JPEG、GIF 或 WebP。');
            if(item.src.length>16*1024*1024)throw Error('单张图片过大，请使用 10 MB 以内的素材。');
            clean.src=item.src;clean.name=String(item.name||'').slice(0,200);
          }
          result.pages[id][side].push(clean);
        }
      }
    }
    return result;
  }
  constructor(ui){
    this.ui=ui;this.data=GuidePages.empty();this.revision=0;this.savedRevision=0;
    this.db=null;this.id=null;this.editor=null;this.surfaces={};
    for(const side of ['items']){
      const el=document.createElement('div');el.className='guide-layout';el.dataset.side=side;
      ui.book.append(el);this.surfaces[side]=el;
    }
    this.ready=this.load();
    this.resizeObserver=new ResizeObserver(()=>this.scaleText());this.resizeObserver.observe(ui.book);
    if(new URLSearchParams(location.search).get('editor')==='1'){
      const link=document.createElement('link');link.rel='stylesheet';link.href='guide-editor.css';document.head.append(link);
      const script=document.createElement('script');script.src='guide-editor.js';
      script.onload=async()=>{await this.ready;this.editor=new GuideEditor(this);};document.head.append(script);
    }
  }
  async load(){
    try{
      this.db=await new Promise((resolve,reject)=>{
        const request=indexedDB.open(GuidePages.key,1);
        request.onupgradeneeded=()=>request.result.createObjectStore('documents');
        request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      });
      const data=await new Promise((resolve,reject)=>{const r=this.db.transaction('documents').objectStore('documents').get('book');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
      if(data)this.data=GuidePages.validate(data);
      else {const fallback=localStorage.getItem(GuidePages.key);if(fallback)this.data=GuidePages.validate(JSON.parse(fallback));}
    }catch(error){
      this.loadError=error.message;
      try{const fallback=localStorage.getItem(GuidePages.key);if(fallback)this.data=GuidePages.validate(JSON.parse(fallback));}catch(e){this.loadError=e.message;}
    }
    const bundled=globalThis.LANDFORM_BUNDLED_GUIDE;
    if(bundled&&(!this.data||!Object.values(this.data.pages||{}).some(page=>page.items?.length)))this.data=GuidePages.validate(bundled);
    if(this.id)this.render(this.id);
  }
  async save(){
    const revision=this.revision,copy=structuredClone(this.data);
    try{
      if(this.db)await new Promise((resolve,reject)=>{
        const tx=this.db.transaction('documents','readwrite');tx.objectStore('documents').put(copy,'book');
        tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('保存被中断'));
      });
      else localStorage.setItem(GuidePages.key,JSON.stringify(copy));
      this.savedRevision=Math.max(this.savedRevision,revision);this.editor?.status('已保存到本机');return true;
    }catch(error){this.editor?.status('保存失败：'+error.message+'；请导出 JSON 备份。',true);return false;}
  }
  changed(){this.revision++;return this.save();}
  scaleText(){
    for(const side of ['items']){
      const width=this.surfaces[side].clientWidth;
      for(const el of this.surfaces[side].querySelectorAll('[data-font-size]'))el.style.fontSize=(Number(el.dataset.fontSize)*width/800)+'px';
    }
  }
  render(id){
    this.id=id;this.ui.book.dataset.contentId=id;
    const page=this.data.pages[id],custom=!!page||!!this.editor||!this.ui.content.get(id);
    this.ui.book.classList.toggle('has-layout',custom);
    for(const side of ['items']){
      const surface=this.surfaces[side];surface.replaceChildren();
      for(const item of page?.[side]||[]){
        const el=document.createElement('div');el.className='guide-element';el.dataset.id=item.id;el.dataset.type=item.type;
        Object.assign(el.style,{left:item.x*100+'%',top:item.y*100+'%',width:item.w*100+'%',height:item.h*100+'%',transform:`rotate(${item.rotation||0}deg)`});
        if(item.type==='text'){
          const text=document.createElement('div');text.className='element-text';text.textContent=item.text;text.dataset.fontSize=item.fontSize;text.style.color=item.color;el.append(text);
        }else{const image=new Image();image.src=item.src;image.alt=item.name||'';image.draggable=false;el.append(image);}
        surface.append(el);
      }
    }
    this.scaleText();this.editor?.decorate();
  }
  handleKey(e){return this.editor?.handleKey(e)||false;}
}
globalThis.GuidePages=GuidePages;
