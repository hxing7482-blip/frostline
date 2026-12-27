import {dist,delta,direction,smooth} from './field.mjs';
// Fictional loadout. Distances, timings and damage are game balance values.
export const melee=[
  {name:'战术短棍',type:'快速连击',reach:2.79,power:41,tempo:1,chain:[0,1,2,3],tip:.53},
  {name:'狼牙棒',type:'重击压制',reach:2.97,power:56,tempo:1.23,chain:[5,0,2,1],tip:.68},
  {name:'关公大刀',type:'长柄横扫',reach:3.53,power:51,tempo:1.19,chain:[2,1,7,8],edge:true,tip:1.16},
  {name:'红缨枪',type:'长距突刺',reach:3.93,power:38,tempo:1.08,chain:[3,5,9,3],tip:1.29},
  {name:'长柄战斧',type:'破势重劈',reach:3.11,power:53,tempo:1.16,chain:[2,5,9,8],edge:true,tip:.83},
  {name:'九环刀',type:'快刀反撩',reach:2.87,power:39,tempo:.87,chain:[0,1,2,9],edge:true,tip:.79},
  {name:'木棍',type:'印方巡逻兵',reach:2.84,power:35,tempo:1,chain:[0,1,2,3,4,5],tip:.62}
];
export const chop=4,kick=6;
// Camera-space wrist centre (right, height, depth), yaw, elevation, edge roll and shoulder turn.
// Poses are sampled by the view model, the soldier and the edge trail on the same clock.
const guard=[.325,-.248,.529,.334,.965,-.13,0];
export const moves=[
  {name:'横扫',reach:3.05,arc:1.04,damage:41,beat:.35,at:.42,
    wind:[.48,-.15,.49,1.42,.37,-.47,-.67],
    hit:[.31,-.19,.618,-.48,.135,.43,.04],
    end:[-.32,-.185,.59,-1.42,.17,.58,.78]},
  {name:'反撩',reach:2.84,arc:.91,damage:46,beat:.335,at:.43,
    wind:[-.285,-.39,.49,-1.15,-.62,-1.12,.62],
    hit:[-.29,-.295,.658,.47,.29,-1.04,.09],
    end:[.36,.115,.53,1.14,1.06,-.69,-.59]},
  {name:'斜斩',reach:3.14,arc:.58,damage:63,beat:.425,at:.47,
    wind:[.455,.065,.485,1.13,1.24,.185,-.74],
    hit:[.339,-.234,.651,-.556,.129,.61,-.04],
    end:[-.29,-.33,.56,-1.2,-.48,1.08,.82]},
  {name:'突刺',reach:3.58,arc:.41,damage:52,beat:.365,at:.46,
    wind:[.37,-.275,.382,.41,.38,-.2,-.43],
    hit:[.185,-.24,.982,-.19,.14,-.95,.31],
    end:[.146,-.22,.99,-.15,.145,-1.17,.42]},
  {name:'大招挥劈',reach:3.24,arc:.75,damage:100,beat:.74,at:.585,
    wind:[.18,.285,.44,.56,1.93,1.03,-.43],
    hit:[.122,-.114,.76,-.138,.095,1.12,.09],
    end:[-.036,-.388,.61,-.32,-.83,1.42,.39]},
  {name:'低扫',reach:2.97,arc:1.2,damage:44,beat:.39,at:.49,
    wind:[.48,-.32,.46,1.48,-.084,-.51,-.78],
    hit:[.19,-.33,.742,-.22,-.072,.19,.12],
    end:[-.31,-.27,.604,-1.56,.18,.56,.84]},
  {name:'飞踹',reach:3.06,arc:.59,damage:68,beat:.52,at:.38,
    wind:[.424,-.23,.54,.61,.73,-.44,-.21],
    hit:[.54,-.36,.56,.91,.15,-.35,.26],
    end:[.46,-.29,.56,.58,.36,-.41,.17]},
  {name:'回身横斩',reach:3.29,arc:1.22,damage:56,beat:.465,at:.495,
    wind:[.51,-.04,.446,1.98,.56,-.42,-.98],
    hit:[.324,-.21,.651,-.513,.135,.24,-.05],
    end:[-.42,-.18,.472,-1.97,.27,.46,1.02]},
  {name:'踏步重劈',reach:3.43,arc:.83,damage:71,beat:.625,at:.54,
    wind:[-.285,.218,.471,-1.17,1.66,-1.19,.71],
    hit:[-.32,-.208,.687,.465,.115,-.89,.026],
    end:[.39,-.396,.64,1.12,-.68,-1.12,-.76]},
  {name:'回刀',reach:3.16,arc:.94,damage:48,beat:.34,at:.426,
    wind:[-.39,-.087,.55,-1.38,.42,1.23,.59],
    hit:[-.286,-.193,.679,.471,.16,2.34,-.06],
    end:[.346,-.154,.486,1.39,.12,2.81,-.64]}
];
export function moveStats(weapon,combo){
  const move=moves[combo];
  if(combo===kick)return move;
  return {
    reach:weapon.reach+(move.reach-moves[0].reach),
    damage:combo===chop?move.damage:weapon.power+move.damage-moves[0].damage,
    beat:move.beat*weapon.tempo
  };
}
export function phase(u,t){
  const move=moves[u.combo],s=(t-u.swing)/u.beat;
  if(!u.stop||s<move.at)return s;
  return Math.max(move.at,s-u.stop/u.beat);
}
export function motion(u,t){
  const p=phase(u,t),m=moves[u.combo];
  if(p>=1.22)return guard;
  const up=m.at-(u.combo===chop?.19:.225),through=m.at+.215;
  let a,b,f;
  if(p<up){
    a=u.fromPose||guard;b=m.wind;f=smooth(0,up,p);
  }else if(p<m.at){
    a=m.wind;b=m.hit;f=((p-up)/(m.at-up))**1.82;
  }else if(p<through){
    a=m.hit;b=m.end;f=1-((through-p)/(through-m.at))**2;
  }else{
    a=m.end;b=guard;f=smooth(through,u.combo===kick?1:1.22,p);
  }
  return a.map((v,i)=>v+(b[i]-v)*f);
}
export function strike(g,u,heavy=false,pressed=false){
  const hero=u===g.hero,weapon=melee[u.meleeId];
  if(u.dead||u.hidden)return;
  const previous=motion(u,g.time);
  if(hero&&g.airborne){
    if(u.kicked||heavy)return;
    u.combo=kick;u.kicked=true;
    g.aim=false;u.reload=0;
  }else{
    if(hero?g.gunDrawn:g.hot)return;
    if(u.cd>0){
      if(hero&&pressed&&u.cd<.22&&u.contactAt===null)u.queued=heavy;
      return;
    }
    if(hero){
      u.chain=g.time-u.swing<1.32&&!heavy&&u.combo!==chop&&u.combo!==kick?(u.chain+1)%weapon.chain.length:0;
      u.combo=heavy?chop:weapon.chain[u.chain];
    }else if(!u.side){
      const link=g.time-u.swing<1.12&&u.chain+1<u.series;
      if(!link)u.series=2+Math.floor(g.rng()*3);
      u.chain=link?u.chain+1:0;
      u.combo=weapon.chain[u.chain];
    }else{
      const options=[...weapon.chain,chop];
      u.combo=options[Math.floor(g.rng()*options.length)];
    }
  }
  u.fromPose=previous;u.stop=0;u.queued=null;
  u.beat=moveStats(weapon,u.combo).beat;
  u.swing=g.time;u.contactAt=g.time+moves[u.combo].at*u.beat;
  if(hero)u.cd=u.beat;
  else if(u.side)u.cd=1.26+g.rng()*.77;
  else u.cd=u.chain+1<u.series?u.beat*.97:1.3+u.series*.68+g.rng()*.39;
}
export function impact(g,u){
  u.contactAt=null;
  const move=moves[u.combo],weapon=melee[u.meleeId],boot=u.combo===kick;
  const {reach:range,damage}=moveStats(weapon,u.combo);
  let target=null,reach=u===g.hero?range:Math.min(range,2.49);
  for(const v of g.units){
    if(v.kind!=='foot'||v.dead||v.hidden||v.safe>0||v.side===u.side)continue;
    const r=dist(u,v);
    if(r>reach||Math.abs(delta(u.yaw,direction(u,v)))>move.arc||Math.abs(u.y-v.y)>1.7)continue;
    if(g.map.blocked({...u,y:u.y+1.3},{...v,y:v.y+1.3})<.999)continue;
    reach=r;target=v;
  }
  g.emit('swing',{u,hit:!!target});
  if(!target)return;
  if(g.contact===null){
    g.contact=g.time;
    if(!g.visit)g.emit('message',g.coldLeft?'短兵相接 · 左键连击，右键大招':'短兵相接 · 滚轮向上切换步枪');
  }
  g.hurt(target,u===g.hero?damage:5,u);
  if(!boot){
    const strong=u.combo===chop||u.combo===8;
    u.stop=strong?.079:.046;
    u.cd+=u.stop;
    const side=[-1,1,-1,0,-.3,-1,0,-1,1,1][u.combo];
    target.reaction=side*(strong?1.32:1);
    if(weapon.edge){
      const a=direction(u,target);
      g.emit('cut',{x:target.x-.25*Math.sin(a),z:target.z+.25*Math.cos(a),
        y:target.y+(u.combo===5?.82:1.29),a,side,strong,rise:u.combo===1});
    }
  }
  if(u===g.hero){
    g.shake=Math.max(g.shake,boot?.032:u.combo===chop?.024:.012);
    if(boot&&!target.dead&&target.safe<=0){
      for(let i=0;i<5;i++)g.map.slide(target,.22*Math.sin(u.yaw),-.22*Math.cos(u.yaw),.42);
      target.cd=Math.max(target.cd,.59);target.contactAt=null;
    }
  }
}
