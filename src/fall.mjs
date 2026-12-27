import * as T from 'three';
import {Kit,PI,vec} from './mesh.mjs';
import {gesture} from './arms.mjs';
import {clamp,smooth} from './field.mjs';

const openHands=new Map();
function relaxedGlove(s){
  if(openHands.has(s))return openHands.get(s);
  const k=new Kit(),leather=0x37362e,pad=0x65604a,seam=0x857958,grip=0x292927;
  k.tube(0,.003,0,.046,.053,leather,'y',14,.057);
  k.tube(0,-.008,0,.049,.021,pad,'y',14,.051);
  k.tube(0,-.013,0,.05,.005,grip,'y',14);
  k.tube(0,.0005,0,.052,.004,grip,'y',14);
  k.oval(0,-.052,0,.052,.066,.029,leather);
  k.oval(.021*s,-.051,-.014,.029,.04,.019,pad);
  k.oval(-.023*s,-.066,-.016,.022,.039,.014,grip);
  for(let i=0;i<4;i++)k.link([s*.007,-.054-i*.009,-.028],[s*.037,-.048-i*.009,-.03],.0016,leather,.0016,5);
  k.link([-s*.041,-.083,-.018],[s*.024,-.093,-.024],.0026,grip,.0026,7);
  k.link([-s*.038,-.077,-.022],[s*.018,-.084,-.026],.0014,pad,.0014,7);
  k.box(0,-.058,.018,.081,.071,.019,pad,.009);
  // Relax the little finger further than the index. Thumb opposes the palm.
  for(const [i,len] of [.08,.087,.08,.068].entries()){
    const x=(1.5-i)*.023*s,spread=x*.64;
    const y=-.096+Math.abs(x)*.28+(i===3?.007:0);
    k.oval(x,y,.012,.013,.017,.015,pad);
    k.link([x,-.04,.027],[x,y,.024],.0016,seam,.0016,5);
    let a=[x,y,0];
    for(const [j,part] of [.46,.31,.23].entries()){
      const f=.125+i*.084+j*.429;
      const b=[a[0]+spread*part,a[1]-len*part*Math.cos(f),a[2]-len*part*Math.sin(f)];
      const radius=.0125-.001*j-(i===3?.001:0);
      k.link(a,b,radius,leather,radius-.0007,9);
      k.oval(...b,radius,radius,radius,j===2?grip:leather);
      if(j<2)k.tube(b[0],b[1],b[2],radius+.00065,.0035,grip,'y',10);
      const mid=b.map((v,n)=>(v+a[n])*.5);
      k.oval(mid[0],mid[1],mid[2]+radius*.51,radius*.9,len*part*.46,radius*.67,j?leather:pad,f);
      a=b;
    }
  }
  k.link([s*.026,-.033,-.008],[s*.062,-.073,-.031],.022,pad,.016);
  k.oval(s*.062,-.073,-.031,.016,.017,.017,leather);
  k.link([s*.062,-.073,-.031],[s*.067,-.102,-.049],.016,leather,.013);
  k.oval(s*.067,-.102,-.049,.013,.015,.014,grip);
  const geo=k.finish(new T.Group()).geometry;
  openHands.set(s,geo);return geo;
}

const axis=vec(0,0,-1),down=vec(0,-1,0);
export function fallPose(m,p,map){
  const chest=m.children[0],side=Math.sin(p.phase)<0?-1:1;
  const angle=p.yaw+.66*Math.sin(p.phase);
  const end=map.height(p.x-1.45*Math.sin(angle),p.z+1.45*Math.cos(angle));
  const tilt=PI/2-Math.atan2(end-p.y,1.45);
  const dx=.68*Math.cos(angle),dz=.68*Math.sin(angle);
  const bank=Math.atan2(map.height(p.x+dx,p.z+dz)-map.height(p.x-dx,p.z-dz),1.36);
  gesture(chest,!p.rifle,p.pose);
  const item=chest.getObjectByName(p.rifle?'carbine':'stick');
  const origin=item.position.clone(),held=item.quaternion.clone();
  const flat=new T.Quaternion().setFromEuler(new T.Euler(p.rifle?PI/2:0,0,p.rifle?PI/2:0));
  flat.premultiply(new T.Quaternion().setFromAxisAngle(vec(0,0,1),side*.19));
  m.add(item);
  const pack=chest.getObjectByName('pack');
  const limbs=[-1,1].map((s,i)=>{
    const upper=chest.getObjectByName('upper'+s),arm=chest.getObjectByName('arm'+s);
    const hand=chest.getObjectByName('grip'+s),leg=m.children[i+1],shin=leg.children[0];
    return {s,upper,arm,hand,leg,shin,boot:shin.getObjectByName('boot'),
      anchor:upper.position.clone(),shoulder:upper.quaternion.clone(),elbow:arm.quaternion.clone(),wrist:hand.quaternion.clone(),
      roll:new T.Quaternion().setFromAxisAngle(down,s*(s===side?.41:1.12))};
  });
  const target=vec(),q=new T.Quaternion(),inv=new T.Quaternion();
  return time=>{
    const t=clamp((time-p.at)/.76,0,1),k=smooth(.09,.97,t),fold=Math.sin(t*PI);
    const release=smooth(.12,.87,t),hip=.923-.051*fold;
    m.position.set(p.x,p.y+.203*k,p.z);
    m.rotation.set(tilt*k,-p.yaw-.66*Math.sin(p.phase)*k,bank*k,'YZX');
    // Both thigh sockets follow the same pivot as the waist, throughout the fall.
    chest.rotation.set(-.021*k-.22*fold,side*.095*k,0,'YXZ');
    inv.copy(chest.quaternion).invert();
    chest.position.set(0,hip,0).sub(target.set(0,.93,0).applyQuaternion(chest.quaternion));
    pack.scale.z=1-.43*smooth(.62,.94,t);
    chest.getObjectByName('head').rotation.set(.17*k,.63*Math.sin(p.phase)*k,-side*.082*k);
    for(const {s,upper,arm,hand,leg,shin,boot,anchor,shoulder,elbow,wrist,roll} of limbs){
      const wide=s===side;
      const bend=k*(wide?.47:.128)+.29*fold;
      const ankle=Math.asin((.43*Math.sin(bend)+.087*k)/.34);
      leg.position.set(s*.112,hip,0);
      leg.rotation.set(bend,0,s*(.078+k*(wide?.264:.083)),'ZXY');
      shin.rotation.x=-bend-ankle;
      boot.rotation.set(ankle-.081*k,-s*(.12+(wide?.54:.28)*k),0);

      // Move the shoulder, elbow and wrist in sequence, keeping both sleeve lengths.
      upper.position.lerpVectors(anchor,target.set(s*.219,1.39,-.019),release);
      target.set(s*(wide?.195:.12),wide?-.167:-.227,wide?.155:.113).normalize().applyQuaternion(inv);
      q.setFromUnitVectors(axis,target);
      upper.quaternion.slerpQuaternions(shoulder,q,smooth(.075,.86,t));
      arm.position.copy(axis).applyQuaternion(upper.quaternion).multiplyScalar(upper.scale.z).add(upper.position);
      target.set(s*(wide?.212:-.018),wide?-.214:-.299,wide?.037:.02).normalize().applyQuaternion(inv);
      q.setFromUnitVectors(axis,target);
      arm.quaternion.slerpQuaternions(elbow,q,smooth(.16,.94,t));
      hand.position.copy(axis).applyQuaternion(arm.quaternion).multiplyScalar(arm.scale.z).add(arm.position);
      if(t>.19)hand.geometry=relaxedGlove(s);
      q.setFromUnitVectors(down,target).multiply(roll);
      hand.quaternion.slerpQuaternions(wrist,q,smooth(.15,1,t));
    }
    item.position.lerpVectors(origin,target.set(side*.96,.88,.163),release);
    item.quaternion.slerpQuaternions(held,flat,release);
    m.userData.resting=t===1;
  };
}
