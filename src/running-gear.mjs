import * as T from 'three';
import {Kit,PI,vec,plain,camo} from './mesh.mjs';

// Arc-length sampling keeps shoe spacing constant around idlers and return rollers.
const loop=new T.CatmullRomCurve3([
  [-2.2,.083],[0,.083],[2.2,.083],[2.75,.27],[3.138,.487],[3.219,.813],
  [3.076,1.057],[2.77,1.109],[1.6,1.11],[0,1.095],[-1.6,1.11],[-2.77,1.109],
  [-3.076,1.057],[-3.219,.813],[-3.138,.487],[-2.75,.27]
].map(([z,y])=>vec(0,y,z)),true);
const length=loop.getLength(),count=84;
const path=loop.getSpacedPoints(count*12);

export function runningGear(body,paint){
  const k=new Kit(),hub=new Kit(),shoe=new Kit(),tmp=new T.Group();
  for(const side of [-1,1]){
    const x=1.393*side;
    for(let i=0;i<8;i++){
      const z=(i-3.5)*.805,edge=i===0||i===7,h=edge?.735:.516,r=edge?.354:.392;
      k.tube(x,h,z,r,.485,0x191c1b,'x',30);
      k.tube(1.63*side,h,z,r*.839,.073,paint,'x',28);
      k.tube(1.665*side,h,z,r*.765,.014,0x363a33,'x',24);
      k.tube(1.681*side,h,z,r*.597,.037,paint,'x',24);
      k.tube(1.704*side,h,z,.153,.079,0x343834,'x',16);
      k.tube(1.746*side,h,z,.101,.056,paint,'x',16);
      k.tube(1.778*side,h,z,.055,.018,0x454841,'x',12);
    }
  }
  k.finish(body);
  for(let i=0;i<10;i++){
    const a=2*PI*i/10;
    hub.tube(0,.246*Math.cos(a),.246*Math.sin(a),.036,.034,0x141919,'x',8);
    hub.tube(0,.178*Math.cos(a),.178*Math.sin(a),.019,.09,0x96927c,'x',6);
  }
  const wheels=hub.finish(tmp,plain).geometry;
  shoe.box(0,0,0,.627,.097,length/count-.011,0xefe9e1);
  shoe.box(0,-.058,0,.421,.046,.109,0xc0b9b1);
  shoe.tube(0,.008,.078,.036,.676,0xaaa799,'x',7);
  const links=shoe.finish(tmp,camo[3]).geometry;
  const {position,uv}=links.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/.682,.5+position.getZ(i)/.205);
  for(const s of [-1,1]){
    const wheel=new T.InstancedMesh(wheels,plain,8),tread=new T.InstancedMesh(links,camo[3],count);
    wheel.name='wheels'+s;tread.name='tread'+s;
    tread.castShadow=tread.receiveShadow=true;
    tread.instanceMatrix.setUsage(T.DynamicDrawUsage);
    body.add(wheel,tread);
  }
  roll(body,0,0);
}
export function roll(body,travel,yaw){
  const m=new T.Matrix4(),a=vec(),b=vec();
  for(const s of [-1,1]){
    const advance=travel-s*yaw*1.393;
    const wheel=body.getObjectByName('wheels'+s),tread=body.getObjectByName('tread'+s);
    m.makeRotationX(-advance/.39);
    for(let j=0;j<8;j++)wheel.setMatrixAt(j,m.setPosition(s*1.682,j===0||j===7?.735:.516,(j-3.5)*.805));
    wheel.instanceMatrix.needsUpdate=true;
    const shift=T.MathUtils.euclideanModulo(advance/length*count,1)*12;
    for(let j=0;j<count;j++){
      const i=j*12+Math.floor(shift);
      a.copy(path[i]).lerp(path[i+1],shift%1);
      b.subVectors(path[i+1],path[i]);
      m.makeRotationX(-Math.atan2(b.y,b.z)).setPosition(s*1.393,a.y,a.z);
      tread.setMatrixAt(j,m);
    }
    tread.instanceMatrix.needsUpdate=true;
  }
}
