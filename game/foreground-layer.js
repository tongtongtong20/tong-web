// 仅新地图的手工前景裁切。用原图同位置像素覆盖人物，不参与路线和碰撞。
class ForegroundLayer {
  static draw(ctx,image,scene){
    for(const polygon of [scene.leftOcclusion,scene.rightOcclusion,...(scene.occlusions||[])].filter(Boolean)){
      ctx.save();ctx.beginPath();polygon.forEach(([x,y],i)=>i?ctx.lineTo(scene.x+x,scene.y+y):ctx.moveTo(scene.x+x,scene.y+y));ctx.closePath();ctx.clip();
      ctx.drawImage(image,scene.x,scene.y);ctx.restore();
    }
  }
}
globalThis.ForegroundLayer=ForegroundLayer;
