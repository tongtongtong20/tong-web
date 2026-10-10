// Homepage document. Version 1 marker documents are backed up before migration.
class WorldMapStore {
  static chapters=[['glacier','冰川地貌'],['danxia','丹霞地貌'],['coast','海峡地貌'],['loess','黄土地貌'],['volcano','火山地貌'],['karst','喀斯特地貌'],['desert','沙漠地貌'],['yardang','雅丹地貌']];
  static iconPath='assets/world-map.png';
  static defaults(){return [
    {id:'china-map',type:'china-map',x:.25,y:.025,w:.5,h:.79,rotation:0,opacity:1},
    {id:'start-explore',type:'start',x:.425,y:.875,w:.15,h:.06,rotation:0,opacity:1,text:'开始探索',fontSize:28,color:'#F5F2E9'}
  ];}
  static empty(){return {version:2,width:1920,height:1080,background:null,elements:this.defaults(),landforms:{}};}
  static glowDefaults={enabled:true,color:'#F5F2E9',intensity:.6,spread:2,blur:3,duration:1.8};
  static appearance(data,region){return {color:region.color,...data.landforms?.[region.id],glow:{...this.glowDefaults,...data.landforms?.[region.id]?.glow}};}
  static validateLandforms(input={}){
    if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length>1000)throw Error('地貌设置无效');
    const result={},color=value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value);
    for(const [id,value] of Object.entries(input)){
      if(!/^[a-z][a-z0-9-]{0,99}$/.test(id)||!value||typeof value!=='object'||Array.isArray(value))throw Error('地貌色块 ID 或配置无效');
      if(globalThis.ChinaMapAsset&&!ChinaMapAsset.regions.some(r=>r.id===id))throw Error('地貌色块 ID 不存在：'+id);
      const clean={};if(value.color!==undefined){if(!color(value.color))throw Error('地貌颜色需为六位十六进制颜色');clean.color=value.color;}
      if(value.glow!==undefined){
        if(!value.glow||typeof value.glow!=='object'||Array.isArray(value.glow))throw Error('悬停发光配置无效');
        const glow={...this.glowDefaults,...value.glow};
        if(typeof glow.enabled!=='boolean'||!color(glow.color))throw Error('发光开关或颜色无效');
        for(const [key,min,max] of [['intensity',0,1],['spread',0,12],['blur',0,16],['duration',.6,6]])if(!Number.isFinite(glow[key])||glow[key]<min||glow[key]>max)throw Error('发光参数超出范围：'+key);
        clean.glow=Object.fromEntries(Object.keys(this.glowDefaults).map(k=>[k,glow[k]]));
      }
      result[id]=clean;
    }
    return result;
  }
  static migrate(input){
    if(input?.version!==1)return input;
    return {...input,version:2,elements:[...input.elements.filter(e=>e.type==='text'||e.type==='image'),...this.defaults()]};
  }
  static media(src){return typeof src==='string'&&src.length<=16*1024*1024&&/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(src);}
  static validate(input){
    if(!input||![1,2].includes(input.version)||input.width!==1920||input.height!==1080||!Array.isArray(input.elements)||input.elements.length>250)throw Error('无效的首页配置，需要1920×1080画布。');
    input=this.migrate(input);
    const result={...this.empty(),elements:[]},ids=new Set();
    result.landforms=this.validateLandforms(input.landforms);
    if(input.background){if(!this.media(input.background))throw Error('背景图片数据无效');result.background=input.background;}
    for(const e of input.elements){
      if(!e||!['text','image','china-map','start'].includes(e.type)||typeof e.id!=='string'||!e.id||ids.has(e.id))throw Error('元素类型或 ID 无效');ids.add(e.id);
      for(const k of ['x','y','w','h','rotation','opacity'])if(!Number.isFinite(e[k]))throw Error('元素位置或样式无效');
      if(e.x<0||e.y<0||e.w<.005||e.h<.005||e.x+e.w>1.000001||e.y+e.h>1.000001||e.opacity<0||e.opacity>1)throw Error('元素超出画布或透明度无效');
      const clean={id:e.id,type:e.type,x:e.x,y:e.y,w:e.w,h:e.h,rotation:e.rotation,opacity:e.opacity};
      if(e.type==='image'||e.icon){const src=e.type==='image'?e.src:e.icon;if(!this.media(src))throw Error('素材需为内嵌 PNG、JPEG、WebP 或 GIF');clean[e.type==='image'?'src':'icon']=src;}
      if(e.type==='text'||e.type==='start'){
        if(typeof e.text!=='string'||e.text.length>20000)throw Error('文字内容无效');
        clean.text=e.text;clean.fontSize=Math.max(10,Math.min(180,Number(e.fontSize)||36));clean.color=/^#[\da-f]{6}$/i.test(e.color)?e.color:'#F5F2E9';
      }
      if(e.type==='marker'){if(!this.chapters.some(([id])=>id===e.chapter))throw Error('标记绑定的章节不存在');clean.chapter=e.chapter;}
      result.elements.push(clean);
    }
    for(const type of ['china-map','start'])if(result.elements.filter(e=>e.type===type).length!==1)throw Error('首页需保留一个中国地图和一个开始探索按钮。');
    return result;
  }
  static async readImage(file){
    if(!file||!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>10*1024*1024)throw Error('请选择 10 MB 以内的 PNG、JPEG、WebP 或 GIF');
    const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
    const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('图片无法解码'));img.src=src;});
    return {src,width:img.naturalWidth,height:img.naturalHeight};
  }
  constructor(){this.data=WorldMapStore.empty();this.revision=0;this.savedRevision=0;this.ready=this.load();}
  async load(){
    this.db=await new Promise((resolve,reject)=>{const r=indexedDB.open('landform-world-map-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('documents');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    const data=await new Promise((resolve,reject)=>{const r=this.db.transaction('documents').objectStore('documents').get('map');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    if(data){
      if(data.version===1)await new Promise((resolve,reject)=>{const t=this.db.transaction('documents','readwrite');t.objectStore('documents').put(data,'map-v1-backup');t.oncomplete=resolve;t.onerror=()=>reject(t.error);});
      this.data=WorldMapStore.validate(data);
    }
  }
  async save(){
    const revision=++this.revision,copy=structuredClone(this.data);await this.ready;
    await new Promise((resolve,reject)=>{const t=this.db.transaction('documents','readwrite');t.objectStore('documents').put(copy,'map');t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('保存中断'));});
    this.savedRevision=Math.max(this.savedRevision,revision);
    this.broadcast()?.postMessage({saved:true});
  }
  broadcast(){if(typeof BroadcastChannel==='undefined')return null;return this.channel??=new BroadcastChannel('landform-home-document');}
  subscribe(callback){
    // Refresh only the homepage document. No level, progress, audio, or camera state is replaced.
    let pending=Promise.resolve();
    const reload=()=>{pending=pending.catch(()=>{}).then(async()=>{
      await this.ready;const value=await new Promise((resolve,reject)=>{const r=this.db.transaction('documents').objectStore('documents').get('map');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
      if(value){const next=WorldMapStore.validate(value);if(JSON.stringify(next)!==JSON.stringify(this.data)){this.data=next;callback();}}
    }).catch(error=>console.error('首页配置同步失败',error));};
    const channel=this.broadcast();if(channel)channel.onmessage=reload;
    addEventListener('focus',reload);return reload;
  }
}
globalThis.WorldMapStore=WorldMapStore;
