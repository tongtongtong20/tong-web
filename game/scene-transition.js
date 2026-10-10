// 场景注册和通用边界遮挡。新地图只需添加配置及相应过渡类型。
class SceneTransition {
  constructor(scenes){this.scenes=scenes;this.paths=Object.fromEntries(Object.entries(scenes).map(([id,s])=>[id,new GroundPath(s.path)]));}
  drawMap(ctx,image,scene){ctx.drawImage(image,scene.x,scene.y);}
  drawSeam(ctx,camera,roofImage,progress){
    const C=CONFIG.caveTransition,w=CONFIG.viewHeight*16/9;
    ctx.save();const opacity=Math.min(1,progress*8,(1-progress)*6);ctx.globalAlpha=opacity;
    // 接缝是局部竖井阴影，不是全屏黑幕。两张原图同时保留在世界坐标。
    const g=ctx.createLinearGradient(0,C.seamStart,0,C.seamEnd);
    g.addColorStop(0,'rgba(5,30,38,0)');g.addColorStop(.31,'rgba(5,30,38,.97)');
    g.addColorStop(.47,'#051e26');g.addColorStop(.65,'rgba(5,30,38,.97)');g.addColorStop(1,'rgba(5,30,38,0)');
    ctx.fillStyle=g;ctx.fillRect(camera.x,C.seamStart,w,C.seamEnd-C.seamStart);
    // 复用原洞顶的纹理覆盖接缝，不生成或重绘美术；柔化上下边缘。
    if(!this.roof){
      this.roof=document.createElement('canvas');this.roof.width=2048;this.roof.height=260;
      const r=this.roof.getContext('2d');r.drawImage(roofImage,0,0);
      r.globalCompositeOperation='destination-in';const fade=r.createLinearGradient(0,0,0,260);
      fade.addColorStop(0,'transparent');fade.addColorStop(.3,'#000');fade.addColorStop(.65,'#000');fade.addColorStop(1,'transparent');
      r.fillStyle=fade;r.fillRect(0,0,2048,260);
      const side=r.createLinearGradient(0,0,120,0);side.addColorStop(0,'transparent');side.addColorStop(1,'#000');r.fillStyle=side;r.fillRect(0,0,2048,260);
    }
    ctx.save();ctx.filter='brightness(.42)';ctx.globalAlpha=opacity*.85;
    ctx.drawImage(this.roof,this.scenes.cave.x,C.seamStart);ctx.restore();
    // 入口岩壁遮住下降时露出的横向图边，平时完全不覆盖地图。
    const cave=this.scenes.cave,surface=this.scenes.surface;
    const left=ctx.createLinearGradient(cave.x,0,cave.x+100,0);left.addColorStop(0,'#051e26');left.addColorStop(1,'rgba(5,30,38,0)');
    ctx.save();ctx.globalAlpha=opacity;
    ctx.fillStyle=left;ctx.fillRect(cave.x,cave.y,100,768);ctx.restore();
    const right=ctx.createLinearGradient(surface.width-100,0,surface.width,0);right.addColorStop(0,'rgba(5,30,38,0)');right.addColorStop(1,'#051e26');
    ctx.fillStyle=right;ctx.fillRect(surface.width-100,0,100,768);
    ctx.restore();
  }
}
globalThis.SceneTransition=SceneTransition;
