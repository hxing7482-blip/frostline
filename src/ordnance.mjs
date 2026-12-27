import {rocketReload} from './gear.mjs';
import {reticle} from './sight.mjs';
import {dist} from './field.mjs';
const {sin,cos}=Math;
export function fire(g,u,angle){
  if(!g.hot||u.cd>0||u.reload>0||u.dead)return;
  const player=u===g.player,shoulder=player&&u.kind==='foot'&&g.launcher;
  const heavy=u.kind!=='foot'||shoulder,air=u.kind==='heli';
  if(shoulder&&g.rocketLeft)return;
  if(!heavy&&!u.ammo){if(player)g.load();return;}
  if(heavy)u.fired=g.time;
  u.cd=shoulder?.4:air?.66:heavy?2.6:g.gun.cool;
  if(!heavy)u.ammo--;
  if(heavy&&player){
    const aim=reticle(g),{a,b,block,distance}=aim;
    g.recoil=air?.34:1.15;
    if(air||shoulder){
      const rocket={u,pos:a,aim:aim.aim,lock:aim.lock};
      if(shoulder)g.rocketReady=g.time+rocketReload;
      else u.rail=-(u.rail||1);
      g.shells.push(rocket);
      g.emit('shot',{a,b,u,mech:true,player,rocket});
    }else{
      const flight=Math.min(1.22,.066+distance/390);
      g.emit('shot',{a,b,u,mech:true,player,flight,impact:distance<650});
      if(distance<650)g.shells.push({u,b,block,at:g.time+flight});
    }
    return;
  }
  const scatter=!player?.043:heavy?(g.side?.0017:.0008)+Math.abs(u.speed)*(g.side?.00065:.0002)
    :g.aim?g.gun.spread/g.sight.zoom:g.gun.spread+u.speed*.0018;
  const yaw=u.yaw+(g.rng()-.5)*scatter,pitch=angle+(g.rng()-.5)*scatter;
  const x=sin(yaw)*cos(pitch),z=-cos(yaw)*cos(pitch),y=sin(pitch);
  const a={x:u.x,y:u.y+(air?1.9:heavy?2.35:1.60),z:u.z};
  const point=t=>({x:a.x+x*t,y:a.y+y*t,z:a.z+z*t});
  const collision={},far=heavy?565:265;
  let range=g.map.blocked(a,point(far),collision)*far,target=null,high=false;
  for(const v of g.units){
    if(v.dead||v.hidden||v===u||v.side===u.side)continue;
    const person=v.kind==='foot',center=v.y+(person?1.15:1.54);
    const dx=v.x-u.x,dz=v.z-u.z;
    const t=dx*x+dz*z+(center-a.y)*y;
    if(t<0||t>range)continue;
    const h=a.y+t*y-v.y,lateral=Math.hypot(dx-x*t,dz-z*t);
    if(h<-.07||h>(person?1.94:v.kind==='heli'?3.66:2.72)||lateral>(person?.45+Math.min(.34,t*.004):1.82))continue;
    range=t;target=v;high=h>1.49;
  }
  const b=point(range),flight=heavy?Math.min(1.22,.066+range/390):0;
  g.emit('shot',{u,a:point(Math.min(range*.75,heavy?3.8:.36)),b,mech:heavy,player,impact:range<far,flight});
  if(player)g.recoil=air?.48:heavy?1.15:g.gun.kick;
  if(heavy&&range<far)g.shells.push({u,b,block:target?null:collision.block,at:g.time+flight});
  else if(target)g.hurt(target,high?g.gun.power*2.8:g.gun.power,u);
  if(player&&!heavy&&u.ammo===0)g.load();
}
export function detonate(g,{u,b,block,direct,pos}){
  const rocket=!!pos||u.kind==='heli';
  const collapse=block&&!block.ruined&&['hut','watch'].includes(block.kind);
  if(collapse){
    block.ruined=true;
    g.emit('collapse',block);
    if(u===g.player)g.emit('message','建筑坍塌 · 通道已打开');
  }
  g.shake=Math.max(g.shake,.067/(1+dist(b,g.player)*.046));
  // Game balance distances, shared with the ground-level dust effect.
  const radius=rocket?14:18,hits=[];
  g.emit('boom',{...b,radius});
  for(const v of g.units){
    if(v.side===u.side||v.dead||v.hidden||v.safe>0)continue;
    if(rocket&&v===direct){hits.push([v,v.kind==='tank'?v.hp:180]);continue;}
    const foot=v.kind==='foot',range=foot?radius:7.9;
    const dx=v.x-b.x,dz=v.z-b.z;
    const r=Math.hypot(dx,v.y+1.18-b.y,dz);
    if(r>=range)continue;
    // Start just off the contact plane so the exposed side of a wall stays exposed.
    const from={x:b.x+dx*.001,y:b.y+.25,z:b.z+dz*.001};
    if(g.map.blocked(from,{x:v.x,y:v.y+1.25,z:v.z})<.998)continue;
    const power=foot?(rocket?155:235):(rocket?95:235);
    const fade=foot?range*.8:5.92;
    hits.push([v,power*Math.min(1,(range-r)/fade)]);
  }
  // A newly created wreck must not shield later targets from this same explosion.
  for(const [v,damage] of hits)g.hurt(v,damage,u,true);
}
