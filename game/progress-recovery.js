// Recovered from the Codex file:// browser store on 2026-11-09.
// Merge only known saved progress; do not replace newer progress already in this browser.
globalThis.RECOVERED_GAME_PROGRESS={
  obstacles:['volcano:volcano_breakable_block'],
  world:{
    lastSceneId:'danxia',
    seen:['glacier.1','danxia.1','danxia.2','danxia.3'],
    checkpoints:{danxia:{x:1111.152777777777,y:566.356952980906,facing:1,cameraX:539.0194444444406,cameraY:0,look:0.40000000000000113,departing:false,completed:false}}
  }
};
(()=>{
  try{
    if(localStorage.getItem('surface-demo.destroyed-obstacles.reset.v1')!=='1'){
      const key='surface-demo.destroyed-obstacles.v1';
      const saved=JSON.parse(localStorage.getItem(key)||'[]');
      const merged=[...new Set([...saved,...RECOVERED_GAME_PROGRESS.obstacles])];
      localStorage.setItem(key,JSON.stringify(merged));
    }
  }catch(error){console.warn('已恢复的障碍记录无法写入浏览器存储',error);}
  try{
    const key='landform-world-progress',recovered=RECOVERED_GAME_PROGRESS.world;
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    const seen=[...new Set([...(recovered.seen||[]),...(saved?.seen||[])])];
    const checkpoints={...recovered.checkpoints,...(saved?.checkpoints||{})};
    localStorage.setItem(key,JSON.stringify({...recovered,...saved,seen,checkpoints,lastSceneId:saved?.lastSceneId||recovered.lastSceneId}));
  }catch(error){console.warn('已恢复的地图进度无法写入浏览器存储',error);}
  try{
    const key='discovered_points',saved=JSON.parse(localStorage.getItem(key)||'[]');
    localStorage.setItem(key,JSON.stringify([...new Set([...saved,...(RECOVERED_GAME_PROGRESS.world.seen||[])])]));
  }catch(error){console.warn('已恢复的探索点记录无法写入浏览器存储',error);}
})();
