import * as T from 'three';
import {Kit,plain,uniforms,vec} from './mesh.mjs';
import {smooth} from './field.mjs';

export function flyingBoot(){
  const leg=new T.Group(),foot=new T.Group(),k=new Kit();
  const leather=0x473927,sole=0x1b1b18,laces=0x968264;
  leg.name='kick';leg.add(foot);leg.visible=false;
  k.box(0,-.053,-.073,.155,.127,.286,leather,.045);
  k.oval(0,-.063,-.17,.079,.067,.092,0x393023);
  k.oval(0,-.027,.024,.077,.107,.074,leather);
  k.box(0,-.113,-.083,.165,.041,.331,sole,.018);
  for(let j=0;j<10;j++)k.box(0,-.135,.046-.028*j,.161,.017,.019,0x26241e,.004);
  k.box(0,.011,-.064,.097,.042,.183,0x302b24,.009,-.14);
  for(let j=0;j<6;j++){
    const z=-.151+.021*j,y=.022+.006*j;
    for(const s of [-1,1]){
      k.tube(s*.044,y,z,.009,.012,0x352b1d,'y',8);
      k.link([s*.044,y+.007,z],[-s*.044,y+.012,z+.021],.0033,laces);
    }
  }
  k.tube(0,.075,.003,.081,.066,leather,'y',16,.077);
  k.tube(0,.102,.003,.083,.019,sole,'y',16);
  k.finish(foot,plain,1,false);
  const shin=new T.Group();leg.add(shin);
  k.tube(0,.5,0,.079,1,0xe8e1d5,'y',18,.107);
  for(let i=0;i<7;i++)k.oval(0,.23+i*.091,0,.09+i*.003,.059,.091+i*.003,0xd2d2c8,.09,.14*Math.sin(i));
  k.oval(0,1,0,.112,.186,.121,0xdcd9cb);
  k.finish(shin,uniforms[0],2.39,false);
  k.box(0,.941,-.076,.148,.285,.109,0x564e38,.036);
  k.oval(0,.952,-.124,.069,.115,.041,0x3a3b32);
  k.finish(shin,plain,1,false);
  const knee=vec(),up=vec(0,1,0);
  function pose(p){
    leg.visible=p>=0&&p<1;
    if(!leg.visible)return;
    const lift=smooth(0,.23,p)*(1-smooth(.59,1,p));
    const thrust=smooth(.16,.395,p)*(1-smooth(.48,.82,p));
    foot.position.set(.23-.094*lift-.117*thrust,-.63+.31*lift+.229*thrust,-.324-.15*lift-.478*thrust);
    foot.rotation.set(.34+.94*thrust,-.144,.14*lift,'YXZ');
    shin.position.copy(foot.position);
    knee.set(.211-.091*thrust,-.532+.39*lift-.128*thrust,-.247-.251*thrust).sub(shin.position);
    shin.scale.y=knee.length();shin.quaternion.setFromUnitVectors(up,knee.normalize());
  }
  return {leg,pose};
}
