import {clamp} from './field.mjs';
export function controls(surface,touch,active,pause,chart){
  const pressed=new Set(),stick=surface.querySelector('#stick'),handle=stick.firstElementChild;
  const k={forward:0,right:0,fire:false,heavy:false,aim:false,run:false,lookX:0,lookY:0};
  let lift=null,vertical=0,look=null,move=null,shoot=null,slash=null,sx=0,sy=0,x=0,y=0,vx=0,vy=0,down=false,locked=false;
  const has=(n)=>Number(pressed.has(n));
  function reset(){
    pressed.clear();lift=null;vertical=0;look=move=shoot=slash=null;k.aim=k.fire=k.heavy=down=false;
    vx=vy=0;handle.style.transform='';
  }
  function sample(){
    k.forward=clamp(has('KeyW')-has('KeyS')+vy,-1,1);
    k.right=clamp(has('KeyD')-has('KeyA')+vx,-1,1);
    k.run=!!(has('ShiftLeft')||has('ShiftRight')||Math.abs(vy)>.88);
    k.lift=vertical+has('Space')-has('KeyC');
    k.fire=down;k.lookX=has('ArrowRight')-has('ArrowLeft');k.lookY=has('ArrowUp')-has('ArrowDown');
    return k;
  }
  function aim(dx,dy){
    const g=active();if(!g||g.hero.dead)return;
    const turn=(touch?.0042:.00233)/(k.aim&&(g.mounted||g.gunDrawn)?(g.mounted?3:g.zoom):1);
    g.player.yaw+=dx*turn;g.pitch-=dy*turn;
  }
  function lock(){
    if(!touch&&!document.pointerLockElement&&surface.requestPointerLock)
      surface.requestPointerLock()?.catch(()=>{});
  }
  document.addEventListener('pointerlockchange',()=>{
    const old=locked;locked=document.pointerLockElement===surface;
    if(old&&!locked&&active())pause();
  });
  document.addEventListener('mousemove',e=>{if(locked)aim(e.movementX,e.movementY);});
  surface.addEventListener('contextmenu',e=>e.preventDefault());
  function change(g,step,wrap=false){
    if(g.mounted||g.hero.dead)return;
    const slot=g.launcher?2:g.gunDrawn?1:0,last=g.hasLauncher?2:1;
    const next=wrap?(slot+1)%(last+1):clamp(slot+step,0,last);
    if(slot===next)return;
    down=k.fire=k.heavy=k.aim=false;
    g.switchWeapon(next>0,next===2);
  }
  surface.addEventListener('wheel',e=>{
    const g=active();
    if(!g||!e.deltaY||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    change(g,e.deltaY<0?1:-1);
  },{passive:false});
  function mount(g){
    const before=g.player;
    g.toggle();
    if(g.player!==before){
      down=k.fire=k.heavy=k.aim=false;
      shoot=slash=lift=null;vertical=0;
    }
  }
  function left(g){
    if(down)return;
    down=!g.airborne;
    g.attack();
  }
  function right(g){
    if(g.mounted||g.gunDrawn)k.aim=true;
    else if(!k.heavy){k.heavy=true;g.attack(true);}
  }
  surface.addEventListener('pointerdown',e=>{
    const g=active();if(!g||e.target.closest('#pauseKey,#chartKey'))return;
    // Pointer lock uses the window mousedown listener. Cancelling pointerdown suppresses it.
    if(e.pointerType==='mouse'&&locked)return;
    e.preventDefault();
    if(e.pointerType==='mouse'){
      if(e.button===2){right(g);return;}
      if(e.button!==0)return;
      left(g);look=e.pointerId;x=e.clientX;y=e.clientY;lock();return;
    }
    surface.setPointerCapture(e.pointerId);
    const key=e.target.closest('[data-key]')?.dataset.key;
    if(key==='escalate')change(g,1,true);
    else if(key==='up'&&!g.mounted)g.jump();
    else if(key==='up'||key==='down'){lift=e.pointerId;vertical=key==='up'?1:-1;}
    else if(key==='aim'){
      if(g.mounted||g.gunDrawn)k.aim=!k.aim;
      else {slash=e.pointerId;right(g);}
    }
    else if(key==='mount')mount(g);
    else if(key==='reload')g.load();
    else if(key==='fire'){shoot=e.pointerId;left(g);x=e.clientX;y=e.clientY;}
    else if(e.target.closest('#stick')){
      move=e.pointerId;const b=stick.getBoundingClientRect();sx=b.left+b.width/2;sy=b.top+b.height/2;
    }else{look=e.pointerId;x=e.clientX;y=e.clientY;}
  });
  surface.addEventListener('pointermove',e=>{
    if(!active()||locked)return;
    if(e.pointerId===move){
      const a=e.clientX-sx,b=e.clientY-sy,d=Math.max(41,Math.hypot(a,b));vx=a/d;vy=-b/d;
      handle.style.transform='translate('+vx*37+'px,'+(-vy*37)+'px)';
    }else if(e.pointerId===look||e.pointerId===shoot){
      aim(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY;
    }
  });
  function release(e){
    if(e.pointerId===lift){lift=null;vertical=0;}
    if(e.pointerId===move){vx=vy=0;move=null;handle.style.transform='';}
    if(e.pointerId===look)look=null;
    if(e.pointerId===shoot||e.button===0&&e.pointerType==='mouse'){down=false;shoot=null;}
    if(e.pointerId===slash||e.button===2){k.heavy=k.aim=false;slash=null;}
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  window.addEventListener('mouseup',e=>{if(e.button===0)down=false;if(e.button===2)k.aim=k.heavy=false;});
  window.addEventListener('mousedown',e=>{const g=active();if(locked&&g){if(e.button===0)left(g);if(e.button===2)right(g);}});
  window.addEventListener('keydown',e=>{
    const g=active();if(!g)return;
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    e.preventDefault();pressed.add(e.code);if(e.repeat)return;
    switch(e.code){
      case 'Space':g.jump();break;
      case 'KeyE':mount(g);break;
      case 'KeyP':case 'Escape':pause();break;
      case 'KeyR':g.load();break;
      case 'KeyQ':if(g.gunDrawn||g.mounted)k.aim=!k.aim;break;
      case 'KeyG':if(g.visit&&!g.mounted)g.landmark();break;
      case 'KeyH':if(g.visit)g.scenic=!g.scenic;break;
      case 'KeyM':chart();break;
    }
  });
  window.addEventListener('keyup',e=>pressed.delete(e.code));
  window.addEventListener('blur',()=>{if(active())pause();});
  return {sample,reset,lock};
}
