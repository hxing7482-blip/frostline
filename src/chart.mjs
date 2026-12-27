import {spanX,spanZ} from './field.mjs';
import valley from '../assets/galwan.png';
import pass from '../assets/sela.png';

export const terrainArt=[valley,pass].map(src=>{const im=new Image();im.src=src;return im;});

export function chartView(canvas,g){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const map=g.map;
  c.drawImage(terrainArt[map.which],0,0,w,h);
  c.save();c.translate(spanX,spanZ);c.strokeStyle='#ffffff35';c.lineWidth=1;
  for(let x=-spanX;x<spanX;x+=120)for(let z=-spanZ;z<spanZ;z+=120)c.strokeRect(x,z,120,120);
  c.fillStyle='#eddec4';
  for(const b of map.blocks)if(!b.ruined&&b.kind!=='rock')c.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2);
  c.shadowColor='#030e15';c.shadowBlur=9;c.textAlign='center';
  function label(x,z,name,color){
    c.font='bold 26px sans-serif';c.fillStyle='#101d26cc';
    const width=c.measureText(name).width+22;
    c.fillRect(x-width/2,z-43,width,41);c.fillStyle=color;c.fillText(name,x,z-13);
  }
  for(const p of map.places){
    label(p.x,p.z,p.title,p.title==='南营地'?'#6bdef8':p.title==='北营地'?'#ff9975':'#f0e6ca');
  }
  if(map.lake)label(-137,-55,'冰湖','#afe6ed');
  else label(-140,47,'题字岩壁','#ffcf6a');
  if(!g.heli.dead)label(g.heli.x+59,g.heli.z+51,'H 直升机','#fadd84');
  if(!g.tank.dead)label(g.tank.x-82,g.tank.z+35,'轻坦','#fadd84');
  for(const v of g.units){
    if(v.side!==0||v.dead||v.hidden||v===g.player)continue;
    c.fillStyle='#65d9f0';c.beginPath();c.arc(v.x,v.z,5,0,Math.PI*2);c.fill();
  }
  label(391,-515,'↑  北','#f5f4d9');label(371,562,'120 m / 格','#f5f4d9');
  if(g.pin){
    const {x,z}=g.pin;
    c.beginPath();c.moveTo(g.player.x,g.player.z);c.lineTo(x,z);c.strokeStyle='#ffd258';c.lineWidth=3;c.setLineDash([11,9]);c.stroke();
    c.setLineDash([]);c.beginPath();c.arc(x,z,13,0,Math.PI*2);c.stroke();
    label(Math.max(-395,Math.min(395,x)),Math.max(z,-542),'目的地','#ffcd63');
  }
  c.translate(g.player.x,g.player.z);c.rotate(g.player.yaw);
  c.fillStyle='white';c.beginPath();c.moveTo(0,-22);c.lineTo(-13,17);c.lineTo(0,10);c.lineTo(13,17);c.fill();c.restore();
}
