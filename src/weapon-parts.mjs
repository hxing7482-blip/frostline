import * as T from 'three';
import {Kit,PI,canvasMap,gunsmith,uniforms} from './mesh.mjs';
import {random} from './field.mjs';

const black=0x14181b,caseGrey=0x353d3f,steel=0x626665;
const points=outline=>outline.map(([a,b])=>new T.Vector2(a,b));

// A small studio reflection for the metal, shared between preview and first person.
const softbox=canvasMap(512,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);
  for(const [u,v] of [[0,'#ffeac9'],[.36,'#93aabd'],[.56,'#253342'],[1,'#736a59']])g.addColorStop(u,v);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#ffffff';c.fillRect(49,62,115,25);c.fillRect(305,34,43,96);
});
softbox.mapping=T.EquirectangularReflectionMapping;

// Bevels are geometry, including the inner edge of a cutout.
export class GunParts extends Kit{
  panel(x,w,outline,col,b=.0014,openings=[]){
    const path=new T.Shape(points(outline));
    path.holes=openings.map(h=>new T.Path(points(h)));
    const depth=w-b*2;
    const g=new T.ExtrudeGeometry(path,{depth,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:2});
    g.translate(0,0,-depth/2);
    this.push(g,col,x,0,0,0,-PI/2);
  }
  turn(x,y,profile,col,n=36){
    const g=new T.LatheGeometry(points(profile.map(([z,r])=>[r,z])),n);
    this.push(g,col,x,y,0,PI/2);
  }
  screw(x,y,z,r){
    const s=Math.sign(x);
    this.tube(x,y,z,r*1.2,.002,black,'x',16);
    this.tube(x+.001*s,y,z,r,.003,steel,'x',16);
    this.tube(x+.002*s,y,z,r*.56,.002,black,'x',6);
  }
  // Keep the extra finish off the repeated infantry draw calls.
  coat(group,polymer=false){
    const map=canvasMap(512,512,(c,w,h)=>{
      const rng=random(polymer?315:71);
      const img=c.createImageData(w,h),a=img.data;
      for(let y=0;y<h;y++){
        const brush=polymer?0:rng()*14;
        for(let x=0;x<w;x++){
          const i=4*(y*w+x),grain=190+brush+rng()*(polymer?63:39)+7*Math.sin(x*.084+y*.031);
          a[i]=a[i+1]=a[i+2]=grain;a[i+3]=255;
        }
      }
      c.putImageData(img,0,0);
      for(let j=0;j<1800;j++){
        const x=w*rng(),y=h*rng(),l=rng()**6*(polymer?12:49);
        c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+l*(rng()-.5)*.65);
        c.strokeStyle=j%4?'#33280d3a':'#ffffffaf';c.lineWidth=.25+rng();c.stroke();
      }
    });
    const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:polymer?.00046:.00017,
      metalness:polymer?.06:.54,roughness:polymer?.75:.35,envMap:polymer?null:softbox,envMapIntensity:1.15,vertexColors:true});
    if(!polymer){
      mat.onBeforeCompile=gunsmith.onBeforeCompile;
      mat.customProgramCacheKey=gunsmith.customProgramCacheKey;
    }
    this.finish(group,mat,3.5,false);
  }
}
export function stamp(group,x,y,z,w,label,sub,base='#242b2add',ink='#d5d2b9'){
  const map=canvasMap(640,152,c=>{
    c.fillStyle=base;c.fillRect(0,0,640,152);
    c.fillStyle=ink;c.font='bold 59px monospace';c.fillText(label,16,68);
    c.font='33px monospace';c.fillText(sub,16,126);
    for(let i=0;i<31;i++)c.fillRect(452+i*5,23,1+(i*17%4),77);
    c.font='bold 22px monospace';c.fillText('FL / 075-01',452,129);
  });
  const decal=new T.Mesh(new T.PlaneGeometry(w,w*152/640),new T.MeshStandardMaterial({map,transparent:true,depthWrite:false}));
  decal.rotation.y=Math.sign(x)*PI/2;decal.position.set(x,y,z);group.add(decal);
}
export function lens(group,x,y,z,r,s){
  const map=canvasMap(256,256,c=>{
    const grade=c.createLinearGradient(78,0,145,256);
    for(const [t,col] of [[0,'#0b1724'],[.25,'#234d77'],[.46,'#986f58'],[.5,'#203343'],[.78,'#0d2023'],[1,'#216158']])grade.addColorStop(t,col);
    c.fillStyle=grade;c.fillRect(0,0,256,256);
    const rim=c.createRadialGradient(122,116,37,128,128,128);
    rim.addColorStop(0,'#05141b33');rim.addColorStop(.82,'#0b17227a');rim.addColorStop(1,'#010509fa');
    c.fillStyle=rim;c.fillRect(0,0,256,256);
    c.strokeStyle='#031019ca';c.lineWidth=2;c.beginPath();
    c.moveTo(0,128);c.lineTo(104,128);c.moveTo(152,128);c.lineTo(256,128);
    c.moveTo(128,152);c.lineTo(128,255);c.stroke();
    c.strokeStyle='#d1f6ff90';c.lineWidth=5;c.beginPath();c.arc(128,128,114,3.37,5.18);c.stroke();
    c.fillStyle='#fffffff0';c.beginPath();c.arc(70,55,7,0,PI*2);c.fill();
    c.fillStyle='#fb733c';c.beginPath();c.arc(128,128,4,0,PI*2);c.fill();
  });
  const glass=new T.Mesh(new T.CircleGeometry(r,44),new T.MeshStandardMaterial({map,roughness:.12,metalness:.18,emissiveMap:map,emissive:0x777777}));
  glass.position.set(x,y,z);glass.rotation.y=s<0?PI:0;group.add(glass);
}
export function scope(group,k,x,y,z,long){
  const front=z-(long?.157:.085),back=z+(long?.108:.081);
  const ring=(pos,r,l,c)=>k.tube(x,y,pos,r,l,c,'z',36);
  k.turn(x,y,[[front,.035],[front+.039,.035],[front+.072,.022],[z+.034,.022],[back-.014,.034],[back,.034]],caseGrey);
  for(const s of [-1,1]){
    const at=s<0?front:back;
    const rim=[[.012,.026],[.022,.026],[.023,.037],[.02,.039],[-.012,.039],[-.016,.035]];
    k.turn(x,y,(s<0?rim:rim.reverse()).map(([d,r])=>[at+s*d,r]),black);
    lens(group,x,y,at+.0125*s,.0265,s);

    for(let j=0;j<4;j++)ring(at-s*(.013+.004*j),.037-j*.0012,.0024,steel);
    ring(z+s*.035,.027,.019,0x202626);
    k.box(x,y-.029,z+s*.035,.047,.031,.021,black,.003);
    k.screw(x-.025,y-.032,z+s*.035,.005);
  }
  k.tube(x,y+.024,z,.023,.031,caseGrey,'y',24);
  k.tube(x,y+.041,z,.021,.014,black,'y',32);
  k.tube(x,y+.048,z,.016,.002,steel,'y',32);
  k.tube(x-.028,y,z,.019,.033,black,'x',24);
  k.tube(x-.045,y,z,.016,.004,caseGrey,'x',24);
  k.screw(x-.048,y,z,.007);
  for(let j=0;j<18;j++){
    const a=PI*j/9;
    k.box(x-.035,y+.019*Math.cos(a),z+.019*Math.sin(a),.017,.0025,.0025,steel,0,a);
  }
  for(let j=0;j<30;j++){
    const a=2*PI*j/30;
    k.box(x+.021*Math.sin(a),y+.041,z+.021*Math.cos(a),.0018,.011,.0018,j%5?caseGrey:0xb8b29f,0,0,a);
  }
}
export function grip(k,z,y,colour){
  k.panel(0,.042,[[z-.022,y],[z+.023,y],[z+.018,y-.032],[z+.053,y-.119],
    [z+.052,y-.133],[z+.002,y-.128],[z-.023,y-.029]],colour,.004);
  for(const s of [-1,1]){
    k.panel(.021*s,.004,[[z-.016,y-.022],[z+.011,y-.022],[z+.044,y-.115],[z+.009,y-.115]],0x202526,.0007);
    for(let j=0;j<11;j++)k.box(s*.024,y-.036-j*.006,z+.004+j*.0019,.002,.0025,.024,caseGrey,0,.15);
    k.screw(.023*s,y-.017,z-.004,.004);
  }
}
export function sleeve(group,k,side,elbow,wrist){
  const near=elbow.map((v,i)=>v*.19+wrist[i]*.81);
  k.link(elbow,near,.083,0xc2c0a9,.061,16);
  for(let j=0;j<6;j++){
    const u=.09+.159*j,pt=elbow.map((v,i)=>v*(1-u)+near[i]*u);
    k.oval(...pt,.085-.004*j,.079-.003*j,.053,0xc7c4ad,.53+.18*Math.sin(j),.19*Math.cos(j));
  }
  k.finish(group,uniforms[side],2.25,false);
  k.link(near,wrist,.053,0x484937,.041,18);
  const seam=near.map((v,i)=>v*.68+wrist[i]*.32);
  k.link(near,seam,.064,0x373832,.062,18);
  k.box(seam[0],seam[1]+.045,seam[2]+.014,.066,.013,.047,0x565643,.005,.37);
  for(let j=-2;j<=2;j++)k.box(seam[0]+j*.009,seam[1]+.052,seam[2]+.014,.004,.004,.029,0x323632,0,.37);
}
