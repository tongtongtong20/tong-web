(() => {
const $=s=>document.querySelector(s);if(new URLSearchParams(location.search).get('dev')!=='1'){$('#denied').hidden=false;return;}$('#editor').hidden=false;
const store=new WorldMapStore(),view=new WorldMapView($('#map-canvas'),{editing:true});
view.editing=true;let selected=null,history=[],future=[],preview=false,fileAction=null,saving=Promise.resolve();
const status=message=>$('#status').textContent=message;
const current=()=>store.data.elements.find(e=>e.id===selected);
const snapshot=()=>JSON.stringify(store.data);
function remember(before=snapshot()){history.push(before);if(history.length>50)history.shift();future=[];}
function persist(){saving=saving.catch(()=>{}).then(()=>store.save()).then(()=>status('已保存到当前浏览器；可导出 JSON 备份。')).catch(e=>status('保存失败：'+e.message));return saving;}
function changed(){render();persist();}
function mutate(fn){if(preview)return;remember();fn();changed();}
function render(){view.view.selected=selected;view.render(store.data);view.layer.querySelector('.wm-guides')?.remove();const guides=document.createElement('div');guides.className='wm-guides';guides.innerHTML='<i class="horizontal"></i><i class="vertical"></i><i class="center"></i>';view.layer.append(guides);selection();}
function selection(){view.view.selected=selected;view.markSelection();for(const h of view.layer.querySelectorAll('.wm-handle'))h.remove();if(!preview&&current()){const el=[...view.layer.querySelectorAll('.wm-item')].find(el=>el.dataset.id===selected);for(const type of ['resize','rotate']){const handle=document.createElement('span');handle.className='wm-handle wm-'+type;handle.dataset.handle=type;el.append(handle);}}properties();}
function properties(){const e=current();for(const id of ['text','font','color'])$('#'+id).parentElement.hidden=!['text','start'].includes(e?.type);$('#opacity').parentElement.hidden=!e;$('#replace').disabled=e?.type!=='image';for(const id of ['forward','backward','delete'])$('#'+id).disabled=!e;$('#delete').disabled=!e||['china-map','start'].includes(e.type);$('#undo').disabled=!history.length||preview;$('#redo').disabled=!future.length||preview;
if(e){$('#opacity').value=e.opacity;if(['text','start'].includes(e.type)){$('#text').value=e.text;$('#font').value=e.fontSize;$('#color').value=e.color;}}
$('#layers').replaceChildren();for(const item of [...store.data.elements].reverse()){const b=document.createElement('button');b.textContent=item.type==='text'?(item.text||'空文字'):item.type==='china-map'?'中国地貌地图':item.type==='start'?'开始探索按钮':'图片 / 贴纸 / GIF';b.classList.toggle('selected',selected===item.id);b.onclick=()=>{selected=item.id;render();};$('#layers').append(b);}}
function add(type,extra={}){mutate(()=>{const e={id:crypto.randomUUID(),type,x:.4,y:.4,w:type==='marker'?.14:.2,h:type==='marker'?.08:.15,rotation:0,opacity:1,...extra};e.x=Math.max(0,Math.min(1-e.w,view.view.cx-e.w/2));e.y=Math.max(0,Math.min(1-e.h,view.view.cy-e.h/2));store.data.elements.push(e);selected=e.id;});}

$('#add-text').onclick=()=>add('text',{text:'',fontSize:36,color:'#F5F2E9'});

function pick(action){fileAction=action;$('#image-file').value='';$('#image-file').click();}
$('#background').onclick=()=>pick('background');$('#add-image').onclick=()=>pick('add');$('#replace').onclick=()=>pick(selected);
$('#image-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const image=await WorldMapStore.readImage(file);if(fileAction==='add'){const w=.25,h=Math.min(.7,w*1920/1080*image.height/image.width);add('image',{src:image.src,w,h:Math.max(.005,h)});}else mutate(()=>{if(fileAction==='background')store.data.background=image.src;else{const item=store.data.elements.find(i=>i.id===fileAction);if(item)item[item.type==='marker'?'icon':'src']=image.src;}});}catch(err){status(err.message);}};
$('#clear-background').onclick=()=>mutate(()=>store.data.background=null);

for(const [id,key] of [['text','text'],['font','fontSize'],['color','color'],['opacity','opacity']])$('#'+id).onchange=e=>mutate(()=>{if(current())current()[key]=['fontSize','opacity'].includes(key)?+e.target.value:e.target.value;});
$('#delete').onclick=()=>mutate(()=>{store.data.elements=store.data.elements.filter(e=>e.id!==selected);selected=null;});
for(const [id,delta] of [['forward',1],['backward',-1]])$('#'+id).onclick=()=>mutate(()=>{const a=store.data.elements,i=a.findIndex(e=>e.id===selected),j=Math.max(0,Math.min(a.length-1,i+delta));if(i>=0)[a[i],a[j]]=[a[j],a[i]];});
$('#undo').onclick=()=>{if(!history.length)return;future.push(snapshot());store.data=JSON.parse(history.pop());changed();};$('#redo').onclick=()=>{if(!future.length)return;history.push(snapshot());store.data=JSON.parse(future.pop());changed();};
$('#save').onclick=persist;
$('#export').onclick=()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(store.data,null,2)],{type:'application/json'}));a.href=url;a.download='world-map.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('#import').onclick=()=>{$('#json-file').value='';$('#json-file').click();};$('#json-file').onchange=async e=>{if(!e.target.files[0])return;try{const data=WorldMapStore.validate(JSON.parse(await e.target.files[0].text()));mutate(()=>{store.data=data;selected=null;});}catch(err){status('导入失败，当前地图未改动：'+err.message);}};
$('#preview').onclick=async()=>{await persist();if(store.savedRevision!==store.revision)return;preview=true;$('#home-preview').hidden=false;$('#editor').inert=true;$('#home-preview iframe').src='index.html?homePreview=1';};
$('#preview-exit').onclick=()=>{preview=false;$('#home-preview').hidden=true;$('#home-preview iframe').src='about:blank';$('#editor').inert=false;};

$('#reset-view').onclick=()=>{Object.assign(view.view,{cx:.5,cy:.5,zoom:1});view.apply();};
$('#zoom-in').onclick=()=>view.zoom(view.view.zoom*1.2);$('#zoom-out').onclick=()=>view.zoom(view.view.zoom/1.2);
view.onTransform=()=>$('#canvas-metrics').textContent=`1920 × 1080 · ${Math.round(view.scale*100)}%（视图）`;
view.layer.addEventListener('pointerdown',e=>{
if(preview||e.button!==0||e.target.closest('[contenteditable=true]'))return;const el=e.target.closest('.wm-item');if(!el)return;e.stopPropagation();e.preventDefault();selected=el.dataset.id;const item=current(),before=snapshot(),start=view.point(e.clientX,e.clientY),original=structuredClone(item),mode=e.target.dataset.handle||'move';selection();const center={x:original.x+original.w/2,y:original.y+original.h/2},angle=p=>Math.atan2((p.y-center.y)*1080,(p.x-center.x)*1920)*180/Math.PI;
el.setPointerCapture(e.pointerId);
const move=ev=>{const p=view.point(ev.clientX,ev.clientY),dx=p.x-start.x,dy=p.y-start.y;
if(mode==='move'){item.x=Math.max(0,Math.min(1-item.w,original.x+dx));item.y=Math.max(0,Math.min(1-item.h,original.y+dy));}
else if(mode==='rotate')item.rotation=original.rotation+angle(p)-angle(start);
else{const r=original.rotation*Math.PI/180,lx=dx*1920*Math.cos(r)+dy*1080*Math.sin(r),ly=-dx*1920*Math.sin(r)+dy*1080*Math.cos(r);item.w=Math.max(.005,Math.min(1-item.x,original.w+lx/1920));item.h=Math.max(.005,Math.min(1-item.y,original.h+ly/1080));if(item.type==='china-map'){const factor=Math.min(item.w/original.w,item.h/original.h);item.w=original.w*factor;item.h=original.h*factor;}}
view.position([...view.layer.querySelectorAll('.wm-item')].find(el=>el.dataset.id===selected),item);};
const end=()=>{view.layer.removeEventListener('pointermove',move);view.layer.removeEventListener('pointerup',end);view.layer.removeEventListener('pointercancel',end);if(snapshot()!==before){remember(before);changed();}};
view.layer.addEventListener('pointermove',move);view.layer.addEventListener('pointerup',end);view.layer.addEventListener('pointercancel',end);
});
view.layer.addEventListener('dblclick',e=>{if(preview)return;const el=e.target.closest('.wm-item[data-type=text]');if(!el)return;selected=el.dataset.id;const item=current(),text=el.querySelector('.wm-text'),before=snapshot();text.contentEditable='true';text.focus();text.onblur=()=>{text.contentEditable='false';item.text=text.textContent;if(snapshot()!==before){remember(before);changed();}};});
addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,[contenteditable=true]')||preview)return;if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();$('#'+(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo')).click();}else if(e.key==='Delete')$('#delete').click();});
render();
store.ready.then(()=>{render();status('拖动排版，右下角缩放，上方圆点旋转。双击文字直接编辑。地图与入口保留；其余素材可删除。所有修改自动保存。');}).catch(e=>status('读取失败：'+e.message));
globalThis.mapEditor={store,view,get selected(){return selected;},get preview(){return preview;}};
})();

