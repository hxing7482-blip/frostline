import * as T from 'three';
import {Kit,vec,PI} from './mesh.mjs';
import {dist,clamp,smooth} from './field.mjs';

export function wreckage(scene,figures,game){
  const burnt=new T.MeshStandardMaterial({color:0x48382e,metalness:.4,roughness:.93});
  const soot=new T.MeshStandardMaterial({color:0x211f1c,roughness:.87});
  const hulks=[];
  function salvage(w){
    const hull=figures.find(o=>o.u===w.vehicle).model.clone();
    hull.visible=true;hull.name='wreck';
    hull.traverse(m=>{if(m.isMesh)m.material=m.material.map?burnt:soot;});
    scene.add(hull);
    const tower=hull.getObjectByName('turret');
    if(!tower){
      const rotor=hull.getObjectByName('rotor');
      rotor.scale.x=rotor.scale.z=.53;
      rotor.rotation.x=-.26;
      return {hull};
    }
    tower.name='detached';scene.add(tower);
    tower.children[0].rotation.x=.08;
    const k=new Kit(),h=w.h-.06;
    k.tube(0,h,-.2,1.03,.12,0x372c27,'y',32);
    k.tube(0,h+.07,-.2,.92,.043,0x090b0a,'y',32);
    for(let j=0;j<19;j++){
      const a=j*PI*2/19;
      k.box(Math.sin(a),h+.062,-.2+Math.cos(a),.13,.07+.32*Math.sin(5*a)**2,.085,
        0x594338,0,.51*Math.sin(3*a),a);
    }
    k.finish(hull);
    const x=w.x+Math.cos(w.body)*4.85+Math.sin(w.body)*2.2;
    const z=w.z+Math.sin(w.body)*4.85-Math.cos(w.body)*2.2;
    return {hull,tower,x,z,y:game.map.height(x,z)};
  }
  return ()=>{
    for(const [i,w] of game.wrecks.entries()){
      const part=hulks[i]??=salvage(w),{hull,tower}=part;
      hull.visible=dist(game.player,w)<440;
      if(tower)tower.visible=hull.visible;
      if(part.still)continue;
      const t=game.time-w.born;
      if(tower){
        hull.position.set(w.x,w.y,w.z);
        const slope=(x,z)=>game.map.height(w.x+x,w.z+z);
        hull.rotation.set(Math.atan2(slope(0,-2)-slope(0,2),4),-w.body,
          Math.atan2(slope(1,0)-slope(-1,0),2)+.063*Math.sin(t*19)*Math.exp(-4*t),'ZXY');
        const f=clamp(t/2.15,0,1),b=clamp((t-2.15)/.63,0,1);
        const height=(w.y+w.h)*(1-f)+(part.y+.86)*f+32*f*(1-f)+1.94*b*(1-b);
        tower.position.set(w.x+(part.x-w.x)*f,height,w.z+(part.z-w.z)*f);
        tower.rotation.set(.29*f,-w.yaw+4.27*f+.21*b,PI*(2.85*f+.15*b),'YXZ');
        part.still=b===1;
      }else{
        const f=smooth(w.born,w.land+.01,game.time);
        hull.position.set(w.x,Math.max(w.y,w.startY-7.4*t*t)+1.59-.57*f,w.z);
        hull.rotation.set(-.56*Math.sin(f*PI),-w.body+f*4.77,f*1.19,'YXZ');
        part.still=f===1;
      }
    }
  };
}
