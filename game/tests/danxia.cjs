const assert=require('node:assert/strict');
const saved=new Map();global.localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
for(const n of ['config','chapter-config','annotation-updates','ground-path','player-controller','player-animator','camera-controller','scene-transition','cave-transition','physics','level-transition','danxia-gameplay','chapter-controller'])require('../'+n+'.js');
const s=ChapterController.createState(),dt=CONFIG.fixedStep,idle={};
const step=(input=idle,n=1)=>{for(let i=0;i<n;i++)ChapterController.step(s,input,dt);};
let block=s.interactiveObjects.find(o=>o.id==='magic_block');
s.player.x=block.x;s.player.y=block.y-block.height/2;s.player.jumpOffset=s.player.y-s.sceneManager.paths.danxia.height(s.player.x);s.player.onObject=block;
step({up:true});step(idle,12);step({up:true});step(idle,300);
assert.equal(block.visible,false,'double jump destroys obstacle');assert.equal(s.danxiaGoatUnlocked,true);assert.equal(s.danxiaTransformed,true);assert(ObstacleMemory.has('danxia:magic_block'));assert(s.danxiaHintRemaining>0);
step(idle,400);assert.equal(s.danxiaHintRemaining,0);
DanxiaGameplay.toggle(s);step(idle,180);assert.equal(s.danxiaTransformed,false,'human stays human, no timer flipping it back');assert.equal(s.danxiaHintRemaining,0);
DanxiaGameplay.toggle(s);step(idle,180);assert.equal(s.danxiaTransformed,true);assert.equal(s.danxiaHintRemaining,0);
s.player.x=680;s.player.y=s.sceneManager.paths.danxia.height(680);s.player.jumpOffset=0;s.player.grounded=true;s.player.onObject=null;
step(idle,20);assert.equal(s.player.x,680,'no automatic descent');assert(DanxiaGameplay.atRock(s));
step({down:true});step(idle,200);assert.equal(s.danxiaGoatRouteStage,'await-up');assert(Math.abs(s.player.x-520)<1);assert(Math.abs(s.player.y-715)<1);
step({right:true},12);assert(s.player.x>520,'can move at lower ledge');step(idle,1);step({up:true});step(idle,200);assert.equal(s.danxiaGoatRouteStage,'seeking-rock');assert(Math.abs(s.player.x-680)<1);
step({right:true},30);assert(s.player.x>700,'free to leave after returning');
s.player.x=680;step(idle,30);step({down:true});step(idle,200);assert.equal(s.danxiaGoatRouteStage,'await-up','route repeatable');
const draws=[],ctx={save(){},restore(){},translate(){},scale(){},drawImage(...a){draws.push(a)}};const still={width:826,height:857},action={naturalWidth:1536};
s.player.moving=false;DanxiaGameplay.drawRider(ctx,s,still,action);const h=draws.pop().at(-1);
s.player.moving=true;for(let i=0;i<8;i++){s.danxiaMotionTime=i*.110+.001;DanxiaGameplay.drawRider(ctx,s,still,action);const args=draws.pop();assert(args.length===9);assert(Math.abs(args.at(-1)-h)<1,'motion visible height matches idle');assert(Math.abs(args[6]+args[8])<.001,'feet anchored');}
ChapterController.enter(s,'danxia',false);assert(!s.interactiveObjects.find(o=>o.id==='magic_block').visible);assert(s.danxiaGoatUnlocked);assert.equal(s.danxiaHintRemaining,0);
step({right:true},100);assert(Math.abs(s.player.vx-210)<.001);s.player.sprinting=true;step({right:true},30);assert(Math.abs(s.player.vx-210)<.001);
ChapterController.enter(s,'glacier',false);s.player.lastRightPressTime=-Infinity;step({right:true},100);assert(Math.abs(s.player.vx-105)<.001,'ordinary role speed not changed');
console.log('PASS: obstacle, transform, E, hint, repeatable routes, movement, frame size/anchor, memory, other-role speed');

ChapterController.enter(s,'danxia',false);
const humanRoute=s.sceneManager.paths.danxia,goatRoute=DanxiaGameplay.activePath(s);
assert.notEqual(goatRoute,humanRoute,'separate route object');
assert.equal(goatRoute.height(880),554);assert.equal(goatRoute.height(1815),580);
assert.notEqual(goatRoute.height(880),humanRoute.height(880),'yellow path differs from human path');
s.player.x=880;s.player.grounded=true;s.player.jumpOffset=0;step(idle,1);assert.equal(s.player.y,554,'physics follows goat route');
s.player.x=680;s.player.grounded=true;step(idle,1);s.danxiaHintRemaining=2;
assert.equal(DanxiaGameplay.routeHint(s),'按 ↓ 下去');
const labels=[],hintCtx={save(){},restore(){},fillText(...args){labels.push(args)}};
DanxiaGameplay.drawHint(hintCtx,s,1365);assert.deepEqual(labels.map(x=>x[0]),['按 ↓ 下去','按 E 切换角色']);
s.camera.x=680;labels.length=0;DanxiaGameplay.drawHint(hintCtx,s,1365);assert.equal(labels[0][1],1365*.52,'hint remains on screen despite camera');
step({down:true});step(idle,200);assert.equal(DanxiaGameplay.routeHint(s),'按 ↑ 返回');assert.equal(s.player.y,715);
step({up:true});step(idle,200);assert.equal(s.player.y,561);assert.equal(DanxiaGameplay.routeHint(s),'按 ↓ 下去');
DanxiaGameplay.toggle(s);step(idle,100);assert.equal(DanxiaGameplay.activePath(s),humanRoute);assert.equal(s.player.y,humanRoute.height(s.player.x));assert.equal(DanxiaGameplay.routeHint(s),'');
console.log('PASS: independent yellow route, human route restored, bidirectional slope, visible direction hints including during E hint');

assert(DanxiaGameplay.slopeRoute.every((p,i,a)=>!i||(p[0]<a[i-1][0]&&p[1]>a[i-1][1])),"descent goes directly down-left without circling back");

ChapterController.enter(s,'danxia',false);s.player.x=755;s.player.y=DanxiaGameplay.activePath(s).height(755);s.player.grounded=true;step({down:true});assert.deepEqual(s.danxiaRouteTop,[755,DanxiaGameplay.activePath(s).height(755)]);assert.equal(s.danxiaRoutePoints.length,2);let previous=s.player.x;for(let i=0;i<200;i++){step(idle);assert(s.player.x<=previous+.001,'no forward detour');previous=s.player.x;}assert.equal(s.player.x,520);step({up:true});step(idle,200);assert(Math.abs(s.player.x-755)<.01,'returns to actual departure point');
