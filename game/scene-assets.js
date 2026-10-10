// Chapter images are requested in ordered batches of at most two.
class SceneAssets {
  constructor(scenes,order,load){
    this.scenes=scenes;this.load=load;this.images={};this.batches=[];this.requests=new Map();this.queue=Promise.resolve();
    for(let i=0;i<order.length;i+=2)this.batches.push(order.slice(i,i+2));
  }
  batchIndex(id){return this.batches.findIndex(batch=>batch.includes(id));}
  request(index){
    if(index<0||index>=this.batches.length)return Promise.resolve();
    if(this.requests.has(index))return this.requests.get(index);
    const task=this.queue.then(()=>Promise.all(this.batches[index].map(async id=>{
      if(this.images[id])return;
      const image=await this.load(this.scenes[id].image);
      if(image.naturalWidth!==this.scenes[id].width||image.naturalHeight!==this.scenes[id].height)throw Error(id+' 地图尺寸不符');
      this.images[id]=image;
    })));
    this.requests.set(index,task);this.queue=task.catch(()=>{});return task;
  }
  required(id){return ['surface','cave'].includes(id)?['surface','cave']:[id];}
  ready(id){return this.required(id).every(key=>!!this.images[key]);}
  ensure(id){return Promise.all([...new Set(this.required(id).map(key=>this.batchIndex(key)))].map(index=>this.request(index)));}
  preloadNext(id){return this.request(this.batchIndex(id)+1);}
}
globalThis.SceneAssets=SceneAssets;
