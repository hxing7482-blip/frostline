import * as T from 'three';
import {PI,plain} from './mesh.mjs';
import {GunParts,stamp,grip,scope,sleeve} from './weapon-parts.mjs';

const black=0x181c1d,edge=0x727670,dark=0x373e31,olive=0x666b49,sand=0xc9a461;
function sling(group){
  const path=new T.CatmullRomCurve3([
    new T.Vector3(.093,-.028,-.408),new T.Vector3(.114,-.233,-.391),
    new T.Vector3(.151,-.338,-.185),new T.Vector3(.117,-.361,.038),
    new T.Vector3(.096,-.308,.277),new T.Vector3(.088,-.03,.407)
  ]);
  const k=new GunParts();
  const seams=[[],[]];
  const strip=new T.PlaneGeometry(.036,1,1,48),p=strip.attributes.position;
  for(let j=0;j<=48;j++){
    const a=path.getPointAt(j/48);
    const twist=.88*Math.sin(PI*j/48);
    const width=new T.Vector3(.021,0,0).applyAxisAngle(path.getTangentAt(j/48),twist);
    for(let i=0;i<2;i++){
      const offset=a.clone().addScaledVector(width,i?1:-1);
      p.setXYZ(j*2+i,offset.x,offset.y,offset.z);seams[i].push(offset);
    }
  }
  for(const seam of seams)k.push(new T.TubeGeometry(new T.CatmullRomCurve3(seam),48,.0017,5,false),0x807b5f,0,0,0);
  strip.computeVertexNormals();
  k.push(strip,0x534e37,0,0,0);
  for(const z of [-.408,.407]){
    k.box(.092,-.055,z,.049,.024,.012,0x43463c,.003);
    k.box(.092,-.058,z-.007,.031,.013,.003,black);
  }
  k.coat(group,true);group.children.at(-1).material.side=T.DoubleSide;
}
export function launcher(hands=false){
  const group=new T.Group(),k=new GunParts();
  group.name='shoulder-launcher';
  const drum=(z,r,len,c)=>k.tube(0,0,z,r,len,c,'z',48);
  // Separate outer jacket, machined edges and recessed inner wall. No flat end discs.
  k.turn(0,0,[[-.56,.077],[-.475,.078],[.34,.078],[.358,.075],[.487,.075],[.533,.084]],olive,64);
  for(const s of [-1,1]){
    const ring=(profile,col)=>{
      const rows=profile.map(([z,r])=>[s*z,r]);
      k.turn(0,0,s===1?rows:rows.reverse(),col,64);
    };
    ring([[.502,.076],[.52,.088],[.55,.088],[.565,.098],[.592,.098],[.604,.088],[.608,.082],[.608,.068]],dark);
    ring([[.596,.091],[.602,.091],[.61,.083],[.61,.067],[.601,.066]],edge);
    ring([[.607,.067],[.584,.067],[.565,.064],[.488,.064],[.449,.052],[.43,0]],0x0f1112);
    for(let i=0;i<5;i++)ring([[.595-i*.018,.067],[.592-i*.018,.063],[.589-i*.018,.067]],0x353839);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      k.box(.094*Math.cos(a),.094*Math.sin(a),.575*s,.021,.036,.068,0x24272a,.006,0,0,a);
    }
    drum(.498*s,.083,.011,edge);drum(.486*s,.081,.01,black);
    drum(.458*s,.079,.019,sand);drum(.439*s,.079,.003,sand);
    const band=s*.403;
    drum(band,.083,.038,dark);drum(band+.019,.084,.005,edge);
    k.box(.082,-.022,band,.039,.049,.051,dark,.009);k.screw(.102,-.026,band,.009);
    k.box(-.084,0,band,.026,.045,.042,0x484d3c,.006);
    k.screw(-.097,.009,band,.007);k.screw(-.097,-.009,band,.007);
    k.box(s*.079,.01,.15,.006,.059,.236,dark,.002);
  }
  for(const z of [-.32,-.161,-.107,.005,.288,.306])drum(z,.081,.009,dark);
  for(let i=0;i<18;i++){
    const a=i*PI/9;
    k.box(.078*Math.cos(a),.078*Math.sin(a),-.245,.007,.013,.137,dark,.002,0,0,a);
  }
  k.panel(0,.068,[[-.332,-.052],[.114,-.052],[.134,-.105],[.052,-.113],[-.02,-.091],
    [-.196,-.091],[-.24,-.106],[-.32,-.099]],dark,.004);
  for(const s of [-1,1]){
    k.panel(.041*s,.016,[[-.154,-.087],[-.092,-.051],[.049,-.052],[.062,-.099],[-.124,-.107]],0x4f5339);
    for(const z of [-.111,-.061,.034])k.screw(.05*s,-.084,z,.006);
    k.link([.059*s,-.078,-.09],[.059*s,-.11,-.057],.007,0x8d412b);
    k.panel(.079*s,.011,[[-.17,.004],[-.12,.098],[.024,.094],[.058,.018],[.035,-.024],[-.14,-.024]],dark,.002);
    for(let j=0;j<3;j++)k.screw(.085*s,.009,-.115+.055*j,.008);
  }
  k.box(-.062,.089,-.06,.087,.041,.176,0x31383b,.007);
  scope(group,k,-.086,.137,-.064,true);
  k.panel(0,.025,[[-.359,.072],[-.334,.072],[-.355,.145],[-.369,.145]],dark,.002);
  k.turn(0,.148,[[-.376,.016],[-.351,.016],[-.351,.012],[-.376,.012],[-.376,.016]],black);
  k.box(0,.14,-.365,.002,.015,.003,sand);
  k.panel(0,.016,[[-.115,-.088],[-.108,-.154],[.009,-.154],[.009,-.146],[-.099,-.146],[-.104,-.088]],black);
  k.link([0,-.1,-.034],[0,-.134,-.041],.004,0x92928c);
  for(const s of [-1,1]){
    for(let j=0;j<6;j++)k.box(s*.057,-.097,.16+.025*j,.008,.032,.009,black,.001,-.31);
    k.link([s*.064,.05,.32],[s*.064,.05,.43],.007,edge);
    k.link([s*.064,.05,-.42],[s*.064,.05,-.325],.007,edge);
    k.link([s*.051,.063,-.31],[s*.051,.063,-.157],.006,dark);
  }
  k.coat(group);
  for(const s of [-1,1])stamp(group,s*.0823,.01,.15,.205,'QL  /  AT-06','FROSTLINE  /  0217','#313527','#cec992');
  stamp(group,-.085,.04,-.062,.119,'OPT   03','F L  ·  0217');
  grip(k,-.262,-.101,0x2a302b);grip(k,.004,-.101,black);
  k.panel(0,.107,[[.089,-.059],[.37,-.057],[.364,-.148],[.331,-.16],
    [.282,-.13],[.22,-.122],[.173,-.134],[.13,-.188],[.092,-.18]],0x292f27,.012);
  k.panel(0,.141,[[.105,-.073],[.367,-.069],[.344,-.096],[.136,-.121]],dark,.006);
  k.panel(0,.119,[[.065,.06],[.129,.093],[.321,.094],[.356,.065],[.339,.046],[.065,.043]],0x373a32,.008);
  for(let j=0;j<9;j++)k.box(0,.093,.146+j*.018,.09,.004,.004,0x262b26);
  k.coat(group,true);
  if(!hands)sling(group);
  if(hands)for(const s of [-1,1]){
    const z=s<0?-.255:.021;
    const wrist=[s*.056,-.187,z+.034],elbow=[s*.2,-.315,z+.213];
    sleeve(group,k,0,elbow,wrist);
    k.link(wrist,[s*.075,-.202,z+.059],.055,0x464634,.062);
    k.oval(s*.042,-.161,z,.036,.058,.058,0x39382f);
    for(let j=0;j<4;j++)k.oval(.006*s,-.129-j*.022,z-.037+j*.002,.045,.014,.019,0x302f28);
    k.oval(s*.031,-.12,z,.023,.017,.052,0x52513d,-.18);
    k.finish(group,plain,1,false);
  }
  return group;
}
