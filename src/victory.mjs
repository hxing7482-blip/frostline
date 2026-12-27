import * as T from 'three';
import {field,smooth} from './field.mjs';
import {PI,Kit,flags} from './mesh.mjs';
import {light,dropShadow,dispose} from './scene.mjs';
import {makeLand} from './land.mjs';
import {infantryLayer} from './infantry.mjs';

export const oathAt=3.35,cheerAt=8.55,endAt=12.65;
export const pledge='大好河山，寸土不让！';
const front=-36,center=37;

// Both maps cut to the original inscribed bank. Only living personnel take a place,
// including mounted crew. The match and all final positions remain frozen.
export function formation(survivors){
  const map=field(0),cols=Math.min(survivors.length,Math.ceil(Math.sqrt(survivors.length*1.4)));
  const rows=Math.ceil(survivors.length/cols);
  const units=survivors.map((u,i)=>{
    const row=Math.floor(i/cols),width=Math.min(cols,survivors.length-row*cols);
    return {...u,hidden:false,enemy:null,alt:0,hitTime:-9,swing:-9,combo:0,beat:1,
      yaw:-PI/2,mark:front+row*1.22,z:center+(i%cols-(width-1)/2)*1.1,
      arrival:2.25+.47*row/rows+.05*u.phase};
  });
  function arrange(t){
    for(const u of units){
      const remaining=1-smooth(-.44,u.arrival,t);
      u.x=u.mark+4.6*remaining;
      u.y=map.height(u.x,u.z);
      u.travel=4.6*(1-remaining);
      u.speed=2.5*(1-smooth(u.arrival-.8,u.arrival,t));
      u.oath=smooth(oathAt-.3,oathAt+.18,t-.019*u.phase);
      const wave=t-cheerAt-.045*u.phase;
      u.cheer=smooth(0,.39,wave)*(.81+.19*Math.sin(7*wave+u.phase));
    }
  }
  return {units,map,rows,cols,arrange};
}
function standard(scene,map){
  const x=front-1.25,z=center-3.4,y=map.height(x,z);
  const pole=new Kit();
  pole.tube(x,y+2.17,z,.033,4.34,0x9d8b63);
  pole.oval(x,y+4.38,z,.066,.087,.066,0xe1ae48);
  pole.tube(x,y+.07,z,.24,.15,0x424039,'y',16,.175);
  pole.finish(scene);
  const cloth=new T.PlaneGeometry(2.13,1.42,32,12);
  const flag=new T.Mesh(cloth,flags[0]);flag.name='victory-flag';
  flag.rotation.y=PI/2;flag.position.set(x,y+3.55,z);flag.castShadow=true;
  scene.add(flag);
  const {uv,position}=cloth.attributes;
  return t=>{
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      const wave=7*u-5.6*t+v;
      position.setXYZ(i,2.07*u+.05*u*Math.sin(wave),1.42*(v-.5)-.12*u+.088*u*Math.cos(wave),
        u*(.25*Math.sin(wave)+.085*Math.sin(wave*2.38+v)));
    }
    cloth.computeVertexNormals();position.needsUpdate=true;
  };
}

export function victoryScene(renderer,survivors,art,small){
  const {units,map,rows,cols,arrange}=formation(survivors);
  const cast={units,map,hero:null,hot:true,parade:true,fallen:[],limit:0,time:0};
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(47,1,.05,2140);
  scene.fog=new T.FogExp2(0xdfcdb9,.0026);
  const sun=light(scene);
  sun.position.set(12,58,8);sun.target.position.set(-32,1,center);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);
  Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:.1,far:145});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.022;
  const fill=new T.DirectionalLight(0xffecd1,1.52);
  fill.position.set(-20,9,14);scene.add(fill);
  const terrain=makeLand(scene,map,art),flag=standard(scene,map);
  const ranks=infantryLayer(scene,cast,art,dropShadow(),small);
  function render(t){
    cast.time=t;arrange(t);flag(t);
    cam.aspect=innerWidth/innerHeight;
    const portrait=cam.aspect<1;
    if(t>=3.03&&t<cheerAt+1.75){
      // Pass the first rank at eye level, then open up as the hands rise.
      const slide=smooth(3.03,cheerAt,t),back=smooth(cheerAt-.49,cheerAt+1.8,t);
      const x=front-2.21-1.3*back-(portrait?.74:0);
      cam.fov=portrait?48:32+back*7;
      cam.position.set(x,2.05+.31*back,center+2.32-slide*4.5);
      cam.lookAt(front+.19,2.18+.05*back,center+(1-2*slide)*Math.min(1.16,(cols-1)*.55));
    }else{
      const intro=t<3.03,progress=intro?1-smooth(0,3.32,t):smooth(cheerAt+1.75,endAt,t);
      const rear=front+1.22*(rows-1)+(intro?4.5*progress:0);
      const back=Math.max(7,.86*cols/cam.aspect)+3*progress;
      cam.position.set(rear+back,5.2+rows*.48+progress*3.3,center+(intro?1:-1)*progress*2.6);
      const top=Math.atan2(12.5-cam.position.y,cam.position.x-map.face(center)+2);
      const bottom=Math.atan2(.65-cam.position.y,back);
      cam.fov=Math.max((top-bottom)*224/PI,2*Math.atan(.69*cols/back/cam.aspect)*180/PI);
      cam.lookAt(cam.position.x-back,cam.position.y+back*Math.tan((top+bottom)/2),center);
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    ranks(cam);terrain(t,cam);renderer.render(scene,cam);
  }
  return {render,dispose:()=>{sun.shadow.dispose();dispose(scene,art);}};
}
