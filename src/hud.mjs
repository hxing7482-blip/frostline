import {launcherName,rocketReload} from './gear.mjs';
import {moves,melee} from './melee.mjs';
import {reticle} from './sight.mjs';
import {terrainArt} from './chart.mjs';
import {vec,PI} from './mesh.mjs';
import {dist,delta,armour,names,clamp} from './field.mjs';
import {duration} from './match.mjs';
const gold='#ffca59',ally='#76dff9',enemy='#ff7f59',white='#f9fcfc',ink='#09131cbb';
const orientation=['北','东北','东','东南','南','西南','西','西北'];
export function hud(canvas,touch){
  const c=canvas.getContext('2d'),p=vec();
  let width,height,ratio,msg='',until=-1,hit=-5,kill=false;
  let call='',callUntil=-1;
  function resize(){
    width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio,2);
    canvas.width=width*ratio;canvas.height=height*ratio;c.scale(ratio,ratio);
  }
  resize();
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function text(s,x,y,size=14,color=white,align='center',weight=600){
    c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px "Arial","PingFang SC",sans-serif';
    c.fillText(s,x,y);
  }
  function line(x,y,b,d,color,w=1){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(b,d);c.stroke();
  }
  function circle(x,y,r,color,fill=false,end=PI*2,w=1.5){
    c.beginPath();c.arc(x,y,r,-PI/2,end-PI/2);
    if(fill){c.fillStyle=color;c.fill();}else{c.lineWidth=w;c.strokeStyle=color;c.stroke();}
  }
  function diamond(x,y,label,color,r){
    c.save();c.translate(x,y);c.rotate(PI/4);rect(-r,-r,r*2,r*2,ink);
    c.strokeStyle=color;c.lineWidth=1.6;c.strokeRect(-r,-r,r*2,r*2);c.restore();
    text(label,x,y+4,12,color);
  }
  function radar(g,u,w){
    const size=w<670?86:Math.min(161,w*.135,height*.28),cx=size/2+15,cy=size/2+16;
    c.save();c.shadowBlur=0;c.translate(cx,cy);c.beginPath();c.rect(-size/2,-size/2,size,size);c.clip();
    rect(-size/2,-size/2,size,size,'#08121bd9');c.scale(size/(g.flying?565:235),size/(g.flying?565:235));c.rotate(-u.yaw);
    c.translate(-u.x,-u.z);
    c.globalAlpha=.67;c.drawImage(terrainArt[g.map.which],-480,-600);c.globalAlpha=1;
    for(const b of g.map.blocks)if(!b.ruined)rect(b.x-b.w,b.z-b.d,b.w*2,b.d*2,'#b2b3a7aa');
    if(g.pin)circle(g.pin.x,g.pin.z,8,gold);
    for(const v of g.units){
      if(v.hidden||v.dead||v===u)continue;
      const friend=v.side===g.side;
      if(!friend&&v.cd<.36&&dist(v,u)>21)continue;
      if(!friend&&dist(v,u)>55)continue;
      circle(v.x,v.z,v.kind==='foot'?2.5:4,friend?ally:enemy,true);
    }
    c.translate(u.x,u.z);c.rotate(u.yaw);c.fillStyle=white;c.beginPath();
    c.moveTo(0,-8);c.lineTo(6,6);c.lineTo(0,3);c.lineTo(-6,6);c.fill();c.restore();
    c.strokeStyle='#f3fbff66';c.lineWidth=1;c.strokeRect(15,16,size,size);
    text(names[g.map.which],15,35+size,w<670?11:13,white,'left');
  }
  function draw(g,cam,locked){
    const w=width,h=height,X=w/2,Y=h/2,u=g.player,narrow=w<670,small=narrow||h<495;
    const tone=s=>s===g.side?ally:s===-1?gold:enemy;
    c.clearRect(0,0,w,h);c.shadowColor='#01070d';c.shadowBlur=3;
    if(g.scenic)return;
    if(g.aim&&!u.dead){
      const r=Math.min(X,Y)*(g.mounted?.92:.81);
      if(g.zoom>2||g.mounted){
        c.fillStyle='#03070bef';c.beginPath();c.rect(0,0,w,h);c.arc(X,Y,r,0,PI*2,true);c.fill('evenodd');
        circle(X,Y,r-5,'#8d968d80',false,PI*2,3);
        for(let i=-6;i<=6;i++)if(i!==0){
          line(X+19*i,Y-3,X+19*i,Y+3,ink,1.45);
          line(X-3,Y+19*i,X+3,Y+19*i,ink,1.45);
        }
        for(let s of [-1,1]){line(X+9*s,Y,X+s*r,Y,ink,1.4);line(X,Y+s*8,X,Y+s*r,ink,1.4);}
      }
      circle(X,Y,14,'#ff57368f');circle(X,Y,2,'#ff572c',true);
    }else if(!u.dead){
      const gap=6+g.recoil*17+Math.abs(u.speed)*.5;
      for(let s of [-1,1]){
        line(X+gap*s,Y,X+(gap+9)*s,Y,white,1.8);line(X,Y+gap*s,X,Y+(gap+9)*s,white,1.8);
      }
      circle(X,Y,1.4,white,true);
    }
    if(hit>g.time)for(let s of [-1,1])for(let a of [-1,1])line(X+6*s,Y+6*a,X+14*s,Y+14*a,kill?enemy:white,2);
    const trauma=1-(g.time-g.hurtTime)/.73;
    if(trauma>0){
      const grad=c.createRadialGradient(X,Y,h*.2,X,Y,Math.max(w,h)*.56);
      grad.addColorStop(0,'#c42b1100');grad.addColorStop(1,'rgba(166,31,13,'+trauma*.81+')');
      rect(0,0,w,h,grad);
    }
    if(!g.aim)radar(g,u,w);
    const top=small?29:38,sx=small?74:125;
    if(!g.visit){
      const time=Math.max(0,Math.ceil(duration-g.time));
      text(Math.floor(time/60)+':'+String(time%60).padStart(2,'0'),X,top,small?17:21);
      for(let s of [-1,1]){
        const n=g.score[s<0?g.side:1-g.side],color=s<0?ally:enemy;
        text(Math.floor(n),X+s*(sx-15),top,small?18:25,color);
        rect(X+s*36,top+7,s*sx*.79,3,'#101d2acc');rect(X+s*36,top+7,s*sx*.79*Math.min(n/g.limit,1),3,color);
      }
      const remaining=g.coldLeft;
      const clock=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
      text(remaining?'仅限冷兵器  ·  '+clock:g.hot?'交火  ·  累计击败 / '+g.limit:g.contact===null?'接近中  ·  近战后可开枪':g.mounted?'火力解锁 · 左键开火':g.gunDrawn?'按下开火打响第一枪':touch?'点步枪切换':'滚轮向上切步枪',X,top+28,small?11:14,gold);
    }else text('自由探索',X,top,16,gold);
    if(!narrow&&!g.aim){
      const a=u.yaw*180/PI,zero=g.visit?top+25:top+67;
      for(let i=Math.round(a/5)-12;i<=Math.round(a/5)+12;i++){
        const x=X+(i*5-a)*3.31;
        line(x,zero,x,zero+(i%3?3:7),'#f5f8fdcc');
        if(i%9===0)text(orientation[((i/9)%8+8)%8],x,zero-5,11);
      }
      line(X,zero-4,X,zero+10,gold,2);
    }
    function project(v,dy,clip=false){
      p.set(v.x,v.y+dy,v.z).project(cam);
      if(p.z>1||p.z<0)return false;
      if(!clip&&Math.abs(p.x)>1)return false;
      p.x=clamp(X+p.x*X,25,w-25);p.y=clamp(Y-p.y*Y,top+51,h-82);return true;
    }
    if(!g.aim&&g.pin){
      const aim=delta(u.yaw,Math.atan2(g.pin.x-u.x,u.z-g.pin.z));
      const x=clamp(X+aim*X*.76,43,w-43);
      diamond(x,top+105,'×',gold,9);text(Math.round(dist(g.pin,u))+' m',x,top+132,13,gold);
    }
    if(!g.aim&&!g.mounted&&!small)text('南营地  '+Math.round(Math.hypot(u.x,u.z-112))+' m  ·  M 全图',15,Math.min(161,w*.135,h*.28)+56,12,gold,'left');
    const markers=new Set();
    for(const v of g.units){
      if(v.dead||v===u||v.hidden)continue;
      if(g.visit&&(g.mounted||g.launcher)&&v===g.opposition){
        if(!g.aim&&project(v,3.1)&&g.map.blocked({...u,y:u.y+1.9},{...v,y:v.y+1.36})===1){
          text('试射靶车  '+Math.round(dist(v,u))+' m',p.x,p.y-27,12,gold);
          line(p.x-5,p.y-20,p.x,p.y-14,gold,2);line(p.x,p.y-14,p.x+5,p.y-20,gold,2);
        }
        continue;
      }
      const friend=v.side===g.side,r=dist(v,u);
      if(r>(friend?87:49)||!project(v,v.kind==='foot'?2.16:3.46))continue;
      // Leave room to see the combatants when many arrows project onto the same pixels.
      const cell=Math.floor(p.x/24)+1024*Math.floor(p.y/17)+v.side*1048576;
      if(v.kind==='foot'&&r>9&&markers.has(cell))continue;
      if(!friend&&g.map.blocked({...u,y:u.y+1.58},{...v,y:v.y+1.31})<.998)continue;
      if(v.kind==='foot')markers.add(cell);
      if(v===g.tank||v===g.heli){
        if(!g.aim&&!g.mounted)text((v===g.tank?'轻坦 ':'直升机 ')+Math.round(dist(v,u))+' m',p.x,p.y,12,gold);
        continue;
      }
      if(friend&&r<9&&!g.aim)text(v.action,p.x,p.y-9,11,ally);
      const k=friend?1:-1;line(p.x-4,p.y+4*k,p.x,p.y,tone(v.side),2);line(p.x,p.y,p.x+4,p.y+4*k,tone(v.side),2);
    }
    if(!g.mounted&&g.nearby&&!u.dead&&!g.aim){
      const hint=touch?'点按载具图标进入':'[ E ]  '+(g.nearby===g.heli?'登上武装直升机':'登上'+armour[g.side]);
      rect(X-106,Y+56,212,34,ink);text(hint,X,Y+78,14,gold);
    }
    if(g.mounted&&!u.dead){
      const k=clamp(1-u.cd/(g.flying?.66:2.6),0,1);
      circle(X,Y,29,k<1?gold:ally,false,PI*2*k,2);
      text((g.flying?'离地 '+Math.round(u.alt)+' m':'数字火控')+'   '+Math.round(Math.abs(u.speed)*3.6)+' km/h',X,Y+57,12);
      const {lock,distance}=reticle(g);
      text(distance>=650?'650+ m':Math.round(distance)+' m',X+62,Y-16,12,ally);
      if(!g.coldLeft&&lock&&project(lock,1.36)){
        const d=clamp(3.2*h/(distance*2*Math.tan(cam.fov*PI/360)),21,94);
        for(const x of [-1,1])for(const y of [-1,1]){
          line(p.x+d*x,p.y+d*y,p.x+(d-10)*x,p.y+d*y,gold,2);
          line(p.x+d*x,p.y+d*y,p.x+d*x,p.y+(d-10)*y,gold,2);
        }
        text((lock.kind==='tank'?'轻坦':'步战车')+' 已锁定 · '+Math.ceil(100*lock.hp/lock.max)+'%',p.x,p.y-d-10,13,gold);
      }
    }
    if(g.flying&&!touch&&!g.coldLeft)text('对准装甲目标锁定    左键 导弹    空格 上升    C 下降    落地按 E 离机',X,h-50,13,gold);
    if(g.time<callUntil&&!u.dead){
      const y=h*(touch?.645:.806),w=small?178:219;
      rect(X-w/2,y-19,w,29,ink);
      text('队友',X-w/2+12,y,small?12:14,ally,'left');
      text(call,X+17,y,small?14:17,white);
    }
    if(msg&&g.time<until)text(msg,X,h*.724,small?13:17,gold);
    if(!touch&&!small){
      const action=g.mounted?(g.coldLeft?'火力锁定 · E 离开载具':'左键 开火'):
        g.airborne?'左键 飞踹':g.launcher?'左键 发射    滚轮 ↓ 步枪    自动装填':g.hasLauncher&&g.gunDrawn?'滚轮 ↑ 火箭    ↓ 近战    R 换弹':g.gunDrawn?'空格 跳跃    滚轮 ↓ 近战    R 换弹':'左键 连击    右键 大招    空格 跳跃';
      text((locked?'鼠标转向':'拖动转向')+'    WASD 移动    '+action+'    P 暂停',X,h-22,12,'#fcfdffdb');
    }
    const healthX=22,base=h-(small?24:41),size=small?22:32;
    text(g.mounted?'装甲':'✚',healthX,base,small?13:18,ally,'left');
    const margin=g.mounted?47:25;
    text(Math.ceil(u.hp),healthX+margin,base,size,white,'left',700);
    const bar=small?90:161;
    rect(healthX,base+9,bar,5,ink);rect(healthX,base+9,bar*u.hp/u.max,5,u.hp/u.max<.31?enemy:ally);
    const right=w-22;
    text(g.flying?'武装直升机':g.mounted?armour[g.side]:g.launcher?launcherName:g.gunDrawn?g.gun.names[g.side]:melee[u.meleeId].name,right,base-size-4,small?11:14,white,'right');
    text(g.kicking?'飞踹':!g.mounted&&!g.gunDrawn?(g.time-u.swing<Math.max(.68,u.beat)?moves[u.combo].name:'近战'):g.mounted&&!g.hot&&g.coldLeft?'锁定':g.mounted?(u.cd>0?u.cd.toFixed(1)+' s':'就绪'):g.launcher?(g.rocketLeft?g.rocketLeft.toFixed(1)+' s':'1 / 1'):u.reload>0?'换弹中':String(u.ammo).padStart(2,'0')+' / '+g.gun.mag,right,base,size,u.reload>0?gold:white,'right',700);
    if(!g.mounted&&g.launcher&&g.rocketLeft)rect(right-116,base+8,116*(1-g.rocketLeft/rocketReload),4,gold);
    if(u.reload)rect(right-116,base+8,116*(1-u.reload/g.gun.swap),4,gold);
    if(g.visit&&!g.mounted&&!touch)text('G  前往地标     H  隐藏界面',X,h-49,13,gold);
    if(u.dead){
      rect(0,0,w,h,g.loss?'#030a133d':'#030a1399');text('重新部署  '+Math.ceil(u.returnAt-g.time),X,g.loss?h*.79:Y,27);
    }
  }
  return {draw,resize,event:(tag,data,time)=>{
    if(tag==='hit'){hit=time+.22;kill=data;}
    if(tag==='start'){hit=-5;callUntil=-1;}
    if(tag==='charge'){call=data.line;callUntil=time+2.05;}
    if(tag==='message'||tag==='start'){msg=data;until=time+1.6;}
  }};
}
