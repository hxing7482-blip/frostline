import * as T from 'three';
import {Kit,vec,canvasMap} from './mesh.mjs';
import {dist} from './field.mjs';
import {chop} from './melee.mjs';

export function ballistics(scene,map){
  const haze=canvasMap(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,62);
    grad.addColorStop(0,'#ffffffed');grad.addColorStop(.36,'#ffffff88');grad.addColorStop(1,'#ffffff00');
    c.fillStyle=grad;c.fillRect(0,0,128,128);
  });
  const live=[],rod=new T.CylinderGeometry(.021,.012,1,5);
  const bright=[0xffe8a1,0xff914e].map(color=>new T.MeshBasicMaterial({color}));
  const up=vec(0,1,0);
  const flash=new T.PointLight(0xffab54,0,12);scene.add(flash);
  const dust=canvasMap(128,128,c=>{
    const pixels=c.createImageData(128,128);
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const i=(y*128+x)*4,r=Math.hypot(x-64,y-64)/64;
      const noise=Math.sin(x*.21+Math.sin(y*.11)*4)+Math.sin(y*.33+x*.25)+Math.cos(x*.65-y*.51);
      pixels.data.set([255,255,255,Math.max(0,1-r*r*1.37+noise*.081)**1.4*212],i);
    }
    c.putImageData(pixels,0,0);
  });
  const chunks=new T.BoxGeometry(),frag=[0x5e574b,0x93806a,0x383736,0x796f5d].map(color=>new T.MeshStandardMaterial({color}));
  const embers=new T.MeshBasicMaterial({color:0xffc563});
  let trail=0;
  function cloud(pos,speed,scale,life,fire,tint){
    const m=new T.Sprite(new T.SpriteMaterial({map:fire?haze:dust,color:tint??(fire?0xff8129:0x928271),
      transparent:true,depthWrite:false,blending:fire?T.AdditiveBlending:T.NormalBlending}));
    m.material.rotation=Math.random()*6.28;m.position.copy(pos);scene.add(m);live.push({m,speed,life,age:0,scale,fire});
  }
  const drops=[],drop=new T.Object3D(),axis=vec();
  const blood=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial(),112);
  const reds=[0x640b11,0xa81515,0x8e1113,0x440912].map(c=>new T.Color(c));
  blood.name='blood';blood.count=0;blood.frustumCulled=false;scene.add(blood);
  function cut({x,y,z,a,side,strong,rise}){
    const origin=vec(x,y,z),s=Math.sin(a),c=Math.cos(a);
    cloud(origin,vec(.78*side*c,.25,.78*side*s),.61,.226,false,0x730815);
    for(let i=0;i<(strong?31:21);i++){
      const f=Math.random(),across=side*(.53+f*2.77)+Math.random()*2.44-1.22;
      const out=.32+Math.random()*1.31,dy=Math.random()*2.85+(rise?.86:strong?-1.68:-.62);
      const v=vec(c*across-s*out,dy,s*across+c*out);
      drops.push({p:origin.clone().addScaledVector(v,.024),v,r:.008+Math.random()*.013,
        tint:reds[i%4],life:.255+Math.random()*.242,age:0});
    }
    if(drops.length>112)drops.splice(0,drops.length-112);
  }
  function spatter(dt){
    blood.count=0;
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];d.age+=dt;
      if(d.age>=d.life){drops.splice(i,1);continue;}
      d.v.y-=dt*12.6;d.p.addScaledVector(d.v,dt);
      const r=d.r*(1-(d.age/d.life)**2);
      drop.position.copy(d.p);
      drop.scale.set(r,r*(1+d.v.length()*.93),r);
      drop.quaternion.setFromUnitVectors(up,axis.copy(d.v).normalize());
      drop.updateMatrix();blood.setMatrixAt(blood.count,drop.matrix);blood.setColorAt(blood.count++,d.tint);
    }
    if(blood.count)blood.instanceMatrix.needsUpdate=blood.instanceColor.needsUpdate=true;
  }
  function debris(p,count,building){
    for(let i=0;i<count;i++){
      const hot=!building&&i%3===0,m=new T.Mesh(chunks,hot?embers:frag[i%4]);
      const a=Math.random()*6.28,r=3+Math.random()*11,w=building?.16+Math.random()*.85:.037+Math.random()*.15;
      m.position.set(p.x+(building?(Math.random()-.5)*5:0),p.y+Math.random(),p.z+(building?(Math.random()-.5)*5:0));
      m.scale.set(hot?.037:w,hot?.44:w*.44,w*.69);scene.add(m);
      live.push({m,speed:vec(Math.sin(a)*r,5+Math.random()*12,Math.cos(a)*r),life:hot?.64:2.64,age:0,gravity:true});
    }
  }
  function burst(location,big){
    const p=vec(location.x,location.y+.12,location.z);
    if(!big){cloud(p,vec(0,.91,0),.67,.47,false);return;}
    flash.position.copy(p);flash.position.y+=1;flash.intensity=1450;
    cloud(p,vec(0,1.5,0),9,.22,true,0xffedd5);
    for(let i=0;i<34;i++){
      const a=i*2.4,r=2+Math.random()*6,fire=i<13,low=i>=23;
      const v=vec(Math.sin(a)*r,low?.5:3+Math.random()*9,Math.cos(a)*r);
      if(low)v.multiplyScalar(location.radius?location.radius*.18:2.45);
      cloud(p,v,fire?3+Math.random()*5:low?6:8,fire?.32+Math.random()*.53:low?2.43:4.26,fire,
        fire?i%2?0xff6525:0xffb636:low?0xb29873:i%2?0x413c38:0x69645e);
    }
    debris(p,39,false);
  }
  function collapse(b){
    const p=vec(b.x,b.y+b.h*.38,b.z);
    debris(p,41,true);
    for(let i=0;i<16;i++)cloud(p,vec(Math.cos(i)*8,Math.random()*4,Math.sin(i)*8),8,4.7,false,0xaea18b);
    const rubble=new T.InstancedMesh(chunks,frag[1],30),dummy=new T.Object3D();
    for(let i=0;i<30;i++){
      dummy.position.set(b.x+(Math.random()-.5)*b.w*2.18,0,b.z+(Math.random()-.5)*b.d*2.18);
      dummy.position.y=map.height(dummy.position.x,dummy.position.z);
      dummy.rotation.set(Math.random()*.29,Math.random()*5,.23);
      dummy.scale.set(.35+Math.random()*1.33,.1+Math.random()*.27,.55+Math.random()*1.12);
      dummy.updateMatrix();rubble.setMatrixAt(i,dummy.matrix);
    }
    rubble.receiveShadow=true;scene.add(rubble);
    live.push({m:b.model,fall:b,life:.98,age:0});
  }
  const rocketBody=new T.Group(),kit=new Kit();
  kit.tube(0,0,0,.084,1.16,0x979981,'z',12);
  kit.tube(0,0,.642,.084,.18,0x303636,'z',12,.018);
  kit.tube(0,0,.362,.089,.07,0xeab24d,'z');
  for(const rot of [0,Math.PI/2])kit.box(0,0,-.42,.41,.022,.22,0x363e3d,0,0,0,rot);
  kit.finish(rocketBody);
  const flare=new T.Mesh(new T.ConeGeometry(.096,.63,8),bright[0]);
  flare.rotation.x=-Math.PI/2;flare.position.z=-.89;rocketBody.add(flare);
  function shot({a,b,mech,u,impact,player,flight,rocket}){
    if(rocket){
      const m=rocketBody.clone();m.position.copy(a);scene.add(m);
      live.push({m,rocket,age:0,smoke:0});
      cloud(m.position,vec(0,.3,0),1.2,.137,true,0xffdc86);
      return;
    }
    const p=vec(a.x,a.y,a.z),d=vec(b.x,b.y,b.z).sub(p);
    const m=new T.Mesh(rod,bright[u.side]);
    m.position.copy(p);m.quaternion.setFromUnitVectors(up,d.clone().normalize());
    m.scale.set(mech?2:1,Math.min(d.length()*.17,mech?7:3),mech?2:1);
    scene.add(m);
    const duration=flight||Math.min(.27,.046+d.length()*.0015);
    live.push({m,speed:d.multiplyScalar(1/duration),life:duration,age:0});
    if(!player||mech)cloud(p,vec(0,.3,0),mech?3.27:.47,.13,true,0xffd473);
    if(mech)cloud(p,vec(0,1,0),2.72,1.15,false);
    if(impact&&!mech)burst(b,false);
  }
  function burn(x,y,z,flame,heavy){
    const p=vec(x+(Math.random()-.5)*.76,y,z+(Math.random()-.5)*.97);
    const f=heavy?1:.58;
    cloud(p,vec(1.74,3.45+Math.random()*2,-.58),f*(3.5+Math.random()*3.9),heavy?4.6:2.51,false,
      flame?Math.random()>.45?0x241f1d:0x403635:0x625f58);
    if(!flame)return;
    for(let i=0;i<3;i++){
      cloud(p,vec(Math.random()-.2,3+Math.random()*3,Math.random()-.5),f*(1.27+Math.random()*1.79),
        .18+Math.random()*.54,true,i?0xff5316:0xffbe53);
    }
  }
  function update(dt,g){
    if(drops.length)spatter(dt);
    trail-=dt;
    if(trail<0){
      trail=.093;
      for(const w of g.wrecks){
        const age=g.time-w.land;
        if(age>50||dist(w,g.player)>330)continue;
        const y=w.landed?w.y+w.h*.63:w.startY+1.55-7.4*(g.time-w.born)**2;
        if(age<22||Math.random()<.41)burn(w.x,y,w.z,age<22,true);
      }
      for(const v of g.units){
        if(v.kind==='foot'||v.dead)continue;
        const r=dist(v,g.player),fraction=v.hp/v.max;
        if(fraction<.66&&r<330){
          const tail=v.kind==='heli'?1:2.27;
          burn(v.x-Math.sin(v.body)*tail,v.y+(v.kind==='heli'?2.42:1.67),v.z+Math.cos(v.body)*tail,fraction<.34,false);
        }
        if(r>98)continue;
        if(v.kind==='heli'&&v.rpm>.5&&v.alt<8){
          const a=Math.random()*6.28;
          cloud(vec(v.x,g.map.height(v.x,v.z)+.22,v.z),vec(Math.sin(a)*18,1,Math.cos(a)*18),5.6,1.6,false,0xc3ad90);
        }else if(v.kind!=='heli'&&Math.abs(v.speed)>3){
          for(const j of [-1,1])cloud(vec(v.x-2.9*Math.sin(v.body)+j*1.42*Math.cos(v.body),v.y+.21,
              v.z+2.9*Math.cos(v.body)+j*1.42*Math.sin(v.body)),vec(j,1.04,.6),2.86,1.51,false,0xb89d7f);
        }
      }
    }
    flash.intensity*=Math.exp(-dt*10);
    for(let j=live.length-1;j>=0;j--){
      const a=live[j];a.age+=dt;
      if(a.rocket){
        const {pos,done}=a.rocket;
        if(done){scene.remove(a.m);live.splice(j,1);continue;}
        if(!a.m.position.equals(pos)){
          a.m.lookAt(pos.x,pos.y,pos.z);a.m.position.copy(pos);
          if(a.age>=a.smoke){
            a.smoke=a.age+.031;
            cloud(a.m.position,vec(0,.43,0),1.51,.72,false,0xd3ccc0);
            cloud(a.m.position,vec(),.75,.079,true,0xffa145);
          }
        }
        continue;
      }
      if(a.fall){
        a.m.position.y=a.fall.y-a.fall.h*(a.age**1.7);
        a.m.rotation.z=.23*a.age;a.m.scale.y=Math.max(.06,1-a.age*.78);
        if(a.age>=a.life){a.m.visible=false;live.splice(j,1);}
        continue;
      }
      if(a.gravity){
        a.speed.y-=19*dt;a.m.rotation.x+=dt*9;a.m.rotation.z+=dt*5;
        if(a.m.position.y<map.height(a.m.position.x,a.m.position.z)-.12)a.age=a.life;
      }
      if(a.age>=a.life){
        scene.remove(a.m);if(a.scale)a.m.material.dispose();live.splice(j,1);continue;
      }
      a.m.position.addScaledVector(a.speed,dt);
      if(a.scale){
        const t=a.age/a.life;a.m.material.opacity=(1-t)*(a.fire?.9:.63);
        a.m.scale.setScalar(a.scale*(.27+1.27*t));a.speed.multiplyScalar(Math.exp(-dt*1.36));
      }
    }
  }
  return {shot,burst,collapse,cut,update};
}

// Synthesized effects respond to the distance of each event.
export function audio(reactions,cheer){
  let ctx,buffer,output,motor,engine,voices,crowd,cheering,lastCry=-1;
  const synth=window.speechSynthesis;
  let line,enabled=true;
  function stopSpeech(){
    if(!line)return;
    line.onend=line.onerror=null;
    synth.cancel();line=null;
  }
  function speak(words,charge=false,range=0){
    if(!enabled||!synth||synth.speaking||synth.pending)return;
    // Web Speech does not expose gender. Never hand the oath or a call to the default voice.
    const local=synth.getVoices().filter(v=>v.localService&&/^zh(?:[-_](?:CN|Hans)(?:[-_]CN)?)?$/i.test(v.lang));
    const voice=local.find(v=>/^(?:Rocko|Reed)(?:$|[\s(])/i.test(v.name))
      ||local.find(v=>/^(?:Eddy|Grandpa|Microsoft (?:Kangkang|康康|Yunxi|云希|Yunyang|云扬))(?:$|[\s(])/i.test(v.name));
    if(!voice)return;
    line=new SpeechSynthesisUtterance(words);
    line.voice=voice;line.lang=voice.lang;
    line.rate=charge?1.13:.92;
    line.pitch=charge?1:.95;
    line.volume=charge?1-range/50:1;
    line.onend=line.onerror=()=>{line=null;};
    synth.speak(line);
  }
  function ready(){
    synth?.getVoices();
    if(!window.AudioContext)return;
    if(ctx){ctx.resume();return;}
    ctx=new AudioContext();output=ctx.createGain();output.gain.value=.44;output.connect(ctx.destination);
    ctx.decodeAudioData(reactions.buffer).then(sound=>{voices=sound;},
      err=>console.warn('受击音效解码失败',err));
    if(cheer)ctx.decodeAudioData(cheer.buffer).then(sound=>{crowd=sound;},
      err=>console.warn('欢呼音效解码失败',err));
    buffer=ctx.createBuffer(1,2*ctx.sampleRate,ctx.sampleRate);
    const d=buffer.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const air=ctx.createBufferSource();air.buffer=buffer;air.loop=true;
    const wind=ctx.createBiquadFilter();wind.frequency.value=455;
    const level=ctx.createGain();level.gain.value=.19;
    air.connect(wind).connect(level).connect(output);air.start();
    motor=ctx.createOscillator();motor.type='triangle';motor.frequency.value=48;
    engine=ctx.createGain();engine.gain.value=0;motor.connect(engine).connect(output);motor.start();
  }
  function impulse(hz,time,level,wait=0,tone=false){
    const t=ctx.currentTime+wait,f=ctx.createBiquadFilter(),gain=ctx.createGain();
    const src=tone?ctx.createOscillator():ctx.createBufferSource();
    if(tone){
      src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(hz*.27,t+time);
    }else src.buffer=buffer;
    f.frequency.value=hz*1.46;gain.gain.setValueAtTime(level,t);gain.gain.exponentialRampToValueAtTime(.001,t+time);
    src.connect(f).connect(gain).connect(output);src.start(t);src.stop(t+time);
  }
  function play(tag,data,player){
    if(tag==='charge'){speak(data.line,true,data.range);return;}
    if(tag==='gather'||tag==='cheer')stopSpeech();
    if(!ctx)return;
    if(tag==='gather')engine.gain.value=0;
    else if(tag==='cheer'&&crowd){
      cheering=ctx.createBufferSource();cheering.buffer=crowd;
      cheering.connect(output);cheering.start();
    }else if(tag==='shot'){
      const volume=data.player?.80:.26/(1+dist(player,data.u)*.052);
      impulse(3400,.119,volume);impulse(data.mech?146:245,.26,volume*1.05,0,true);
      impulse(710,.51,volume*.58,.075);
    }else if(tag==='swing'){
      const v=.32/(1+dist(data.u,player)*.22);
      impulse([1280,1090,764,1590,588,910,322,1040,650,1450][data.u.combo],.19,v);
      if(data.hit){impulse(data.u.combo===6?76:109,.17,v*(data.u.combo>=4?2:1.57),.04,true);impulse(410,.16,v,.04);}
      if(data.hit&&data.u===player&&data.u.combo===chop&&voices){
        // Four equal-length performances. Never play the same one twice in a row.
        lastCry=(lastCry+1+Math.floor(Math.random()*(lastCry<0?4:3)))%4;
        const cry=ctx.createBufferSource(),length=voices.duration/4;
        cry.buffer=voices;cry.connect(output);
        cry.start(ctx.currentTime+.025,lastCry*length,length);
      }
    }else if(tag==='collapse'){
      impulse(320,1.7,.65,.27);impulse(905,1.29,.42,.48);
    }else if(tag==='boom'){
      const g=1.15/(1+dist(player,data)*.024);
      impulse(137,1.13,g,0,true);impulse(445,1.8,2.13*g);impulse(3540,.24,g);
    }else if(tag==='hit')impulse(1640,.08,.28,0,true);
    else if(tag==='hurt')impulse(214,.38,.41,0,true);
    else if(tag==='reload'){impulse(1610,.13,.36);impulse(1970,.12,.42,.67);impulse(2130,.075,.29,1.12);}
  }
  function pause(){
    stopSpeech();
    if(cheering){cheering.stop();cheering=null;}
    ctx?.suspend();
  }
  function volume(on){
    enabled=on;
    if(!on)stopSpeech();
    if(output)output.gain.value=on?.44:0;
  }
  return {ready,play,pause,volume,speak,
    tick:g=>{if(!ctx)return;engine.gain.value=g.mounted?.147:0;motor.frequency.value=g.flying?33+12*g.player.rpm+Math.sin(g.time*58)*5:44+Math.abs(g.player.speed)*4.8;}};
}
