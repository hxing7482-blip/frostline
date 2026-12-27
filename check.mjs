import assert from 'node:assert/strict';
import {reticle} from './src/sight.mjs';
import {detonate} from './src/ordnance.mjs';
import {controls} from './src/controls.mjs';
import {melee,chop,kick,moveStats,motion,moves} from './src/melee.mjs';
import {Match,duration} from './src/match.mjs';
import {dist,direction,crossings} from './src/field.mjs';
import {purchase,stock,launcherId} from './src/gear.mjs';
const idle={aim:false,run:false,fire:false,right:0,forward:0,lookX:0,lookY:0,lift:0};
function advance(g,n,patch){
  const keys={...idle,...patch};
  for(let i=0;i<n&&!g.end;i++)g.step(1/45,keys);
}
for(const region of [0,1]){
  for(const counts of [[20,400],[400,20],[37,123],[400,400]]){
    const g=new Match(region,false,undefined,0,0,2,counts);
    const feet=g.units.filter(u=>u.kind==='foot');
    assert.equal(g.limit,Math.max(...counts)*4);
    assert.deepEqual([0,1].map(s=>feet.filter(v=>v.side===s).length),counts);
    for(const [i,u] of feet.entries()){
      assert(g.map.free(u.x,u.z,.45));
      for(let j=0;j<i;j++)assert(dist(u,feet[j])>1.6);
    }
    advance(g,12);
    assert(feet.every(u=>u===g.hero||u.travel>0));
    assert(feet.every(u=>Number.isFinite(u.x+u.y+u.z)));
  }
  console.log('PASS',region,'20/400, 400/20, 37/123, 400/400, spawn spacing and AI movement');
  const events=[];
  const g=new Match(region,false,(e,d)=>events.push([e,d]));
  assert.equal(g.side,0);
  const foot=side=>g.units.filter(u=>u.kind==='foot'&&u.side===side).map(u=>u.meleeId);
  assert.deepEqual([...new Set(foot(0))],[0,1,2,3,4,5]);
  assert.deepEqual([...new Set(foot(1))],[6]);
  assert.equal(g.map.blocks.filter(b=>b.rapid).length,region?0:18);
  for(const s of [0,1])assert.equal(g.units.filter(v=>v.kind==='foot'&&v.side===s).length,20);
  assert.deepEqual(g.units.filter(v=>v.kind==='heli').map(v=>v.side),[0]);
  assert(g.units.every(v=>g.map.free(v.x,v.z,v.kind==='foot'?.43:1.7)));
  g.firstShot();assert.equal(g.hot,false);
  advance(g,201);
  const calls=events.filter(([tag])=>tag==='charge');
  assert.equal(calls.length,1);
  assert.equal(calls[0][1].line,'兄弟们，冲啊！');
  assert.equal(calls[0][1].u.side,0);
  assert.notEqual(calls[0][1].u,g.hero);
  assert(g.contact>0&&events.some(([e,d])=>e==='swing'&&d.hit));
  assert(!events.some(([e])=>e==='shot'));
  g.switchWeapon(true);g.firstShot();assert(!g.gunDrawn&&!g.hot);
  g.time=179.95;
  advance(g,2);g.firstShot();assert(!g.hot);
  g.time=180;
  g.switchWeapon(true);assert(g.gunDrawn&&!g.hot);
  g.attack();assert(g.hot&&g.first.player);
  assert.equal(g.hero.ammo,g.gun.mag-1);
  g.firstShot();assert.equal(events.filter(([e])=>e==='shot').length,1);
  const t=new Match(region,true),m=t.map;
  const hut=m.blocks.find(b=>b.kind==='hut'&&b.z===111);
  assert(!m.free(hut.x,hut.z,.45));
  t.toggle();assert.equal(t.player,t.tank);
  const v=t.tank;
  v.yaw=direction(v,hut);t.pitch=Math.atan2(hut.y+hut.h*.5-v.y-2.35,dist(v,hut));
  t.attack();assert.equal(t.shells.length,1);assert(!hut.ruined);
  advance(t,14);
  assert(hut.ruined&&m.free(hut.x,hut.z,1.76));
  assert.equal(m.blocked({...v,y:v.y+2.35},{...hut,y:hut.y+2}),1);
  assert.deepEqual(t.score,[0,0]);
  advance(t,45,{forward:1});assert(v.travel>1);
  t.toggle();assert(!t.mounted);
  const f=new Match(region,true);
  advance(f,112,{forward:-1,run:true});
  assert.equal(f.nearby,f.heli);
  f.toggle();assert(f.flying);
  advance(f,132,{lift:1});assert(f.heli.alt>15);
  f.toggle();assert(f.flying);
  advance(f,80,{forward:1});assert(f.heli.travel>10);
  f.attack();assert(f.heli.cd>0);
  advance(f,240,{lift:-1});assert(f.heli.alt<.1);
  f.toggle();assert(!f.flying&&!f.hero.hidden);
  f.landmark();assert(f.scenic&&m.free(f.hero.x,f.hero.z,.45));
  if(region){
    assert.equal(m.breadth(-260),0);assert.equal(m.breadth(217),0);
    assert(m.breadth(0)>135&&m.breadth(125)<m.breadth(87));
  }else for(const z of crossings){
    for(let x=m.bank(z)-m.breadth(z)-1;x<m.bank(z)+1;x++)assert(m.free(x,z,1.76));
  }
  const r=new Match(region);
  const enemy=r.units.find(v=>v.kind==='foot'&&v.side===1);
  r.hurt(r.opposition,1000,r.tank);assert.deepEqual(r.score,[0,0]);
  r.hurt(enemy,150,r.hero);r.hurt(enemy,150,r.hero);
  assert.deepEqual(r.score,[1,0]);assert.equal(r.kills,1);
  assert.equal(r.fallen.length,1);
  const body=r.fallen[0];
  advance(r,365);assert(!enemy.dead&&r.fallen.includes(body));
  assert.equal(body.side,1);
  const aiEvents=[];
  const battle=new Match(region,false,(e,d)=>{if(e==='shot'){assert(battle.time>=180);aiEvents.push(d.u.side);};});
  advance(battle,45*duration+1);
  assert(battle.end&&battle.first&&!battle.first.player&&battle.contact<battle.first.at);
  assert(aiEvents.includes(1)&&aiEvents.includes(0)&&battle.opposition.travel>0);
  assert(Math.max(...battle.score)>=battle.limit||battle.time>=duration);
  console.log('PASS',region,'AI contact / first shot / side / total shots / score / duration',
    battle.contact.toFixed(2),battle.first.at.toFixed(2),battle.first.side,aiEvents.length,battle.score,battle.time.toFixed(1));
}
for(const region of [0,1]){
  const cover=new Match(region);
  cover.time=190;cover.hot=cover.gunDrawn=true;
  const soldier=cover.units.find(t=>t.kind==='foot'&&t.side===1);
  const place=(v,x,z)=>Object.assign(v,{x,z,y:cover.map.height(x,z),body:.27});
  place(cover.hero,9,1);place(soldier,-3,5);place(cover.tank,0,0);
  for(const v of cover.units)if(![soldier,cover.hero,cover.tank].includes(v))v.hidden=true;
  cover.hurt(cover.tank,600,cover.opposition);
  Object.assign(soldier,{assigned:null,hp:32,retreat:-2,yaw:direction(soldier,cover.hero)});
  cover.ai(soldier,1/45);
  assert(soldier.cover&&soldier.action==='避险');
  const shade={};
  cover.map.blocked({...cover.hero,y:cover.hero.y+1.55},soldier.cover,shade);
  assert.equal(shade.block.kind,'wreck');
  const f=new Match(region,true),h=f.heli,v=f.opposition;
  Object.assign(f.hero,{x:h.x,z:h.z});f.toggle();
  h.alt=60;h.y+=60;h.yaw=h.body=direction(h,v);f.aim=true;
  f.pitch=Math.atan2(v.y+1.38-h.y-1.9,dist(h,v));
  assert.equal(reticle(f).lock,v);
  f.attack();assert.equal(f.shells.length,1);
  advance(f,80,{aim:true});assert(v.dead);
  const wreck=f.wrecks[0];
  assert.equal(wreck.vehicle,v);assert.equal(f.score[0],0);
  assert(!f.map.free(v.x,v.z,.44));
  const left={x:v.x-5,y:v.y+1.4,z:v.z},right={...left,x:v.x+5},hit={};
  assert(f.map.blocked(left,right,hit)<1&&hit.block===wreck);
  assert.equal(f.map.blocked({...left,y:v.y+4},{...right,y:v.y+4}),1);
  advance(f,45*36);assert(!v.dead&&dist(v,wreck)>4);
  assert(!f.map.free(wreck.x,wreck.z,.44));
  f.hurt(h,999,v);assert.equal(f.wrecks[1].landed,false);
  advance(f,154);assert(f.wrecks[1].landed&&f.map.blocks.includes(f.wrecks[1]));
  // Reproduce the original 60 m chase-camera miss with a moving target.
  const g=new Match(region,true),air=g.heli;
  g.hero.z=136;g.toggle();air.alt=60;air.y+=60;
  const target=g.add('tank',1,0,-20,1);
  g.pitch=region?-.330688366:-.327934403;
  assert.equal(reticle(g).lock,target);g.attack();
  for(let i=0;i<80;i++){target.x+=8.7/45;advance(g,1);}
  assert(target.dead);
  const fresh=g.add('tank',1,0,-20,1);
  advance(g,15);assert.equal(reticle(g).lock,fresh);
  g.attack();
  const wall={x:0,z:51,w:10,d:1,y:0,top:72,kind:'rock'};
  g.map.blocks.push(wall);
  advance(g,88);assert.equal(fresh.hp,fresh.max);
  assert(!reticle(g).lock);
  const p=new Match(region,true,undefined,2,1,1,[20,20],true);
  const tank=p.add('tank',1,0,78,0),beside=p.add('tank',1,5,80,0);
  tank.pilot=p.add('foot',1,0,78,0);tank.pilot.hidden=true;
  p.hero.ammo=7;p.switchWeapon(true,true);
  p.pitch=Math.atan2(tank.y+1.35-p.hero.y-1.6,dist(p.hero,tank));
  assert.equal(reticle(p).target,tank);
  p.attack();assert.equal(p.shells.length,1);
  p.toggle();assert.equal(p.ride,p.tank);
  advance(p,16);p.toggle();p.switchWeapon(true);
  assert(tank.dead&&p.wrecks[0].vehicle===tank&&p.kills===1);
  assert(beside.hp>0&&beside.hp<beside.max);
  assert.equal(p.hero.ammo,7);
  p.switchWeapon(true,true);advance(p,10);p.attack();assert(!p.shells.length);
  advance(p,105);p.attack();assert.equal(p.shells.length,1);
  const locked=new Match(region,false,undefined,0,0,0,[20,20],true);
  locked.time=179.98;locked.contact=1;locked.switchWeapon(true,true);
  assert(!locked.launcher&&!locked.gunDrawn);
  locked.time=180;locked.switchWeapon(true,true);locked.attack();
  assert(locked.first.player&&locked.shells.length===1);
  for(const vehicle of ['tank','heli']){
    const r=new Match(region);
    Object.assign(r.hero,{x:r[vehicle].x,z:r[vehicle].z});r.toggle();
    assert.equal(r.player.kind,vehicle);
    r.time=179.93;r.contact=1;r.attack();assert(!r.hot&&!r.shells.length);
  }
  if(!region){
    const m=g.map,z=37,x=m.face(z),base=m.height(x,z);
    assert(base<1&&m.height(x-4,z)>21&&m.height(x-12,z)>18);
    const a={x:x+6,y:13,z},b={x:x-14,y:13,z};
    assert(m.blocked(a,b)<1&&m.blocked(b,a)<1);
    for(const angle of [-.65,-1,-1.4,-1.57,-2,-2.8]){
      const sx=Math.sin(angle),sz=-Math.cos(angle);
      Object.assign(air,{body:angle,yaw:angle,x:x-sx*31,z:z-sz*31,y:5,speed:0,alt:4,rpm:1});
      for(let n=0;n<126;n++){
        advance(g,1,{forward:1});
        const floor=air.y+3.56-Math.abs(air.speed)*.0213;
        for(let i=0;i<72;i++){
          const a=i*Math.PI/36;
          assert(floor>m.height(air.x+7.1*Math.sin(a)-sx*.26,air.z+7.1*Math.cos(a)-sz*.26));
        }
      }
    }
  }
}
for(const direction of [-1,1]){
  const g=new Match(0,true),u=g.tank;
  g.toggle();assert.equal(g.ride,u);
  u.body=Math.PI/2;u.yaw=0;
  const spawn=(x,z,side=1)=>g.add('foot',side,u.x+x*direction,u.z+z,1);
  const a=spawn(2.77,0),b=spawn(3.23,.55),friendly=spawn(2,0,0);
  const safe=spawn(2,0),hidden=spawn(2,0),outside=spawn(1,2);
  safe.safe=3;hidden.hidden=true;
  advance(g,3);assert(!a.dead&&!b.dead);
  advance(g,9,{forward:direction});assert(a.dead&&b.dead);
  assert.deepEqual(g.score,[2,0]);assert.equal(g.kills,2);
  assert(!friendly.dead&&!safe.dead&&!hidden.dead&&!outside.dead);
  assert.equal(g.fallen.length,2);
}
{
  const g=new Match(0,true);g.toggle();
  const v=g.add('foot',1,5,105,0);
  g.visit=false;g.ai=Object.assign(()=>{},{near:()=>g.units});g.hot=false;g.time=179.8;
  advance(g,5,{forward:1});assert(!v.dead);
  g.time=180;advance(g,1,{forward:1});assert(v.dead&&!g.hot&&!g.first);
}
{
  const g=new Match(0,true),v=g.add('foot',1,5,104.87,0);
  g.toggle();g.map.blocks.push({kind:'wall',x:5,y:0,z:105.4,w:2,d:.08,top:11});
  advance(g,1,{forward:1});assert(!v.dead);
  g.map.blocks.pop();
  g.tank.speed=0;advance(g,1,{right:1});assert(!v.dead);
  g.add('tank',1,5,103.5,1);
  const before=g.tank.z;
  advance(g,3,{forward:1});assert(!v.dead&&g.tank.z===before);
}
{
  const g=new Match(1),tank=g.opposition;
  g.hot=true;g.time=181;
  const pilot=g.units.find(u=>u.assigned===tank);
  pilot.hidden=true;tank.pilot=pilot;
  Object.assign(g.hero,{x:tank.x,z:tank.z+2.83,y:g.map.height(tank.x,tank.z+2.83)});
  Object.assign(tank,{think:1,enemy:g.hero,yaw:Math.PI,body:Math.PI,cd:0});
  g.ai(tank,1/45);
  assert(g.hero.dead&&g.deaths===1&&g.score[1]===1&&!g.shells.length);
}
console.log('PASS overrun forward/reverse, stationary hull, side, protection, 180 s, scoring');
console.log('PASS mounted lockout, chase/scope, movement, obstruction, direct rocket kill, cover, replacement and aircraft fall');
// The flat landing pad isolates splash falloff from terrain effects.
for(const kind of ['heli','tank']){
  const g=new Match(0,true),u=g[kind],air=kind==='heli';
  const center={x:0,z:136,y:g.map.height(0,136)+1.18};
  const spawn=x=>g.add('foot',1,x,136,0);
  const close=spawn(3),mid=spawn(air?9:13),edge=spawn(air?13:17),out=spawn(air?14:18);
  const protectedUnit=spawn(2),friendly=g.add('foot',0,1,136,1);
  protectedUnit.safe=1;
  const armour=g.add('tank',1,-4,136,1),distant=g.add('tank',1,-9,136,1);
  const high=spawn(0);high.y+=20;
  detonate(g,{u,b:center});
  assert(close.dead&&mid.hp>0&&mid.hp<edge.hp&&edge.hp<100);
  for(const v of [out,protectedUnit,friendly,high,distant])assert.equal(v.hp,v.max);
  assert.equal(armour.hp,armour.max-(air?95:235)*(7.9-4)/5.92);
  assert.deepEqual(g.score,[1,0]);
  const wall={kind:'wall',x:0,z:136,w:.5,d:4,top:center.y+3};
  const cover=new Match(0,true);cover.map.blocks.push(wall);
  const exposed=cover.add('foot',1,-3,136,1),behind=cover.add('foot',1,3,136,1);
  detonate(cover,{u:cover[kind],b:{...center,x:-.5},block:wall});
  assert(exposed.dead&&behind.hp===100);
}
for(const reverse of [false,true]){
  const g=new Match(0,true),tank=g.add('tank',1,0,136,1),v=g.add('foot',1,3,136,1);
  tank.hp=10;
  if(reverse)g.units.reverse();
  detonate(g,{u:g.tank,b:{x:0,y:tank.y+1.32,z:136}});
  assert(v.dead&&tank.dead&&g.score[0]===1&&g.wrecks.length===1);
}
console.log('PASS infantry splash, cover contact, 3D distance, armour and same-blast wreck order');
{
  const heard=[];
  const g=new Match(0,false,(event,data)=>{if(event==='charge')heard.push(data);},0,0,0,[400,400]);
  advance(g,60);
  assert.equal(heard.length,1);
  const friendly=heard[0].u,enemy=g.units.find(u=>u.side===1&&u.kind==='foot');
  function walk(u,target,x=0,z=22){
    Object.assign(u,{x,z,reserve:0,think:1,enemy:target,cd:1});
    u.y=g.map.height(x,z);
    g.ai(u,1/45);
  }
  g.time=19;
  walk(enemy,friendly,0,8);
  walk(friendly,enemy,0,80);
  friendly.retreat=1;friendly.last=enemy;
  walk(friendly,enemy);
  friendly.retreat=0;
  g.hot=true;walk(friendly,enemy);
  assert.equal(heard.length,1);
  g.hot=false;walk(friendly,enemy);
  assert.equal(heard.length,2);
  assert.notEqual(heard[1].line,heard[0].line);
  assert(heard.every(v=>v.u.side===0&&v.u.kind==='foot'&&v.range<32));
}
console.log('PASS charge callouts, near/far, cooldown for 400, retreat, strafe, both sides');
const events=[],training=new Match(0,false,(kind,d)=>events.push([kind,d?.u?.combo]));
const surface=new EventTarget(),keyboard=new EventTarget();
surface.querySelector=()=>({firstElementChild:{style:{}}});
globalThis.window=keyboard;globalThis.document=new EventTarget();
const keys=controls(surface,false,()=>training,()=>{},()=>{});
const wheel=deltaY=>surface.dispatchEvent(Object.assign(new Event('wheel',{cancelable:true}),{deltaY}));
assert(!wheel(-120)&&!training.gunDrawn);
for(let i=0;i<98;i++)advance(training,1,{fire:true});
assert.deepEqual(events.filter(e=>e[0]==='swing').map(e=>e[1]),[0,1,2,3,0,1]);
training.contact=1;training.time=180;
keyboard.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyF'}));
assert(!training.gunDrawn&&!training.hot);
assert(!wheel(-1)&&training.gunDrawn&&!training.hot);
assert(!keys.sample().fire);
training.attack();assert(training.hot&&training.first.player);
wheel(20);assert(!training.gunDrawn&&training.hot);
training.switchWeapon(true,true);assert(!training.launcher);
training.hasLauncher=true;
wheel(-1);assert(training.gunDrawn&&!training.launcher);
wheel(-1);assert(training.launcher);wheel(1);assert(!training.launcher&&training.gunDrawn);
wheel(1);assert(!training.gunDrawn);
surface.closest=()=>null;
Object.assign(training.hero,{x:training.tank.x,z:training.tank.z});
for(const mounted of [true,false]){
  surface.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'mouse',button:0}));
  assert(keys.sample().fire);
  keyboard.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyE'}));
  assert.equal(training.mounted,mounted);assert(!keys.sample().fire);
}
console.log('PASS wheel directions, no F, first shot only on attack, all four combo contacts');
for(const id of [0,1,2,3,4,5]){
  const cuts=[];
  const g=new Match(0,true,(tag,d)=>{if(tag==='cut')cuts.push(d);},0,0,id);
  const target=g.add('foot',1,0,108.75,1);
  g.switchWeapon(false);g.attack();
  assert.equal(g.hero.combo,melee[id].chain[0]);
  advance(g,21);
  assert.equal(target.hp,100-moveStats(melee[id],melee[id].chain[0]).damage);
  assert.equal(cuts.length,[2,4,5].includes(id)?1:0);
  const smash=new Match(0,true,undefined,0,0,id);
  const far=smash.add('foot',1,0,108.48,1),near=smash.add('foot',1,0,109,1);
  smash.switchWeapon(false);smash.attack(true);
  advance(smash,26);
  assert(near.dead&&near.hp===0&&far.hp===100);
  assert.equal(smash.kills,1);assert.deepEqual(smash.score,[1,0]);assert.equal(smash.fallen.length,1);
  const swings=[],loop=new Match(0,true,(tag,d)=>{
    if(tag==='swing')swings.push(d.u.combo);
    assert.notEqual(tag,'cut');
  },0,0,id);
  loop.switchWeapon(false);
  advance(loop,Math.ceil(melee[id].chain.reduce((t,j)=>t+moveStats(melee[id],j).beat,0)*45),{fire:true});
  assert.deepEqual(swings,melee[id].chain);
}
const hits=[];
const drill=new Match(0,true,(tag,d)=>{if(tag==='cut')hits.push(d);},0,0,2);
const firstDummy=drill.add('foot',1,0,108.75,1);
drill.switchWeapon(false);
const panel=new EventTarget();
panel.querySelector=surface.querySelector;panel.closest=()=>null;
globalThis.window=new EventTarget();globalThis.document=new EventTarget();
const input=controls(panel,false,()=>drill,()=>{},()=>{});
document.pointerLockElement=panel;document.dispatchEvent(new Event('pointerlockchange'));
const mouse=button=>{
  const down=new Event('pointerdown',{cancelable:true});
  assert(panel.dispatchEvent(Object.assign(down,{button,pointerType:'mouse'})));
  for(const action of ['mousedown','mouseup'])window.dispatchEvent(Object.assign(new Event(action),{button}));
};
mouse(2);assert.equal(drill.hero.combo,chop);assert(!input.sample().aim);
advance(drill,22);assert.equal(firstDummy.hp,100);assert(!hits.length);
advance(drill,2);assert(firstDummy.dead&&firstDummy.hp===0);assert.equal(hits.length,1);
assert.deepEqual(motion(drill.hero,drill.time),moves[chop].hit);
advance(drill,22);
const dummy=drill.add('foot',1,0,108.75,1);
drill.switchWeapon(true);
const ammo=drill.hero.ammo;
window.dispatchEvent(Object.assign(new Event('keydown'),{code:'Space'}));
advance(drill,7,input.sample());
assert(drill.airborne&&drill.hero.alt>.5&&!drill.kicking);
mouse(0);assert.equal(drill.hero.combo,kick);
advance(drill,10,input.sample());assert.equal(dummy.hp,32);assert(dummy.z<107.8);
mouse(0);advance(drill,30,input.sample());
assert(!drill.airborne&&!drill.kicking&&drill.hero.y===drill.map.height(0,111));
assert.equal(drill.hero.ammo,ammo);assert.equal(dummy.hp,32);
drill.switchWeapon(false);
dummy.z=108.75;
drill.map.blocks.push({x:0,z:110,w:1,d:.19,top:20,kind:'rock'});
mouse(2);advance(drill,25,input.sample());assert.equal(dummy.hp,32);
assert.equal(hits.length,1);
const trace=[];
const combo=new Match(0,true,(tag,d)=>{if(tag==='swing')trace.push(d.u.combo);},0,0,2);
combo.switchWeapon(false);combo.attack();advance(combo,16);
combo.attack();advance(combo,8);
assert.equal(combo.hero.combo,1);
assert.notDeepEqual(combo.hero.fromPose,motion(combo.hero,100));
advance(combo,16);combo.attack(true);advance(combo,36);
assert.deepEqual(trace,[2,1,4]);
const npcDrill=new Match(0,true);
const npc=npcDrill.add('foot',1,0,109,1);
npc.combo=chop;npc.contactAt=0;advance(npcDrill,1);
assert.equal(npcDrill.hero.hp,100-5*.67);
for(const heavy of [false,true])for(const denied of [{safe:2},{hidden:true},{dead:true},{side:0},{z:85},{z:113}]){
  const g=new Match(0,true,(tag)=>assert.notEqual(tag,'cut'),0,0,5);
  const v=Object.assign(g.add('foot',1,0,108.8,1),denied);
  g.switchWeapon(false);g.attack(heavy);advance(g,26);assert.equal(v.hp,100);
}
console.log('PASS all six chains, buffered reversal and heavy finish, impact hold, cut effects limited to valid blade hits');
console.log('PASS melee loadout, locked mouse, overhead chop, jump, single flying kick, push, no stray shot, cover');
const kit=stock();
assert(purchase(kit,5)&&kit.credits===560);assert(purchase(kit,5)&&kit.credits===560);
assert(!purchase(kit,2));assert(purchase(kit,1)&&kit.gun===1);
const before=JSON.stringify(kit);
assert(purchase(kit,launcherId)&&kit.launcher&&kit.sight===2&&kit.gun===1);
assert(purchase(kit,launcherId)&&!kit.launcher);delete kit.launcher;
assert.equal(JSON.stringify(kit),before);
console.log('PASS two maps, player escalation, AI combat, infantry scoring, tank, demolition + collision, helicopter, landmarks, inventory');
