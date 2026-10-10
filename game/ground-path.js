// 单调三次插值：节点之间连续、平滑，不产生超出节点高度的尖峰。
class GroundPath {
  constructor(points){
    this.points=points;const d=points.slice(1).map((p,i)=>(p[1]-points[i][1])/(p[0]-points[i][0]));
    this.slopes=points.map((_,i)=>i===0?d[0]:i===points.length-1?d.at(-1):d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  }
  get start(){return this.points[0][0];}get end(){return this.points.at(-1)[0];}
  height(x){
    if(x<this.start||x>this.end)return null;
    for(let i=0;i<this.points.length-1;i++){
      const a=this.points[i],b=this.points[i+1];if(x>b[0])continue;
      const h=b[0]-a[0],t=(x-a[0])/h;
      return (2*t**3-3*t*t+1)*a[1]+(t**3-2*t*t+t)*h*this.slopes[i]+(-2*t**3+3*t*t)*b[1]+(t**3-t*t)*h*this.slopes[i+1];
    }
  }
}
globalThis.GroundPath=GroundPath;
