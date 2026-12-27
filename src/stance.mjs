import * as T from 'three';
import {motion,phase,moves,strike,chop} from './melee.mjs';
import {vec} from './mesh.mjs';
import {gesture} from './arms.mjs';
import {smooth} from './field.mjs';

const down=vec(0,-1,0),direction=vec(),bend=vec(),shinAxis=vec(),hip=vec(),sole=vec();
const kneeWorld=new T.Quaternion(),footRotation=new T.Euler();
const legs=[{s:-1,to:vec()},{s:1,to:vec()}];

// Fixed length thigh and shin. The knee bends forward and out, while the boot stays level.
function plant(thigh,foot){
  const shin=thigh.children[0],boot=shin.getObjectByName('boot');
  direction.subVectors(foot.to,thigh.position);
  const d=direction.length(),along=(.43**2-.34**2+d*d)/(2*d);
  direction.normalize();
  bend.set(.33*foot.s,0,-1);
  bend.addScaledVector(direction,-direction.dot(bend)).normalize();
  bend.multiplyScalar(Math.sqrt(Math.max(0,.43**2-along**2))).addScaledVector(direction,along);
  shinAxis.subVectors(foot.to,thigh.position).sub(bend).normalize();
  thigh.quaternion.setFromUnitVectors(down,bend.normalize());
  kneeWorld.setFromUnitVectors(down,shinAxis);
  shin.quaternion.copy(thigh.quaternion).invert().multiply(kneeWorld);
  footRotation.set(foot.slope,foot.yaw,0,'YXZ');
  boot.quaternion.setFromEuler(footRotation).premultiply(kneeWorld.invert());
}

export function humanPose(r,u,g){
  const torso=r.children[0],head=r.getObjectByName('head');
  const time=g.time,stance=!g.hot;
  const p=phase(u,time),pose=motion(u,time),hitAt=moves[u.combo].at;
  const turning=stance?pose[6]:0;
  const load=smooth(0,hitAt-.15,p)*(1-smooth(hitAt-.15,hitAt+.02,p));
  const drive=smooth(hitAt-.198,hitAt+.013,p)*(1-smooth(hitAt+.14,1.13,p));
  const power=u.combo===chop||u.combo===8;
  const thrust=u.combo===3;
  const low=u.combo===5;
  const intensity=u.side?.78:1;
  const step=Math.min(1,u.speed/3.45);
  const walk=u.travel*3.47+u.phase,breath=Math.sin(time*2.02+u.phase);
  const guard=stance?Math.sin(u.phase*3.2):0;
  const action=stance?intensity*(1-step*.69):0;
  const recoilAge=time-u.hitTime;
  const recoil=smooth(0,.047,recoilAge)*(1-smooth(.05,.294,recoilAge));
  const flinch=recoil*(u.reaction||0);
  const flex=(stance?.066:.025)+.018*step-.013*step*Math.cos(walk*2);
  const sink=action*(load*(low?.102:.066)+drive*(power?.138:low?.085:.061));
  const lead=stance?motion(u,time+.046)[6]:0;
  const pivot=lead*.52*intensity+.087*Math.sin(walk)*step;
  const sideShift=action*(.047*load-.068*drive)-.026*Math.sin(walk)*step-.047*flinch;
  const forward=action*(drive*(thrust||power?.228:.135)-load*.092);
  hip.set(sideShift,.914-flex-sink+breath*.006,-forward+.047*recoil);

  // Only the stepping foot leaves the ground. Set pelvis height from both ankles before solving.
  for(const f of legs){
    const s=f.s,thigh=r.children[s<0?1:2],swing=s*Math.sin(walk),lift=Math.max(0,s*Math.cos(walk))*step;
    const plantIn=smooth(hitAt-.26,hitAt-.01,p),plantOut=smooth(.69,.967,p);
    const stride=action*(plantIn-plantOut);
    const length=thrust||power?.282:.17;
    const kickUp=action*(Math.sin(plantIn*Math.PI)+Math.sin(plantOut*Math.PI));
    const toe=s<0?kickUp*.104:drive*action*.048;
    f.to.set(s*(.134+.104*action+.021*step)+(s<0?stride*.076*moves[u.combo].end[6]:0),.149+lift*.135+toe,
      s*(.043+.169*action)+.273*swing*step-(s<0?stride*length:0));
    f.slope=-lift*.33-(s>0?drive*action*.236:0);
    f.yaw=-s*.19+(s>0?drive*.347*turning:kickUp*.217*turning)*action;
    thigh.position.set(hip.x+s*.112*Math.cos(pivot),0,hip.z-s*.112*Math.sin(pivot));
    const dx=thigh.position.x-f.to.x,dz=thigh.position.z-f.to.z;
    hip.y=Math.min(hip.y,f.to.y+Math.sqrt(Math.max(.15,.767**2-dx*dx-dz*dz)));
  }
  for(const f of legs){
    const leg=r.children[f.s<0?1:2];
    leg.position.y=hip.y;plant(leg,f);
  }
  gesture(torso,stance,pose,guard,breath,g.parade?u:null);
  r.rotation.y=-u.yaw;
  const yaw=turning*intensity-.083*Math.sin(walk)*step+.025*breath+.112*guard+flinch*.34;
  const lean=-.038-.117*step+action*(load*(power?.14:-.084)-drive*(power?.286:.171))+.208*recoil;
  torso.rotation.set(lean,yaw,.048*Math.sin(walk)*step+.103*turning-.188*flinch,'YXZ');
  torso.position.copy(hip).sub(sole.set(0,.93,0).applyQuaternion(torso.quaternion));
  const look=g.parade?.047*breath:u.enemy?.036*breath:.28*Math.sin(time*1.24+u.phase);
  head.rotation.set((g.parade?.095:0)-lean*.75+.026*breath+recoil*.091,look-.78*yaw,-.075*turning+.12*flinch,'YXZ');
}

// Reuse the live move selection and animation clock in the loadout viewer.
export function demonstration(model,id){
  const u={meleeId:id,side:0,swing:-9,chain:0,combo:0,cd:0,beat:1,phase:0,speed:0,travel:0,hitTime:-9,enemy:true,yaw:0};
  const g={hero:u,time:0},startDelay=.42;
  let next=startDelay,index=0,start;
  return t=>{
    start??=t;
    g.time=t-start;
    if(g.time>=next){
      u.cd=0;strike(g,u,index===4);
      next=g.time+u.beat+[0,0,0,.44,.92][index];
      index=(index+1)%5;
    }
    humanPose(model,u,g);
    return phase(u,g.time)<1.1?moves[u.combo].name:'预备';
  };
}
