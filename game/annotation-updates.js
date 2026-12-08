// Incremental manual annotations; original chapter-config.js is preserved.
(() => {
const s=CONFIG.scenes;
s.desert.spawn=270;s.danxia.spawn=291;s.glacier.spawn=275;s.loess.spawn=85;
s.desert.occlusions=[...(s.desert.occlusions||[]),[[1578,636],[1596,622],[1607,599],[1617,624],[1625,605],[1638,625],[1651,612],[1660,634],[1695,654],[1695,673],[1578,673]]];
s.glacier.rightOcclusion=null;
s.loess.leftOcclusion=[[0,429],[38,457],[50,491],[69,480],[85,506],[121,510],[146,531],[0,557]];
s.danxia.rightOcclusion=[[1920,605],[1937,577],[1951,582],[1964,543],[1976,569],[1990,527],[2003,554],[2023,515],[2048,511],[2048,768],[1920,768]];
s.coast.rightOcclusion=[[1943,609],[1959,578],[1970,589],[1981,550],[1991,561],[2004,516],[2015,539],[2024,497],[2048,474],[2048,768],[1943,768]];
s.yardang.spawn=115;
s.yardang.path=[[115,395],[170,407],[190,481],...s.yardang.path.filter(([x])=>x>190&&x<=1874),[1900,480],[1940,448],[1980,415],[2015,395]];
s.yardang.rightOcclusion=[[1978,352],[2014,324],[2032,326],[2048,343],[2048,768],[1980,768],[1980,438]];
s.yardang.exitInside=true;
// Only the explicitly drawn yellow correction; no image processing or route extraction.
s.glacier.pathPatches=[{start:264,end:2030,points:[[264,588.9],[275,570],[440,570],[510,590],[600,590],[632,582],[720,582],[775,586],[806,578],[880,578],[920,589],[1030,600],[1170,601],[1270,593],[1360,584],[1450,586],[1510,595],[1670,595],[1830,595],[1930,583],[2030,575]]}];
})();
globalThis.DISCOVERY_POINTS=Object.fromEntries(Object.entries({
desert:[[619,297],[1695,200],[359,596]],yardang:[[607,221],[1137,420],[1480,323]],
glacier:[[700,264],[1215,433],[1658,277]],loess:[[560,256],[855,391],[1335,345]],
volcano:[[243,321],[1217,342],[1460,214]],cave:[[1246,337],[1694,380],[930,630]],
danxia:[[694,342],[1593,475],[458,657]],coast:[[670,383],[1110,269],[1679,272]],
surface:[[845,218],[1309,198],[1403,559]]
}).map(([scene,points])=>[scene,points.map(([x,y],i)=>({id:`${scene}-discovery-${i+1}`,contentId:`${scene}.${i+1}`,x,y}))]));
