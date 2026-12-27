import * as T from 'three';
import {Kit,plain,uniforms,PI} from './mesh.mjs';
import {soldier} from './arms.mjs';
import {melee} from './melee.mjs';
import {handWeapon} from './hand-arms.mjs';
import {humanPose} from './stance.mjs';
import {fallPose} from './fall.mjs';
import {dist} from './field.mjs';

function instances(scene,geo,material,size,name){
  const mesh=new T.InstancedMesh(geo,material,size);
  mesh.name=name;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false; // The per-soldier sphere test happens before batching.
  mesh.count=0;scene.add(mesh);
  return mesh;
}

// Distant figures use the same animated joint transforms, with a shared lighter mesh per part.
function distanceRig(scene,side,prototype,capacity){
  const rig=prototype.clone(),k=new Kit(),parts=[];
  const cloth=uniforms[side],body=0xe8e5da,vest=side?0x4c5037:0x726447;
  const skin=side?0x916243:0xc38d66,boot=side?0x40342b:0x4c4030;
  function part(joint,material=plain){
    const {geometry}=k.finish(new T.Group(),material,1.6);
    const batch=instances(scene,geometry,material,capacity,'rank-'+side+'-'+joint);
    parts.push({joint,batch});
  }
  k.shell([[.756,.181,-.132,.15,.068],[.95,.219,-.152,.17,.062],
    [1.38,.253,-.168,.15,.06],[1.48,.174,-.11,.1,.04]],body);
  part('torso',cloth);
  k.box(0,1.2,.194,.365,.47,.217,vest);
  k.box(0,1.21,-.137,.416,.4,.151,vest);
  k.box(0,.93,0,.48,.093,.402,0x423e2f);
  for(const s of [-1,1])for(const x of [.052,.161])k.box(s*x,1.16,-.22,.094,.163,.07,side?0x62654b:0x827156);
  k.tube(0,1.495,-.025,.073,.138,skin,'y',9);
  part('torso');
  k.tube(0,.067,-.02,.085,.175,skin,'y',9,.104);
  k.tube(0,.158,-.008,.135,.096,side?0x917956:0x686348,'y',12,.112);
  k.tube(0,.223,-.008,.113,.046,side?0xa38b66:0x767456,'y',10,.067);
  if(side){
    k.tube(0,.009,-.025,.082,.057,0x2d241c,'y',8,.091);
    k.box(0,.1,-.108,.137,.02,.018,0x372820);
  }else{
    k.box(0,.105,-.114,.183,.063,.052,0x262a28);
    k.box(0,.139,-.123,.221,.019,.082,vest);
  }
  part('head');
  for(const s of [-1,1]){
    k.tube(0,0,-.51,.09,1.14,body,'z',8,.103);
    part('upper'+s,cloth);
    k.tube(0,0,-.5,.069,1,body,'z',8,.081);
    part('arm'+s,cloth);
    k.box(0,0,-.012,.089,.097,.121,0x413e2f);
    part('grip'+s);
    k.tube(0,-.2,0,.082,.497,body,'y',8,.114);
    part(s<0?'left':'right',cloth);
    k.tube(0,-.172,0,.067,.395,body,'y',8,.087);
    part('shin'+s,cloth);
    k.box(0,-.063,-.046,.14,.152,.28,boot);
    k.box(0,-.125,-.046,.146,.041,.286,0x272522);
    part('boot'+s);
  }
  k.box(0,0,0,.066,.079,.84,0x282b29);
  k.box(0,-.09,-.069,.05,.16,.084,0x373830);
  part('carbine');
  k.tube(0,.028,0,.025,1.155,side?0x946849:0x413431,'y',7);
  part('stick');
  const bind=m=>parts.map(({joint})=>{
    if(joint.startsWith('shin')||joint.startsWith('boot')){
      const leg=m.children[joint.endsWith('-1')?1:2];
      return leg.getObjectByName(joint.slice(0,4));
    }
    return m.getObjectByName(joint);
  });
  const bones=bind(rig),stick=rig.getObjectByName('stick');
  const settled=new WeakMap();
  return {
    begin(){for(const {batch} of parts)batch.count=0;},
    add(u,g,body){
      let pose=settled.get(u);
      if(body){
        body.updateMatrixWorld(true);
        pose=bind(body).map(b=>b.visible?b.matrixWorld:null);
        if(body.userData.resting)settled.set(u,pose);
      }
      if(!pose){
        rig.position.set(u.x,u.y,u.z);
        stick.userData.meleeId=u.meleeId;
        stick.scale.y=(melee[u.meleeId].tip+.55)/1.155;
        humanPose(rig,u,g);
        rig.updateMatrixWorld(true);
      }
      for(let i=0;i<parts.length;i++){
        const matrix=pose?pose[i]:bones[i].visible?bones[i].matrixWorld:null;
        const batch=parts[i].batch;
        if(matrix)batch.setMatrixAt(batch.count++,matrix);
      }
    },
    hasPose:p=>settled.has(p),
    finish(){for(const {batch} of parts)if(batch.count)batch.instanceMatrix.needsUpdate=true;}
  };
}

export function infantryLayer(scene,g,art,drop,small){
  const prototypes=[soldier(0,art.crew),soldier(1,art.crew)];
  const held=melee.map((_,id)=>handWeapon(id));
  const feet=g.units.filter(u=>u.kind==='foot'&&u!==g.hero);
  const far=prototypes.map((m,s)=>distanceRig(scene,s,m,feet.length+2*g.limit));
  const shade=instances(scene,new T.PlaneGeometry(1.5,1.5).rotateX(-PI/2),
    new T.MeshBasicMaterial({map:drop,transparent:true,depthWrite:false}),feet.length,'foot-shadows');
  function infantry(u){
    const model=prototypes[u.side].clone();
    const stick=model.getObjectByName('stick');
    stick.clear();
    stick.userData.meleeId=u.meleeId;
    for(const mesh of held[u.meleeId].children)stick.add(mesh.clone());
    return model;
  }
  const close=new Map(),view=new T.Frustum(),matrix=new T.Matrix4();
  const bounds=new T.Sphere(),visible=[];
  function include(u,fallen,cam){
    bounds.center.set(u.x,u.y+.88,u.z);
    bounds.radius=fallen?2.45:1.91;
    if(!view.intersectsSphere(bounds))return;
    const distance=bounds.center.distanceTo(cam.position);
    visible.push({u,fallen,distance});
  }
  return cam=>{
    view.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    visible.length=0;shade.count=0;
    for(const v of feet)if(!v.dead&&!v.hidden)include(v,false,cam);
    // Finish visible falls at any distance. Keep distant bodies in sight through a scope.
    for(const p of g.fallen){
      if(g.aim||g.time-p.at<6||dist(p,g.player)<75)include(p,true,cam);
    }
    visible.sort((a,b)=>a.distance-b.distance);
    for(const model of close.values())model.visible=false;
    for(const rig of far)rig.begin();
    const detail=small?12:22;
    for(const [index,{u,fallen,distance}] of visible.entries()){
      const batch=far[u.side];
      if(!fallen)shade.setMatrixAt(shade.count++,matrix.makeTranslation(u.x,u.y+.079,u.z));
      const near=index<detail&&distance<(g.aim?48:18);
      if(!near&&(!fallen||batch.hasPose(u))){batch.add(u,g);continue;}
      let model=close.get(u);
      if(!model){
        model=infantry(u);close.set(u,model);scene.add(model);
        if(fallen){
          model.name='fallen';
          model.userData.fall=fallPose(model,u,g.map);
        }
      }
      model.visible=true;
      if(!fallen){
        model.position.set(u.x,u.y,u.z);
        humanPose(model,u,g);
      }else{
        if(!model.userData.resting){
          model.userData.fall(g.time);
          if(model.userData.resting)delete model.userData.fall;
        }
        if(!near){batch.add(u,g,model);model.visible=false;}
      }
    }
    for(const [u,model] of close){
      if(model.visible)continue;
      if(model.userData.fall&&g.time-u.at<.76)continue;
      scene.remove(model);close.delete(u);
    }
    for(const rig of far)rig.finish();
    shade.instanceMatrix.needsUpdate=true;
  };
}
