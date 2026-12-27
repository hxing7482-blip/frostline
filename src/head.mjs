import * as T from 'three';
import {PI,Kit,plain,uniforms} from './mesh.mjs';
import {clamp,smooth} from './field.mjs';

// Rings run from hairline to jaw. The front is -Z. The rear continues behind the ears.
function portrait(side,atlas){
  const pos=[],tex=[],color=[],index=[];
  const N=76,H=64;
  const bump=(v,w)=>Math.exp(-((v/w)**2));
  for(let j=0;j<=H;j++){
    const v=j/H,sin=Math.sin,cos=Math.cos;
    const radius=.094*(.88+.12*smooth(0,.32,v)-.082*smooth(.59,.89,v))*(1-.56*smooth(.84,1.023,v));
    for(let i=0;i<=N;i++){
      const a=(i/N-.5)*PI*2,c=cos(a),f=Math.max(0,c);
      const x=sin(a)*radius;
      const y=1.721-.227*v+.049*(1-f)*smooth(.66,1,v);
      const cheek=Math.abs(x)-.039;
      const nose=side?.568:.583;
      let z=-.063-c*(.092-.021*smooth(.67,.99,v))+.018*(1-f);
      z-=f*(.009*bump(v-.275,.059)+.009*bump(cheek,.024)*bump(v-.47,.089)
          -.008*bump(cheek,.023)*bump(v-.384,.058)+.009*bump(v-.76,.113)
          +.012*bump(v-.897,.07)-.019*smooth(.956,1,v));
      z-=f*(.015*bump(x,.011)*bump(v-.43,.16)+.019*bump(x,.014)*bump(v-nose,.054)
          +.012*bump(Math.abs(x)-.016,.008)*bump(v-nose-.017,.04));
      z-=.005*f*bump(v-(side?.727:.754),.034)*bump(x,.033);
      z+=.013*smooth(.88,1,v)*(1-f);
      pos.push(x,y,z);
      const extent=.331-.029*smooth(.54,.88,v)-.188*smooth(.81,1,v);
      const u=.512-clamp(x/.248,-extent,extent)*(.984+.038*Math.cos(a));
      const level=v*(side?.981:.961)+.008-.15*smooth(.73,1.41,Math.abs(a))*smooth(.45,.93,v);
      tex.push((u+side)*.5,1-.5*level);
      const k=(1-.976*smooth(1.18,1.5,Math.abs(a)))*(1-.47*smooth(.82,1,v))*(1-.74*smooth(.94,1.3,Math.abs(a))*smooth(.62,.9,v));
      color.push(k,k,k);
      if(i<N&&j<H){
        const p=j*(N+1)+i;
        index.push(p,p+1,p+N+1,p+1,p+N+2,p+N+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['uv',tex,2],['color',color,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(index);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:atlas,vertexColors:true,roughness:.89}));
  m.name='face';m.castShadow=m.receiveShadow=true;return m;
}
function wrap(parent){
  // Broad overlapping folds cross at the brow and taper into the crown.
  const p=[],indices=[],colors=[],n=92,rows=65;
  for(let k=0;k<=rows;k++)for(let i=0;i<=n;i++){
    const a=(i/n-.5)*PI*2,q=k/rows,c=Math.cos(a),s=Math.sin(a),f=Math.max(0,c);
    const brow=1.593+.096*f-.034*f*Math.exp(-Math.abs(s-.05)*4.3)+.006*s;
    const fold=(q*6.77+1.23*s+.53*c+.64*Math.abs(s+.09)*f+.12*Math.cos(4*a+q*8))*PI*2;
    const layer=.59*Math.cos(fold)+.28*Math.sin(2*fold)+.13*Math.sin(3*fold);
    const roll=1.01+.089*Math.sin(PI*q)-.15*q-.86*smooth(.50,1,q);
    const extra=(.0052*layer+.003*Math.sin(3*a-7*q)+.0011*Math.sin(13*a+q*25))*(1-q);
    const x=s*(.112*roll+extra)+.004*q;
    const z=-.046-c*(.138*roll+extra)+q*.007;
    const y=brow+(1.782-brow)*(1-Math.pow(1-q,1.92))+.004*s*Math.sin(PI*q);
    p.push(x,y,z);
    const t=.81+.33*layer-.21*Math.pow(Math.max(.0,Math.sin(fold+.63)),4)+.047*Math.cos(q*96+3*s);
    colors.push(.215*t,.163*t,.087*t);
    if(i<n&&k<rows){
      const b=k*(n+1)+i;
      indices.push(b,b+n+1,b+1,b+1,b+n+1,b+n+2);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const turban=new T.Mesh(g,plain);turban.name='folds';turban.castShadow=turban.receiveShadow=true;parent.add(turban);
}
function visor(k){
  for(const [size,depth,color] of [[1,0,0x282922],[.91,.005,0x354944],[.85,.007,0x202f2f]]){
    const g=new T.PlaneGeometry(1,1,34,6),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)*2,v=p.getY(i)*2;
      const x=.107*u*size*(1-.029*v*v);
      const y=.026*v*size*(1-.35*Math.exp(-((u*6)**2))-.18*u**8)+.004*Math.cos(u*PI);
      p.setXYZ(i,-x,y,.052*u*u*size**2-depth+y*.28);
    }
    g.computeVertexNormals();
    k.push(g,color,0,1.698,-.206);
  }
  for(let i=-11;i<11;i++){
    const path=j=>[j*.008,1.707+.005*Math.cos(j*.262),-.213+.00029*j*j];
    k.link(path(i),path(i+1),.0012,0x8ea59e);
  }
  const star=new T.Shape();
  for(let j=0;j<10;j++){
    const a=PI*.5+PI*j/5,r=j%2?.007:.016;
    star[j?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
  }
  star.closePath();
  k.push(new T.ShapeGeometry(star),0xe5bb64,0,1.748,-.208,0,PI);
}
export function head(parent,side,atlas){
  const k=new Kit(),skull=new T.Group(),olive=0x504c35,rim=0x31322d;
  const pivot=new T.Group();pivot.name='head';pivot.position.set(0,1.539,-.042);
  skull.position.copy(pivot.position).multiplyScalar(-1);pivot.add(skull);parent.add(pivot);
  skull.add(portrait(side,atlas));
  const skin=side?0x744b38:0xa97153;
  for(let i=0;i<5;i++)k.oval(0,1.45+i*.012,-.019,.143-i*.007,.04,.127-i*.003,olive,.04*i,.047*Math.sin(i));
  k.finish(parent);
  k.oval(0,1.523,-.039,.074,.088,.089,skin);
  k.oval(0,1.527,-.059,.079,.039,.076,side?0x261d15:0x896049);
  k.tube(0,1.49,-.027,.074,.131,skin,'y',18,.068);
  k.oval(0,1.626,-.009,.086,.073,.084,0x261e1b);
  for(const s of [-1,1]){
    k.oval(.091*s,1.599,-.062,.016,.034,.021,skin,0,-s*.1);
    k.oval(.102*s,1.591,-.074,.007,.022,.009,side?0x563320:0x895039);
    k.oval(.106*s,1.589,-.071,.008,.017,.007,skin);
    k.oval(.102*s,1.57,-.073,.008,.011,.007,skin);
  }
  k.oval(0,1.667,-.016,.095,.093,.092,0x231f1c);
  if(side){
    k.oval(0,1.697,-.032,.102,.074,.114,0x433625,-.12);
    k.oval(0,1.662,-.036,.102,.073,.105,0x26221d);
    for(const s of [-1,1]){
      k.oval(.093*s,1.632,-.066,.011,.036,.034,0x332820);
      k.oval(.097*s,1.601,-.061,.007,.026,.018,skin);
    }
    k.finish(skull);
    wrap(skull);
  }else{
    k.finish(skull);
    const cover=new T.SphereGeometry(1,32,14,0,2*PI,0,1.91);
    const pos=cover.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const edge=smooth(.86,1,1-Math.abs(y+.3338));
      pos.setXYZ(i,.13*x*(1+.04*edge),.134*y+.061*Math.max(0,-z)**2,.151*z*(1+.08*edge));
    }
    cover.computeVertexNormals();
    k.push(cover,0xefebd8,0,1.665,-.047);
    const edge=i=>[pos.getX(14*33+i),1.665+pos.getY(14*33+i),pos.getZ(14*33+i)-.047];
    for(let i=0;i<32;i++)k.link(edge(i),edge(i+1),.005,0x706b56);
    k.finish(skull,uniforms[0],3.1);
    for(const s of [-1,1]){
      k.oval(.116*s,1.607,-.054,.026,.048,.043,olive);
      k.oval(.131*s,1.603,-.054,.018,.038,.035,rim);
      k.box(s*.125,1.673,-.036,.019,.035,.136,olive,.006,-.13);
      for(let n=0;n<5;n++)k.tube(s*.137,1.668+n*.003,-.083+n*.025,.005,.011,rim,'x',8);
      k.link([s*.11,1.626,-.098],[s*.079,1.532,-.106],.009,olive);
      k.link([s*.079,1.532,-.106],[s*.028,1.486,-.124],.008,olive);
      k.box(s*.081,1.545,-.11,.017,.022,.013,rim,.004);
      k.link([s*.098,1.689,-.163],[s*.131,1.682,-.064],.009,rim);
      for(let j=0;j<3;j++)k.box(s*.146,1.594+.009*j,-.054,.006,.003,.03,olive);
    }
    k.box(0,1.747,-.182,.041,.041,.026,0x453f2d,.007,-.21);
    k.tube(0,1.747,-.202,.018,.008,0x92281c,'z',16);
    visor(k);
    k.link([-.132,1.605,-.064],[-.101,1.55,-.163],.003,rim);
    k.link([-.101,1.55,-.163],[-.061,1.538,-.172],.003,rim);
    k.oval(-.06,1.538,-.172,.015,.008,.009,rim);
    k.finish(skull);
  }
  return skull;
}
