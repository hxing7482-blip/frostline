import * as T from 'three';
import {Kit,PI,vec,plain,uniforms} from './mesh.mjs';
import {handWeapon} from './hand-arms.mjs';
import {melee,moves,motion,phase,kick} from './melee.mjs';
import {clamp,smooth} from './field.mjs';

function glovedHand(parent,s){
  const glove=new T.Group(),k=new Kit();
  parent.add(glove);
  const cloth=0x605742,rubber=0x272827,stitch=0x958467;
  k.oval(.017*s,0,.037,.054,.069,.037,cloth);
  k.box(.021*s,.005,.061,.075,.089,.032,0x383732,.011);
  for(let i=0;i<4;i++){
    const y=(.047-i*.029)*s,w=.015-i*.0007;
    const row=[[.031*s,y,.053],[.047*s,y,.016],[.036*s,y,-.03],[-.006*s,y,-.047],[-.032*s,y,-.016]];
    for(let j=0;j<4;j++){
      k.link(row[j],row[j+1],w,j===2?rubber:cloth,w*.98,8);
      k.oval(...row[j],w,.015,w,j===1?rubber:cloth);
    }
    k.box(.035*s,y,.068,.03,.02,.014,rubber,.005);
    k.link([.029*s,y+.005,.077],[.044*s,y+.005,.077],.0012,stitch);
  }
  k.link([-.026*s,-.008*s,.047],[-.05*s,.049*s,.013],.022,cloth,.019);
  k.oval(-.046*s,.052*s,-.012,.019,.018,.034,cloth,-.3);
  k.finish(glove,plain,1,false);
  const sleeve=new T.Group();
  k.tube(0,0,.51,.069,.948,0xe9e1d6,'z',20,.118);
  for(let i=0;i<6;i++){
    const r=.075+i*.008;
    k.oval(0,0,.182+.137*i,r,r,.071,0xd9d5c7,.067*Math.sin(i));
  }
  k.finish(sleeve,uniforms[0],1.84,false);
  k.tube(0,0,.097,.077,.122,0x343530,'z',18,.081);
  k.tube(0,0,.116,.083,.057,0x595743,'z',18);
  k.box(.012*s,0,.118,.092,.154,.046,0x464432,.008,0,.06,.32*s);
  k.finish(sleeve,plain,1,false);
  parent.add(sleeve);
  const elbow=vec(s*.46,-.565,-.048),axis=vec(0,0,1);
  const outward=vec(),along=vec(),wrist=vec(),basis=new T.Matrix4();
  return (club,offset)=>{
    along.set(0,1,0).applyQuaternion(club.quaternion);
    glove.position.copy(club.position).addScaledVector(along,offset);
    wrist.subVectors(elbow,glove.position);
    sleeve.position.copy(glove.position);
    sleeve.scale.z=wrist.length();
    sleeve.quaternion.setFromUnitVectors(axis,wrist.normalize());
    outward.crossVectors(along,wrist).normalize();
    wrist.crossVectors(outward,along);
    glove.quaternion.setFromRotationMatrix(basis.makeBasis(outward,along,wrist));
  };
}
function edgeTrail(group,id){
  const g=new T.BufferGeometry(),count=18;
  const widths=[.54,.84,.969,.994,1.02],alpha=[0,.123,.28,.83,0];
  const pos=new T.BufferAttribute(new Float32Array(count*5*3),3).setUsage(T.DynamicDrawUsage);
  const indices=[],colors=[];
  for(let i=0;i<count;i++)for(let k=0;k<5;k++){
    if(i&&k){
      const j=5*i+k;
      indices.push(j-6,j-1,j-5,j-5,j-1,j);
    }
    colors.push(.67,.88,1,alpha[k]*(1-i/(count-1))**1.1);
  }
  g.setIndex(indices);g.setAttribute('position',pos);
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
  mat.forceSinglePass=true;
  const ribbon=new T.Mesh(g,mat),point=vec(),past=new T.Object3D(),last=vec(),tip=vec();
  ribbon.frustumCulled=false;ribbon.name='slash-trail';group.add(ribbon);
  const length=melee[id].tip;
  return (u,t,place)=>{
    const age=phase(u,t)-moves[u.combo].at;
    ribbon.visible=u.combo!==kick&&age>-.19&&age<.37;
    if(!ribbon.visible)return;
    mat.opacity=(melee[id].edge?1:.45)*smooth(-.19,-.06,age)*(1-smooth(.185,.37,age));
    for(let i=0;i<count;i++){
      place(past,Math.max(u.swing,t-i*.0068));
      tip.set(id===2||id===5?.097:0,length,0).applyQuaternion(past.quaternion).add(past.position);
      const angle=i?Math.atan2(tip.y/tip.z-last.y/last.z,tip.x/tip.z-last.x/last.z):0;
      for(let k=0;k<5;k++){
        const lateral=id===2||id===5?.097*smooth(.8,1,widths[k]):0;
        point.set(lateral,length*widths[k],0).applyQuaternion(past.quaternion).add(past.position);
        if(i){
          const flare=.177*(1-widths[k])*Math.sin(i*PI/count);
          point.x+=Math.sin(angle)*flare;
          point.y-=Math.cos(angle)*flare;
        }
        pos.setXYZ(i*5+k,point.x,point.y,point.z);
      }
      last.copy(tip);
    }
    pos.needsUpdate=true;
  };
}
export function meleeView(hands,u){
  const group=new T.Group(),id=u.meleeId,club=handWeapon(id);
  group.add(club);hands.add(group);
  const left=glovedHand(group,-1),right=glovedHand(group,1);
  const trail=edgeTrail(group,id);
  const shaft=id===2||id===3||id===4;
  return (visible,t,bob,aspect)=>{
    group.visible=visible;
    if(!visible)return;
    const narrow=aspect<1,air=clamp(u.alt,0,1);
    const place=(o,time)=>{
      const [x,y,z,yaw,pitch,roll]=motion(u,time);
      o.position.set(x*(narrow?.59:.87),y*.79-.061+bob*.65-.059*air+.004*Math.sin(time*2.95),-z-.094);
      o.rotation.set(pitch*.86-PI*.5-.082*air,-yaw*.78,0,'YXZ');
      o.rotateY(roll);
      o.translateY(.14);
    };
    place(club,t);
    right(club,shaft?-.412:-.383);
    left(club,shaft?-.075:-.164);
    trail(u,t,place);
  };
}
