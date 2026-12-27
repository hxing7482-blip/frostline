import {clamp} from './field.mjs';
const {sin,cos,hypot}=Math;
export function at(a,d,t){
  return {x:a.x+d.x*t,y:a.y+d.y*t,z:a.z+d.z*t};
}
function vector(a,b){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,length=hypot(x,y,z)||1;
  return {x:x/length,y:y/length,z:z/length,length};
}
// Use the very same centre ray for rendering, range readout, and player fire.
export function view(g){
  const u=g.player,angle=u.yaw;
  const pitch=g.pitch+.021*g.recoil+g.shake*Math.sin(g.time*91);
  const dir={x:sin(angle)*cos(pitch),y:sin(pitch),z:-cos(angle)*cos(pitch)};
  const bob=Math.sin(u.travel*3.3)*.039*Math.min(1,u.speed*.29);
  const pivot={x:u.x,y:u.y+(g.flying?1.9:g.mounted?2.35:1.60+bob),z:u.z};
  if(!g.mounted||g.aim)return {eye:pivot,dir,pitch,bob};
  const back=at(pivot,dir,g.flying?-16.8:-11.8);
  back.y+=g.flying?4.2:3.9;
  const eye=at(pivot,vector(pivot,back),hypot(back.x-pivot.x,back.y-pivot.y,back.z-pivot.z)
    *clamp(g.map.blocked(pivot,back)-.04,0,1));
  return {eye,dir:vector(eye,at(pivot,dir,43)),pitch,bob};
}
export function hardpoint(u){
  const w=(u.rail||1)*2.61;
  return {x:u.x+w*cos(u.body)+1.21*sin(u.body),y:u.y+1.09,z:u.z+w*sin(u.body)-1.21*cos(u.body)};
}
// Clip a segment against targets in each model's local axes, including the long sides.
export function trace(g,u,a,d,max,assist=false){
  const hit={};
  let distance=g.map.blocked(a,at(a,d,max),hit)*max,target=null;
  for(const v of g.units){
    if(v.dead||v.hidden||v.side===u.side)continue;
    const x=a.x-v.x,z=a.z-v.z,y=a.y-v.y;
    const foot=v.kind==='foot',c=cos(v.body),s=sin(v.body);
    const pad=assist&&!foot?Math.min(2.8,.011*hypot(x,y,z)):0;
    let lo=0,hi=distance;
    function cut(p,dp,r){
      if(Math.abs(dp)<1e-8)return Math.abs(p)<=r;
      const mid=-p/dp,half=r/Math.abs(dp);
      lo=Math.max(lo,mid-half);hi=Math.min(hi,mid+half);
      return lo<hi;
    }
    if(!cut(c*x+s*z,c*d.x+s*d.z,foot?.36:1.8+pad)||
       !cut(c*z-s*x,c*d.z-s*d.x,foot?.36:3.29+pad)||
       !cut(y-(foot?.94:1.36),d.y,foot?.94:1.36+pad))continue;
    if(pad&&g.map.blocked(a,{x:v.x,y:v.y+1.38,z:v.z})<1)continue;
    distance=lo;target=v;
  }
  return {b:at(a,d,distance),distance,target,block:target?null:hit.block};
}
export function reticle(g){
  const u=g.player,{eye,dir}=view(g);
  const pick=trace(g,u,eye,dir,670,g.flying);
  if(!g.mounted)return {...pick,a:eye,aim:at(eye,dir,670),lock:null};
  const a=g.flying?hardpoint(u):{x:u.x,y:u.y+2.35,z:u.z};
  const v=pick.target;
  const lock=g.flying&&v&&v.kind!=='foot'?v:null;
  const aim=lock?{x:v.x,y:v.y+1.38,z:v.z}:pick.b;
  const path=vector(a,aim);
  const actual=trace(g,u,a,path,path.length+.08);
  return {...actual,a,aim,lock:actual.target===lock?lock:null};
}
export function advanceRocket(g,rocket,dt){
  const v=rocket.lock;
  if(v&&!v.dead&&!v.hidden)rocket.aim={x:v.x,y:v.y+1.38,z:v.z};
  else rocket.lock=null;
  const d=vector(rocket.pos,rocket.aim),step=Math.min(d.length,dt*174);
  const hit=trace(g,rocket.u,rocket.pos,d,step);
  rocket.pos=hit.b;
  if(!hit.block&&!hit.target&&hit.distance>=step&&step<d.length&&hit.b.y>g.map.height(hit.b.x,hit.b.z))return false;
  Object.assign(rocket,{b:hit.b,block:hit.block,direct:hit.target,done:true});
  return true;
}
