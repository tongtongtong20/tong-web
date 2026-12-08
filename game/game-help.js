class GameHelp {
  constructor(ui){
    this.ui=ui;this.open=false;
    this.hint=document.createElement('div');this.hint.id='controls-hint';this.hint.textContent='← → 移动　　R 重置障碍记录';this.hint.setAttribute('role','status');document.querySelector('#stage').append(this.hint);
    this.button=document.createElement('button');this.button.id='controls-help';this.button.type='button';this.button.title='游戏操作说明';this.button.setAttribute('aria-label','游戏操作说明');
    this.button.innerHTML='<img src="assets/controls-help.png?v=icon-2" alt="">';
    document.querySelector('#settings').before(this.button);
    this.panel=document.createElement('div');this.panel.id='controls-panel';this.panel.hidden=true;
    this.panel.innerHTML=`<section id="controls-card" role="dialog" aria-modal="true" aria-labelledby="controls-title">
      <button id="controls-close" type="button" aria-label="关闭">×</button>
      <h2 id="controls-title" hidden>操作</h2>
      <div class="controls-content">
        <p>← → / A D　移动 · 选择</p>
        <p>↑ / W　跳跃　　↓ / S　向下互动</p>
        <p>E　切换能力　　空格　触发动作</p>
        <p>R　重置障碍</p>
      </div>
    </section>`;
    document.querySelector('#stage').append(this.panel);
    this.button.onclick=()=>this.showPanel();
    this.panel.addEventListener('click',e=>{if(e.target===this.panel)this.hidePanel();});
    this.panel.querySelector('#controls-close').onclick=()=>this.hidePanel();
    addEventListener('keydown',e=>{
      if(this.open&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.changeCycle(['ArrowLeft','KeyA'].includes(e.code)?-1:1);return;}
      if(this.open&&e.code==='Escape'){e.preventDefault();e.stopPropagation();this.hidePanel();}
      if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)&&!ui.paused&&!ui.busy)this.hide();
    },true);
  }
  showPanel(){if(this.ui.busy)return;this.ui.closeMenu();this.hide();this.open=true;this.panel.hidden=false;this.startCycle();this.ui.clearInput();this.panel.querySelector('#controls-card').setAttribute('tabindex','-1');this.panel.querySelector('#controls-card').focus();}
  startCycle(){
    this.cycleLines=[...this.panel.querySelectorAll('.controls-content p')];
    this.cycleIndex=0;this.renderCycle();this.resetCycleTimer();
  }
  renderCycle(){this.cycleLines.forEach((line,i)=>line.hidden=i!==this.cycleIndex);}
  resetCycleTimer(){clearInterval(this.cycleTimer);this.cycleTimer=setInterval(()=>this.changeCycle(1,false),3000);}
  changeCycle(delta,manual=true){
    this.cycleIndex=(this.cycleIndex+delta+this.cycleLines.length)%this.cycleLines.length;
    this.renderCycle();if(manual)this.resetCycleTimer();
  }
  hidePanel(){if(!this.open)return;this.open=false;clearInterval(this.cycleTimer);this.panel.hidden=true;this.ui.clearInput();this.ui.canvas.focus();}
  start(){let seen=false;try{seen=localStorage.getItem('landform-controls-seen')==='1';localStorage.setItem('landform-controls-seen','1');}catch{}if(!seen)this.show();}
  show(){clearTimeout(this.timer);this.hint.classList.add('visible');this.timer=setTimeout(()=>this.hide(),4000);}
  hide(){clearTimeout(this.timer);this.hint.classList.remove('visible');}
}
