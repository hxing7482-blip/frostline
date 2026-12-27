import * as T from 'three';
import {Kit,PI,vec,patch,canvasMap} from './mesh.mjs';
import {random,airfield,crossings} from './field.mjs';
export function makePosts(parent,map){
  const k=new Kit(),rng=random(260);
  const steel=0x3d4444,iron=0x252c31,window=0x23323a,trim=0x9b9a84;
  for(const b of map.blocks){
    const {x,y,z,w,d,h,kind}=b;
    const house=kind==='watch'||kind==='hut';
    if(house)k.finish(parent);
    if(kind==='box'||kind==='cargo'){
      const cargo=kind==='cargo',tint=cargo?(z>0?0x526569:0x8c5940):0x746749;
      k.box(x,y+h*.47,z,w*1.99,h*1.06,d*1.97,tint,.032);
      for(const s of [-1,1]){
        for(let n=0;n<(cargo?31:6);n++){
          k.box(x-w+.14+n*(2*w-.28)/(cargo?30:5),y+.48*h,z+s*d,.085,h,.083,cargo?tint:0x535743);
        }
        for(const v of [.06,h])k.box(x,y+v,z+s*d,w*2.03,.11,.125,iron);
        for(const v of [-1,1]){
          k.box(x+s*w,y+.5*h,z+v*d,.12,h,.13,iron);
          k.box(x+s*w,y+.5*h,z+v*d*.62,.09,h,.07,trim);
        }
        k.box(x+s*w,y+.52*h,z,.085,.086,d*1.91,trim);
      }
    }
    if(kind==='hut'||kind==='watch'){
      const tower=kind==='watch',base=tower?h-2.55:0,l=h-base;
      const roof=z<0?0x60584b:0x405762;
      if(tower){
        for(const a of [-1,1])for(const s of [-1,1]){
          k.box(x+a*w*.85,y+base*.45,z+s*d*.85,.17,base*1.17,.17,steel);
          k.link([x+a*w*.85,y,z+s*d*.85],[x-a*w*.85,y+base,z+s*d*.85],.064,steel);
        }
        k.box(x,y+base,z,w*2.4,.22,d*2.4,iron);
      }
      k.box(x,y+base+l*.46,z,w*2,l*1.1,d*2,0xa39d87,.04);
      k.box(x,y+h,z,w*2+.45,.24,d*2+.45,roof);
      for(const s of [-1,1]){
        for(const a of [-1,1]){
          k.box(x+s*w,y+base+l*.47,z+d*a,.12,l*1.1,.12,steel);
          k.box(x+a*w*.53,y+base+l*.6,z+s*(d+.02),w*.6,l*.35,.07,window);
          k.box(x+a*w*.53,y+base+l*.6,z+s*(d+.07),.06,l*.35,.035,trim);
          k.box(x+s*(w+.02),y+base+l*.59,z+d*a*.52,.05,l*.38,d*.57,window);
        }
        if(!tower)k.box(x,y+1.23,z+s*(d+.027),1.05,2.47,.1,steel);
        k.box(x+s*(w+.058),y+h-.51,z,.075,.25,d*2.04,roof);
      }
      for(const a of [-1,1]){
        for(let i=1;i<=22;i++)k.box(x-w+2*w*i/23,y+h+.118,z,.057,.047,2*d+.42,steel);
        for(let n=1;n<8;n++)k.box(x-w*a,y+base+n*l/8,z,.033,.026,d*1.98,trim);
        k.box(x,y+h-.105,z+a*(d+.13),2*w+.38,.14,.14,steel);
        k.box(x+a*(w-.22),y+(base+h)*.5,z+d+.032,.097,l,.055,iron);
      }
      k.tube(x,y+h+1.37,z,.035,2.74,iron);
      k.link([x-.9,y+h+2.26,z],[x+.9,y+h+2.26,z],.032,steel);
    }
    if(house){
      b.model=k.finish(parent);
      b.model.geometry.translate(-x,-y,-z);b.model.position.set(x,y,z);
      b.model.geometry.computeBoundingSphere();
    }
    if(kind==='wall'){
      for(let n=0;n<4;n++)for(let a=0;a<6;a++){
        const sand=[0x8e8464,0x8c866c,0x72694e,0x7e7963][~~(rng()*4)];
        k.box(x+(a-2.5)*w/3+(n%2)*.115,y+.124+n*.262,z+rng()*.09,w*.33,.29,1.14,sand,.09,0,(rng()-.5)*.12);
      }
    }
  }
  const flags=[];
  if(!map.lake)for(const z of crossings){
    const edge=map.bank(z),width=map.breadth(z),x=edge-width/2;
    k.box(x,2.2,z,width+10,.43,8.97,0x545451);
    for(let i=0;i<width+9;i++)k.box(x-(width+8)*.5+i,2.435,z,.972,.05,8.88,0x897965);
    for(const s of [-1,1])for(let i=0;i<width+8;i+=3){
      const side=z+4.25*s,at=x-(width+8)*.5+i;
      k.box(at,2.81,side,.143,.93,.153,iron);
      k.box(at+1.5,3.17,side,3.01,.14,.16,trim);
      k.box(at,1.22,side,.27,2.54,.25,steel);
    }
  }
  const pad=canvasMap(512,512,c=>{
    c.fillStyle='#545958';c.fillRect(0,0,512,512);
    c.fillStyle='#ffffff19';for(let i=0;i<19000;i++)c.fillRect(rng()*512,rng()*512,2,1);
    c.strokeStyle='#202528';c.lineWidth=1;
    for(let i=0;i<=512;i+=64){c.strokeRect(0,i,512,64);c.strokeRect(i,0,64,512);}
    c.lineWidth=8;c.strokeStyle='#e8bc51';c.beginPath();c.arc(256,256,204,0,PI*2);c.stroke();
    c.fillStyle='#efe7d3';c.font='bold 248px Arial';c.textAlign='center';c.fillText('H',256,338);
  });
  const deck=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshStandardMaterial({map:pad}));
  deck.position.set(airfield.x,2.786,airfield.z);deck.rotation.x=-PI/2;deck.receiveShadow=true;parent.add(deck);
  for(let i=0;i<10;i++){
    const a=i*PI/5;
    k.tube(Math.cos(a)*7.4,2.849,136+Math.sin(a)*7.4,.093,.14,0xf2bb49);
  }
  for(let z=-565;z<570;z+=24){
    const x=map.road(z)+(z%2?-4.69:4.69),y=map.height(x,z);
    if(Math.abs(z-136)<15)continue;
    k.tube(x,y+.47,z,.057,1.31,0xede8d1);
    k.tube(x,y+.82,z,.063,.26,0xa5311e);
  }
  for(const o of map.supplies){
    const b=new Kit();
    b.box(0,.34,0,1.2,.68,.83,0x35524b,.045);
    b.box(0,.67,0,1.23,.11,.85,0x788262,.021);
    for(const s of [-1,1]){
      b.box(s*.48,.37,0,.056,.74,.88,iron);
      b.box(0,.37,s*.428,.32,.096,.012,0xeceae1);
      b.box(0,.37,s*.428,.093,.32,.012,0xeceae1);
    }
    o.model=b.finish(parent);o.model.position.set(o.x,o.y,o.z);
  }
  for(const side of [0,1]){
    const x=side?11:-11,z=side?-117:117,y=map.height(x,z);
    k.tube(x,y+4,z,.081,8,steel);
    for(let j=0;j<4;j++)k.link([x-1.67,y+4.5+.75*j,z],[x+1.67,y+4.5+.75*j,z],.042,steel);
    const m=patch(parent,side,x+1.36,y+7.2,z,2.72);flags.push(m);
  }
  k.finish(parent);
  return (game)=>{
    for(const o of map.supplies)o.model.visible=!o.used;
    flags.forEach(m=>{
      const {position:p,uv}=m.geometry.attributes;
      for(let j=0;j<p.count;j++){
        const u=uv.getX(j);p.setZ(j,.27*u*Math.sin(u*7.6-game.time*5+uv.getY(j)*1.44));
      }
      p.needsUpdate=true;
    });
  };
}
