import * as T from 'three';
import {Kit,PI} from './mesh.mjs';

// Sections are measured from the ankle. The forefoot is wider on the little-toe side.
export function fieldBoot(shin,side,foot){
  const k=new Kit(),rubber=0x222120,edge=0x49443c;
  const leather=side?0x40342b:0x4c4030,cloth=side?0x544835:0x6c593e;
  const trim=side?0x79674f:0x89724f,lace=side?0x8e7e60:0xa7926d;
  function last(rows,color){
    const points=[],uv=[],faces=[],n=24;
    for(const [y,front,back,width] of rows){
      const start=points.length/3;
      for(let i=0;i<n;i++){
        const angle=i*2*PI/n;
        const flat=a=>Math.sign(a)*Math.abs(a)**.71;
        const t=(flat(Math.cos(angle))+1)*.5,z=front+(back-front)*t;
        const toe=Math.max(0,(-z-.059)/.15);
        const x=flat(Math.sin(angle))*width*(1-.16*t)-foot*.009*toe*toe;
        points.push(x,y+toe**3*.016,z);uv.push(x,z);
        if(start){
          const a=start+i,b=start+(i+1)%n;
          faces.push(a-n,b-n,a,a,b-n,b);
        }
      }
    }
    const top=points.length/3-n;
    for(let i=1;i<n-1;i++)faces.push(0,i+1,i,top,top+i,top+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(faces);g.computeVertexNormals();
    k.push(g,color,0,0,0);
  }
  last([[-.137,-.203,.093,.074],[-.132,-.208,.098,.078],
    [-.115,-.209,.098,.079],[-.107,-.207,.097,.077]],rubber);
  last([[-.11,-.21,.099,.079],[-.104,-.211,.1,.079],[-.097,-.208,.098,.076]],edge);
  last([[-.1,-.205,.095,.075],[-.083,-.202,.094,.074],[-.058,-.182,.091,.073],
    [-.049,-.143,.088,.072],[-.02,-.098,.084,.071],[.023,-.076,.079,.069],
    [.095,-.072,.079,.078]],cloth);
  last([[-.101,-.209,.096,.077],[-.085,-.207,.094,.076],[-.069,-.198,.093,.074],
    [-.057,-.184,.087,.073],[-.052,-.164,.072,.067]],leather);
  last([[-.086,-.208,.095,.077],[-.082,-.208,.096,.077],
    [-.078,-.205,.095,.076]],0x312c26);
  last([[.067,-.076,.081,.078],[.081,-.081,.086,.083],
    [.109,-.08,.085,.081],[.115,-.076,.078,.076]],leather);
  last([[.063,-.075,.08,.077],[.069,-.079,.082,.08],[.074,-.077,.082,.079]],trim);
  k.box(0,.032,-.072,.073,.134,.027,leather,.011,-.08);
  k.box(0,.086,-.075,.049,.024,.026,cloth,.005,-.07);
  k.box(0,.055,.083,.023,.137,.012,trim,.004,-.05);
  k.box(0,.116,.08,.025,.033,.017,leather,.005);
  // Independent heel blocks, split toe lugs and angled centre tread.
  const rows=[[-.174,.046],[-.144,.063],[-.114,.068],[-.084,.069],[-.054,.068],
    [-.024,.064],[.021,.062],[.049,.061],[.076,.051]];
  for(const s of [-1,1]){
    for(const [i,[z,width]] of rows.entries()){
      const y=-.141+(i===0?.008:i===1?.003:0);
      const sign=i<6?1:-1;
      k.box(s*(width-.009)-(i<3?.004*foot:0),y+.004,z,.023,.022,.021,0x302e29,0,0,sign*s*.19);
      k.box(s*.016,y,z,.034,.014,.014,edge,0,0,-sign*s*.48);
    }
    k.box(s*.064,-.021,-.081,.015,.151,.023,leather,.004,.722);
    k.box(s*.062,-.021,.021,.017,.141,.039,leather,.006,-.89);
    k.box(s*.064,.038,.01,.015,.021,.089,cloth,.004);
    k.box(s*.071,.038,.009,.006,.009,.075,trim,.002);
    for(let j=0;j<10;j++){
      k.box(s*.072,-.063+j*.009,-.116+j*.008,.002,.005,.0018,trim,0,.722);
      k.box(s*.071,-.063+j*.008,.049-j*.01,.002,.005,.0018,trim,0,-.89);
      k.box(s*(.075-j*.00052),-.101,-.136+j*.019,.002,.002,.01,trim);
    }
    k.tube(s*.071,.009,-.027,.007,.006,0x34332e,'x',8);
  }
  // The lace bed follows the changing pitch of the instep.
  const eye=[[-.044,-.142],[-.031,-.121],[-.014,-.1],[.006,-.088],[.029,-.081],[.053,-.08],[.077,-.087]];
  for(let i=0;i<eye.length;i++){
    const [y,z]=eye[i];
    for(const s of [-1,1]){
      k.tube(s*.036,y,z,.0065,.009,0x353530,'z',8);
      if(!i)continue;
      const [py,pz]=eye[i-1];
      k.link([s*.036,py,pz+.008],[s*.036,y,z+.008],.009,leather,.009,7);
      k.link([-s*.036,py,pz-.005],[s*.036,y,z-.005-s*.002],.0026,lace,.0026,6);
    }
  }
  const boot=k.finish(shin);
  boot.name='boot';boot.position.set(0,-.34,0);
}
