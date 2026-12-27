import {fieldBoot} from './boots.mjs';
import {handWeapon} from './hand-arms.mjs';
import {head} from './head.mjs';
import {rifle} from './rifle.mjs';
import {webbing} from './equipment.mjs';
import * as T from 'three';
import {Kit,PI,vec,uniforms,patch} from './mesh.mjs';
const rubber=0x191c1f,strap=0x454438;
export function soldier(side,atlas,meleeId=side?6:0){
  const group=new T.Group(),chest=new T.Group(),k=new Kit();
  chest.name='torso';group.add(chest);
  group.scale.x=side?.895:.927;
  const vest=side?0x494d36:0x695d42,bag=side?0x525741:0x80704d;
  const uniform=0xe8e5da;
  k.oval(0,1.196,0,.241,.324,.161,uniform,-.07);
  k.oval(0,.91,.008,.215,.153,.146,uniform);
  for(const s of [-1,1])k.oval(s*.092,.866,.032,.122,.128,.132,uniform,-.1,s*.12);
  head(chest,side,atlas);
  for(const s of [-1,1]){
    k.oval(s*.224,1.389,-.015,.113,.112,.105,uniform);
    const sleeve=new Kit();
    sleeve.tube(0,0,-.5,.085,1,uniform,'z',14,.102);
    for(let j=0;j<5;j++)sleeve.oval(0,0,-.19-.16*j,.105-.003*j,.101-.002*j,.098,0xd9d5c7,.16,s*.18);
    sleeve.oval(0,0,-.98,.085,.089,.205,uniform);
    const upper=sleeve.finish(chest,uniforms[side],1.66);
    upper.name='upper'+s;
    upper.position.set(s*.219,1.39,-.019);
    sleeve.tube(0,0,-.5,.063,1,uniform,'z',14,.085);
    sleeve.tube(0,0,-.91,.069,.106,0xb8b2a4,'z',14);
    for(let j=0;j<4;j++)sleeve.oval(0,0,-.18-.169*j,.088-j*.004,.084-j*.004,.089,uniform);
    const arm=sleeve.finish(chest,uniforms[side],1.68);
    arm.name='arm'+s;
  }
  k.finish(chest,uniforms[side],1.6);
  k.box(0,1.228,-.095,.419,.41,.213,0xc2b79e,.039);
  k.finish(chest,uniforms[side],2.37);
  const back=new T.Group(),pack=new Kit();
  back.name='pack';chest.add(back);
  pack.box(0,1.205,.172,.364,.482,.245,0xb1a994,.042);
  pack.finish(back,uniforms[side],2.37);
  pack.box(0,1.028,.272,.336,.17,.143,vest,.018);
  k.tube(0,.93,0,.223,.094,strap);
  pack.link([.12,1.25,.246],[.178,1.758,.315],.007,rubber);
  for(let n=0;n<6;n++)k.box(0,1.405-n*.048,-.204,.361,.018,.018,bag);
  for(const s of [-1,1]){
    k.box(s*.152,1.42,.02,.069,.099,.418,vest,.019,-.031);
    pack.box(s*.125,1.19,.308,.033,.437,.021,strap,.004);
    k.box(s*.211,.972,.059,.115,.144,.132,vest,.021);
    k.box(s*.224,.999,.053,.113,.059,.154,bag,.013);
    k.box(s*.268,.972,.059,.021,.044,.028,strap,.004);
    for(let j=0;j<4;j++)k.box(s*(.061+.039*j),.93,-.218+j*.02,.019,.101,.017,bag,.003,0,-s*.26);
    for(const y of [1.051,1.296]){
      pack.box(s*.104,y,.313,.169,.021,.021,strap,.006);
      pack.box(s*.129,y,.322,.041,.033,.02,0x373a30,.005);
    }
    const glove=new Kit();
    glove.oval(0,0,0,.051,.052,.065,strap);
    for(let j=0;j<4;j++){
      if(s<0)glove.oval(.032,.004,-.045+j*.024,.043,.017,.013,rubber,.12);
      else glove.oval(-.047,.016-.019*j,-.03,.037,.012,.019,rubber);
    }
    glove.oval(-.033*s,.034,.013,.017,.017,.054,rubber,.28);
    glove.finish(chest).name='grip'+s;
    for(let j=0;j<2;j++)k.box(s*(.05+j*.1),1.164,-.239,.093,.178,.082,vest,.007);
  }
  k.box(0,.93,-.223,.096,.072,.028,0x363932,.009);
  k.box(0,.93,-.238,.063,.046,.008,bag,.003);
  webbing(k,pack,vest,bag);k.finish(chest);pack.finish(back);
  const stick=handWeapon(meleeId);stick.position.set(.079,1.412,-.422);
  stick.rotation.set(-1.08,.21,.56);chest.add(stick);
  const gun=rifle(side,0,0,false,true);
  gun.name='carbine';gun.position.set(.083,1.387,-.287);chest.add(gun);
  gesture(chest,false);
  for(const s of [-1,1]){
    patch(chest,side,s*.338,1.38,-.045,.098,s*PI/2);
    const leg=new T.Group(),shin=new T.Group();
    leg.name=s<0?'left':'right';shin.name='shin';
    leg.position.set(s*.112,.922,0);shin.position.set(0,-.43,0);
    group.add(leg);leg.add(shin);
    k.oval(0,-.066,.002,.109,.146,.115,uniform);
    k.link([0,.015,0],[0,-.415,-.03],.105,uniform,.081);
    for(let j=0;j<4;j++)k.oval(0,-.28-.036*j,-.015,.096,.031,.097,uniform,-.15,s*(j-2)*.17);
    k.box(s*.066,-.217,.001,.086,.189,.148,uniform,.026);
    k.box(s*.077,-.166,.001,.084,.068,.166,0xafab92,.013);
    k.finish(leg,uniforms[side],1.6);
    k.link([0,.042,0],[0,-.286,0],.089,uniform,.052);
    k.oval(0,-.218,0,.078,.049,.078,uniform,-.08,s*.08);
    k.oval(0,-.054,-.01,.084,.091,.085,uniform);
    k.finish(shin,uniforms[side],1.7);
    k.box(0,-.024,-.083,.139,.153,.055,strap,.026);
    k.oval(0,-.021,-.113,.059,.062,.024,0x3c3a2d);
    for(const a of [-1,1])k.tube(a*.044,-.049,-.125,.007,.007,0x80775a,'z',7);
    k.tube(0,-.053,0,.093,.037,strap);
    k.finish(shin);
    fieldBoot(shin,side,s);
    leg.rotation.set(s<0?.226:.032,-s*.13,s*.11);
    shin.rotation.x=s<0?-.253:-.221;
    leg.position.z=s<0?-.037:.074;
  }
  return group;
}
const axis=vec(0,0,-1),reach=vec(),outside=vec();
const lowestPitch=[-.59,-.56,-.166,-.144,-.31,-.356,-.56];
export function gesture(chest,cold,pose,guard=0,breath=0,parade=null){
  const stick=chest.getObjectByName('stick');
  stick.visible=cold;chest.getObjectByName('carbine').visible=!cold&&!parade;
  if(cold){
    const [x,y,z,yaw,pitch,roll]=pose;
    const id=stick.userData.meleeId;
    const elevation=Math.max(lowestPitch[id],pitch-(id===3?.11:0));
    stick.rotation.set(elevation-PI*.5,-yaw*.69+guard*.18,0,'YXZ');
    stick.rotateY(roll);
    reach.set(0,1,0).applyQuaternion(stick.quaternion);
    // Slide the grip towards the butt as the pole comes level with the vest.
    const slide=.225-.099*Math.min(0,reach.z);
    stick.userData.grip=-slide;
    const depth=Math.max(.402+(z-.55)*.185,.264-.25*reach.z);
    stick.position.set((x-.15)*.33+.031*guard-.047*reach.x,1.484+y*.68+.012*breath,-depth);
    stick.position.addScaledVector(reach,slide);
  }
  for(const s of [-1,1]){
    const arm=chest.getObjectByName('arm'+s),hand=chest.getObjectByName('grip'+s);
    if(parade){
      const raise=s>0?parade.oath:0,cheer=parade.cheer;
      const stride=s*Math.sin(parade.travel*3.47+parade.phase)*Math.min(1,parade.speed/3.45);
      hand.scale.setScalar(1.13);
      hand.position.set(s*(.285-.042*raise+.095*cheer),.828+.836*raise+.15*stride*stride,
        -.093-.091*raise+.287*stride);
      hand.position.y+=(1.947-hand.position.y)*cheer;
      hand.position.z+=(-.164-hand.position.z)*cheer;
    }else if(cold)hand.position.set(0,stick.userData.grip-s*.127,0).applyQuaternion(stick.quaternion).add(stick.position);
    else hand.position.set(s<0?.049:.118,s<0?1.349:1.321,s<0?-.52:-.24);
    if(parade)hand.rotation.set(-.08+parade.cheer*.24,-s*.87,s*.12);
    else if(cold)hand.quaternion.copy(stick.quaternion);
    else hand.quaternion.identity();
    const upper=chest.getObjectByName('upper'+s);
    upper.position.set(s*.219,1.39,-.019);
    reach.subVectors(hand.position,upper.position);
    const distance=reach.length();
    reach.normalize();
    // The shoulder moves forward as the arm extends, instead of stretching the forearm.
    const extension=Math.max(0,distance-.61);
    upper.position.addScaledVector(reach,extension);
    const half=(distance-extension)*.5;
    // Bend outwards on the circle of possible elbows. Both joints end exactly at their pins.
    if(parade)outside.set(.57*s,-1,.21-.41*parade.oath);
    else outside.set(.65*s,-1,.29);
    outside.addScaledVector(reach,-outside.dot(reach)).normalize();
    arm.position.lerpVectors(upper.position,hand.position,.5)
      .addScaledVector(outside,Math.sqrt(Math.max(.001,.303**2-half**2)));
    reach.subVectors(arm.position,upper.position);
    upper.scale.z=reach.length();upper.quaternion.setFromUnitVectors(axis,reach.normalize());
    reach.subVectors(hand.position,arm.position);
    // End the ceremonial sleeve at the wrist so it does not swallow the raised fist.
    arm.scale.z=reach.length()-(parade?.046:0);arm.quaternion.setFromUnitVectors(axis,reach.normalize());
  }
}
