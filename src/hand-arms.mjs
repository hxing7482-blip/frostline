import * as T from 'three';
import {steelBlade} from './steel.mjs';
import {Kit,PI,plain,gunsmith} from './mesh.mjs';
const iron=0x383f43,steel=0x929c9e,brass=0xbb8846,edge=0xe6eae3,grip=0x2e2a24,red=0xa42c1c;

// Cross sections follow the curve of the cutting edge and its raised spine.
function blade(k,rows,body=steel){
  for(const side of [-1,1]){
    const strips=[[],[],[]];
    for(const [y,a,b] of rows){
      const w=b-a;
      strips[0].push([a,y,0],[a+w*.16,y,.009*side]);
      strips[1].push([a+w*.16,y,.009*side],[a+w*.78,y,.015*side]);
      strips[2].push([a+w*.78,y,.015*side],[b,y,.007*side]);
    }
    for(let i=0;i<3;i++){
      const pos=strips[i],faces=[];
      for(let j=0;j<pos.length-2;j+=2){
        if(side===1)faces.push(j,j+1,j+2,j+2,j+1,j+3);
        else faces.push(j+2,j+1,j,j+3,j+1,j+2);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos.flat(),3));
      g.setAttribute('uv',new T.Float32BufferAttribute(pos.map(p=>[p[0],p[1]]).flat(),2));
      g.setIndex(faces);g.computeVertexNormals();k.push(g,[edge,body,iron][i],0,0,0);
    }
  }
  for(let j=1;j<rows.length;j++){
    const [y,,x]=rows[j-1],[b,,a]=rows[j];
    k.link([x,y,0],[a,b,0],.0076,iron);
  }
  for(const [y,l,r] of [rows[0],rows.at(-1)])k.link([l,y,0],[r,y,0],.007,steel);
}
function streamers(k,x,y,count){
  for(let j=0;j<count;j++){
    const a=j*2.4,w=.017+.0023*j;
    let prev=[x,y,0];
    for(let i=1;i<=5;i++){
      const p=[x+i*.009+w*Math.cos(a)*i*.43,y-i*(.036+.006*(j%4)),w*Math.sin(a)*i*.56+.013*Math.sin(i*1.17+j)];
      k.link(prev,p,.009-i*.0008,j%3===0?0xeb542a:j%3===1?red:0x7f211b,.008-i*.001,5);
      prev=p;
    }
  }
}
function collar(k,y,r,h){
  const profile=[[.82,0],[1,.075],[1,.14],[.89,.21],[.84,.66],[.95,.76],[1,.81],[.99,.93],[.82,1]];
  k.push(new T.LatheGeometry(profile.map(([v,t])=>new T.Vector2(r*v,h*t)),24),0xae7632,0,y,0);
  for(const t of [.088,.756,.91])k.tube(0,y+h*t,0,(t===.756?.96:1.01)*r,.0036,0xe0b472,'y',24);
  for(let j=0;j<16;j++){
    const a=j*PI/8,s=Math.sin(a),c=Math.cos(a);
    k.link([s*r*.85,y+h*.204,c*r*.85],[Math.sin(a+.18)*r*.84,y+h*.65,Math.cos(a+.18)*r*.84],r*.051,0x644021,r*.048,5);
  }
}
function silk(k){
  // A folded ribbon with separate lit and shadowed folds along its length.
  for(let i=0;i<9;i++){
    const path=[],st=[],indices=[],a=i*2.4;
    const len=.179+.093*Math.sin(i*1.32+1.55);
    for(let j=0;j<=16;j++){
      const t=j/16,r=.047+t*.041;
      const x=r*Math.cos(a)+t*(.084+.035*Math.sin(6*t+i));
      const y=.49-len*t,z=r*Math.sin(a)+.024*Math.sin(9*t+i)*t;
      const w=(.006+.008*Math.sin(t*2.54))*(1-.91*t**5);
      for(const q of [-1,0,1]){
        const angle=2.2*t+a;
        path.push(x+q*w*Math.cos(angle),y+.007*q*t,z+q*w*Math.sin(angle)+.004*q*q);
        st.push(t,q*.5+.5);
      }
      if(j)for(let x=j*3-3;x<j*3-1;x++)indices.push(x,x+1,x+3,x+1,x+4,x+3,x+3,x+1,x,x+3,x+4,x+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(path,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(st,2));
    g.setIndex(indices);
    const faces=g.toNonIndexed();faces.computeVertexNormals();
    k.push(faces,[0xbf2418,0x8f1410,0x6c1011,0xd2351b][i%4],0,0,0);
  }
}
function wrappedGrip(k,id){
  k.tube(0,-.155,0,.0265,.595,0x241e19,'y',24);
  const wind=new T.Curve();
  wind.getPoint=(t,p=new T.Vector3())=>p.set(.026*Math.cos(t*63*PI),-.445+.58*t,.026*Math.sin(t*63*PI));
  k.push(new T.TubeGeometry(wind,504,.0025,5,false),0x675244,0,0,0);
  for(let n=0;n<16;n++)for(const s of [-1,1]){
    const a=n*.034-.42;
    for(const side of [-1,1]){
      const strip=new T.Curve();
      strip.getPoint=(t,p=new T.Vector3())=>p.set(.028*Math.sin(t*2.9-1.45),a+s*.033*(t-.5),side*.028*Math.cos(t*2.9-1.45));
      k.push(new T.TubeGeometry(strip,8,.004,5,false),n%2?0x483326:0x32241b,0,0,0);
    }
  }
  for(let j=0;j<6;j++)k.tube(0,-.421+j*.102,0,.029,.003,0x88603a,'y',20);
  collar(k,-.51,.041,.068);collar(k,.118,.041,.049);
  if(id===2){
    k.tube(0,.343,0,.023,.392,0x163e35,'y',24);
    for(const y of [.193,.23,.404,.441])k.tube(0,y,0,.024,.005,0xcd9c56,'y',24);
    collar(k,.464,.046,.062);silk(k);
  }
}
function dragonHilt(k){
  collar(k,.513,.057,.063);
  for(const s of [-1,1]){
    k.oval(.004,.568,.012*s,.055,.06,.025,0x9e6a33);
    for(let j=0;j<5;j++){
      const x=(j-2)*.017;
      k.oval(x,.584-.8*x*x,s*.034,.009,.038-.2*Math.abs(x),.009,j%2?0x77491d:0xd3a561,0,-x*11.4);
    }
    k.link([-.05,.575,.017*s],[-.084,.649,.011*s],.013,0xe1bd79,.002,12);
    k.link([.05,.563,.017*s],[.088,.626,.011*s],.017,0xcd9546,.002,12);
    k.oval(-.013,.572,.041*s,.012,.014,.005,0x3c241a);
    k.oval(-.013,.572,.045*s,.009,.011,.005,0x418473);
    k.oval(-.015,.576,.05*s,.003,.003,.001,0xe9bf6b);
  }
  for(const a of [.555,.542])k.tube(0,a,0,.052,.005,0xcd9c56);
  k.tube(.099,.728,0,.011,.025,brass,'z',18);
  k.tube(.099,.728,0,.006,.027,iron,'z',18);
  k.push(new T.TorusGeometry(.025,.0038,9,36),0xd3a75c,.115,.728,0,0,.77,0);
}
function fittings(k,id){
  if(id===1){
    k.tube(0,.407,0,.075,.401,iron,'y',16,.091);
    for(const y of [.216,.266,.55,.596])k.tube(0,y,0,y<.4?.086:.097,.026,brass,'y',16);
    for(let j=0;j<5;j++)for(let i=0;i<8;i++){
      const a=i*PI/4+(j%2)*.39,y=.267+j*.071,s=Math.sin(a),c=Math.cos(a);
      k.link([s*.07,y,c*.07],[s*.134,y+.012,c*.134],.024,j%2?steel:0x747c78,.002,7);
    }
    k.tube(0,.636,0,.082,.095,steel,'y',12,.008);
  }else if(id===2){
    dragonHilt(k);
  }else if(id===3){
    blade(k,[[.988,-.016,.016],[1.041,-.048,.048],[1.133,-.032,.032],[1.29,-.002,.002]]);
    k.tube(0,1.074,0,.017,.369,0xafbabc,'y',8,.002);
    k.tube(0,.945,0,.035,.089,brass);
    streamers(k,0,.975,17);
    k.tube(0,.968,0,.039,.024,red);
  }else if(id===4){
    blade(k,[[.454,-.219,-.201],[.516,-.23,-.144],[.607,-.235,-.076],[.635,-.234,.085],
      [.684,-.23,.105],[.731,-.225,.087],[.756,-.221,-.065],[.812,-.206,-.199]],0x606868);
    k.tube(0,.699,0,.049,.171,iron,'y',10);
    for(const y of [.62,.717,.772])k.tube(0,y,0,.054,.018,brass);
    for(const y of [.659,.727])k.tube(-.061,y,0,.012,.043,brass,'z',10);
    k.tube(0,.806,0,.036,.047,steel,'y',8,.008);
  }else if(id===5){
    k.tube(0,.163,0,.067,.018,iron,'y',28);
    k.tube(0,.171,0,.071,.009,brass,'y',28);
    collar(k,.176,.041,.037);
    for(let j=0;j<9;j++){
      const y=.236+j*.054,x=[.031,.032,.033,.034,.036,.040,.046,.055,.073][j];
      k.tube(x-.007,y,0,.012,.017,0x6b491f,'z',16);
      k.tube(x-.007,y,0,.009,.02,0xc7974d,'z',16);
      k.tube(x-.007,y,0,.005,.021,0x1e1a17,'z',12);
      k.push(new T.TorusGeometry(.021,.0036,8,28),j%2?0xc99547:0xe0af69,x+.012,y-.005,0,-.12,1.11+.23*Math.sin(j*4),0);
    }
  }else{
    k.tube(0,id===6?.591:.49,0,.029,.062,iron,'y',16);
    for(let j=0;j<4;j++)k.tube(0,.236+j*.023,0,.027,.009,0x554332);
  }
}
export function handWeapon(id){
  const group=new T.Group(),k=new Kit();
  group.name='stick';group.userData.meleeId=id;
  const top=[.506,.29,.61,.979,.745,.19,.601][id],rich=id!==0&&id!==6;
  const shaft=[0x774e32,0x653527,0x205348,0x8a4726,0x754528,0x621e18,0x8a6036][id];
  k.tube(0,(top-.504)/2,0,.025,top+.504,shaft,'y',18,.021);
  if(id===2||id===5){
    steelBlade(group,id);wrappedGrip(k,id);
  }else for(let i=0;i<22;i++){
    const y=-.442+i*.026;
    k.tube(0,y,0,.027,.021,id===6?0x5f4128:i%3?grip:0x494039,'y',14);
  }
  for(const y of [-.48,-.459,-.186,.121,.143,top-.04])k.tube(0,y,0,.031,.016,rich?brass:steel,'y',14);
  k.tube(0,-.493,0,.036,.052,iron);
  if(rich)k.tube(0,-.538,0,.005,.068,brass,'y',10,.033);
  if(id===3)for(const y of [.297,.322,.468,.484])k.tube(0,y,0,.027,.012,brass);
  fittings(k,id);
  const fittingsMesh=k.finish(group,gunsmith);
  if(id===2||id===5){
    const {position:p,color:c,normal:n}=fittingsMesh.geometry.attributes;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
      const grain=.085*Math.sin(318*y+529*x+119*z)+.049*Math.sin(974*y+235*z);
      const sheen=.38+.55*Math.abs(.9*n.getX(i)-.4*n.getY(i))+.18*Math.cos(37*x+23*y)+grain;
      const highlight=.36*Math.max(0,n.getX(i)*.91+n.getY(i)*.36)**12;
      if(c.getX(i)>.2&&c.getY(i)>.095)c.setXYZ(i,c.getX(i)*sheen+highlight,c.getY(i)*sheen+highlight*.74,c.getZ(i)*sheen+highlight*.48);
    }
  }
  return group;
}
