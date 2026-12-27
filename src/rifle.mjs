import * as T from 'three';
import {PI,plain,gunsmith} from './mesh.mjs';
import {GunParts,grip,stamp,scope,sleeve} from './weapon-parts.mjs';
import {weapons} from './gear.mjs';
const rubber=0x171a1c,steel=0x686e70,blued=0x41484c,coal=0x272d2e,voids=0x080c0e;

function stock(k,id,col){
  const compact=id===1,long=id===2,end=compact?.295:long?.416:.381;
  k.tube(0,.019,.198,.021,.181,coal,'z',24);
  for(let j=0;j<4;j++)k.tube(0,.019,.136+j*.005,.024,.002,steel,'z',22);
  const root=compact?.224:.188;
  const vents=compact?[]:[[[.252,-.019],[end-.036,-.018],[end-.033,-.079],[end-.052,-.064]]];
  k.panel(0,.053,[[root,.044],[end-.015,.046],[end,.03],[end,-.106],[end-.025,-.109],
    [root+.019,-.021],[root,-.013]],col,.003,vents);
  k.panel(0,.058,[[end-.009,.038],[end+.011,.032],[end+.016,-.09],
    [end+.005,-.117],[end-.014,-.107]],rubber,.004);
  for(let j=0;j<14;j++)k.box(0,.024-.0095*j,end+.013,.051,.003,.006,coal);
  if(long){
    k.box(0,.053,.3,.065,.033,.194,0x353b38,.009);
    for(let j=0;j<2;j++)k.tube(0,.037,.254+j*.098,.01,.035,steel);
    k.panel(0,.041,[[.285,-.007],[.363,-.006],[.355,-.072],[.301,-.04]],blued);
  }
  for(const s of [-1,1]){
    k.panel(s*.026,.006,[[root,.027],[end-.018,.029],[end-.023,.001],[root,-.002]],coal,.001);
    for(let j=0;j<(compact?3:8);j++)k.box(s*.03,.014,root+.011+j*.014,.002,.015,.004,blued,0,-.42);
    k.screw(s*.029,-.043,end-.015,.008);
    k.screw(s*.029,.016,end-.032,.005);
  }
}
function magazine(k,id){
  const length=[.173,.208,.107][id],width=[.071,.042,.086][id];
  const base=[-.075,-.067,-.079][id];
  const z=(f,offset)=>base+offset*width-f*.005-f*f*[.043,.024,.008][id];
  const p=(f,offset)=>[z(f,offset),-.049-length*f+offset*f*(id===2?.003:.013)];
  const strip=(a,b,l,r)=>[p(a,l),p(a,r),p((a+b)*.5,r),p(b,r),p(b,l),p((a+b)*.5,l)];
  const w=id===1?.03:.046;
  k.panel(0,w,strip(0,1,-.5,.5),id===2?blued:coal,.002);
  k.panel(0,w+.006,strip(.956,1.011,-.54,.54),rubber,.002);
  for(const s of [-1,1]){
    for(const f of [.27,.84])k.panel(s*w*.5,.004,strip(f,f+.034,-.47,.47),blued,.0006);
    for(const offset of [-.36,-.12,.12,.36]){
      k.panel(s*w*.5,.004,strip(.335,.79,offset-.045,offset+.045),rubber,.00065);
      k.panel(s*(w*.5+.0018),.002,strip(.345,.78,offset+.038,offset+.056),steel,0);
    }
    if(!id)k.panel(s*(w*.5+.002),.002,strip(.297,.82,-.092,.092),0x675433,.00045);
  }
}
function barrel(k,tip,long,detailed){
  k.tube(0,.015,tip-.059,.013,.161,blued,'z',20);
  for(let j=0;j<6;j++)k.tube(0,.015,tip-.012-j*.007,.016,.002,rubber,'z',20);
  const end=tip-(long?.237:.184),r=long?.026:.021;
  k.turn(0,.015,[[end+.045,.008],[end,.008],[end,.017],[end+.005,r],[end+.064,r],
    [end+.078,.016],[tip-.112,.016],[tip-.086,.012]],coal,24);
  k.tube(0,.015,end+.037,.009,.002,voids,'z',16);
  for(const z of [end+.007,end+.064,tip-.108]){
    k.tube(0,.015,z,(z===tip-.108?.016:r+.0008),.002,steel,'z',24);
  }
  if(detailed)for(let j=0;j<8;j++){
    const a=PI*j/4;
    for(let n=0;n<3;n++)k.box(r*Math.cos(a),.015+r*Math.sin(a),end+.015+n*.017,.002,.011,.009,voids,.0008,0,0,a);
  }
}
function guard(k,tip,long,finish,detailed){
  const n=Math.floor((-.158-tip)/.039);
  k.tube(0,.016,(tip-.13)/2,.019,-tip-.11,rubber,'z',18);
  const holes=[];
  for(let i=0;i<n;i++){
    const z=tip+.021+i*.039;
    holes.push([[z,.023],[z+.024,.023],[z+.027,.03],[z+.024,.037],[z,.037],[z-.003,.03]]);
  }
  for(const s of [-1,1]){
    k.panel(s*.029,.008,[[tip,-.009],[tip+.01,.047],[-.128,.047],[-.116,.03],[-.123,-.009]],finish,.0012,holes);
    for(let j=0;j<n;j++)k.box(s*.033,.006,tip+.022+j*.039,.002,.008,.023,rubber,.0008);
    for(const z of [tip+.016,-.146])k.screw(s*.034,.015,z,.0048);
  }
  k.box(0,-.012,(tip-.12)/2,.056,.026,-tip-.12,finish,.006);
  k.box(0,.047,(tip-.12)/2,.056,.013,-tip-.12,finish,.004);
  k.box(0,.055,(tip+.103)/2,.034,.009,-tip+.103,coal);
  for(let z=.1;z>tip+.003;z-=.012)k.box(0,.062,z,.039,.006,.007,blued);
  k.box(0,.072,tip+.032,.036,.026,.028,coal,.003);
  k.box(0,.093,tip+.032,.006,.023,.007,steel);
  for(const s of [-1,1])k.box(s*.014,.091,tip+.032,.004,.031,.017,coal,.001,0,0,-s*.12);
  if(detailed&&!long){
    const z=tip+.117;
    k.box(0,.076,z,.056,.033,.112,finish,.005);
    for(const s of [-1,1]){
      k.tube(.015*s,.079,z-.061,.011,.026,coal,'z',16);
      k.tube(.015*s,.079,z-.075,.007,.003,s>0?0x813f31:0x294d5c,'z');
      k.tube(s*.014,.095,z+.021,.009,.014,coal);
    }
    for(let i=0;i<5;i++)k.box(0,.095,z-i*.008,.032,.002,.004,blued);
  }
}
function reflex(k,group,detailed){
  k.box(0,.078,.013,.055,.023,.089,coal,.004);
  k.box(0,.091,.025,.058,.018,.063,blued,.003);
  const arc=[];
  for(let j=0;j<=12;j++){
    const t=j*PI/12;arc.push(new T.Vector2(.03*Math.cos(t),.119+.03*Math.sin(t)));
  }
  const hood=new T.Shape([new T.Vector2(.03,.092),...arc,new T.Vector2(-.03,.092),
    new T.Vector2(-.024,.092),...arc.slice().reverse().map(p=>p.clone().multiplyScalar(.8).add(new T.Vector2(0,.0238))),new T.Vector2(.024,.092)]);
  k.push(new T.ExtrudeGeometry(hood,{depth:.034,bevelThickness:.001,bevelSize:.001,bevelSegments:2}),coal,0,0,-.026);
  for(const s of [-1,1]){
    k.screw(s*.031,.105,-.012,.006);
    k.screw(s*.028,.078,.034,.005);
  }
  if(detailed){
    const glass=new T.Mesh(new T.CircleGeometry(.024,36),new T.MeshStandardMaterial({
      color:0x75c4cf,transparent:true,opacity:.36,side:T.DoubleSide,roughness:.17,depthWrite:false}));
    glass.position.set(0,.118,-.009);group.add(glass);
    const dot=new T.Mesh(new T.SphereGeometry(.0014,12,8),new T.MeshBasicMaterial({color:0xff4226}));
    dot.position.set(0,.118,-.006);group.add(dot);
  }
}
export function rifle(side,id,sight,hands=false,carried=false){
  const group=new T.Group(),k=new GunParts(),long=id===2,short=id===1;
  group.name='rifle-'+id;
  const tip=[-.458,-.314,-.566][id],finish=side?0x685949:[0x424d48,0x393f43,0x686952][id];
  const base=side?0x514940:0x3e4448;
  stock(k,id,finish);magazine(k,id);
  grip(k,.05,-.038,rubber);
  k.panel(0,.015,[[-.038,-.039],[-.032,-.081],[.038,-.081],[.042,-.04],[.035,-.041],[.03,-.075],[-.026,-.075],[-.03,-.04]],coal);
  k.link([0,-.033,.004],[0,-.061,-.004],.004,blued);
  k.link([0,-.061,-.004],[0,-.068,-.011],.003,blued);
  k.panel(0,.061,[[-.134,.046],[.108,.046],[.129,.024],[.116,-.018],[.081,-.029],[.066,-.043],
    [-.028,-.043],[-.039,-.073],[-.119,-.079],[-.13,-.046]],base,.003);
  k.panel(0,.066,[[-.134,.043],[-.115,.054],[.111,.054],[.125,.032],[.122,.006],[-.134,.006]],blued,.002);
  k.panel(0,.066,[[-.127,-.051],[-.032,-.051],[-.038,-.075],[-.119,-.081]],coal,.001);
  if(!carried)k.coat(group,true);
  guard(k,tip,long,finish,!carried);
  barrel(k,tip,long,!carried);
  for(const s of [-1,1]){
    k.panel(s*.033,.004,[[-.135,.006],[.122,.006],[.119,.001],[-.13,.001]],coal,.0006);
    k.panel(s*.033,.004,[[-.092,.021],[-.082,.037],[.04,.037],[.05,.029],[.04,.018]],rubber,.0006);
    k.box(s*.036,.027,-.021,.002,.011,.108,steel);
    k.box(s*.04,.031,.04,.015,.021,.032,coal,.002);
    k.tube(.033*s,-.018,.049,.012,.008,rubber,'x',18);
    k.link([s*.039,-.018,.049],[s*.039,-.026,.024],.006,steel);
    k.tube(s*.033,-.011,.027,.003,.005,0xa93f35,'x');
    for(const z of [-.12,.085,.106])k.screw(s*.034,.025,z,.005);
    k.screw(s*.032,-.018,-.01,.005);
    k.screw(s*.032,-.013,.094,.005);
    k.tube(s*.036,.052,.092,.007,.02,rubber,'x');
  }
  if(long)for(const s of [-1,1]){
    k.link([s*.036,-.011,tip+.053],[s*.052,-.054,tip+.089],.012,coal);
    k.link([s*.052,-.054,tip+.089],[s*.052,-.06,tip+.258],.007,blued);
    k.tube(s*.052,-.059,tip+.25,.014,.032,rubber,'z',18);
  }
  if(!sight)reflex(k,group,!carried);
  else{
    k.box(0,.072,.01,.053,.016,.132,coal,.003);
    scope(group,k,0,.117,.019,sight===2);
  }
  if(carried)k.finish(group,gunsmith,1,false);
  else{
    k.coat(group);
    for(const s of [-1,1])stamp(group,s*.031,-.026,-.079,.084,
      weapons[id].names[side],'FL  '+(29576+id*317));
  }
  if(hands)hold(group,k,side,short?-.223:-.265);
  return group;
}
function hold(group,k,side,z){
  for(const s of [-1,1]){
    const left=s<0,wrist=left?[-.068,-.053,z+.067]:[.044,-.103,.094];
    const elbow=[s*.231,-.304,.182];
    sleeve(group,k,side,elbow,wrist);
    k.link(wrist,left?[-.045,-.024,z+.014]:[.031,-.102,.069],.042,0x3f3e30,.036);
    if(left){
      k.oval(-.034,-.023,z,.03,.037,.063,0x3b3830,.09);
      for(let j=0;j<4;j++){
        const a=z-.034+j*.018;
        k.link([-.032,-.031,a],[.028,-.033,a],.012,0x3a3830);
        k.link([.028,-.033,a],[.042,.007-j*.003,a],.012,coal);
        k.oval(-.052,-.013,a,.013,.012,.009,rubber);
      }
      k.link([-.047,-.021,z+.046],[-.043,.031,z+.009],.016,coal);
      k.link([-.043,.031,z+.009],[-.038,.036,z-.029],.014,0x524e38);
      k.box(-.061,-.007,z+.025,.015,.036,.06,coal,.005,-.33);
    }else{
      k.oval(.031,-.102,.069,.026,.049,.034,0x373932);
      for(let j=0;j<3;j++)k.oval(0,-.092-j*.019,.042+j*.006,.037,.012,.013,coal);
      k.link([.035,-.069,.058],[.019,-.057,.004],.011,0x383b34);
    }
    k.finish(group,plain,1,false);
  }
}
