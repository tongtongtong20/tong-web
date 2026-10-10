(() => {
if(new URLSearchParams(location.search).get('dev')!=='1'){document.body.textContent='此页面仅供开发者使用。';return;}
const library=new AudioLibrary(),slots=AudioLibrary.slots();let category='交互音效',selected='fx:click',preview=null,revision=0;
const status=message=>document.querySelector('#status').textContent=message;
const defaults=id=>({volume:.7,loop:id.startsWith('map:'),autoplay:true,fadeIn:.6,fadeOut:.6});
const stop=()=>{if(preview){preview.pause();preview.removeAttribute('src');preview.load();preview=null;}};
const save=async()=>{const current=++revision;try{await library.save();if(current===revision)status('已保存到本机');}catch(e){status('保存失败：'+e.message);}};
function render(){
document.querySelector('#category-title').textContent=category;
const list=document.querySelector('#slots');list.replaceChildren();for(const slot of slots.filter(s=>s.group===category)){const button=document.createElement('button');button.className='slot'+(slot.id===selected?' selected':'');button.textContent=slot.name+' — '+(library.data[slot.id]?.name||'空白槽位');button.onclick=()=>{stop();selected=slot.id;render();};list.append(button);}
const slot=library.data[selected]||defaults(selected),panel=document.querySelector('#parameters');panel.innerHTML=`<h2></h2><p id="filename"></p><input id="upload" type="file" accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"><div><button id="listen">试听</button><button id="pause">暂停</button><button id="remove">删除</button></div><label>音量 <output id="volume-value"></output><input id="volume" type="range" min="0" max="1" step="0.01"></label><label><input id="loop" type="checkbox"> 循环播放</label><label><input id="autoplay" type="checkbox"> 自动播放</label><label>淡入（秒）<input id="fadeIn" type="number" min="0" max="10" step="0.1"></label><label>淡出（秒）<input id="fadeOut" type="number" min="0" max="10" step="0.1"></label><small>替换：重新选择音频文件。音频随配置保存在本机，刷新后保留。游戏在玩家首次点击或按键后允许播放。</small>`;
panel.querySelector('h2').textContent=slots.find(s=>s.id===selected).name;panel.querySelector('#filename').textContent=slot.name||'尚未上传音频';
for(const key of ['volume','loop','autoplay','fadeIn','fadeOut']){const input=panel.querySelector('#'+key);if(input.type==='checkbox')input.checked=slot[key];else input.value=slot[key];input.oninput=()=>{const next=library.data[selected]??={...defaults(selected)};next[key]=input.type==='checkbox'?input.checked:Math.max(0,Math.min(key==='volume'?1:10,Number(input.value)||0));if(preview){preview.volume=next.volume;preview.loop=next.loop;}panel.querySelector('#volume-value').textContent=Math.round(next.volume*100)+'%';save();};}
panel.querySelector('#volume-value').textContent=Math.round(slot.volume*100)+'%';
if(selected.startsWith('fx:')){panel.querySelector('#loop').checked=false;panel.querySelector('#loop').disabled=true;}
for(const id of ['fadeIn','fadeOut'])panel.querySelector('#'+id).closest('label').hidden=!selected.startsWith('map:');
panel.querySelector('#upload').onchange=async e=>{const file=e.target.files[0],id=selected;if(!file)return;stop();try{if(!/\.(mp3|wav|ogg)$/i.test(file.name)||file.size>50*1024*1024)throw Error('请选择 50 MB 以内的 MP3、WAV 或 OGG');const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);});const check=new Audio(src);await new Promise((resolve,reject)=>{check.onloadedmetadata=resolve;check.onerror=()=>reject(Error('浏览器无法解码该音频'));});library.data[id]={...defaults(id),...library.data[id],name:file.name,src};await save();render();}catch(error){status(error.message);}};
panel.querySelector('#listen').onclick=async()=>{try{const data=library.data[selected];if(!data?.src)return; if(!preview){preview=new Audio(data.src);preview.volume=data.volume;preview.loop=data.loop;}await preview.play();status('正在试听');}catch(e){status('无法播放：'+e.message);}};
panel.querySelector('#pause').onclick=()=>{preview?.pause();status('已暂停');};
panel.querySelector('#remove').onclick=()=>{stop();delete library.data[selected];save();render();};
}
for(const group of ['交互音效','地图环境音','图鉴页面音频']){const b=document.createElement('button');b.textContent=group;b.onclick=()=>{stop();category=group;selected=slots.find(s=>s.group===group).id;render();};document.querySelector('#categories').append(b);}
addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
library.ready.then(render).catch(e=>status('无法读取本机存储：'+e.message));globalThis.audioEditor={library,get preview(){return preview;}};
})();