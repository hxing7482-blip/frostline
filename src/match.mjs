import {strike,impact,kick,melee,motion} from './melee.mjs';
import {advanceRocket} from './sight.mjs';
import {field,random,front,dist,airfield} from './field.mjs';
import {squad} from './squad.mjs';
import {weapons,optics,launcherName} from './gear.mjs';
import {board,move} from './ride.mjs';
import {fire,detonate} from './ordnance.mjs';

export const duration=360,meleeSeconds=180;
export const scoreLimit=counts=>Math.max(...counts)*4;
export class Match{
  constructor(region,visit=false,emit=()=>{},gun=0,sight=0,meleeId=0,counts=[20,20],hasLauncher=false){
    this.gun=weapons[gun];this.sight=optics[sight];
    this.hasLauncher=hasLauncher;this.launcher=false;this.rocketReady=0;
    this.map=field(region);this.side=0;this.visit=visit;this.emit=emit;
    this.rng=random(2109+region*11);
    this.limit=scoreLimit(counts);
    this.score=[0,0];this.time=0;this.end=false;this.kills=0;this.deaths=0;
    this.units=[];this.fallen=[];this.wrecks=[];this.ride=null;this.aim=false;this.pitch=-.054;
    this.recoil=0;this.hurtTime=-9;this.shake=0;this.scenic=false;
    this.hot=visit;this.gunDrawn=visit;this.first=null;this.contact=null;this.shells=[];
    this.hero=this.add('foot',0,0,visit?111:26,1);
    this.hero.meleeId=meleeId;
    this.tank=this.add('tank',0,5,108,1);
    this.heli=this.add('heli',0,airfield.x,airfield.z,1);
    this.opposition=this.add('tank',1,-5,-108,1);
    if(!visit){
      for(const team of [0,1]){
        const d=front(team),size=counts[team]-(team===0?1:0);
        this.add('ifv',team,-4*d,84*d,1);
        // Keep the patrol and the pilot, then fill staggered ranks on walkable ground.
        let slot=0;
        for(let i=0;i<size;i++){
          const rear=i>=size-3;
          let x,z;
          if(i<6){x=[-7,4,-11,8,2,-2][i]*d;z=(17+i%3*3)*d;}
          else if(rear){x=(i-size+2)*3;z=(88+(i-size+3)*4)*d;}
          else{
            do{
              const row=Math.floor(slot/23),col=slot++%23;
              x=(Math.ceil(col/2)*(col%2?-1:1)*2.45+(row%2)*1.14)*d;
              z=(28.5+row*2.52+this.rng()*.55)*d;
            }while(!this.map.free(x,z,.6));
          }
          const v=this.add('foot',team,x,z,i%3);
          if(!team)v.meleeId=i%(melee.length-1);
          if(rear)v.reserve=23+8*(i-size+3)+this.rng()*4;
          if(team===1&&i===0)v.assigned=this.opposition;
        }
      }
      this.ai=squad(this);
    }
  }
  get coldLeft(){return this.visit?0:Math.max(0,Math.ceil(meleeSeconds-this.time-1e-9));}
  get zoom(){return this.launcher?2.4:this.sight.zoom;}
  get rocketLeft(){return Math.max(0,this.rocketReady-this.time);}
  get airborne(){return !this.mounted&&(this.hero.alt>0||this.hero.vertical>0);}
  get kicking(){return this.hero.combo===kick&&this.time-this.hero.swing<this.hero.beat;}
  get mounted(){return !!this.ride;}
  get flying(){return this.ride?.kind==='heli';}
  get player(){return this.ride||this.hero;}
  get nearby(){
    return [this.tank,this.heli].find(t=>t&&!t.dead&&t.side===this.side&&!t.pilot&&dist(this.hero,t)<7.5);
  }
  add(kind,side,x,z,role){
    const max={foot:100,tank:460,ifv:220,heli:260}[kind],a=side*Math.PI;
    const u={side,kind,role,goal:role,max,travel:0,phase:this.rng()*6.28,
      x,z,y:this.map.height(x,z),hp:max,yaw:a,body:a,speed:0,alt:0,vertical:0,strafeSpeed:0,rpm:0,spin:0,
      dead:false,hidden:false,safe:0,alert:0,think:0,memory:0,enemy:null,cover:null,retreat:0,
      strafe:this.rng()>.5?1:-1,swap:1,burst:3,action:'推进',cd:0,ammo:this.gun.mag,reload:0,
      meleeId:side?melee.length-1:0,kicked:false,chain:0,beat:1,queued:null,stop:0,reaction:0,
      hitTime:-9,swing:-9,combo:0,contactAt:null,pilot:null,courage:this.rng()*9};
    this.units.push(u);return u;
  }
  landmark(){
    if(!this.visit)return;
    const p=this.hero,lake=this.map.lake;
    if(this.ride){this.ride.pilot=null;this.ride.speed=0;this.ride=null;}
    this.aim=false;this.scenic=true;p.hidden=false;
    p.alt=p.vertical=0;p.swing=-9;p.contactAt=p.queued=null;
    p.z=lake?70:37;p.x=this.map.bank(p.z)+(lake?18:3.6);
    p.y=this.map.height(p.x,p.z);p.yaw=lake?-1.09:-Math.PI/2;this.pitch=lake?.066:.143;
  }
  jump(){
    const h=this.hero;
    if(this.mounted||this.airborne||this.kicking||h.dead||this.end)return;
    h.vertical=6.4;h.kicked=false;h.queued=null;
    this.scenic=false;
  }
  toggle(){if(!this.airborne&&!this.kicking)board(this);}
  load(){
    const u=this.hero;
    if(!this.gunDrawn||this.launcher||this.mounted||u.dead||u.reload>0||u.ammo===this.gun.mag)return;
    u.reload=this.gun.swap;this.emit('reload');
  }
  hurt(v,damage,attacker,explosive=false){
    if(v.dead||v.safe>0||v.hidden||v.side===attacker.side)return;
    const mine=attacker===this.hero||attacker===this.tank||attacker===this.heli;
    const heavy=v.kind!=='foot';
    if(heavy&&!explosive&&attacker.kind==='foot')damage*=v.kind==='tank'?.095:.28;
    if(v===this.hero)damage*=.67;
    v.hp=Math.max(0,v.hp-damage);v.alert=3;v.hitTime=this.time;v.reaction=0;
    if(v===this.player){this.hurtTime=this.time;this.emit('hurt');}
    if(mine)this.emit('hit',v.hp===0);
    if(v.hp>0)return;
    v.dead=true;v.speed=0;
    if(!heavy){
      const {x,y,z,yaw,side,phase}=v;
      this.fallen.push({x,y:this.map.height(x,z),z,yaw,side,phase,pose:motion(v,this.time),meleeId:v.meleeId,at:this.time,rifle:v===this.hero?this.gunDrawn:this.hot});
    }
    if(!heavy||v.pilot)this.score[attacker.side]++;
    if(mine){if(!heavy||v.pilot)this.kills++;this.emit('message',heavy?'载具已损毁':'对方一人退出战斗');}
    if(heavy){
      const {x,z,body,yaw}=v,air=v.kind==='heli';
      const y=this.map.height(x,z),h=air?2.13:v.kind==='ifv'?1.91:1.69;
      const fall=air?Math.sqrt(Math.max(0,v.y-y)/7.4):0;
      const wreck={kind:'wreck',vehicle:v,x,y,z,body,yaw,h,top:y+h,w:air?.94:1.78,d:air?2.88:3.25,
        born:this.time,land:this.time+fall,startY:v.y,landed:!fall};
      if(v===this.player)this.loss=wreck;
      this.wrecks.push(wreck);
      if(!fall)this.map.blocks.push(wreck);
      this.emit('boom',{x,y:v.y+1.35,z});
    }
    if(v.pilot){v.pilot.hp=0;v.pilot.dead=true;v.pilot.returnAt=this.time+8;v.pilot=null;}
    v.returnAt=this.time+(heavy?35:8);
    if(v===this.player){
      this.deaths++;this.ride=null;this.aim=false;
      Object.assign(this.hero,{x:v.x,y:v.y,z:v.z,yaw:v.yaw});
    }
  }
  strike(u){strike(this,u);}
  switchWeapon(gun,launcher=false){
    const h=this.hero;
    if(this.mounted||this.kicking||h.dead||this.end||(gun===this.gunDrawn&&launcher===this.launcher))return;
    if(launcher&&(!gun||!this.hasLauncher))return;
    if(gun&&this.coldLeft){this.emit('message','仅限冷兵器 · 还剩 '+this.coldLeft+' 秒');return;}
    this.gunDrawn=gun;this.launcher=launcher;
    this.aim=false;this.scenic=false;
    h.contactAt=h.queued=null;h.swing=-9;h.reload=0;
    this.emit('message',gun?(launcher?launcherName:this.gun.names[0])+(this.hot?'':this.contact===null?' · 接战后可开枪':' · 按下开火打响第一枪'):melee[h.meleeId].name+' · 左键连击，右键大招');
  }
  firstShot(u=this.hero){
    if(this.hot||this.coldLeft||this.end||u.dead||u.hidden)return;
    if(this.contact===null){this.emit('message','两队尚未短兵相接');return;}
    this.first={side:u.side,at:this.time,player:u===this.player};
    this.hot=true;this.gunDrawn=true;
    for(const v of this.units){v.cd=0;v.think=0;v.swing=-9;v.contactAt=v.queued=null;}
    this.emit('message',(u===this.player?'你':u.side?'印方':'中方')+'打响第一枪 · 全员换装');
    fire(this,u,u===this.player?this.pitch:Math.atan2(u.enemy.y-u.y-.28,dist(u,u.enemy)));
  }
  attack(heavy=false,pressed=true){
    if(this.scenic){this.scenic=false;return;}
    if(this.airborne){
      if(pressed&&!heavy)strike(this,this.hero);
      return;
    }
    if(this.kicking)return;
    if(!this.mounted&&!this.gunDrawn)strike(this,this.hero,heavy,pressed);
    else if(heavy)return;
    else if(this.hot)fire(this,this.player,this.pitch);
    else this.firstShot(this.player);
  }
  regroup(u){
    const vehicle=u.kind!=='foot',sign=front(u.side);
    let x=vehicle?(u.kind==='heli'?0:u.kind==='tank'?5:-4)*sign:this.rng()*5-2.5;
    let z=vehicle?(u.kind==='heli'?136:u.kind==='tank'?108:84)*sign:sign*(110+this.rng()*5);
    const r=vehicle?3.55:.45;
    const occupied=()=>!this.map.free(x,z,r)||this.units.some(v=>v!==u&&!v.dead&&v.kind!=='foot'&&v.alt<2&&Math.hypot(v.x-x,v.z-z)<r+3.2);
    for(let i=1;occupied()&&i<=36;i++){
      x=(i%5-2)*8;z=sign*((vehicle?136:113)+Math.floor(i/5)*8);
    }
    if(occupied()){u.returnAt=this.time+1;return;}
    Object.assign(u,{x,z,y:this.map.height(x,z),dead:false,hidden:false,body:u.side*Math.PI,yaw:u.side*Math.PI,
      alt:0,vertical:0,strafeSpeed:0,rpm:0,speed:0,safe:2.5,hp:u.max,cd:0,reload:0,ammo:this.gun.mag,
      think:0,retreat:0,alert:0,enemy:null,memory:0,cover:null,swing:-9,kicked:false,contactAt:null,queued:null});
    if(u===this.hero){this.loss=null;this.gunDrawn=this.hot;this.launcher=false;this.rocketReady=0;this.pitch=-.036;this.emit('message','返回南营地 · 附近可登车');}
  }
  step(dt,keys){
    if(this.end)return;
    this.time+=dt;this.recoil*=Math.exp(-dt*11);this.shake*=Math.exp(-dt*5);
    for(const wreck of this.wrecks){
      if(wreck.landed||this.time< wreck.land)continue;
      wreck.landed=true;this.map.blocks.push(wreck);this.emit('boom',wreck);
    }
    for(const v of this.units){
      if(v.dead){if(this.time>=v.returnAt)this.regroup(v);continue;}
      if(v.contactAt!==null&&this.time>=v.contactAt&&!v.hidden)impact(this,v);
      v.safe-=dt;v.cd=Math.max(0,v.cd-dt);v.alert-=dt;
      if(v.reload>0){
        v.reload=Math.max(0,v.reload-dt);if(!v.reload)v.ammo=this.gun.mag;
      }
      if(v.kind==='heli'){
        if(!v.pilot)v.rpm=Math.max(0,v.rpm-dt*.54);
        v.spin+=dt*v.rpm*26;
      }
      if(!this.visit&&!v.hidden&&v!==this.hero&&v!==this.ride&&(v.kind==='foot'||v.kind==='ifv'||v.pilot))this.ai(v,dt);
    }
    if(this.hero.queued!==null&&!this.hero.dead&&!this.hero.cd)strike(this,this.hero,this.hero.queued);
    move(this,dt,keys);
    for(let i=this.shells.length-1;i>=0;i--){
      const bomb=this.shells[i];
      if(bomb.pos?advanceRocket(this,bomb,dt):this.time>=bomb.at){this.shells.splice(i,1);detonate(this,bomb);}
    }
    if(this.visit)return;
    this.end=Math.max(...this.score)>=this.limit||this.time>=duration;
  }
}
