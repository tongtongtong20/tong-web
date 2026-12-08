(() => {
  const C=CONFIG,canvas=document.querySelector('#game'),ctx=canvas.getContext('2d'),viewWidth=C.viewHeight*16/9;
  const keys=new Set(),images={},effects={};let state=ChapterController.createState(),previousTime=0,accumulator=0,ready=false,completionLogged=false;
  const sprite=new Image();
  const volcanoFlowerLayout={"version":1,"width":628,"height":689,"layers":[{"file":"d.png","x":319.7083740234375,"y":275.66668701171875,"s":1.05,"r":159,"o":92,"z":2},{"file":"6.png","x":257.6875,"y":258.3333740234375,"s":0.41,"r":-62,"o":94,"z":3},{"file":"7.png","x":350.02081298828125,"y":253.66668701171875,"s":0.63,"r":47,"o":94,"z":4},{"file":"8.png","x":306.3646240234375,"y":174,"s":0.75,"r":-62,"o":100,"z":5},{"file":"b.png","x":263.34375,"y":234.66668701171875,"s":0.8,"r":0,"o":100,"z":6},{"file":"b.png","x":347.375,"y":221.07296752929688,"s":0.8,"r":13,"o":100,"z":7},{"file":"a.png","x":289.36456298828125,"y":190.66671752929688,"s":0.8,"r":-58,"o":100,"z":8},{"file":"b.png","x":326.01043701171875,"y":196.66668701171875,"s":0.8,"r":0,"o":100,"z":9},{"file":"7.png","x":339.36456298828125,"y":195.33340454101562,"s":0.28,"r":-9,"o":91,"z":10},{"file":"8.png","x":329.34375,"y":267.3333740234375,"s":0.61,"r":119,"o":100,"z":11},{"file":"9.png","x":320,"y":240,"s":0.8,"r":0,"o":100,"z":12},{"file":"10.png","x":257.35418701171875,"y":241.99996948242188,"s":1.09,"r":-164,"o":100,"z":13},{"file":"3.png","x":309.34375,"y":274.66668701171875,"s":0.38,"r":84,"o":100,"z":14},{"file":"a.png","x":294.03125,"y":234.66668701171875,"s":0.51,"r":-150,"o":100,"z":15},{"file":"b.png","x":323.3646240234375,"y":228,"s":0.8,"r":21,"o":100,"z":16},{"file":"c.png","x":271.34375,"y":261.33331298828125,"s":0.8,"r":-180,"o":100,"z":17},{"file":"c.png","x":329.375,"y":265.33331298828125,"s":0.8,"r":10,"o":100,"z":18},{"file":"9.png","x":280.03118896484375,"y":236.66668701171875,"s":0.8,"r":0,"o":100,"z":19}]};
  const volcanoFlowerImages={};
  const ui=new ExplorationUI({state:()=>state,canvas,clearInput:()=>clearInput(),navigate:id=>{if(!ready||ui.busy)return;clearInput();state.levelTransition.begin(state,id,false);}});
  const audioSystem=new GameAudio(ui);
  const world=new WorldMapSystem({ui,state:()=>state,clearInput,audio:audioSystem});
  function load(img,url){return new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('无法加载 '+url));img.src=url;});}
  function reportLoadError(e){world.failLoading();document.querySelector('#error').textContent='关卡加载失败：'+e.message;}
  function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr);draw();}
  function restart(){ChapterController.enter(state,state.sceneId,false);accumulator=0;completionLogged=false;keys.clear();}
  addEventListener('keydown',e=>{if(world.blocked||ui.paused||ui.busy)return;if(['KeyA','KeyD','ArrowLeft','ArrowRight','KeyW','ArrowUp','ArrowDown','KeyS','Space','KeyE','KeyR'].includes(e.code))e.preventDefault();if(e.code==='KeyR'&&!e.repeat){if(confirm('是否刷新所有地图障碍记录？')){ObstacleMemory.clear();restart();}return;}if(e.code==='Space'&&state.sceneId==='cave'&&state.caveEffectEnabled){if(!e.repeat)CaveSelection.start(state);return;}if(e.code==='KeyE'&&!e.repeat){if(state.sceneId==='cave'&&(state.caveEffectEnabled||ObstacleMemory.has('cave:cave_breakable_block'))){if(state.caveEffectEnabled){CaveSelection.restore(state);}else{const selected=state.caveSelectionIndex;CaveSelection.activate(state);if(Number.isInteger(selected))state.caveSelectionIndex=selected;}clearInput();return;}if(state.sceneId==='coast'&&ObstacleMemory.has('coast:coast_water_block')){if(!state.coastTide){state.coastTide=new CoastTide();clearInput();return;}state.coastTide=null;const p=state.player,sc=C.scenes.coast;const groundY=sc.y+state.sceneManager.paths.coast.height(p.x-sc.x);p.jumpOffset=Math.min(0,p.y-groundY);p.vy=0;p.vx=0;p.grounded=p.jumpOffset===0;p.jumpCount=0;p.onObject=null;p.jumpFromObject=null;p.inWater=false;clearInput();}else if(state.sceneId==='danxia'){DanxiaGameplay.toggle(state);}else if(state.sceneId==='surface'&&state[state.sceneId+'EffectUnlocked']){KarstMonkey.toggle(state);}else if(state.sceneId==='volcano'){ChapterController.cycleVolcanoBackground(state);state.volcanoFlowerActive=state.volcanoBackgroundMode>0;if(state.volcanoFlowerActive&&!state.volcanoFlowerPosition){const sc=C.scenes.volcano;state.volcanoFlowerPosition={x:state.player.x,y:state.player.y,vx:0,vy:0};}clearInput();}else if(state.sceneId==='yardang'){ChapterController.toggleLizard(state);}else if(state.sceneId==='desert'&&state.desertJerboaUnlocked){if(!state.desertBurrow||state.desertBurrow.stage==='at-hole'){state.desertJerboaActive=!state.desertJerboaActive;if(!state.desertJerboaActive){const p=state.player,sc=C.scenes.desert;p.y=sc.y+state.sceneManager.paths.desert.height(p.x-sc.x);p.jumpOffset=0;p.vy=0;p.grounded=true;p.jumpCount=0;p.onObject=null;state.desertBurrow=null;}}}else if(state.sceneId==='glacier'&&state.glacierWeatherActive){state.glacierWeatherEnabled=!state.glacierWeatherEnabled;state.glacierJumpReady=true;}else if(state.sceneId==='loess'&&state.loessStormActive){state.loessStormEnabled=!state.loessStormEnabled;if(state.loessStormEnabled){state.loessStormStartedAt=performance.now();state.loessNextTornadoAt=0;}else{state.loessTornado=null;state.loessLift=null;}}return;}if(e.code==='KeyE')return;keys.add(e.code);});
  addEventListener('keyup',e=>keys.delete(e.code));
  function clearInput(){keys.clear();accumulator=0;previousTime=0;state.player.vx=0;}
  addEventListener('blur',clearInput);document.addEventListener('visibilitychange',clearInput);
  
  function processTransparency(img) {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i+1], b = data[i+2];
      const isWhite = r > 240 && g > 240 && b > 240;
      const isGray = (r > 190 && r < 210) && (g > 190 && g < 210) && (b > 190 && b < 210);
      if (isWhite || isGray) data[i+3] = 0;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  const lizardFilter=document.createElementNS('http://www.w3.org/2000/svg','svg');
  lizardFilter.setAttribute('width','0');
  lizardFilter.setAttribute('height','0');
  lizardFilter.style.position='absolute';
  lizardFilter.innerHTML='<defs><filter id="lizard-solid-alpha" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="4" intercept="-3"/></feComponentTransfer></filter></defs>';
  document.body.append(lizardFilter);

  let particles = [];
  function triggerSmoke(x, y) {
    for(let i=0; i<30; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 64,
        y: y + (Math.random() - 0.5) * 64,
        vx: (Math.random() - 0.5) * 50,
        vy: -Math.random() * 80 - 20,
        life: 1.0,
        size: Math.random() * 20 + 16,
        color: `rgba(255, 255, 255, ${Math.random() * 0.3 + 0.2})`
      });
    }
  }
  function updateParticles(dt) {
    for(let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.2;
      p.size += dt * 30;
      if(p.life <= 0) particles.splice(i, 1);
    }
  }
  function drawParticles(ctx) {
    for(const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      const alpha = p.life * 0.5;
      ctx.fillStyle = p.color.replace(/[\d\.]+\)$/, alpha + ')');
      ctx.fill();
    }
  }
  function drawFx(ctx,img,x,y,w,h,alpha=1){if(!img?.complete||!img.naturalWidth)return;ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(img,x-w/2,y-h,w,h);ctx.restore();}
  function drawFrames(ctx,frames,elapsedMs,fps,x,y,w,h,alpha=1,loop=true){if(!frames?.length)return;let i=Math.floor(elapsedMs*fps/1000);if(loop)i%=frames.length;else if(i>=frames.length)i=frames.length-1;drawFx(ctx,frames[i],x,y,w,h,alpha);}
  const volcanoTrailFiles=['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png'];
  function drawVolcanoEffects(ctx,p,time){
    const a=state.volcanoGlowTrail||[],w=state.volcanoPetalWake||[],f=state.volcanoFallingPetals||[];
    for(const q of a){const t=Math.min(1,(time-q.born)/q.life),r=48*(1-t*.28),g=ctx.createRadialGradient(q.x,q.y,1,q.x,q.y,r);g.addColorStop(0,`rgba(255,249,235,${.16*(1-t)})`);g.addColorStop(.4,`rgba(255,247,229,${.075*(1-t)})`);g.addColorStop(1,'rgba(255,247,229,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.fill()}
    for(const q of w){const t=Math.min(1,(time-q.born)/q.life),sz=q.size*(1-.18*t),im=volcanoFlowerImages[q.file];if(!im)continue;ctx.save();ctx.globalAlpha=Math.pow(1-t,.75)*.68;ctx.shadowColor='rgba(255,249,232,.36)';ctx.shadowBlur=13;ctx.translate(q.x+q.drift*t,q.y+18*t);ctx.rotate(q.rot+t*2);ctx.drawImage(im,-sz/2,-sz/2,sz,sz);ctx.restore()}
    for(const q of f){const t=Math.min(1,(time-q.born)/q.life),alpha=t<.12?.9:t<.78?.84:.84*(1-(t-.78)/.22),im=volcanoFlowerImages[q.file];if(!im)continue;const sz=q.size;ctx.save();ctx.globalAlpha=alpha;ctx.translate(q.x+q.drift*t+Math.sin(t*6+q.rot)*4,q.y+q.dist*t);ctx.rotate(q.rot+t*Math.PI*2);ctx.drawImage(im,-sz/2,-sz/2,sz,sz);ctx.restore()}
  }
  function updateVolcanoFlowerEffects(p,dt,time){
    if(!state.volcanoFlowerActive)return;const wake=state.volcanoPetalWake||(state.volcanoPetalWake=[]),glow=state.volcanoGlowTrail||(state.volcanoGlowTrail=[]),motion=state.volcanoMotion||(state.volcanoMotion={x:p.x,y:p.y,travel:0,glow:0,fall:0});const dx=p.x-motion.x,dy=p.y-motion.y,dist=Math.hypot(dx,dy),speed=dist/Math.max(dt,.0001);motion.x=p.x;motion.y=p.y;if(speed>5){motion.travel+=dist;motion.glow+=dist;while(motion.travel>=9){motion.travel-=9;const available=volcanoTrailFiles.filter(f=>!wake.some(q=>q.file===f));if(!available.length)break;const file=available[Math.random()*available.length|0],angle=Math.atan2(dy,dx),side=angle+Math.PI/2,spread=(Math.random()-.5)*48;if(wake.length<11)wake.push({file,x:p.x-Math.cos(angle)*20+Math.cos(side)*spread,y:p.y-Math.sin(angle)*20+Math.sin(side)*spread,born:time,life:3000,size:11+Math.random()*8,rot:Math.random()*Math.PI*2,drift:(Math.random()-.5)*14})}while(motion.glow>=13){motion.glow-=13;if(glow.length<14)glow.push({x:p.x-dx/(dist||1)*14,y:p.y-dy/(dist||1)*14,born:time,life:1550})}}motion.fall+=dt*1000;if(motion.fall>=900){motion.fall=0;const falling=state.volcanoFallingPetals||(state.volcanoFallingPetals=[]),available=volcanoTrailFiles.filter(f=>!falling.some(q=>q.file===f));if(available.length){const file=available[Math.random()*available.length|0],bounds=volcanoFlowerLayout.layers.reduce((bb,n)=>{const im=volcanoFlowerImages[n.file];if(!im)return bb;const iw=im.naturalWidth*n.s,ih=im.naturalHeight*n.s;return {l:Math.min(bb.l,n.x-iw/2),r:Math.max(bb.r,n.x+iw/2),t:Math.min(bb.t,n.y-ih/2),b:Math.max(bb.b,n.y+ih/2)}},{l:Infinity,r:-Infinity,t:Infinity,b:-Infinity}),scale=Math.min(88/(bounds.b-bounds.t),.48),dist=(bounds.b-bounds.t)*scale*1.85,vm=Math.hypot(state.volcanoFreeMotion?.vx||0,state.volcanoFreeMotion?.vy||0),fm=state.volcanoFreeMotion||{vx:0,vy:0},back=vm>4?Math.atan2(fm.vy,fm.vx)+Math.PI:Math.PI/2,side=back+Math.PI/2,spread=(Math.random()-.5)*54,offset=25+Math.random()*10;falling.push({file,x:p.x+Math.cos(back)*offset+Math.cos(side)*spread,y:p.y+Math.sin(back)*offset+Math.sin(side)*spread,born:time,life:16000,dist,drift:(Math.random()-.5)*dist*.20,size:Math.max(12,Math.min(25,volcanoFlowerImages[file].naturalWidth*.2)),rot:Math.random()*Math.PI*2})}}state.volcanoPetalWake=wake.filter(q=>time-q.born<q.life);state.volcanoGlowTrail=glow.filter(q=>time-q.born<q.life);state.volcanoFallingPetals=(state.volcanoFallingPetals||[]).filter(q=>time-q.born<q.life);
  }
  function drawVolcanoFlower(ctx,p,opacity=1){
    const layers=volcanoFlowerLayout.layers,box={l:Infinity,r:-Infinity,t:Infinity,b:-Infinity};
    for(const n of layers){const im=volcanoFlowerImages[n.file];if(!im)continue;const w=im.naturalWidth*n.s,h=im.naturalHeight*n.s;box.l=Math.min(box.l,n.x-w/2);box.r=Math.max(box.r,n.x+w/2);box.t=Math.min(box.t,n.y-h/2);box.b=Math.max(box.b,n.y+h/2)}
    if(!Number.isFinite(box.l))return false;
    const scale=Math.min(80/(box.b-box.t),.48),cx=(box.l+box.r)/2,cy=(box.t+box.b)/2,time=performance.now(),breath=1+.12*(1-Math.cos(time/3000*Math.PI*2))*.5;
    ctx.save();ctx.globalCompositeOperation='screen';const halo=ctx.createRadialGradient(p.x,p.y,3,p.x,p.y,78);halo.addColorStop(0,'rgba(255,251,241,.16)');halo.addColorStop(.22,'rgba(255,249,235,.11)');halo.addColorStop(.58,'rgba(250,243,229,.045)');halo.addColorStop(1,'rgba(250,243,229,0)');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(p.x,p.y,78,0,Math.PI*2);ctx.fill();ctx.restore();ctx.save();ctx.globalAlpha=opacity;ctx.translate(p.x,p.y+Math.sin(time/480)*3);ctx.rotate(Math.sin(time/1000)*.035);ctx.scale(breath*scale,breath*scale);
    for(let i=0;i<layers.length;i++){const n=layers[i],im=volcanoFlowerImages[n.file];if(!im)continue;const w=im.naturalWidth*n.s,h=im.naturalHeight*n.s;ctx.save();ctx.globalAlpha=n.o/100;const phase=time/3000+i*.37,b=1+.10*(1-Math.cos(phase*Math.PI*2))*.5;ctx.translate(n.x-cx,n.y-cy-Math.sin(phase*Math.PI*2));ctx.rotate(n.r*Math.PI/180);ctx.scale(b,b);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore()}
    ctx.restore();return true;
  }
  const monkeyFrameClips=[[[173,114],[160,121],[154,137],[154,205],[82,206],[80,208],[82,216],[64,225],[57,232],[45,256],[45,268],[50,278],[63,292],[78,301],[60,324],[50,341],[27,389],[21,407],[19,419],[20,444],[28,467],[30,483],[30,516],[23,567],[22,595],[29,630],[44,660],[60,677],[77,684],[81,684],[90,681],[96,675],[97,656],[92,646],[66,617],[56,595],[53,581],[55,537],[142,535],[150,526],[150,517],[167,500],[165,489],[159,482],[131,480],[145,464],[151,453],[158,429],[158,423],[153,413],[140,406],[110,404],[126,381],[132,364],[154,363],[164,359],[173,347],[178,335],[193,321],[195,315],[194,304],[186,296],[165,295],[174,286],[180,271],[181,232],[175,186],[175,163],[178,158],[179,148],[188,141],[189,133],[187,123],[176,114]],[[418,177],[410,180],[396,197],[393,208],[394,216],[391,233],[316,234],[314,236],[316,242],[300,249],[291,258],[290,263],[281,276],[283,283],[281,291],[288,301],[303,316],[311,321],[311,324],[275,359],[250,393],[242,416],[242,443],[245,451],[245,462],[241,479],[214,522],[204,534],[194,555],[188,575],[187,609],[191,627],[205,655],[216,666],[226,671],[238,671],[247,664],[251,655],[251,647],[247,635],[227,606],[222,588],[222,567],[226,552],[234,538],[244,523],[363,521],[370,514],[372,508],[370,496],[357,485],[343,483],[359,471],[370,458],[382,436],[382,427],[380,421],[371,413],[356,409],[335,408],[347,397],[357,384],[363,370],[393,369],[398,367],[417,352],[448,317],[457,313],[471,312],[478,304],[477,293],[466,285],[405,284],[411,258],[415,221],[423,208],[432,201],[431,197],[434,194],[432,187],[434,183],[424,177]],[[630,184],[628,186],[628,192],[608,199],[600,207],[586,228],[588,230],[588,240],[592,254],[614,274],[573,309],[539,330],[515,354],[503,383],[496,390],[495,395],[476,425],[467,435],[434,483],[421,509],[415,528],[413,544],[416,569],[426,589],[434,597],[447,603],[451,603],[458,600],[466,592],[467,579],[450,541],[451,515],[554,513],[563,504],[564,500],[559,484],[584,483],[594,474],[596,464],[588,446],[627,422],[640,411],[644,404],[644,394],[636,383],[604,371],[623,362],[639,350],[655,333],[663,318],[676,309],[714,294],[753,268],[790,267],[800,257],[796,246],[788,240],[753,238],[763,229],[776,225],[794,224],[797,221],[797,218],[803,214],[802,203],[792,196],[666,194],[656,189],[634,184]],[[1055,140],[1046,144],[1036,153],[919,154],[914,155],[909,162],[896,166],[891,170],[882,182],[877,193],[877,198],[873,204],[878,211],[878,217],[884,224],[904,240],[832,307],[811,334],[743,385],[720,408],[690,445],[668,480],[657,502],[651,522],[653,545],[660,554],[669,558],[673,558],[681,555],[691,543],[695,529],[696,515],[708,477],[771,476],[782,471],[796,457],[809,435],[851,417],[865,408],[874,399],[881,384],[882,362],[885,356],[905,332],[926,317],[937,306],[964,272],[1008,254],[1061,209],[1073,205],[1092,204],[1095,199],[1102,195],[1099,189],[1101,187],[1100,184],[1092,176],[1044,174],[1057,167],[1068,166],[1078,157],[1078,154],[1074,150],[1075,147],[1065,140]],[[1426,50],[1414,53],[1402,63],[1393,83],[1384,95],[1274,96],[1272,103],[1257,109],[1246,118],[1244,124],[1236,133],[1236,156],[1248,172],[1264,183],[1262,187],[1211,237],[1168,274],[1068,342],[1050,356],[1016,389],[995,415],[981,436],[975,450],[975,470],[979,477],[987,484],[997,484],[1004,480],[1014,468],[1025,438],[1039,412],[1119,411],[1128,409],[1142,397],[1155,372],[1208,370],[1221,359],[1232,331],[1280,314],[1290,305],[1293,297],[1289,287],[1283,281],[1267,275],[1298,248],[1325,211],[1336,203],[1365,190],[1390,170],[1418,142],[1428,139],[1438,132],[1446,131],[1453,122],[1450,112],[1441,105],[1402,104],[1409,95],[1423,84],[1431,83],[1436,78],[1433,73],[1430,72],[1439,69],[1439,63],[1432,59],[1434,55],[1431,52],[1426,50]],[[1707,54],[1699,56],[1685,70],[1678,85],[1677,92],[1666,111],[1564,113],[1562,115],[1564,120],[1546,131],[1537,149],[1531,155],[1531,166],[1535,178],[1549,192],[1562,200],[1564,204],[1541,228],[1536,237],[1507,272],[1500,285],[1493,292],[1482,321],[1473,332],[1442,353],[1371,386],[1346,404],[1314,438],[1304,453],[1296,473],[1296,487],[1299,495],[1305,501],[1314,505],[1315,505],[1328,499],[1333,494],[1343,471],[1346,457],[1474,456],[1490,440],[1496,423],[1529,422],[1538,418],[1550,406],[1555,391],[1566,381],[1570,374],[1585,363],[1606,343],[1610,337],[1611,328],[1609,321],[1603,315],[1570,310],[1587,295],[1606,272],[1624,239],[1657,225],[1676,202],[1698,148],[1706,141],[1711,130],[1718,125],[1717,118],[1720,113],[1717,108],[1708,100],[1700,99],[1709,87],[1716,85],[1720,81],[1718,75],[1723,67],[1715,56],[1710,54]],[[1930,135],[1921,137],[1907,150],[1901,165],[1901,172],[1820,173],[1812,181],[1800,185],[1783,207],[1779,215],[1780,232],[1787,242],[1809,260],[1781,293],[1777,302],[1770,310],[1756,339],[1751,364],[1751,379],[1755,391],[1756,405],[1743,446],[1736,454],[1716,487],[1661,541],[1646,560],[1638,574],[1632,589],[1631,615],[1640,627],[1648,630],[1654,630],[1660,627],[1668,618],[1691,565],[1744,493],[1877,492],[1887,486],[1890,480],[1889,472],[1894,471],[1903,463],[1903,451],[1894,441],[1859,439],[1881,413],[1898,383],[1898,370],[1894,362],[1888,357],[1878,353],[1839,351],[1856,329],[1865,306],[1886,303],[1896,298],[1909,280],[1916,256],[1917,239],[1922,218],[1929,210],[1932,201],[1941,195],[1939,182],[1934,179],[1931,174],[1927,173],[1931,166],[1936,165],[1941,160],[1940,154],[1943,151],[1939,140],[1932,135]],[[2067,188],[2063,195],[2050,197],[2035,206],[2017,233],[2017,244],[2021,256],[2039,278],[2009,305],[2001,319],[2000,325],[1988,344],[1972,390],[1970,406],[1971,426],[1983,454],[1985,490],[1982,510],[1968,554],[1965,578],[1962,584],[1963,611],[1967,636],[1976,660],[1996,682],[2004,685],[2014,685],[2022,681],[2029,673],[2031,668],[2031,655],[2026,640],[2011,618],[2001,592],[1999,575],[2000,557],[2117,555],[2125,547],[2131,532],[2129,520],[2120,512],[2083,510],[2077,508],[2105,477],[2113,461],[2118,456],[2123,443],[2123,433],[2121,429],[2112,419],[2104,415],[2052,405],[2056,397],[2095,393],[2115,385],[2144,384],[2154,377],[2155,371],[2161,367],[2163,358],[2159,348],[2147,339],[2093,338],[2095,307],[2092,299],[2092,291],[2122,273],[2127,266],[2130,254],[2128,247],[2123,241],[2122,229],[2108,208],[2091,195],[2070,188]]];
  const monkeyGrips=[[172,127],[426,189],[782,213],[1072,154],[1420,69],[1688,70],[1910,148],[2140,376]];
  const coastSwimImage=new Image();
  coastSwimImage.src='assets/透明背景下的兜帽角色游泳动画帧.png';
  function drawPlayer(ctx,sceneId,player,opacity){
    if(sceneId==='coast'&&player.inWater&&state.coastTide&&coastSwimImage.complete&&coastSwimImage.naturalWidth){
      const edges=[35,320,580,850,1125,1390,1650,1900,2172];
      const frame=player.intent?Math.floor((state.coastSwimClock||0)*8)%8:0;
      const sx=edges[frame],sw=edges[frame+1]-sx;
      ctx.save();ctx.globalAlpha=opacity;ctx.translate(player.x,player.y-40);
      ctx.rotate(state.coastSwimAngle||0);ctx.scale(player.facing||1,1);
      ctx.drawImage(coastSwimImage,sx,260,sw,235,-38,-23,76,235/sw*76);
      ctx.restore();return;
    }

    if(sceneId==='surface'&&state.surfaceEffectEnabled){
      const im=images.karstMonkey,m=state.karstMonkey;
      if(im&&m){
        const frame=m.frame||0,points=monkeyFrameClips[frame],grip=monkeyGrips[frame];
        ctx.save();ctx.globalAlpha=opacity;ctx.translate(player.x,player.y);
        ctx.scale((m.facing||1)*.14,.14);ctx.translate(-grip[0],-grip[1]);
        ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
        ctx.filter='url(#lizard-solid-alpha)';ctx.drawImage(im,0,0);ctx.restore();
      }
      return;
    }
    if(sceneId==='desert'&&state.desertJerboaActive&&effects.jerboa?.length){
      const frame=effects.jerboa[player.moving?Math.floor(performance.now()/110)%effects.jerboa.length:0];if(frame?.complete&&frame.naturalWidth){const h=CONFIG.player.height*1.25,w=h*frame.naturalWidth/frame.naturalHeight;ctx.save();ctx.globalAlpha=opacity;ctx.translate(player.x,player.y);ctx.scale(player.facing,1);ctx.drawImage(frame,-w/2,-h,w,h);ctx.restore();return;}
    }
    if(sceneId==='yardang'&&state.yardangLizard&&images.yardangLizardWalk){
      const im=images.yardangLizardWalk,frame=state.yardangLizardFrame||0;
      const fw=im.naturalWidth/6,fh=im.naturalHeight/2,size=144;
      ctx.save();ctx.globalAlpha=opacity;
      ctx.translate(player.x,player.y);ctx.rotate(state.yardangLizardAngle||0);
      ctx.filter='url(#lizard-solid-alpha)';
      ctx.drawImage(im,(frame%6)*fw,Math.floor(frame/6)*fh,fw,fh,-size/2,-size/2,size,size);
      ctx.restore();return;
    }
    if(sceneId==='danxia'&&state.danxiaTransformed&&images.danxiaRider){DanxiaGameplay.drawRider(ctx,state,images.danxiaRider,images.danxiaAction,opacity);return;}
    ctx.save();ctx.globalAlpha=opacity;state.animator.draw(ctx,sprite,player,sceneId==='cave'?1:0);ctx.restore();
  }
  // Stable map coordinates also serve as attachment paths for the upcoming monkey.
  function drawKarstVines(ctx,id){
    const sheet=images.karstVines;
    if(!sheet||!state[id+'EffectEnabled'])return;
    const scene=C.scenes[id];
    const stems=[{x:48,w:118,center:108,h:600},{x:310,w:150,center:380,h:600},
      {x:565,w:115,center:615,h:600},{x:740,w:160,center:829,h:600},
      {x:985,w:120,center:1030,h:490}];
    const crowns=[{x:0,w:280},{x:480,w:280},{x:760,w:260},{x:1020,w:345},{x:1370,w:166}];
    state.karstVines=KarstMonkey.vines;
    state.karstMonkeySpawn={vineIndex:5,x:scene.x+1005,y:scene.y+330};
    ctx.save();ctx.filter='url(#lizard-solid-alpha)';
    for(const [i,vine] of KarstMonkey.vines.entries()){
      const stem=stems[vine.kind],crown=crowns[vine.cap],scale=vine.width/stem.w;
      const x=scene.x+vine.x;
      // One continuous stem avoids mismatched cuts and doubled branches at joins.
      ctx.drawImage(sheet,stem.x,10,stem.w,stem.h,
        x-(stem.center-stem.x)*scale,scene.y-60, vine.width,vine.length+60);
      ctx.save();ctx.translate(x+(i%3-1)*17,scene.y+vine.capY);
      if(i%2)ctx.scale(-1,1);
      ctx.drawImage(sheet,crown.x,630,crown.w,380,-vine.capWidth/2,0,
        vine.capWidth,vine.capWidth*380/crown.w);
      ctx.restore();
    }
    ctx.restore();
  }
  function drawView(sceneId,cam,player,offset=0,playerOpacity=1,caveActive=false){
    ctx.save();ctx.translate(offset,0);ctx.beginPath();ctx.rect(0,0,viewWidth,C.viewHeight);ctx.clip();
    ctx.translate(-cam.x,-cam.y);
    if(sceneId==='volcano'&&state.volcanoBackgroundMode>0){
      state.sceneManager.drawMap(ctx,images['volcanoBackground'+state.volcanoBackgroundMode],C.scenes.volcano);
      if(state.volcanoFlowerActive){drawVolcanoEffects(ctx,state.volcanoFlowerPosition,performance.now());drawVolcanoFlower(ctx,state.volcanoFlowerPosition,1);}
      ctx.restore();return;
    }
    const karst=sceneId==='surface'||sceneId==='cave';
    const ids=karst?['surface','cave']:[sceneId];
    for(const id of ids)state.sceneManager.drawMap(ctx,images[id],C.scenes[id]);
    if(karst)drawKarstVines(ctx,'surface');
    if(caveActive)state.sceneManager.drawSeam(ctx,cam,images.cave,state.transition.progress);
    const cool=sceneId==='cave'?1:(caveActive?state.transition.progress:0);
    if(caveActive){ctx.fillStyle=`rgba(5,37,49,${Math.sin(cool*Math.PI)*0.12})`;ctx.fillRect(cam.x,cam.y,viewWidth,C.viewHeight);}
    // Weather overlays are rendered in map coordinates so camera motion reveals new parts of the map.
    const scene=C.scenes[sceneId],now=performance.now();

    
    if(state.interactiveObjects) {
      const sc=C.scenes[sceneId];
      for(const obj of state.interactiveObjects) {
        if(!obj.visible) {
          if(sceneId!=='danxia' && obj.type === 'block' && !obj.smokeTriggered) {
            if(!['glacier','coast','loess','desert','yardang','volcano','surface','cave'].includes(sceneId))triggerSmoke(sc.x + obj.x, sc.y + obj.y);
            obj.smokeTriggered = true;
            ObstacleMemory.mark(`${sceneId}:${obj.id}`);
            if(sceneId==='cave')CaveSelection.activate(state);
            if(sceneId==='surface'){
              state[sceneId+'EffectUnlocked']=true;
              state[sceneId+'EffectEnabled']=true;
              KarstMonkey.activate(state);
            }
            if(sceneId==='glacier'&&obj.id==='glacier_ice_block'){state.glacierWeatherActive=true;state.glacierWeatherStartedAt=performance.now();state.glacierWeatherEnabled=true;}
            if(sceneId==='loess'&&obj.id==='loess_tornado_block'){state.loessStormActive=true;state.loessStormEnabled=true;state.loessStormStartedAt=performance.now();state.loessNextTornadoAt=0;}
            if(sceneId==='desert'&&obj.id==='desert_breakable_block'){state.desertJerboaUnlocked=true;state.desertJerboaActive=true;state.desertJerboaHintShown=true;}
            if(sceneId==='yardang'&&obj.id==='yardang_lizard_block'){state.yardangLizardUnlocked=true;state.yardangLizard=true;state.player.y-=24;state.player.grounded=false;state.player.onObject=null;if(!state.yardangHintShown){state.yardangHintRemaining=3;state.yardangHintShown=true;}}
            if(sceneId==='coast'&&obj.id==='coast_water_block'&&!state.coastTide)state.coastTide=new CoastTide();

          }
          continue;
        }
        
        // 绘制 NPC 骑手
        if(obj.type === 'npc_rider' && images['rider']) {
          const img = images['rider'];
          // 假设小人占图片高度的 35%
          const hRider = 54;
          const scale = hRider / (img.height * 0.35);
          const dw = img.width * scale;
          const dh = img.height * scale;
          // 绘制位置：脚底贴合地表
          ctx.drawImage(img, sc.x + obj.x - dw/2, sc.y + obj.y - dh, dw, dh);
          continue;
        }

        const ox = sc.x + obj.x, oy = sc.y + obj.y;
        if(obj.type==='iceBrick')continue;
        if(images.obstacleIcon){const w=obj.width*1.2,h=obj.height*1.2;ctx.drawImage(images.obstacleIcon,ox-w/2,oy-h/2,w,h);continue;}
        const gradient=ctx.createLinearGradient(ox,oy-obj.height/2,ox,oy+obj.height/2);gradient.addColorStop(0,'#c7d6dc');gradient.addColorStop(1,'#657d88');ctx.fillStyle=gradient;ctx.beginPath();ctx.roundRect(ox-obj.width/2,oy-obj.height/2,obj.width,obj.height,5);ctx.fill();ctx.strokeStyle='rgba(226,240,244,.8)';ctx.lineWidth=2;ctx.stroke();
      }
    }
    if(sceneId==='glacier')for(const brick of state.glacierBricksActive||[]){if(!brick.visible)continue;const ox=scene.x+brick.x,oy=scene.y+brick.y,age=now-brick.createdAt,im=effects.bricks?.[brick.frame];if(im){ctx.drawImage(im,ox-brick.width/2,oy-brick.height/2,brick.width,brick.height);if(age>=3000&&effects.bricks[7]){ctx.save();ctx.globalAlpha=1;ctx.drawImage(effects.bricks[7],ox-brick.width/2,oy-brick.height/2,brick.width,brick.height);ctx.restore();}}else{ctx.fillStyle='rgba(177,222,240,.9)';ctx.fillRect(ox-brick.width/2,oy-brick.height/2,brick.width,brick.height);}}

    drawParticles(ctx);
    const burrow=sceneId==='desert'&&state.desertBurrow;
    let hideForBurrow=false;
    if(burrow&&burrow.stage!=='at-hole'){const age=now-burrow.startedAt;const atX=burrow.stage==='digging'?burrow.sourceX:burrow.targetX,atY=burrow.stage==='digging'?burrow.sourceY:burrow.targetY;hideForBurrow=(burrow.stage==='digging'&&age>200)||(burrow.stage==='emerging'&&age<200);}
    if(sceneId==='cave'&&state.caveEffectEnabled)hideForBurrow=!(state.caveDrop&&state.caveDrop.time>=CaveSelection.normalStart);
    if(!hideForBurrow)drawPlayer(ctx,sceneId,player,playerOpacity);
    if(sceneId==='loess'&&state.loessStormEnabled){
      const settings=C.loessWeather;
      const sandFrames=effects.loessSand;
      if(sandFrames?.length){
        const frame=sandFrames[Math.floor(state.loessClock*settings.sandFps/1000)%sandFrames.length];
        // Crop the transparent sky/ground margins so dust fills the visible map.
        ctx.save();
        ctx.globalAlpha=settings.sandOpacity;
        ctx.drawImage(frame,0,56,256,160,scene.x,scene.y,scene.width,scene.height);
        ctx.restore();
      }
      const tornado=state.loessTornado;
      if(tornado){
        const elapsed=state.loessClock-tornado.startedAt;
        // Align the visible ground dust near source row 228 of 256 with the route.
        const bottom=tornado.y+settings.tornadoHeight*(1-settings.tornadoGroundAnchor);
        drawFrames(ctx,effects.loessWind,elapsed,settings.tornadoFps,tornado.x,bottom,settings.tornadoWidth,settings.tornadoHeight,settings.tornadoOpacity);
      }
    }
    if(burrow&&burrow.stage!=='at-hole'){const age=now-burrow.startedAt,atX=burrow.stage==='digging'?burrow.sourceX:burrow.targetX,atY=burrow.stage==='digging'?burrow.sourceY:burrow.targetY;drawFrames(ctx,effects.burrowJump,age,25,atX+6,atY+60,190,190,.94,false);}
    if(sceneId==='glacier'&&state.glacierWeatherEnabled){
      const t=(now-state.glacierWeatherStartedAt)/1000;
      const tile=(im,size,dx,dy,alpha)=>{if(!im)return;ctx.save();ctx.globalAlpha=alpha;for(let x=scene.x-size+(dx%size);x<scene.x+scene.width+size;x+=size)for(let y=scene.y-size+(dy%size);y<scene.y+scene.height+size;y+=size)ctx.drawImage(im,x,y,size,size);ctx.restore();};
      tile(effects.glacierFog,1024,t*8,0,.35);tile(effects.glacierFog,1024,t*13+480,320,.25);
      tile(effects.glacierSnow,1024,t*5,t*35,.7);
      if(effects.glacierWind){
        ctx.save();
        // Sparse map-fixed gusts, with independent pauses rather than a tiled grid.
        const gusts=[[.18,.28,0,2.3],[.54,.58,.73,2.9],[.81,.20,1.42,2.6]];
        for(const [nx,ny,delay,period] of gusts){
          const phase=((t-delay)%period+period)%period;
          if(phase>=.5)continue;
          const w=384,h=192;
          const x=scene.x+32+nx*Math.max(0,scene.width-w-64);
          const y=scene.y+32+ny*Math.max(0,scene.height-h-64);
          // Fade out before the viewport can cut a gust in half; positions stay in the map.
          const margin=Math.min(x-cam.x,cam.x+viewWidth-x-w,y-cam.y,cam.y+C.viewHeight-y-h);
          const edgeAlpha=Math.max(0,Math.min(1,margin/48));
          if(!edgeAlpha)continue;
          ctx.globalAlpha=.65*edgeAlpha*Math.sin(Math.PI*phase/.5);
          ctx.drawImage(effects.glacierWind,Math.min(5,Math.floor(phase*12))*384,0,384,192,x,y,w,h);
        }
        ctx.restore();
      }
    }
    if(sceneId==='glacier'&&state.glacierIceBlast){const b=state.glacierIceBlast;drawFrames(ctx,effects.iceBlast,now-b.startedAt,24,b.x,b.y,112,94,.42,false);}
    if(sceneId==='loess'&&state.loessLift){ctx.save();ctx.globalAlpha=.15;ctx.beginPath();ctx.ellipse(player.x,player.y+15,27,8,0,0,Math.PI*2);ctx.fillStyle='#f5bd62';ctx.fill();ctx.restore();}
    if(!karst)ForegroundLayer.draw(ctx,images[sceneId],C.scenes[sceneId]);
    if(sceneId==='cave'&&state.caveEffectEnabled)CaveSelection.draw(ctx,state);
    if(sceneId==='coast'&&state.coastTide)state.coastTide.draw(ctx,scene);
    if(sceneId==='danxia')DanxiaGameplay.drawOverlay(ctx,state,images.danxia);
    if(C.debug){
      ctx.lineWidth=2;ctx.strokeStyle='#ff507a';
      for(const id of ids){const path=state.sceneManager.paths[id],sc=C.scenes[id];ctx.beginPath();for(let x=path.start;x<=path.end;x+=2){const y=path.height(x);x===path.start?ctx.moveTo(x+sc.x,y+sc.y):ctx.lineTo(x+sc.x,y+sc.y);}ctx.stroke();}
      const b=player.collider;ctx.strokeStyle='#fff';ctx.strokeRect(b.x,b.y,b.width,b.height);ctx.fillStyle='#fff';ctx.fillRect(player.x-2,player.y-2,4,4);
    }
    ctx.restore();
  }
  function draw(){
    if(!ready||world.visible)return;
    const scale=canvas.width/viewWidth;ctx.setTransform(scale,0,0,scale,0,0);ctx.fillStyle='#051e26';ctx.fillRect(0,0,viewWidth,C.viewHeight);
    drawView(state.sceneId,state.camera,state.player,0,1,state.transition.active);
    if(state.sceneId==='danxia')DanxiaGameplay.drawHint(ctx,state,viewWidth);
    if(state.sceneId==='yardang'&&state.yardangHintRemaining>0){
      ctx.save();ctx.fillStyle='#fff';ctx.font='18px sans-serif';ctx.textAlign='center';
      ctx.fillText('方向键爬行 · E 切换角色',viewWidth/2,160);ctx.restore();
    }
    ui.draw(ctx,performance.now());state.levelTransition.draw(ctx,viewWidth,C.viewHeight);
  }
  function tick(time){
    if(previousTime)accumulator+=Math.min((time-previousTime)/1000,.1);
    const dt = previousTime ? Math.min((time-previousTime)/1000, .1) : 0;
    previousTime=time;
    if(!world.blocked)updateParticles(dt);

    while(accumulator>=C.fixedStep){world.step(C.fixedStep);if(!world.blocked&&!ui.paused){const input={left:keys.has('KeyA')||keys.has('ArrowLeft'),right:keys.has('KeyD')||keys.has('ArrowRight'),up:keys.has('KeyW')||keys.has('ArrowUp'),down:keys.has('ArrowDown')||keys.has('KeyS'),stopSprint:keys.has('Space')};if(state.sceneId==='volcano'&&state.volcanoFlowerActive){const fp=state.volcanoFlowerPosition,sc=C.scenes.volcano,dx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0),dy=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0),length=Math.hypot(dx,dy)||1,blend=1-Math.exp(-1.8*C.fixedStep),speed=72;fp.vx+=(dx/length*speed-fp.vx)*blend;fp.vy+=(dy/length*speed-fp.vy)*blend;fp.x=Math.max(sc.x+52,Math.min(sc.x+sc.width-52,fp.x+fp.vx*C.fixedStep));fp.y=Math.max(sc.y+60,Math.min(sc.y+sc.height-60,fp.y+fp.vy*C.fixedStep));if(fp.x<=sc.x+52||fp.x>=sc.x+sc.width-52)fp.vx=0;if(fp.y<=sc.y+60||fp.y>=sc.y+sc.height-60)fp.vy=0;const personInput={left:keys.has('KeyA'),right:keys.has('KeyD'),up:keys.has('KeyW'),down:keys.has('KeyS'),stopSprint:keys.has('Space')};ChapterController.step(state,personInput,C.fixedStep);
      if(state.sceneId==='volcano'&&state.volcanoFlowerActive&&!state.levelTransition.active){
        if(dx)fp.facing=Math.sign(dx);
        if(!fp.facing)fp.facing=state.player.facing||1;
        state.camera.update(fp,sc,C.fixedStep);
        updateVolcanoFlowerEffects(fp,C.fixedStep,time);
      }}else ChapterController.step(state,input,C.fixedStep);}accumulator-=C.fixedStep;}
    if(state.completed&&!completionLogged){completionLogged=true;console.log('journey complete');}
    if(!world.blocked)audioSystem.update(state);draw();world.draw();requestAnimationFrame(tick);
  }
  globalThis.surfaceDemo={worldMap:world,get ready(){return ready;},get state(){return {...state.player,scene:state.sceneId,animation:state.animator.state,frame:state.animator.frame,cameraX:state.camera.x,cameraY:state.camera.y,transition:state.transition.active,progress:state.transition.progress,levelTransition:state.levelTransition.active,levelProgress:state.levelTransition.progress,departing:state.departing,completed:state.completed};},restart,guide:{register:(id,data)=>ui.register(id,data)},points:DISCOVERY_POINTS,config:C};
  function loadGameAssets(){
    const tasks=Object.entries(C.scenes).map(([id,sc])=>{const img=images[id]=new Image();return load(img,sc.image).then(()=>{if(img.naturalWidth!==sc.width||img.naturalHeight!==sc.height)throw Error(id+' 地图尺寸不符');});});
    const actionImage=new Image(),iconImage=new Image();
    const danxiaActionTask=load(actionImage,'assets/低多边形山羊骑士跳跃动画精灵表 (1).png').then(()=>images.danxiaAction=actionImage);
    const obstacleIconTask=load(iconImage,'assets/archive_24dp_F3F3F3_FILL0_wght400_GRAD0_opsz24.png').then(()=>images.obstacleIcon=iconImage);
    const danxiaRiderImg=new Image();
    const danxiaRiderTask=load(danxiaRiderImg,'assets/danxia-rider-cutout.png?v=danxia-cutout-3').then(()=>{images.danxiaRider=danxiaRiderImg;}).catch(()=>{
      console.warn('assets/danxia-rider.png 尚未就绪，丹霞暂时使用原角色');
    });
    const riderImg = new Image();
    const riderTask = load(riderImg, 'assets/rider.png').then(() => {
      images['rider'] = processTransparency(riderImg);
    }).catch(() => {
      console.warn('assets/rider.png 未找到，NPC 将不会显示');
    });
    const optional=(url)=>{const im=new Image();return load(im,url).then(()=>im).catch(error=>{console.warn('可选效果资源加载失败',url,error);return null;});};
    const volcanoFlowerTask=Promise.all([...new Set([...volcanoFlowerLayout.layers.map(n=>n.file),...volcanoTrailFiles])].map(file=>optional(`assets/volcano-flower/${file}`).then(im=>{if(im)volcanoFlowerImages[file]=im;})));
    const sequence=(dir,count,ext,pad=3)=>Promise.all(Array.from({length:count},(_,i)=>optional(`assets/${dir}/frame-${String(i+1).padStart(pad,'0')}.${ext}`))).then(a=>a.filter(Boolean));
    const volcanoBackgroundTasks=['深蓝夜色中的暖秋花谷.png','星夜峡谷中的落英花簇.png'].map((file,index)=>{
      const image=new Image();
      return load(image,'assets/'+file).then(()=>{images['volcanoBackground'+(index+1)]=image;});
    });
    const effectTasks=[sequence('loess-sandstorm-frames',160,'webp').then(a=>effects.loessSand=a),sequence('loess-tornado-frames',72,'webp').then(a=>effects.loessWind=a),sequence('desert-burrow-dust/jump-dust',14,'png').then(a=>effects.burrowJump=a),...[["glacierFog","overlays/fog/fog.png"],["glacierSnow","overlays/snow_far/snow_far.png"],["glacierWind","effects/wind_gust/effect.png"]].map(([key,file])=>optional(`assets/free-weather-effects-weathereffectsfree-v1-1-0/${file}`).then(im=>effects[key]=im)),sequence('jerboa-frames',24,'png',2).then(a=>effects.jerboa=a),sequence('ice-blast-frames',18,'png').then(a=>effects.iceBlast=a),Promise.all(Array.from({length:8},(_,i)=>optional(`assets/glacier-brick-crops/brick-${i+1}.png`))).then(a=>effects.bricks=a),Promise.all(['far','mid','near'].map(layer=>optional(`assets/WinterFX_SnowfallAndBlizzardLoops_Free_Everything_6/WinterFX_SnowfallAndBlizzardLoops_Free_Everything/layers/snowfall/day/snowfall_level2_calm_day_layer-${layer}.png`))).then(a=>effects.snowLayers=a)];
    const miscTasks=[['karstMonkey','assets/白头叶猴跃起动作序列精灵图.png'],['karstVines','assets/热带丛林藤蔓与叶冠素材集.png'],['jumpDust','assets/jump-dust.gif'],['dustKick','assets/dust-kick.gif'],['waterSplash','assets/water-splash (1).gif'],['yardangLizard','assets/yardang-lizard.png'],['yardangLizardWalk','assets/低多边形蜥蜴爬行动画精灵表.png']].map(([key,url])=>optional(url).then(im=>images[key]=im));
    Promise.all([...tasks,...volcanoBackgroundTasks,volcanoFlowerTask, riderTask, danxiaRiderTask, danxiaActionTask, obstacleIconTask, load(sprite,'assets/player-atlas.png'),...effectTasks,...miscTasks]).then(()=>{ready=true;resize();world.setReady();addEventListener('resize',resize);}).catch(reportLoadError);
  }
  requestAnimationFrame(tick);
  loadGameAssets();
})();
