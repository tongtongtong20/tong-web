class PlayerController {
  constructor(x,y){Object.assign(this,{x,y,vx:0,vy:0,jumpOffset:0,facing:1,intent:0,moving:false,grounded:true,sprinting:false,jumpCount:0,lastRightPressTime:0,lastLeftPressTime:0,horizontalOrder:[],onObject:null,jumpFromObject:null,pendingDestruction:null,prevInput:{up:false,right:false,left:false}});}
  update(input,dt,path,scene,interactiveObjects=[],jumpMultiplier=1){
    const C=CONFIG.player;
    
    // 更新水平按键顺序（实现最后按下的键优先）
    if(input.right && !this.prevInput.right) this.horizontalOrder.push('right');
    if(input.left && !this.prevInput.left) this.horizontalOrder.push('left');
    if(!input.right) this.horizontalOrder = this.horizontalOrder.filter(k => k !== 'right');
    if(!input.left) this.horizontalOrder = this.horizontalOrder.filter(k => k !== 'left');

    // 加速跑逻辑：双击检测
    const now = performance.now();
    if(input.right && !this.prevInput.right) {
      if(now - this.lastRightPressTime < 250) this.sprinting = true;
      this.lastRightPressTime = now;
    }
    if(input.left && !this.prevInput.left) {
      if(now - this.lastLeftPressTime < 250) this.sprinting = true;
      this.lastLeftPressTime = now;
    }
    if(input.stopSprint) this.sprinting = false;
    
    // 确定当前移动意图
    const lastKey = this.horizontalOrder[this.horizontalOrder.length - 1];
    this.intent = lastKey === 'right' ? 1 : (lastKey === 'left' ? -1 : 0);

    // 转向逻辑
    if(this.intent && this.intent !== this.facing){
      this.facing = this.intent;
      this.sprinting = false; 
    }
    
    const currentMaxSpeed = C.moveSpeed*(this.moveSpeedScale||1)*(this.sprinting&&!this.fixedMoveSpeed?C.sprintMultiplier:1);
    const target=this.intent*currentMaxSpeed,rate=this.intent?C.acceleration:C.deceleration;
    this.vx+=Math.sign(target-this.vx)*Math.min(Math.abs(target-this.vx),rate*dt);
    
    // 水平碰撞检测（阻挡逻辑）
    let nextX = this.x + this.vx * dt;
    const groundY = scene.y + path.height(nextX - scene.x);
    const playerY = groundY + this.jumpOffset;
    
    for(const obj of interactiveObjects) {
      if(!obj.visible || obj.type==='iceBrick') continue;
      const objTop = scene.y + obj.y - obj.height/2;
      const objBottom = scene.y + obj.y + obj.height/2;
      const objLeft = scene.x + obj.x - obj.width/2;
      const objRight = scene.x + obj.x + obj.width/2;
      
      // 检查垂直方向是否重叠（阻挡范围：方块顶面以下到方块底面以上）
      const verticalOverlap = playerY > objTop + 2 && playerY - C.colliderHeight < objBottom - 2;
      
      if(verticalOverlap) {
        if(this.x <= objLeft && nextX > objLeft) { nextX = objLeft; this.vx = 0; }
        else if(this.x >= objRight && nextX < objRight) { nextX = objRight; this.vx = 0; }
      }
    }

    const old=this.x;this.x=nextX;
    this.x=Math.max(scene.x+path.start,Math.min(scene.x+path.end,this.x));
    if(this.x===old)this.vx=0;

    const currentGroundY = scene.y + path.height(this.x - scene.x);
    
    // 跳跃与二段跳逻辑
    if(input.up && !this.prevInput.up) {
      if(this.grounded) {
        this.jumpFromObject = this.onObject; // 记录起跳时的物体
        this.vy = -C.jumpForce*jumpMultiplier;
        this.grounded = false;
        this.jumpCount = 1;
        this.onObject = null;
      } else if(this.jumpCount < 2) {
        this.vy = -C.doubleJumpForce*jumpMultiplier;
        this.jumpCount = 2;
        // 如果是从方块起跳后执行的二段跳，标记该方块待销毁
        if(this.jumpFromObject && this.jumpFromObject.type === 'block') {
          this.pendingDestruction = this.jumpFromObject;
        }
      }
    }

    if(!this.grounded) {
      this.vy += C.gravity * dt;
      this.jumpOffset += this.vy * dt;
      
      // 物体碰撞检测（站立逻辑）
      this.onObject = null;
      for(const obj of interactiveObjects) {
        if(!obj.visible) continue;
        const pBottom = currentGroundY + this.jumpOffset;
        const objTop = scene.y + obj.y - obj.height/2;
        const objBottom = scene.y + obj.y + obj.height/2;
        const objLeft = scene.x + obj.x - obj.width/2;
        const objRight = scene.x + obj.x + obj.width/2;

        if(this.vy > 0 && pBottom >= objTop && pBottom <= objBottom && this.x >= objLeft && this.x <= objRight) {
          this.jumpOffset = objTop - currentGroundY;
          this.vy = 0;
          this.grounded = true;
          this.jumpCount = 0;
          this.onObject = obj;
          
          if(this.pendingDestruction) {
            this.pendingDestruction.visible = false;
            this.pendingDestruction = null;
          }
          this.jumpFromObject = null;
          break;
        }
      }

      if(this.jumpOffset >= 0 && !this.onObject) {
        this.jumpOffset = 0;
        this.vy = 0;
        this.grounded = true;
        this.jumpCount = 0;
        
        if(this.pendingDestruction) {
          this.pendingDestruction.visible = false;
          this.pendingDestruction = null;
        }
        this.jumpFromObject = null;
      }
    } else if(this.onObject) {
      const objLeft = scene.x + this.onObject.x - this.onObject.width/2;
      const objRight = scene.x + this.onObject.x + this.onObject.width/2;
      if(this.x < objLeft || this.x > objRight || !this.onObject.visible) {
        this.onObject = null;
        this.grounded = false;
        this.jumpFromObject = null;
      }
    }

    if(this.grounded&&this.onObject)this.jumpOffset=scene.y+this.onObject.y-this.onObject.height/2-currentGroundY;
    this.y = currentGroundY + this.jumpOffset;
    this.moving = Math.abs(this.vx) > 1 || !this.grounded;
    this.prevInput = {up: !!input.up, right: !!input.right, left: !!input.left};
  }
  get collider(){return {x:this.x-CONFIG.player.colliderWidth/2,y:this.y-CONFIG.player.colliderHeight,width:CONFIG.player.colliderWidth,height:CONFIG.player.colliderHeight};}
}
globalThis.PlayerController=PlayerController;
