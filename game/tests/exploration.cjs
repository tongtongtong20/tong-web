const assert=require('node:assert/strict');
for(const name of ['config','ground-path','player-controller','player-animator','camera-controller','scene-transition','cave-transition','physics'])require('../'+name+'.js');
assert.deepEqual(Object.keys(CONFIG.scenes),['surface','cave']);
assert.deepEqual(CONFIG.animation.run,[0,1,2,3,4,5,6,7]);
const a=new PlayerAnimator();a.update({moving:true},0);
for(let i=1;i<=16;i++){a.update({moving:true},1/16);assert.equal(a.frame,i%8);}
a.update({moving:false},.1);assert.equal(a.frame,0);
const s=SurfacePhysics.createState(),dt=CONFIG.fixedStep;
let sawDescent=false,last={x:s.player.x,y:s.player.y,cx:s.camera.x,cy:s.camera.y};
assert.equal(s.player.x,290);assert.equal(s.player.y,477);
for(let i=0;i<4000;i++){
 SurfacePhysics.step(s,{left:false,right:true},dt);
 const p=s.player;
 assert.ok(Math.abs(p.x-last.x)<2);assert.ok(Math.abs(p.y-last.y)<5);
 assert.ok(Math.abs(s.camera.x-last.cx)<3);assert.ok(Math.abs(s.camera.y-last.cy)<4);
 if(s.transition.active)sawDescent=true;
 else {const sc=CONFIG.scenes[s.sceneId];assert.ok(Math.abs(p.y-sc.y-s.sceneManager.paths[s.sceneId].height(p.x-sc.x))<1e-7);}
 last={x:p.x,y:p.y,cx:s.camera.x,cy:s.camera.y};
}
assert.ok(sawDescent);assert.equal(s.sceneId,'cave');assert.equal(s.camera.y,800);
assert.equal(s.player.x,3080);
for(let i=0;i<100;i++)SurfacePhysics.step(s,{left:true,right:false},dt);
assert.equal(s.player.facing,-1);assert.ok(s.player.x<3080);
for(let i=0;i<100;i++)SurfacePhysics.step(s,{left:false,right:false},dt);
assert.equal(s.animator.state,'idle');assert.equal(s.player.vx,0);
console.log('PASS: restored karst paths, continuous cave descent/camera, cave endpoint and reverse, preserved 8-frame cycle and idle');
