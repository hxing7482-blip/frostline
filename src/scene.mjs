import {launcher} from './launcher.mjs';
import {launcherId,rocketReload} from './gear.mjs';
import {infantryLayer} from './infantry.mjs';
import {wreckage} from './wreck.mjs';
import {motion,melee} from './melee.mjs';
import {meleeView} from './melee-view.mjs';
import {demonstration} from './stance.mjs';
import {view} from './sight.mjs';
import {handWeapon} from './hand-arms.mjs';
import {flyingBoot} from './kick.mjs';
import * as T from 'three';
import {PI,vec,canvasMap,plain,camo,flags,gunsmith,fabric,uniforms,paintwork} from './mesh.mjs';
import {makeLand} from './land.mjs';
import {makePosts} from './post.mjs';
import {roll} from './running-gear.mjs';
import {vehicle,helicopter} from './armour.mjs';
import {rifle} from './rifle.mjs';
import {soldier} from './arms.mjs';
import {ballistics} from './effects.mjs';
import {clamp,smooth} from './field.mjs';

export function textures(images){
  const art={};
  for(const id of ['crew','paint','valley','ridge','ground','rock','inscription']){
    const t=art[id]=new T.Texture(images[id]);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;
    if(id==='ground'||id==='rock'){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;}
    if(id==='valley'||id==='ridge')t.wrapS=T.MirroredRepeatWrapping;
  }
  paintwork(art.paint);fabric(art.crew);return art;
}
export function light(scene){
  scene.add(new T.HemisphereLight(0xc6dcff,0xb09987,1.56));
  const sun=new T.DirectionalLight(0xffd49b,3.53);sun.position.set(53,71,-25);
  scene.add(sun,sun.target);
  const rim=new T.DirectionalLight(0xc6e0ff,.69);rim.position.set(-40,24,-70);scene.add(rim);return sun;
}
export function dispose(scene,art){
  const keep=new Set([plain,gunsmith,...uniforms,...camo,...flags]),maps=new Set(Object.values(art));
  scene.traverse(m=>{
    m.geometry?.dispose();
    if(m.isInstancedMesh)m.dispose();
    if(!m.material||keep.has(m.material))return;
    if(m.material.map&&!maps.has(m.material.map))m.material.map.dispose();
    m.material.dispose();
  });
}
export function showroom(renderer,team,id,sight,cold=false){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.02,60);
  const key=light(scene);key.position.set(28,34,63);key.intensity=4;
  scene.add(new T.HemisphereLight(0xf4faff,0xb8c9dc,2.45));
  const weapon=cold?handWeapon(id):id===launcherId?launcher():rifle(team,id,sight);
  if(cold)weapon.position.y=-(melee[id].tip-.55)*.5;
  else if(id===launcherId)weapon.position.y=.079;
  else weapon.position.set(0,.03,[.123,.096,.182][id]);
  const rot=new T.Group();rot.add(weapon);scene.add(rot);
  const edge=new T.DirectionalLight(0xbed7ff,3.1);
  edge.position.set(-12,17,-28);scene.add(edge);
  let yaw=cold?(id===2||id===5?PI-.24:-.24):1.83,tilt=.12,magnification=1;
  function spin(dx,dy=0){
    yaw+=dx;
    tilt=clamp(tilt+dy,-1.42,1.42);
  }
  return {spin,zoom:f=>magnification=f?clamp(f*magnification,.78,2.15):1,dispose:()=>dispose(scene,{}),draw:(t,shape)=>{
    cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
    const size=id===launcherId?1.27:[1.052,.813,1.24][id];
    const distance=cold?(melee[id].tip+.64)*Math.max(2.2,2.37/shape.w,(id===4?1.35:1.02)/shape.h):
      Math.max((id===launcherId?1.31:1.05)/(shape.h||1),2.41*size/shape.w)/magnification;
    cam.position.set(0,0,distance);cam.lookAt(0,0,0);
    if(cold)rot.rotation.set(.065,yaw+.22*Math.sin(t*.71),-1.415,'ZYX');
    else rot.rotation.set(tilt,yaw+Math.sin(t*.63)*.074,-.064,'XYZ');
    const h=cam.position.z*Math.tan(29*PI/360)*2;
    rot.position.set((shape.x-.5)*h*cam.aspect,(.5-shape.y)*h,0);
    renderer.render(scene,cam);
  }};
}
export function inspectSoldier(renderer,side,full,art,blade){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.02,107);
  const key=light(scene);key.position.set(-26,37,55);key.color.setHex(0xffebcf);key.intensity=2.56;
  const edge=new T.DirectionalLight(0xc0e2ff,2.08);edge.position.set(36,26,-33);scene.add(edge);
  const air=side===5,foot=side<2;
  const model=foot?soldier(side,art.crew,blade):air?helicopter():vehicle(side===3?1:0,side===4);
  scene.add(model);
  const demo=blade===undefined?null:demonstration(model,blade);
  // Midpoint and distance of the full swept pose, including the raised blade and the feet.
  const framing=demo&&[[1.05,5.76],[1.11,6.24],[1.29,7.81],[1.35,8.13],[1.2,6.72],[1.13,6.72]][blade];
  if(demo){
    const gradient=canvasMap(128,128,c=>{
      const stops=c.createRadialGradient(64,64,0,64,64,63);
      stops.addColorStop(0,'#050b0fe0');stops.addColorStop(1,'#050b0f00');
      c.fillStyle=stops;c.fillRect(0,0,128,128);
    });
    const shade=new T.Mesh(new T.PlaneGeometry(2.56,2.35),new T.MeshBasicMaterial({map:gradient,transparent:true,depthWrite:false}));
    shade.rotation.x=-PI/2;scene.add(shade);
  }else if(foot)model.getObjectByName('stick').visible=false;
  else if(!air)chassis(model,{x:0,z:0,travel:0,yaw:0,body:0},{height:()=>0},.043,0);
  let yaw=PI+(demo?.935:foot?-.22:-.84);
  return {spin:v=>yaw+=v,dispose:()=>dispose(scene,art),draw:(t,r)=>{
    cam.aspect=r.width/r.height;cam.updateProjectionMatrix();
    let move;
    if(demo){
      const [height,radius]=framing;
      cam.position.set(0,height,radius*Math.max(1,1.48/cam.aspect));
      cam.lookAt(0,height,0);
      move=demo(t);
    }else if(foot){
      cam.position.set(0,full?1.09:1.607,(full?4.59:1.46)*Math.max(1,.65/cam.aspect));
      cam.lookAt(0,full?.913:1.545,0);
      model.getObjectByName('torso').position.y=.004*Math.sin(t*2.03);
      model.getObjectByName('torso').rotation.y=.084*Math.sin(t*.71);
      model.getObjectByName('head').rotation.y=.124*Math.sin(t*.84+.5);
      model.getObjectByName('head').rotation.x=.027*Math.sin(t*1.86);
    }else{
      const size=full?(air?Math.max(7.2,16.9/cam.aspect):Math.max(6.45,12.7/cam.aspect)):(air?3.45:3.64);
      const radius=size/(2*Math.tan(13*PI/180));
      const y=air?.49:1.77;
      cam.position.set(0,y+radius*.26,radius);cam.lookAt(0,y,0);
      const z=full?0:air?-1.81:-.55;
      model.rotation.y=yaw;
      model.position.set(-Math.sin(yaw)*z,0,-Math.cos(yaw)*z);
      if(air){
        model.getObjectByName('rotor').rotation.y=t*.43;
        model.getObjectByName('tail').rotation.set(0,t*1.02,PI/2,'ZYX');
      }
    }
    model.rotation.y=yaw+(foot?Math.sin(t*.55)*.089:0);
    renderer.setViewport(r.left,innerHeight-r.bottom,r.width,r.height);
    renderer.render(scene,cam);
    renderer.setViewport(0,0,innerWidth,innerHeight);
    return move;
  }};
}
function chassis(group,u,map,pitch,time){
  const a=u.body,dx=Math.sin(a),dz=-Math.cos(a);
  const h=(f,l)=>map.height(u.x+f*dx-l*dz,u.z+f*dz+l*dx);
  const tilt=Math.atan2(h(2,0)-h(-2,0),4);
  group.rotation.set(tilt,-a,Math.atan2(h(0,1.28)-h(0,-1.28),2.56),'YXZ');
  const turret=group.getObjectByName('turret');
  turret.rotation.y=a-u.yaw;
  turret.children[0].rotation.x=pitch-tilt*Math.cos(turret.rotation.y);
  turret.children[0].position.z=.327*Math.exp(-Math.max(0,time-(u.fired??-9))*8);
  roll(group,u.travel,u.body);
}
export function dropShadow(){
  return canvasMap(64,64,c=>{
    const grad=c.createRadialGradient(32,32,0,32,32,31);grad.addColorStop(0,'#000d');grad.addColorStop(1,'#0000');
    c.fillStyle=grad;c.fillRect(0,0,64,64);
  });
}
export function world(renderer,g,art,gear,small){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(71,1,.06,2140);
  scene.fog=new T.FogExp2(g.map.lake?0xcbd3dc:0xdbc8b1,.0026);
  const sun=light(scene);
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(small?1024:2048);
  Object.assign(sun.shadow.camera,{left:-49,right:49,bottom:-49,top:49,near:.15,far:217});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00032;sun.shadow.normalBias=.029;
  const drop=dropShadow();
  const terrain=makeLand(scene,g.map,art),posts=makePosts(scene,g.map);
  const fx=ballistics(scene,g.map);
  const drawInfantry=infantryLayer(scene,g,art,drop,small);
  const figures=g.units.filter(u=>u.kind!=='foot').map(u=>{
    const model=u.kind==='heli'?helicopter():vehicle(u.side,u.kind==='ifv');
    scene.add(model);
    const shade=new T.Mesh(new T.PlaneGeometry(5,8),new T.MeshBasicMaterial({map:drop,transparent:true,depthWrite:false}));
    scene.add(shade);
    return {u,model,shade};
  });

  const updateWrecks=wreckage(scene,figures,g);
  const hands=new T.Scene(),eye=new T.PerspectiveCamera(56,1,.01,5);
  light(hands).position.set(-19,28,11);
  const bladeView=meleeView(hands,g.hero),boot=flyingBoot();
  hands.add(boot.leg);
  const weapon=rifle(g.side,gear.gun,gear.sight,true);hands.add(weapon);
  const tube=g.hasLauncher?launcher(true):null;
  if(tube)hands.add(tube);
  const dir=vec(),camAim=vec();
  let zoom=0;
  function render(dt){
    const u=g.player,t=g.time;
    const a=u.yaw,recoil=g.recoil;
    zoom+=((g.aim?1:0)-zoom)*(1-Math.exp(-19*dt));
    const mounted=g.mounted;
    cam.aspect=eye.aspect=innerWidth/innerHeight;
    cam.fov=(cam.aspect<1?83:70)/(1+zoom*(mounted?2.25:g.zoom-1));
    eye.fov=cam.aspect<1?76:57;
    cam.updateProjectionMatrix();eye.updateProjectionMatrix();
    const {eye:origin,dir:ray,pitch,bob}=view(g);
    cam.position.copy(origin);
    if(u.dead)cam.position.y-=.82*smooth(0,.76,g.time-u.hitTime);
    camAim.copy(cam.position).addScaledVector(dir.copy(ray),100);
    if(u.dead&&g.loss){
      const w=g.loss,elapsed=t-w.born,yaw=w.body+.842+elapsed*.085;
      const y=Math.max(w.y,w.startY-7.4*elapsed*elapsed);
      camAim.set(w.x,y+2.15,w.z);
      cam.position.set(w.x-14*Math.sin(yaw),y+6.85,w.z+14*Math.cos(yaw));
      cam.position.y=Math.max(cam.position.y,g.map.height(cam.position.x,cam.position.z)+2.5);
      cam.position.lerp(camAim,1-clamp(g.map.blocked(camAim,cam.position)-.045,.1,1));
    }
    const lean=mounted||g.gunDrawn||u.dead||g.scenic?0:motion(u,t)[6]*.039;
    cam.lookAt(camAim);cam.rotateZ(lean+g.shake*Math.cos(t*72)+(g.flying?-.0028*u.strafeSpeed:0));cam.updateMatrixWorld(true);
    sun.target.position.set(u.x,u.y-u.alt,u.z);
    sun.position.set(u.x+77,u.y-u.alt+34,u.z-48);
    for(const {u:v,model,shade} of figures){
      model.visible=shade.visible=!v.dead&&!v.hidden&&v!==g.hero&&!(v===g.ride&&g.aim);
      if(!model.visible)continue;
      if(v.kind==='heli'&&v.alt>18)shade.visible=false;
      model.position.set(v.x,v.y,v.z);
      if(v.kind==='heli'){
        model.position.y+=1.61;
        model.rotation.set(-.003*v.speed,-v.body,-.012*v.strafeSpeed,'YXZ');
        model.getObjectByName('rotor').rotation.y=v.spin;
        model.getObjectByName('tail').rotation.set(0,0,PI/2).reorder('ZXY');
        model.getObjectByName('tail').rotation.y=v.spin*2.3;
      }
      else chassis(model,v,g.map,v===g.player?pitch:.021,t);
      shade.position.set(v.x,v.y-v.alt+.079,v.z);shade.rotation.set(-PI/2,0,-v.body);
    }
    updateWrecks();drawInfantry(cam);
    terrain(t,cam);posts(g);fx.update(dt,g);renderer.render(scene,cam);
    if(!mounted&&(zoom<.96||g.kicking)&&!u.dead&&!g.scenic){
      boot.pose(g.kicking?(t-u.swing)/u.beat:-1);
      bladeView(!g.gunDrawn,t,bob,eye.aspect);
      weapon.visible=g.gunDrawn&&!g.kicking&&!g.launcher;
      if(tube){
        tube.visible=g.launcher&&!g.kicking;
        const loading=Math.sin(PI*g.rocketLeft/rocketReload);
        tube.position.set((cam.aspect<1?.167:.226)-zoom*.085,-.198+.42*bob-.32*loading-.13*zoom,-.43+.07*recoil);
        tube.rotation.set(.043+.08*recoil-.32*loading,.142+.011*Math.sin(u.travel*1.66),-.055+.47*loading,'YXZ');
      }
      const reload=Math.sin(PI*u.reload/g.gun.swap);
      weapon.position.set((cam.aspect<1?.108:.185)*(1-zoom*.8),-.19+Math.cos(t*1.83)*.004-.43*reload-.13*zoom+bob*.45,-.556+.041*recoil);
      weapon.rotation.set(.022+recoil*.078-reload*.43,.157+Math.sin(u.travel*1.66)*.016,-.07+.51*reload,'YXZ');
      renderer.autoClear=false;renderer.clearDepth();renderer.render(hands,eye);renderer.autoClear=true;
    }
  }
  return {render,cam,fx,dispose:()=>{sun.shadow.dispose();dispose(scene,art);dispose(hands,art);}};
}
