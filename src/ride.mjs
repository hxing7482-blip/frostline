import {spanX,spanZ,clamp,approach,dist,delta} from './field.mjs';
const {sin,cos}=Math;
export function board(g){
  const h=g.hero,m=g.map;
  if(h.dead||g.end)return;
  const t=g.player;
  if(g.mounted){
    if(t.kind==='heli'&&(t.alt>.12||Math.abs(t.speed)>1)){
      g.emit('message','先悬停，按住 C 降落后再离机');return;
    }
    for(let i=0;i<16;i++){
      const a=t.body+Math.PI*.5+i*Math.PI/8;
      const x=t.x+4.35*sin(a),z=t.z-4.35*cos(a);
      if(!m.free(x,z,.45))continue;
      Object.assign(h,{x,z,y:m.height(x,z),yaw:t.yaw,hidden:false,safe:1.1,speed:0});
      g.ride=null;t.pilot=null;g.aim=false;t.speed=0;g.pitch=0;
      g.emit('message','已离开载具 · 步兵视角');return;
    }
    g.emit('message','周围没有空地，请移动后再试');return;
  }
  const next=g.nearby;
  if(!next){g.emit('message',g.side?'靠近北营地的轻坦':'返回南营地，靠近轻坦或直升机');return;}
  h.contactAt=h.queued=null;h.swing=-9;g.ride=next;next.pilot=h;h.hidden=true;h.speed=0;g.aim=false;g.scenic=false;
  g.pitch=g.flying?-.17:-.046;
  g.emit('message',g.flying?'直升机 · 空格爬升 / C 下降':'轻坦 · A D 转向，鼠标控制炮塔');
}
export function fly(g,u,f,r,lift,dt){
  const map=g.map;
  u.body+=clamp(delta(u.body,u.yaw),-1.86*dt,1.86*dt);
  u.rpm=approach(u.rpm,1,dt*.92);
  u.vertical=approach(u.vertical,u.rpm<.62?0:lift*11,dt*25);
  const lastFloor=Math.max(.22,map.height(u.x,u.z));
  const level=Math.max(lastFloor,u.y+u.vertical*dt);
  u.alt=clamp(level-lastFloor,0,152);
  const power=clamp(u.alt/3,0,1);
  u.speed=approach(u.speed,f*43*power,dt*16);
  u.strafeSpeed=approach(u.strafeSpeed,r*20*power,dt*13);
  const x=clamp(u.x+dt*(sin(u.body)*u.speed+cos(u.body)*u.strafeSpeed),-spanX+5,spanX-5);
  const z=clamp(u.z+dt*(-cos(u.body)*u.speed+sin(u.body)*u.strafeSpeed),-spanZ+5,spanZ-5);
  const y=Math.max(.22,map.height(x,z));
  let min=map.free(x,z,2.23)?0:Math.max(2.7,.7-y);
  // Keep the nose, skids, tail and rotor clear when crossing a steep ridge.
  for(const along of [-7,-4,0,4,6]){
    for(const side of [-4,0,4]){
      const ground=map.height(x+sin(u.body)*along+cos(u.body)*side,z-cos(u.body)*along+sin(u.body)*side);
      const clearance=ground-y-(side?2.4:0);
      if(clearance>.46)min=Math.max(min,clearance+.32);
    }
  }
  const hubX=x-.26*sin(u.body),hubZ=z+.26*cos(u.body);
  const margin=2.77-.022*Math.abs(u.speed)-.086*Math.abs(u.strafeSpeed);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    const rim=map.height(hubX+7.62*sin(a),hubZ+7.62*cos(a));
    min=Math.max(min,rim-y-margin);
  }
  for(const b of map.blocks){
    if(b.ruined)continue;
    const dx=Math.abs(x-b.x)-(b.kind==='wreck'?3.7:b.w),dz=Math.abs(z-b.z)-b.d;
    if(dx<5&&dz<5)min=Math.max(min,b.top-y+1.4);
    else if(Math.hypot(Math.max(0,dx),Math.max(0,dz))<7.62)min=Math.max(min,b.top-y-margin);
  }
  if(!u.alt&&min===0){u.speed=0;u.strafeSpeed=0;}
  u.x=x;u.z=z;u.alt=clamp(level-y,min,152);u.y=y+u.alt;
}
// Only a moving hull can overrun infantry. Use the body, never the turret yaw.
export function overrun(g,u){
  if(g.coldLeft||!u.pilot)return;
  const c=cos(u.body),s=sin(u.body);
  for(const v of g.ai?.near(u)??g.units){
    if(v.kind!=='foot'||v.side===u.side||v.dead||v.hidden||v.safe>0||v.alt>.65)continue;
    const x=v.x-u.x,z=v.z-u.z;
    if(Math.abs(c*x+s*z)>1.74||Math.abs(c*z-s*x)>3.22||Math.abs(v.y-u.y)>1.35)continue;
    if(g.map.blocked({x:u.x,y:u.y+.8,z:u.z},{x:v.x,y:v.y+.8,z:v.z})<1)continue;
    g.hurt(v,v.max*2,u);
  }
}
export function move(g,dt,keys){
  const u=g.player;if(u.dead)return;
  g.aim=keys.aim&&(g.mounted||g.gunDrawn)&&!g.scenic&&!g.kicking;
  u.yaw+=keys.lookX*dt*(g.aim?.76:1.9);
  g.pitch=clamp(g.pitch+keys.lookY*dt*(g.aim?.57:1.35),g.flying?-1.31:g.mounted?-.41:-1.29,g.mounted?.58:1.29);
  const f=keys.forward,r=keys.right,old={x:u.x,y:u.y,z:u.z};
  if(g.flying)fly(g,u,f,r,keys.lift||0,dt);
  else if(g.mounted){
    u.body+=r*dt*1.31;
    u.speed=approach(u.speed,f*(f<0?7.5:g.side?16:19),dt*(f?g.side?6.8:8.1:13));
    const moved=g.map.slide(u,sin(u.body)*u.speed*dt,-cos(u.body)*u.speed*dt,1.76);
    if(moved<Math.abs(u.speed*dt)*.14)u.speed*=.2;
  }else{
    const pace=(g.aim?2.6:keys.run?8.4:4.92)/Math.max(1,Math.hypot(f,r));
    g.map.slide(u,(f*sin(u.yaw)+r*cos(u.yaw))*pace*dt,(-f*cos(u.yaw)+r*sin(u.yaw))*pace*dt,.42);
    u.speed=dist(old,u)/dt;
    if(u.hp<u.max)for(const s of g.map.supplies){
      if(s.used||dist(s,u)>2.8)continue;
      s.used=true;u.hp=u.max;u.ammo=g.gun.mag;g.emit('message','拾取补给 · 体力恢复并补满弹匣');
    }
  }
  if(!g.flying)for(const v of g.units){
    if(v===u||v.dead||v.hidden||v.kind==='foot'||v.alt>3)continue;
    if(dist(u,v)<(g.mounted?4.7:2.48)&&dist(old,v)>dist(u,v)){
      u.x=old.x;u.z=old.z;u.y=g.map.height(u.x,u.z);u.speed=0;
    }
  }
  if(g.airborne){
    const floor=u.y;
    u.vertical-=18.4*dt;
    u.y=Math.max(floor,old.y+u.vertical*dt);
    u.alt=u.y-floor;
    if(!u.alt){u.vertical=0;g.shake=Math.max(g.shake,.012);}
  }
  const moved=dist(old,u);
  if(u.kind==='tank'&&moved>0)overrun(g,u);
  u.travel+=moved*(g.mounted&&u.speed<0?-1:1);
  if(keys.fire||keys.heavy)g.attack(!!keys.heavy,false);
}
