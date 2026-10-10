class GameHelp {
  constructor(ui){
    this.ui=ui;this.hint=document.createElement('div');this.hint.id='controls-hint';this.hint.textContent='← →  移动　　R  重新开始';this.hint.setAttribute('role','status');document.querySelector('#stage').append(this.hint);
    const button=document.createElement('button');button.id='controls-help';button.textContent='操作说明';ui.panel.insertBefore(button,document.querySelector('#exit'));
    button.onclick=()=>{ui.closeMenu();this.show();};
    addEventListener('keydown',e=>{if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)&&!ui.paused&&!ui.busy)this.hide();});
  }
  start(){let seen=false;try{seen=localStorage.getItem('landform-controls-seen')==='1';localStorage.setItem('landform-controls-seen','1');}catch{}if(!seen)this.show();}
  show(){clearTimeout(this.timer);this.hint.classList.add('visible');this.timer=setTimeout(()=>this.hide(),4000);}
  hide(){clearTimeout(this.timer);this.hint.classList.remove('visible');}
}
