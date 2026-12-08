// 原图坐标 / 秒。地图原文件保持不变；游戏只控制路线、镜头与渲染。
globalThis.CONFIG = {
  viewHeight:768, fixedStep:1/120, debug:false,
  spawnX:290,
  player:{moveSpeed:105,acceleration:1100,deceleration:1600,height:54,colliderWidth:14,colliderHeight:36,jumpForce:450,gravity:1200,doubleJumpForce:400,sprintMultiplier:2,jerboaJumpMultiplier:2},
  animation:{runFPS:16,idle:0,run:[0,1,2,3,4,5,6,7],cellWidth:288,cellHeight:260,footX:180,footY:244,artHeight:230},
  camera:{followSpeed:4.5,lookSpeed:3,deadZone:26,rightPosition:0.4,leftPosition:0.6},
  caveTransition:{duration:4.2,seamStart:670,seamEnd:950},
  scenes:{
    surface:{image:'assets/surface.png',x:0,y:0,width:2048,height:768,
      spawn:290,exit:1233,next:'cave',transition:'cave',
      path:[[202,473],[290,477],[365,505],[455,520],[565,541],[690,548],[731,525],[765,501],[789,496],[808,553],[895,563],[974,556],[1100,559],[1190,558],[1233,559]]},
    cave:{image:'assets/cave.png',x:1060,y:800,width:2048,height:768,spawn:235,exit:2020,next:null,
      // 黑线的主要坡度；略去阶梯纹理。中央石笋保留为平滑的大型起伏。
      path:[[235,382],[275,387],[320,410],[385,428],[470,453],[540,458],[660,456],[725,473],
        [860,482],[975,490],[1070,501],[1155,510],[1217,515],[1246,481],[1260,482],
        [1295,513],[1400,519],[1495,488],[1560,481],[1705,484],[1805,488],[1910,476],[2020,468]]}
  }
};
