import {clamp,dist,direction,delta,crossings} from './field.mjs';
import {fly,overrun} from './ride.mjs';
import {fire} from './ordnance.mjs';

function shelter(u,enemy,map){
  let best=null,cost=Infinity;
  for(const b of map.blocks){
    if(b.ruined||dist(b,u)>16)continue;
    const a=direction(enemy,b);
    const rel=a-(b.body||0);
    const radius=Math.min((b.w+.82)/Math.abs(Math.sin(rel)),(b.d+.82)/Math.abs(Math.cos(rel)));
    const x=b.x+Math.sin(a)*radius,z=b.z-Math.cos(a)*radius;
    const p={x,z,y:map.height(x,z)+1.29};
    if(!map.free(x,z,.5)||map.blocked({...enemy,y:enemy.y+1.45},p)>.99)continue;
    const d=dist(p,u);
    if(d<cost){best=p;cost=d;}
  }
  return best;
}
function steer(g,u,dest,speed,dt){
  const {map}=g,radius=u.kind==='foot'?.42:1.69;
  const side=v=>v.x<map.bank(v.z)-map.breadth(v.z)*.5;
  if(side(u)!==side(dest)&&Math.abs(dest.x-u.x)>16){
    const z=map.lake?(u.z+dest.z>0?218:-227):crossings[Number(u.z+dest.z>=0)];
    if(Math.abs(u.z-z)>3&&Math.abs(u.z)<Math.abs(z)+80)dest={x:map.bank(z)+(side(u)?-map.breadth(z)-6:6),z};
    else if(!map.lake&&Math.abs(u.z-z)<5)dest={x:map.bank(z)+(side(u)?7:-map.breadth(z)-7),z};
  }
  let angle=direction(u,dest),vx=Math.sin(angle),vz=-Math.cos(angle);
  for(const v of g.ai.near(u)){
    if(u===v||v.dead||v.hidden||v.alt>3)continue;
    const safe=radius+(v.kind==='foot'?.81:2.45),d=dist(u,v);
    if(d<safe&&d>.01){const k=(safe-d)/d;vx+=(u.x-v.x)*k;vz+=(u.z-v.z)*k;}
  }
  angle=Math.atan2(vx,-vz);
  const step=speed*dt;
  for(const offset of [0,.65,-.65,1.55,-1.55,2.12]){
    const walk=angle+offset*u.strafe,dx=Math.sin(walk),dz=-Math.cos(walk);
    if(!map.free(u.x+dx*.81,u.z+dz*.81,radius))continue;
    const d=map.slide(u,dx*step,dz*step,radius);
    u.travel+=d;u.speed=d/dt;
    u.body+=clamp(delta(u.body,walk),-dt*1.72,dt*1.72);
    if(u.kind==='tank'&&d>0)overrun(g,u);
    return walk;
  }
  u.speed=0;return angle;
}
const calls=['兄弟们，冲啊！','跟紧我！','冲啊！','一起上！','跟我冲！'];
export function squad(game){
  const {map,units,rng}=game;
  // A five-metre cell covers the widest combined collision radius (4.14 m).
  const cells=new Map(),nearby=[];
  let indexedAt=-1,nextCall=1.1,lastCall=-1;
  function near(u){
    if(indexedAt!==game.time){
      indexedAt=game.time;
      cells.clear();
      for(const v of units){
        if(v.dead||v.hidden||v.alt>3)continue;
        const key=Math.floor(v.x/5)+Math.floor(v.z/5)*256;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(v);
      }
    }
    nearby.length=0;
    const cell=Math.floor(u.x/5)+Math.floor(u.z/5)*256;
    for(let row=cell-256;row<=cell+256;row+=256){
      for(let i=row-1;i<=row+1;i++){
        const bucket=cells.get(i);
        if(bucket)nearby.push(...bucket);
      }
    }
    return nearby;
  }
  function decide(u){
    const mech=u.kind!=='foot';
    const origin={x:u.x,z:u.z,y:u.y+(mech?2.07:1.47)};
    let target=null,least=Infinity,closest=Infinity;
    u.search=map.routes[u.role];
    for(const v of units){
      if(v.side===u.side||v.dead||v.hidden||v.safe>0)continue;
      if(v.kind!=='foot'&&!(game.hot&&(v.pilot||v.kind==='ifv')))continue;
      const r=Math.sqrt((u.x-v.x)**2+(u.z-v.z)**2+(u.y-v.y)**2);
      if(r<closest){closest=r;u.search={x:v.x,z:v.z};}
      if(r>(mech?136:game.hot?74:40))continue;
      const score=r*(u.enemy===v?.73:1)*(v.kind==='tank'&&!mech?1.6:1);
      if(score>=least||r>14&&u.alert<=0&&Math.abs(delta(u.yaw,direction(u,v)))>1.95)continue;
      if(map.blocked(origin,{x:v.x,z:v.z,y:v.y+(v.kind==='foot'?1.24:1.76)})<.999)continue;
      target=v;least=score;
    }
    u.enemy=target;
    if(target){
      u.last={x:target.x,z:target.z};u.memory=2.1;
      if(game.hot&&!mech&&u.hp<47&&u.retreat<=-1.5){
        u.cover=shelter(u,target,map);u.retreat=2.7+rng()*1.3;
      }
    }
    if(u.swap<=0){u.strafe*=-1;u.swap=1.4+rng()*2.35;}
    u.think=.16+rng()*.13;
  }
  function update(u,dt){
    u.think-=dt;u.memory-=dt;u.retreat-=dt;u.swap-=dt;
    if(u.reserve>game.time&&u.alert<=0){
      u.action='巡逻';
      const base=u.side?-1:1;
      const t=game.time*.36+u.phase;
      u.yaw=steer(game,u,{x:5*Math.sin(t),z:base*(88+4*Math.cos(t))},1.5,dt);
      return;
    }
    u.reserve=0;
    if(!game.hot&&u.kind!=='foot'){u.action='待命';return;}
    if(u.assigned&&!u.assigned.dead&&!u.assigned.pilot&&game.contact!==null){
      const v=u.assigned;
      u.action='返回营地';
      if(dist(u,v)<6.5){v.pilot=u;u.hidden=true;return;}
      u.yaw=steer(game,u,v,7.65,dt);return;
    }
    if(u.think<=0)decide(u);
    const mech=u.kind!=='foot',air=u.kind==='heli';
    const target=u.enemy&&!u.enemy.dead&&!u.enemy.hidden?u.enemy:null;
    let dest=target||(u.memory>0?u.last:u.search);
    const r=dist(u,dest),a=direction(u,dest);
    const desired=target?direction(u,target):a;
    u.yaw+=clamp(delta(u.yaw,desired),-dt*4.8,dt*4.8);
    if(air){
      fly(game,u,r>55?.51:r<30?-.19:0,.25*u.strafe,u.alt<31?.76:0,dt);
    }else{
      let speed=mech?8.7:game.hot?4.6:4.1;
      if(!game.hot&&target&&r<1.75)speed=.38;
      if(!game.hot&&target&&r<2.5&&game.time-u.swing<u.beat*.91)speed=0;
      if(game.hot&&target&&r<(mech?52:29)){
        const ang=a+u.strafe*(r<13?1.96:1.24);
        dest={x:u.x+6*Math.sin(ang),z:u.z-6*Math.cos(ang)};speed=mech?1.27:2.47;
      }
      if(u.retreat>0&&u.last){
        dest=u.cover||{x:u.x-6*Math.sin(a),z:u.z+6*Math.cos(a)};
        speed=dist(u,dest)<.88?0:4.5;
      }
      steer(game,u,dest,speed,dt);
      // One nearby voice for the squad, without advancing the combat random sequence.
      if(game.time>=nextCall&&!mech&&u.side===0&&target&&dest===target&&r>=3&&
         u.speed>3&&dist(u,target)<r&&!game.player.dead){
        const range=Math.hypot(u.x-game.player.x,u.y-game.player.y,u.z-game.player.z);
        if(range<32){
          lastCall=lastCall<0?0:(lastCall+1+Math.floor(Math.random()*(calls.length-1)))%calls.length;
          game.emit('charge',{u,line:calls[lastCall],range});
          nextCall=game.time+10+Math.random()*5;
        }
      }
    }
    u.action=!game.hot?(target&&r<3?'近战':'接近'):u.retreat>0?'避险':target?'交火':u.memory>0?'搜索':'推进';
    if(!target||target.dead||u.cd>0||Math.abs(delta(u.yaw,desired))>.23||u.retreat>1.45)return;
    if(!game.hot&&game.coldLeft&&r>=2.24)return;
    const from={x:u.x,y:u.y+(mech?2.06:1.45),z:u.z};
    const to={x:target.x,y:target.y+(target.kind==='foot'?1.23:1.64),z:target.z};
    if(map.blocked(from,to)<.999){u.think=0;return;}
    if(!game.hot){
      if(!game.coldLeft&&game.contact!==null&&game.time-game.contact>6.8+u.courage&&u.hp<91)game.firstShot(u);
      else if(r<2.24)game.strike(u);
      return;
    }
    if(u.kind==='tank'||air){
      if(air&&u.alt<6)return;
      fire(game,u,Math.atan2(to.y-u.y-(air?1.9:2.35),r));
      u.cd=air?4.7:7.4;return;
    }
    u.burst--;
    u.cd=u.burst>0?(mech?.41:.16):1.52+rng()*2.14;
    if(u.burst<=0)u.burst=mech?2:3;
    const accuracy=clamp(.46-r*.006,.12,.50)*(target===game.player?.71:1)*(target.kind==='foot'?1:1.39);
    const hit=rng()<accuracy;
    if(!hit){to.x+=(rng()-.5)*4;to.y+=rng()*2.1-.65;to.z+=(rng()-.5)*4;}
    game.emit('shot',{u,a:from,b:to,mech});
    target.alert=2.1;
    if(hit)game.hurt(target,mech?8:4,u);
  }
  update.near=near;
  return update;
}
