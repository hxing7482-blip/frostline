import {rifles} from './field.mjs';
export const weapons=[
 {names:rifles,type:'突击步枪',cost:0,mag:30,cool:.111,power:39,swap:1.62,spread:.004,kick:.61},
 {names:['QCQ-171','JVPC'],type:'紧凑卡宾枪',cost:420,mag:36,cool:.077,power:28,swap:1.27,spread:.006,kick:.40},
 {names:['QBU-191','SVD'],type:'精确射手步枪',cost:780,mag:12,cool:.39,power:89,swap:2.18,spread:.0018,kick:.93}
];
export const optics=[
 {title:'反射式红点',cost:0,zoom:1.45},
 {title:'全息增倍镜',cost:220,zoom:2.4},
 {title:'四倍瞄准镜',cost:390,zoom:4}
];
// Inventory indices 0–5 are already in saved rifle and optic loadouts.
export const launcherId=6,launcherName='肩扛反坦克火箭',rocketReload=2.8;
export const stock=()=>({credits:950,all:[0,3],gun:0,sight:0});
export function purchase(kit,id){
  if(id===launcherId){kit.launcher=!kit.launcher;return true;}
  const item=id<3?weapons[id]:optics[id-3];
  if(!kit.all.includes(id)){
    if(item.cost>kit.credits)return false;
    kit.credits-=item.cost;kit.all.push(id);
  }
  if(id<3)kit.gun=id;else kit.sight=id-3;
  return true;
}
