// Homepage-only controls. Geometry and the game's other editors are never modified here.
class LandformEditor {
  constructor({container,store,view,snapshot,commit,mutate}){
    Object.assign(this,{container,store,view,snapshot,commit,mutate});
    this.selected=ChinaMapAsset.regions[0].id;this.preview=false;this.controls=[];
    container.innerHTML=`<h2>地貌颜色</h2><p>点击地图色块或从下方选择区域。单块设置互相独立；颜色和光效都支持撤销、保存。</p>
      <label>当前色块<select id="landform-region"></select></label>
      <div class="landform-color-row"><span>填充色</span><input id="region-color" type="color" aria-label="当前色块颜色"><input id="region-hex" type="text" maxlength="7" aria-label="当前色块十六进制颜色" spellcheck="false"></div>
      <button id="landform-apply-color">颜色应用到同类全部区域</button>
      <h3>悬停发光</h3>
      <label class="landform-switch"><input id="glow-enabled" type="checkbox"> 开启发光</label>
      <div class="landform-color-row"><span>光晕色</span><input id="glow-color" type="color" aria-label="光晕颜色"><input id="glow-hex" type="text" maxlength="7" aria-label="光晕十六进制颜色" spellcheck="false"></div>
      <label>发光强度 <output id="glow-intensity-value"></output><input id="glow-intensity" type="range" min="0" max="1" step=".01"></label>
      <label>扩散范围 <output id="glow-spread-value"></output><input id="glow-spread" type="range" min="0" max="12" step=".25"></label>
      <label>模糊程度 <output id="glow-blur-value"></output><input id="glow-blur" type="range" min="0" max="16" step=".25"></label>
      <label>呼吸周期（越短越快） <output id="glow-duration-value"></output><input id="glow-duration" type="range" min=".6" max="6" step=".1"></label>
      <button id="landform-glow-preview" aria-pressed="false">预览悬停效果</button><button id="landform-apply-glow">发光应用到同类全部区域</button>
      <details><summary>八种地貌分类颜色</summary><p>这里修改颜色会统一该类所有色块；不改变它们的发光设置。</p><div id="landform-type-colors"></div></details>`;
    const $=id=>container.querySelector('#'+id),select=$('landform-region');
    for(const type of ChinaMapAsset.types){
      const group=document.createElement('optgroup');group.label=type.name;
      for(const r of ChinaMapAsset.regions.filter(r=>r.type===type.id)){const option=document.createElement('option');option.value=r.id;option.textContent=r.place;group.append(option);}select.append(group);
      const row=document.createElement('div');row.className='landform-type-row';
      row.innerHTML='<span></span><div class="landform-color-row"><input type="color"><input type="text" maxlength="7" spellcheck="false"></div><small></small>';
      row.firstChild.textContent=type.name;row.dataset.landformType=type.id;
      const inputs=row.querySelectorAll('input');inputs[0].setAttribute('aria-label',type.name+'分类颜色');inputs[1].setAttribute('aria-label',type.name+'十六进制颜色');
      $('landform-type-colors').append(row);
      for(const input of inputs)this.bind(input,()=>this.style(ChinaMapAsset.regions.find(r=>r.type===type.id)).color,value=>{
        for(const r of ChinaMapAsset.regions.filter(r=>r.type===type.id))this.override(r,{color:value});
      },value=>/^#[0-9a-f]{6}$/i.test(value));
    }
    select.onchange=()=>this.select(select.value);
    for(const id of ['region-color','region-hex'])this.bind($(id),()=>this.style().color,value=>this.override(this.region(),{color:value}),value=>/^#[0-9a-f]{6}$/i.test(value));
    for(const id of ['glow-color','glow-hex'])this.bind($(id),()=>this.style().glow.color,value=>this.setGlow('color',value),value=>/^#[0-9a-f]{6}$/i.test(value));
    this.bind($('glow-enabled'),()=>this.style().glow.enabled,value=>this.setGlow('enabled',value));
    for(const key of ['intensity','spread','blur','duration'])this.bind($('glow-'+key),()=>this.style().glow[key],value=>this.setGlow(key,+value));
    $('landform-glow-preview').onclick=()=>{this.preview=!this.preview;this.refresh();};
    $('landform-apply-color').onclick=()=>this.mutate(()=>{const region=this.region(),color=this.style().color;for(const r of ChinaMapAsset.regions.filter(r=>r.type===region.type))this.override(r,{color});});
    $('landform-apply-glow').onclick=()=>this.mutate(()=>{const region=this.region(),glow=this.style().glow;for(const r of ChinaMapAsset.regions.filter(r=>r.type===region.type))this.override(r,{glow:{...glow}});});
  }
  region(){return ChinaMapAsset.regions.find(r=>r.id===this.selected);}
  style(region=this.region()){return WorldMapStore.appearance(this.store.data,region);}
  override(region,value){const all=this.store.data.landforms??={};all[region.id]={...all[region.id],...value};}
  setGlow(key,value){this.override(this.region(),{glow:{...this.style().glow,[key]:value}});}
  select(id){if(!ChinaMapAsset.regions.some(r=>r.id===id))return;this.selected=id;this.refresh();}
  bind(input,read,write,valid=()=>true){
    let before=null;
    const update=()=>{
      const value=input.type==='checkbox'?input.checked:input.value;
      input.setCustomValidity(valid(value)?'':'请输入 # 加六位十六进制颜色');if(!valid(value))return;
      before??=this.snapshot();write(value);this.view.data=this.store.data;cancelAnimationFrame(this.refreshFrame);this.refreshFrame=requestAnimationFrame(()=>{this.refreshFrame=0;this.refresh(input);});
    };
    const finish=()=>{cancelAnimationFrame(this.refreshFrame);this.refreshFrame=0;if(before!==null){const previous=before;before=null;if(previous!==this.snapshot())this.commit(previous);}this.refresh();};
    input.addEventListener('input',update);input.addEventListener('change',()=>{update();finish();});input.addEventListener('blur',finish);
    this.controls.push({input,read});
  }
  refresh(active=null){
    for(const {input,read} of this.controls){if(input===active)continue;const value=read();if(input.type==='checkbox')input.checked=value;else input.value=value;input.setCustomValidity('');}
    this.container.querySelector('#landform-region').value=this.selected;
    for(const key of ['intensity','spread','blur','duration'])this.container.querySelector('#glow-'+key+'-value').textContent=this.style().glow[key]+(key==='duration'?' 秒':'');
    for(const row of this.container.querySelectorAll('[data-landform-type]')){
      const colors=new Set(ChinaMapAsset.regions.filter(r=>r.type===row.dataset.landformType).map(r=>this.style(r).color.toLowerCase()));
      row.querySelector('small').textContent=colors.size>1?'当前为不同颜色':'同类颜色一致';
    }
    const button=this.container.querySelector('#landform-glow-preview');button.setAttribute('aria-pressed',String(this.preview));button.textContent=this.preview?'停止光效预览':'预览悬停效果';
    this.view.setGlowPreview(this.preview?this.selected:null);
  }
}
globalThis.LandformEditor=LandformEditor;
