const assert=require('node:assert/strict');
for(const n of ['config','chapter-config','annotation-updates','ground-path','player-controller','player-animator','camera-controller','scene-transition','cave-transition','physics','level-transition','chapter-controller'])require('../'+n+'.js');
const dt=CONFIG.fixedStep,right={right:true,left:false},idle={right:false,left:false};
const order=['danxia','glacier','desert','surface','cave','yardang','coast','loess','volcano'];
let s=ChapterController.createState(),visited=[s.sceneId],changes=0,caveSeen=false,levelCount=0,previousX=s.player.x,previousScene=s.sceneId;
for(let i=0;i<45000&&!s.completed;i++){
 const wasLevel=s.levelTransition.active;
 ChapterController.step(s,right,dt);
 assert.ok(s.animator.frame>=0&&s.animator.frame<8);
 if(s.transition.active)caveSeen=true;
 if(s.levelTransition.active&&!wasLevel){
   levelCount++;const sc=CONFIG.scenes[s.sceneId];
   if(sc.exitInside)assert.ok(s.player.x>=sc.x+sc.exit);else assert.ok(s.player.x-CONFIG.animation.footX*CONFIG.player.height/CONFIG.animation.artHeight>sc.x+Math.max(sc.exit,sc.width));
 }
 if(s.sceneId!==previousScene){visited.push(s.sceneId);changes++;}
 if(!s.levelTransition.active&&!s.transition.active&&!s.departing&&!s.completed){
   const sc=CONFIG.scenes[s.sceneId];assert.ok(Math.abs(s.player.y-sc.y-s.sceneManager.paths[s.sceneId].height(s.player.x-sc.x))<1e-6);
 }
 previousScene=s.sceneId;previousX=s.player.x;
}
assert.deepEqual(visited,order);assert.equal(changes,8);assert.equal(levelCount,7);assert.ok(caveSeen);assert.ok(s.completed);
// Releasing/turning before the complete exit does not trigger a level transition.
s=ChapterController.createState();const sc=CONFIG.scenes.danxia;
s.player.x=sc.exit;s.player.y=s.sceneManager.paths.danxia.height(sc.exit);
ChapterController.step(s,right,dt);assert.ok(s.departing);assert.equal(s.levelTransition.active,false);
for(let i=0;i<50;i++)ChapterController.step(s,idle,dt);assert.equal(s.levelTransition.active,false);
for(let i=0;i<60;i++)ChapterController.step(s,{right:false,left:true},dt);assert.ok(s.player.x<sc.exit);assert.equal(s.departing,false);
// Compare the protected original karst runtime with the wrapper tick for tick.
const old=SurfacePhysics.createState();s=ChapterController.createState();ChapterController.enter(s,'surface',false);
for(let i=0;i<2000;i++){
 SurfacePhysics.step(old,right,dt);ChapterController.step(s,right,dt);
 assert.equal(s.sceneId,old.sceneId);
 for(const key of ['x','y','vx','facing','grounded'])assert.equal(s.player[key],old.player[key]);
 for(const key of ['x','y','look'])assert.equal(s.camera[key],old.camera[key]);
 assert.equal(s.transition.progress,old.transition.progress);
}
for(const id of order.filter(id=>!['surface','cave'].includes(id))){
 const m=CONFIG.scenes[id];assert.equal(m.x,0);assert.equal(m.y,0);
 assert.ok(m.spawn>=m.path[0][0]&&m.spawn<=m.path.at(-1)[0]);assert.equal(m.exit,m.path.at(-1)[0]);
 for(let i=1;i<m.path.length;i++)assert.ok(m.path[i][0]>m.path[i-1][0]);
}
console.log('PASS: all 8 chapters / 9 scenes, 7 independent transitions after full exit, preserved karst tick equality, path-following, pause/reverse before exit, completion and 8-frame animation');
