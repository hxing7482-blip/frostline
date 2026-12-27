import reliefMaps from '../assets/relief.mjs';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export const direction=(p,q)=>Math.atan2(q.x-p.x,p.z-q.z);
export const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const approach=(a,b,s)=>a+clamp(b-a,-s,s);
export function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
export function smooth(a,b,t){
  const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);
}
export const front=team=>team?-1:1;
export const names=['加勒万河谷','藏南山口'];
export const sides=['中国阵营','印度阵营'];
export const armour=['15 式轻型坦克','佐拉瓦尔轻型坦克'];
export const rifles=['QBZ-191','SIG 716'];
export const design=['伞兵绿','岩漠褐'];
export const spanX=480,spanZ=600;
export const airfield={x:0,z:136};
export const crossings=[-212,214];
// Multi-octave ridges with off-axis, eroded side gullies.
const noiseSeed=random(8191);
const rnd=Float32Array.from({length:65536},()=>noiseSeed()*2-1);
function relief(x,z){
  const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);
  const n=(a,b)=>rnd[((b&255)<<8)+(a&255)];
  return (n(i,j)*(1-u)+n(i+1,j)*u)*(1-v)+(n(i,j+1)*(1-u)+n(i+1,j+1)*u)*v;
}
export function field(which){
  const lake=which===1, rng=random(577+which);
  const bank=z=>lake?-59+.43*clamp(z,-190,182)+6*Math.sin(z*.047)-22*smooth(94,149,z):
    -43+5.2*Math.sin(z*.044)+2.8*Math.cos(z*.089)+49*Math.sin(z*.013)*smooth(65,260,Math.abs(z));
  const breadth=z=>lake?
    Math.max(0,(141+14*Math.cos(z*.025)-53*Math.exp(-(((z-121)/25)**2))+49*Math.exp(-(((z-161)/26)**2)))*Math.sqrt(Math.max(0,1-((z+7)/208)**2))):
    16+4*Math.cos(z*.043)+96*smooth(146,300,z)+11*smooth(-165,-472,z);
  const road=z=>Math.max(bank(z)+10,(lake?-1:1)*(6*Math.sin(z*.052)+53*Math.sin(z*.015)*smooth(145,335,Math.abs(z))));
  const bridge=z=>lake?999:Math.min(Math.abs(z-crossings[0]),Math.abs(z-crossings[1]));
  const ridge=z=>206+43*Math.sin(z*.014)+17*Math.cos(z*.037);
  const cross=x=>lake?320+30*Math.sin(x*.017):212+smooth(82,258,Math.abs(x))*(91+45*Math.sin(x*.021)+17*Math.cos(.058*x));
  const elevations=reliefMaps[which];
  function massif(x,z){
    const u=clamp(160+x*.2,0,319.999),v=clamp(160+z*.2,0,319.999);
    const a=Math.floor(u),b=Math.floor(v),idx=b*321+a,tx=u-a,tz=v-b;
    const north=elevations[idx]*(1-tx)+elevations[idx+1]*tx;
    const south=elevations[idx+321]*(1-tx)+elevations[idx+322]*tx;
    const elev=north*(1-tz)+south*tz;
    return lake?Math.max(6,(elev-63)*.93):Math.max(4,(elev-5)*.91);
  }
  // The same height function feeds the mesh, suspension, pilots and line of sight.
  function naturalHeight(x,z){
    const side=x-bank(z),width=breadth(z),az=Math.abs(z);
    const edge=lake?Math.max(side,-side-width,Math.abs(z+7)-208):Math.max(side,-side-width);
    const west=-side-width;
    const rough=smooth(30,150,Math.max(x,-x-60,az-100));
    const ripple=.53*Math.sin(.081*x+.04*z)+.43*Math.cos(z*.12-x*.064)+.24*Math.sin(x*.21+z*.13);
    let y=2.1+ripple*(lake?1.43:.78)+.085*Math.sin(.45*z+.18*x);
    y+=.55*Math.sin(z*.047)*Math.sin(.13*x);
    if(rough){
      const t=rough*smooth(-8,58,edge);
      const warp=relief(x*.021,z*.019);
      const gully=Math.abs(relief(x*.033+warp,z*.058)+.31*relief(x*.093,z*.126));
      y+=t*(massif(x,z)+4.7*warp-6*gully+2.1*relief(.19*x,.13*z));
      y+=smooth(495,906,Math.max(Math.abs(x),az*.82))*(54+17*warp+7*ripple);
    }
    if(!lake&&west>0)y+=26*smooth(.8,19,west)*(1-smooth(42,145,az));
    const shoulder=Math.min(Math.abs(x-road(z)),Math.abs(x-ridge(z)),Math.abs(az-cross(x)),Math.abs(side-10));
    y=y*(.988+.012*smooth(2,6,shoulder))-.11*(1-smooth(.15,.64,Math.abs(shoulder-1.22)));
    const apron=smooth(11,21,Math.hypot(x,z-airfield.z));
    y=2.65+(y-2.65)*apron;
    if(edge<22){
      const sand=lake?1.36:1;
      const shore=Math.max(.45,y)*smooth(-1.5,15*sand,edge)+Math.min(0,edge)*.51+.11;
      if(!lake&&z>236&&edge<-4){
        const center=width*(.48+.22*Math.sin(.036*z));
        const bar=1-smooth(width*.09,width*.26,Math.abs(-side-center+2*Math.sin(z*.148)));
        return shore+(1.34+.37*ripple-shore)*bar*smooth(236,304,z);
      }
      const crossing=1-smooth(4.4,7,bridge(z));
      return shore+(2.4-shore)*crossing*(1-smooth(7,22,edge));
    }
    return Math.max(.45,y)+.11;
  }
  // The carved riverbank is a continuous part of the elevation field.
  const lip=bank(37)-12.25;
  function face(z){
    const d=z-37;
    return lip+.22*Math.sin(1.1*d)+.13*Math.cos(1.84*d)
      +smooth(6,19,Math.abs(d))*(bank(z)-breadth(z)-lip+1.18*Math.sin(.48*z));
  }
  const track=(x,z)=>Math.min(Math.abs(x-road(z)),Math.abs(x-ridge(z)),Math.abs(Math.abs(z)-cross(x)),Math.abs(x-bank(z)-10),Math.max(bridge(z),Math.abs(x+30)-110));
  const routes=[{x:-19,z:1},{x:0,z:0},{x:16,z:-3}];
  const places=[{x:0,z:112,title:'南营地'},{x:0,z:-112,title:'北营地'},
    {x:238,z:-260,title:'废弃矿场'},{x:180,z:266,title:'山脊哨所'},
    {x:-264,z:313,title:'西坡村落'},{x:-281,z:-326,title:'气象站'},
    {x:41,z:476,title:'南垭口'},{x:-3,z:-468,title:'北垭口'},
    {x:357,z:119,title:'石场'},{x:-352,z:-69,title:'山口小屋'}];
  // Grade low terraces around the settlements so buildings sit on the ground on both maps.
  const terraces=places.filter(p=>Math.abs(p.z)!==112).map(p=>({...p,y:naturalHeight(p.x,p.z)}));
  function height(x,z){
    if(Math.abs(x)>138||Math.abs(z)>169){
      for(const p of terraces){
        const dx=Math.abs(x-p.x),dz=Math.abs(z-p.z);
        if(dx>48||dz>48)continue;
        const r=Math.hypot(dx,dz);
        if(r<24)return p.y;
        if(r<48)return p.y+(naturalHeight(x,z)-p.y)*smooth(24,48,r);
      }
    }
    const y=naturalHeight(x,z);
    if(lake||x>-37||x<-115||Math.abs(z-37)>=65)return y;
    const depth=face(z)-x;
    if(depth<=0)return y;
    const h=26+2.37*Math.sin(z*.32)+1.33*Math.sin(z*.92)+relief(x*.28,z*.44)*1.5;
    const cliff=smooth(0,3.82,depth)*(1-smooth(9,38,depth))*(1-smooth(14,65,Math.abs(z-37)));
    return y+Math.max(0,h-y)*cliff;
  }
  const blocks=[],supplies=[];
  function place(x,z,w,d,h,kind){
    const y=height(x,z);
    blocks.push({x,z,w,d,y,h,kind,top:y+h});
  }
  for(const s of [-1,1]){
    place(-14*s,111*s,3.1,5.1,4.6,'hut');
    place(-8*s,108*s,1.4,1.3,1.4,'box');
    place(17*s,105*s,4.2,1.45,2.65,'cargo');
    place(12*s,96*s,2.95,.72,1.08,'wall');
    place(26*s,121*s,2.9,2.9,7.5,'watch');
    place(-18*s,96*s,3.2,1.48,2.7,'cargo');
    place(25*s,52*s,3.3,2.5,3.8,'hut');
    place(12*s,15*s,2.7,1.86,1.8,'rock');
    place(-14*s,7*s,1.6,1.25,1.5,'rock');
    place(24*s,-15*s,2.98,.72,1.08,'wall');
  }
  for(const p of places){
    if(Math.abs(p.z)!==112){
      place(p.x-10,p.z+4,3.1,4.2,3.1,'hut');
      place(p.x+6,p.z-9,4.2,1.45,2.65,'cargo');
      place(p.x+10,p.z+8,2.9,2.9,7.5,'watch');
      place(p.x-2,p.z-6,1.25,1.25,1.4,'box');
    }
    supplies.push({x:p.x-4,z:p.z,y:height(p.x-4,p.z),used:false});
  }
  for(let i=0;i<500&&blocks.length<93;i++){
    const x=rng()*146-39,z=rng()*180-90,r=1.15+rng()**1.6*3.7;
    if(x<bank(z)+7||Math.abs(x-road(z))<r+5||Math.abs(x)<10||(Math.abs(z)<33&&Math.abs(x)<28))continue;
    if(blocks.some(b=>Math.abs(x-b.x)<b.w+r+3&&Math.abs(z-b.z)<b.d+r+3))continue;
    place(x,z,r,r*.89,r*(.62+rng()*.9),'rock');
  }
  // Low river rocks also drive the whitewater and deflect the current.
  if(!lake)for(const [z,u,w] of [
    [-168,.34,.87],[-127,.61,1.49],[-89,.38,1.19],[-71,.68,.62],[-42,.54,.78],[-24,.32,1.16],
    [-20,.52,.7],[3,.67,.82],[18,.49,1.13],[22,.27,.57],[32,.36,.72],[43,.59,.93],
    [47,.28,.53],[64,.63,1.38],[92,.3,1.1],[128,.46,1.27],[155,.7,.95],[181,.55,1.24]
  ]){
    const x=bank(z)-u*breadth(z),h=.54*w;
    blocks.push({x,y:.06,z,w,d:w*.86,h,top:.19+h,kind:'rock',rapid:true});
  }
  function free(x,z,r){
    if(Math.abs(x)>spanX-r||Math.abs(z)>spanZ-r)return false;
    const shore=x-bank(z);
    if(breadth(z)>0&&shore<r&&shore>-breadth(z)-r&&bridge(z)>4.35-r&&(lake||z<244||height(x,z)<.6))return false;
    return !blocks.some(b=>{
      if(b.ruined)return false;
      const dx=x-b.x,dz=z-b.z;
      if(!b.body)return Math.abs(dx)<b.w+r&&Math.abs(dz)<b.d+r;
      const c=Math.cos(b.body),s=Math.sin(b.body);
      return Math.abs(c*dx+s*dz)<b.w+r&&Math.abs(c*dz-s*dx)<b.d+r;
    });
  }
  function slide(p,dx,dz,r){
    const x=p.x,z=p.z;
    if(free(x+dx,z,r))p.x+=dx;
    if(free(p.x,z+dz,r))p.z+=dz;
    p.y=height(p.x,p.z);
    return Math.hypot(p.x-x,p.z-z);
  }
  // Parametric segment-box intersection, shared by vision and projectiles.
  function blocked(a,b,hit){
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    const ix=1/(dx||1e-9),iz=1/(dz||1e-9);
    let first=1,block=null;
    for(const o of blocks){
      if(o.ruined)continue;
      let x=o.x-a.x,z=o.z-a.z,rx=ix,rz=iz;
      if(o.body){
        const c=Math.cos(o.body),s=Math.sin(o.body);
        [x,z]=[c*x+s*z,c*z-s*x];
        rx=1/((c*dx+s*dz)||1e-9);rz=1/((c*dz-s*dx)||1e-9);
      }
      const nearX=x*rx,wx=o.w*Math.abs(rx);
      const nearZ=z*rz,wz=o.d*Math.abs(rz);
      let lo=Math.max(nearX-wx,nearZ-wz,0),hi=Math.min(nearX+wx,nearZ+wz,first);
      if(lo>hi)continue;
      if(dy<0)lo=Math.max(lo,(o.top-a.y)/dy);
      else if(a.y+lo*dy>o.top)continue;
      if(lo<=hi){first=lo;block=o;}
    }
    const nearWall=!lake&&Math.min(a.x,b.x)<-38&&Math.max(a.x,b.x)>-97&&Math.min(a.z,b.z)<98&&Math.max(a.z,b.z)>-28;
    const n=Math.ceil(Math.hypot(dx,dz)/(nearWall?.48:1.35));
    for(let k=1;k<n*first;k++){
      const t=k/n;
      if(height(a.x+dx*t,a.z+dz*t)>a.y+dy*t){first=t;block=null;break;}
    }
    if(hit)hit.block=block;
    return first;
  }
  return {which,lake,face,bank,road,track,height,blocks,free,slide,blocked,routes,places,supplies,breadth,bridge,ridge,cross};
}
