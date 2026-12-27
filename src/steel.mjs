import * as T from 'three';
import {canvasMap} from './mesh.mjs';
import {random,smooth} from './field.mjs';

// Each row spans one section from the sharpened lip to the back of the blade.
const sections={
  2:[[.553,-.036,.037],[.609,-.069,.056],[.649,-.084,.067],[.674,-.09,.072],
    [.705,-.096,.11],[.735,-.101,.123],[.749,-.102,.092],[.78,-.104,.081],
    [.801,-.104,.09],[.821,-.104,.108],[.835,-.103,.082],[.877,-.101,.069],
    [.935,-.085,.062],[1,-.055,.06],[1.069,-.009,.063],[1.123,.043,.075],[1.16,.095,.096]],
  5:[[.156,-.035,.027],[.191,-.045,.031],[.34,-.053,.033],[.499,-.056,.039],
    [.59,-.047,.051],[.652,-.024,.066],[.709,.012,.092],[.746,.05,.12],[.79,.127,.128]]
};

function damascene(c,dao){
  // Shallow chased ridges, with a darker incision on the shadow side.
  const stroke=(p,w=3)=>{
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=6)c.bezierCurveTo(...p.slice(i,i+6));
    c.strokeStyle='#202430';c.lineWidth=w+4;c.stroke();
    c.strokeStyle=dao?'#d6b878':'#bebfac';c.lineWidth=w;c.stroke();
  };
  c.lineJoin=c.lineCap='round';
  for(const y of [75,268]){
    stroke([14,y,425,y+7,975,y-13,1465,180],3);
  }
  // Rolling clouds and curled tendrils.
  for(let j=0;j<8;j++){
    c.save();c.translate(78+144*j,j%2?212:128);
    c.scale(1,(j%2?1:-1)*(1-j*.067));
    stroke([-65,20,-19,33,0,-12,34,-8,81,-2,56,40,29,28,3,15,29,-5,41,11],2.6);
    stroke([-28,11,-64,-8,-27,-48,-6,-22,6,-6,-14,5,-20,-7],2);
    c.restore();
  }
  if(!dao)return;
  const line=[];
  for(let j=0;j<135;j++){
    const t=j/134,x=12+892*t,y=174+46*Math.sin(14*t+.7);
    line.push([x,y,Math.atan(.72*Math.cos(14*t+.7)),.05+.96*Math.sin(t*1.95)]);
  }
  for(const [x,y,r,s] of line){
    c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);
    c.fillStyle='#303538';c.fillRect(-6,-27,15,54);
    c.beginPath();c.moveTo(-7,-24);c.lineTo(8,-33);c.lineTo(7,-22);c.fillStyle='#c4a567';c.fill();
    c.strokeStyle='#b6945e';c.lineWidth=2.2;
    for(let k=-2;k<=2;k++){
      c.beginPath();c.arc(-3,k*10,6,-1.24,1.24);c.stroke();
    }
    c.restore();
  }
  c.save();c.translate(912,202);c.rotate(-.32);
  stroke([35,-12,-51,-61,-109,-77,-134,-128,-117,-113,-91,-93,-70,-92],6);
  stroke([-74,-79,-100,-94,-85,-117,-117,-137],5);
  stroke([0,-7,-51,-5,-67,-50,-149,-33,-113,-21,-72,-17,-59,3],5);
  c.fillStyle='#252727';c.beginPath();c.moveTo(-24,27);c.lineTo(-17,-16);c.lineTo(47,-41);c.lineTo(127,-14);c.lineTo(142,19);c.lineTo(71,51);c.closePath();c.fill();
  stroke([-52,-14,-2,-28,-8,-72,44,-51,26,-47,17,-33,12,-28,78,-42,73,-9,96,-14,153,-23,162,-1,135,9,108,5,87,31,56,11],6);
  stroke([-5,-27,25,-17,39,-1,74,-13],8);
  stroke([29,-17,41,2,47,-3,61,-8],4);
  stroke([-26,-7,67,-6,24,52,144,23,115,49,87,52,62,49,45,80,-6,53,-39,69],6);
  stroke([-67,54,-51,27,7,39,-4,14,-30,-10,-18,29,-68,31],5);
  stroke([126,-5,209,-88,242,76,320,10,362,-35,288,-32,301,-6],3);
  stroke([116,5,182,-18,152,83,241,48,281,32,236,17,227,31],3);
  c.restore();
}
function finish(id){
  const map=canvasMap(1536,384,(c,w,h)=>{
    const rng=random(id*555);
    const base=c.createLinearGradient(0,0,0,h);
    for(const [at,tint] of [[0,'#424956'],[.021,'#d2d3c9'],[.047,'#555d60'],[.12,'#939b9c'],[.16,'#40484b'],
      [.166,'#afb3ae'],[.19,'#52595f'],[.4,'#6a757a'],[.66,'#9fa4a0'],[.71,'#505957'],[.735,'#d5d6ca'],
      [.758,'#808989'],[.78,'#515d64'],[.786,'#e4ebe6'],[.952,'#919ca4'],[.965,'#faf9ed'],[1,'#c6d2d3']])base.addColorStop(at,tint);
    c.fillStyle=base;c.fillRect(0,0,w,h);
    const sheen=c.createLinearGradient(0,0,w,h*.65);
    for(const [at,tint] of [[0,'#0a132389'],[.19,'#7d9bb208'],[.36,'#fffeea42'],[.46,'#0b16294c'],
      [.64,'#a9cbdb0d'],[.83,'#fefbe454'],[1,'#30405377']])sheen.addColorStop(at,tint);
    c.fillStyle=sheen;c.fillRect(0,0,w,h);
    damascene(c,id===2);
    for(let i=0;i<4100;i++){
      const x=rng()*w,y=rng()*h;
      c.beginPath();c.moveTo(x,y);
      c.lineTo(x+rng()*(y>300?27:166),y+(rng()-.55)*(y>300?31:7));
      c.lineWidth=.33+1.21*rng();c.strokeStyle=i%2?'#090d1419':'#f9efe61b';c.stroke();
    }
    const bitmap=c.getImageData(0,0,w,h),p=bitmap.data;
    for(let i=0;i<p.length;i+=4){
      const d=(rng()-.5)*22+(rng()>.998?-47:0);
      p[i]+=d;p[i+1]+=d;p[i+2]+=d;
    }
    c.putImageData(bitmap,0,0);
  });
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
  const mat=new T.MeshStandardMaterial({map,roughness:.32,metalness:.5});
  // A broad sky reflection and a narrow moving glint on the polished cutting bevel.
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',[
      'vec3 reflection=reflect(-normalize(vViewPosition),normal);',
      'float band=dot(reflection,normalize(vec3(.73,.49,.32)));',
      'float shine=.052+.31*pow(max(0.,1.-abs(band+.29)),7.)+.63*pow(max(0.,1.-abs(band-.57)),34.);',
      'outgoingLight+=vec3(.83,.93,1.)*shine*mix(.91,.38,smoothstep(.04,.26,vMapUv.y));',
      '#include <opaque_fragment>'
    ].join('\n'));
  };
  return mat;
}

export function steelBlade(group,id){
  const rows=sections[id],points=[],uv=[],index=[];
  const start=rows[0][0],tip=rows.at(-1)[0];
  const cross=[[0,0],[.029,.001],[.208,.0047],[.223,.0049],[.26,.0055],[.33,.0059],
    [.58,.0069],[.81,.0076],[.848,.0065],[.9,.0082],[.974,.0085],[1,.0067]];
  const count=cross.length*2-1,steps=(rows.length-1)*6;
  for(let j=0;j<=steps;j++){
    const i=Math.min(rows.length-2,Math.floor(j/6)),t=j/6-i;
    const a=rows[Math.max(i-1,0)],b=rows[i],d=rows[i+1],e=rows[Math.min(i+2,rows.length-1)];
    const y=b[0]+(d[0]-b[0])*t,len=(y-start)/(tip-start);
    const edge=k=>{
      const m=(d[k]-a[k])/(d[0]-a[0]),n=(e[k]-b[k])/(e[0]-b[0]);
      return b[k]+(d[k]-b[k])*t*t*(3-2*t)+(d[0]-b[0])*t*(1-t)*(m*(1-t)-n*t);
    };
    const left=edge(1),right=edge(2);
    for(let k=0;k<count;k++){
      const [u,height]=cross[k<cross.length?k:count-k];
      const side=k<cross.length?1:-1;
      const thickness=(id===2?1:.73)*(1-.33*len)*(1-.965*smooth(.83,1,len));
      points.push(left+(right-left)*u,y,side*height*thickness);uv.push(len,u);
      if(j===steps)continue;
      const l=j*count+k,r=j*count+(k+1)%count;
      index.push(l,r,l+count,l+count,r,r+count);
    }
  }
  for(let k=1;k<count-1;k++){
    const last=steps*count;
    index.push(0,k+1,k,last,last+k,last+k+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();
  const blade=new T.Mesh(geo,finish(id));
  blade.name='steel';blade.castShadow=blade.receiveShadow=true;group.add(blade);
}
