const assert=require('node:assert/strict');
const baseline=require('../references/pre-annotation-scenes.json');
for(const n of ['config','chapter-config','annotation-updates','ground-path','player-controller','player-animator','camera-controller','scene-transition','cave-transition','physics','level-transition','chapter-controller'])require('../'+n+'.js');
for(const id of ['surface','cave','volcano'])assert.deepEqual(CONFIG.scenes[id],baseline[id],id+' must only gain discovery points outside scene config');
for(const id of Object.keys(baseline).filter(id=>id!=='yardang'))assert.deepEqual(CONFIG.scenes[id].path,baseline[id].path,id+' original nodes');
for(const point of baseline.yardang.path.filter(([x])=>x>=190&&x<=1874))assert.ok(CONFIG.scenes.yardang.path.some(p=>p[0]===point[0]&&p[1]===point[1]));
const original=new GroundPath(baseline.yardang.path),updated=new GroundPath(CONFIG.scenes.yardang.path);
for(let x=200;x<=1838;x++)assert.equal(original.height(x),updated.height(x),'unmarked yardang interior');
const points=Object.values(DISCOVERY_POINTS).flat();assert.equal(points.length,27);assert.equal(new Set(points.map(p=>p.id)).size,27);assert.equal(new Set(points.map(p=>p.contentId)).size,27);
const s=ChapterController.createState();s.levelTransition.begin(s,'surface',false);
for(let i=0;i<59;i++)ChapterController.step(s,{},.7/60);
assert.equal(s.sceneId,'danxia');assert.ok(s.levelTransition.progress<.5);
ChapterController.step(s,{},.02);assert.equal(s.sceneId,'surface');assert.ok(s.levelTransition.active);assert.equal(s.player.x,CONFIG.spawnX);
for(let i=0;i<65;i++)ChapterController.step(s,{},.7/60);
assert.equal(s.levelTransition.active,false);assert.equal(s.sceneId,'surface');
// Navigation remains available after the last chapter has completed.
s.completed=true;s.levelTransition.begin(s,'glacier',false);ChapterController.step(s,{},.71);assert.equal(s.sceneId,'glacier');
console.log('PASS: protected three scene configs, original route nodes, unchanged yardang interior, unique 27 points, opaque midpoint timing, karst entry and completed-game navigation');
