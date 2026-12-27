import {archive,cliffTexture,inscription} from './archive.mjs';
import {victoryScene,oathAt,cheerAt,endAt,pledge} from './victory.mjs';
import cheer from '../assets/cheer.wav';
import {melee,chop,moveStats} from './melee.mjs';
import * as T from 'three';
import {flag} from './mesh.mjs';
import {Match,scoreLimit} from './match.mjs';
import {weapons,optics,purchase,stock,launcherId,launcherName,rocketReload} from './gear.mjs';
import {world,textures,showroom,inspectSoldier} from './scene.mjs';
import {audio} from './effects.mjs';
import reactions from '../assets/reactions.wav';
import {controls} from './controls.mjs';
import {hud} from './hud.mjs';
import {sides,names} from './field.mjs';
import paint from '../assets/armour.jpg';
import crew from '../assets/crew-v2.jpg';
import china from '../assets/china.jpg';
import {chartView} from './chart.mjs';
import valley from '../assets/valley.jpg';
import ridge from '../assets/ridge.jpg';
import rock from '../assets/rock.jpg';
import ground from '../assets/ground.jpg';

const $=id=>document.getElementById(id);
const coarse=matchMedia('(pointer:coarse)').matches;
const surface=$('playing'),canvas=$('scene');
const showTribute=archive();
const side=0;
let region=0,page='deploy',kit=stock(),selection=0,drawer,renderer,art;
let g,worldView,paused=false,mode='',muted=false;
const sound=audio(reactions,cheer),overlay=hud($('hud'),coarse);
let messageId;
function notify(s){
  $('notice').textContent=s;$('notice').hidden=false;clearTimeout(messageId);
  messageId=setTimeout(()=>$('notice').hidden=true,2600);
}
const saveKey='frostline.inventory.v1';
function sync(persist=false){
  $('credits').textContent=kit.credits.toLocaleString('en-US');
  if(persist)try{localStorage.setItem(saveKey,JSON.stringify(kit));}
  catch{$('account').textContent='浏览器无法保存，积分与解锁仅在本页有效';}
}
try{
  const saved=JSON.parse(localStorage.getItem(saveKey));
  if(saved&&Number.isInteger(saved.credits)&&Array.isArray(saved.all)&&weapons[saved.gun]&&optics[saved.sight])kit=saved;
}catch{$('account').textContent='本地存储不可用，本局从初始装备开始';}
sync();
const counts=[...document.querySelectorAll('.forces input[type=range]')];
const troopCounts=()=>counts.map(el=>el.valueAsNumber);
const refreshCounts=()=>$('balance').textContent=troopCounts().join(' 对 ');
for(const slider of counts){
  const number=slider.previousElementSibling;
  slider.oninput=()=>{number.value=slider.value;refreshCounts();};
  number.oninput=()=>{
    // Let the range enforce its bounds without interrupting number entry.
    slider.value=Math.round(number.valueAsNumber||+slider.min);
    refreshCounts();
  };
  number.onchange=()=>slider.oninput();
  number.onkeydown=e=>{if(e.key==='Enter')number.blur();};
}
refreshCounts();
const pics={};
const images={crew,paint,valley,ridge,rock,ground};
if(inscription)images.inscription=inscription;
const assets=Promise.all(Object.entries(images).map(([id,url])=>{
  const img=new Image();pics[id]=img;img.src=url;return img.decode();
})).then(()=>{
  if(!inscription)pics.inscription=cliffTexture(pics.rock);
  $('thumb0').src=inscription||pics.inscription.toDataURL('image/jpeg',.88);
  if(!$('photo').hasAttribute('src'))selectImage('0');
  art=textures(pics);
});
$('hero0').src=china;$('map0').src=valley;$('map1').src=ridge;
function selectImage(id){
  const thumb=$('thumb'+id);
  $('photo').src=thumb.src;$('photo').alt=thumb.alt;choose('image',id);
}
document.querySelectorAll('.factions canvas').forEach((c,i)=>flag(c.getContext('2d'),i,c.width,c.height));
const input=controls(surface,coarse,()=>paused?null:g,pause,chart);
function resize(){
  overlay.resize();
  if(renderer){
    renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((coarse?1010000:2100000)/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
}
window.addEventListener('resize',resize);
function setup(){
  if(renderer)return true;
  const gl=canvas.getContext('webgl2',{alpha:true,powerPreference:'high-performance',antialias:!coarse});
  if(!gl){notify('未能启用 WebGL 2，请使用开启硬件加速的 Chrome 或 Safari');return false;}
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:!coarse});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setClearColor(0,0);resize();return true;
}
function choose(name,id){
  for(const b of document.querySelectorAll('[data-'+name+']')){
    const on=b.dataset[name]===String(id);b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on);
  }
}
function refreshKit(){
  const extra=selection===launcherId;
  const gun=selection<3?selection:kit.gun,lens=selection>2&&!extra?selection-3:kit.sight;
  const w=weapons[gun],s=optics[lens],owned=kit.all.includes(selection);
  const price=(selection<3?w:s).cost;
  const equipped=selection===kit.gun||selection===kit.sight+3;
  for(const [group,items,offset] of [['guns',weapons,0],['lenses',optics,3]]){
    $(group).replaceChildren(...items.map((d,j)=>{
      const index=j+offset,b=document.createElement('button');b.dataset.pick=index;
      b.textContent=offset?d.title:d.names[side];
      const label=document.createElement('small');label.textContent=(offset?kit.sight:kit.gun)===j?'已装备':kit.all.includes(index)?'已解锁':'⬡ '+d.cost;
      b.append(label);return b;
    }));
  }
  const add=document.createElement('button'),state=document.createElement('small');
  add.dataset.pick=launcherId;add.textContent='反坦克火箭';state.textContent=kit.launcher?'已加装':'免费加装';
  add.append(state);$('guns').append(add);
  choose('pick',selection);
  $('nickname').textContent=extra?launcherName:w.names[side];
  $('className').textContent=extra?'副武器　/　保留步枪与瞄具':sides[side]+'　/　'+w.type+'　·　'+s.title;
  const stats=extra?[['直击坦克','摧毁'],['弹容量','1 发'],['补弹','自动'],['装填',rocketReload+' s']]:[['伤害',w.power],['弹匣',w.mag+' 发'],['射速',Math.round(60/w.cool)+'/分'],['装填',w.swap+' s'],['放大',s.zoom+'×']];
  $('stats').innerHTML=stats.map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('');
  $('equip').disabled=!extra&&(equipped||(!owned&&kit.credits<price));
  $('equip').textContent=extra?(kit.launcher?'卸下火箭':'免费加装'):equipped?'已装备':owned?'装备':kit.credits<price?'积分不足':'购买并装备　'+price;
  drawer?.dispose();drawer=showroom(renderer,side,extra?launcherId:gun,lens);
}
let blade=2,explore=false,showMoves=true;
for(const [id,item] of melee.slice(0,-1).entries()){
  const button=document.createElement('button'),label=document.createElement('small');
  button.dataset.blade=id;button.textContent=item.name;label.textContent=item.type;
  button.append(label);$('handList').append(button);
}
function inspectMelee(){
  const item=melee[blade];
  choose('blade',blade);
  $('zone').textContent=names[region]+(explore?'　/　自由探索':'　/　'+$('balance').textContent);
  $('handType').textContent='0'+(blade+1)+'　/　'+item.type;
  $('handName').textContent=item.name;
  $('fight').textContent=explore?'开始探索':'进入战场';
  const first=moveStats(item,item.chain[0]);
  $('handStats').innerHTML=[['起手伤害',first.damage],['大招伤害',moveStats(item,chop).damage],['起手距离',first.reach.toFixed(1)+' m'],
    ['出招间隔',first.beat.toFixed(2)+' s']].map(([key,v])=>'<div><small>'+key+'</small><b>'+v+'</b></div>').join('');
  $('combos').textContent=(coarse?'按住连击 · 大招一击击倒 · 跳起后点飞踹':'左键连击　右键大招一击击倒　跳起后左键飞踹');
  $('stageMove').textContent='';
  $('showMoves').textContent=showMoves?'检视兵器':'演示连招';
  drawer?.dispose();
  drawer=showMoves?inspectSoldier(renderer,0,1,art,blade):showroom(renderer,side,blade,0,true);
}
let drag=null,figure=0,full=0;
function inspect(){
  choose('soldier',figure);choose('range',full);
  $('detail').textContent=figure<2?'头肩':'近景';
  $('whole').textContent=figure<2?'全身':'全景';
  drawer?.dispose();drawer=inspectSoldier(renderer,figure,full,art);
}
function inspectWeapon(on){
  $('arsenal').classList.toggle('closeup',on);
  $('inspectWeapon').setAttribute('aria-pressed',on);
  $('inspectWeapon').textContent=on?'返回配置':'放大检视';
  if(!on&&page==='arsenal')drawer?.zoom(0);
}
$('inspectWeapon').onclick=()=>inspectWeapon(!$('arsenal').classList.contains('closeup'));
$('viewer').onwheel=e=>{
  if(e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  if(!$('arsenal').classList.contains('closeup'))inspectWeapon(true);
  drawer.zoom(e.deltaY<0?1.1:.91);
};
for(const view of [$('viewer'),$('figure'),$('handView')]){
  view.onpointerdown=e=>{if(e.target.closest('button'))return;drag=e;view.setPointerCapture(e.pointerId);};
  view.onpointermove=e=>{if(drag!==null){drawer?.spin((e.clientX-drag.clientX)*.013,(e.clientY-drag.clientY)*.011);drag=e;}};
  view.onlostpointercapture=()=>drag=null;
}
function menu(which){
  const live=which==='arsenal'||which==='units'||which==='melee';
  if(live&&!art){assets.then(()=>menu(which));return;}
  if(live&&!setup())return;
  if(g){g=null;document.exitPointerLock?.();sound.pause();worldView.dispose();worldView=null;input.reset();}
  paused=false;mode='';$('veil').hidden=true;surface.hidden=true;$('menu').hidden=false;
  drawer?.dispose();drawer=null;page=which;
  document.body.className=page;
  canvas.hidden=!live;
  for(const el of document.querySelectorAll('main'))el.hidden=el.id!==page;
  choose('page',page);
  if(page==='arsenal'){selection=kit.gun;refreshKit();inspectWeapon(false);}
  if(page==='archive')showTribute();
  if(page==='melee')inspectMelee();
  if(page==='units'){figure=full=0;inspect();}
}
function event(tag,d){
  if(tag==='cut')worldView.fx.cut(d);
  if(tag==='collapse')worldView.fx.collapse(d);
  if(tag==='shot')worldView.fx.shot(d);
  if(tag==='boom')worldView.fx.burst(d,true);
  overlay.event(tag,d,g.time);sound.play(tag,d,g.player);
}
let last=0,pending=0;
function start(visit=false,landmark=false,flight=false){
  if(!setup())return;
  if(!art){notify('正在载入地形材质…');assets.then(()=>start(visit,landmark,flight));return;}
  sound.ready();sound.volume(!muted);input.reset();paused=false;mode='';
  if(worldView)worldView.dispose();
  drawer?.dispose();drawer=null;
  if(landmark){region=0;choose('map',0);}
  g=new Match(region,visit,event,kit.gun,kit.sight,blade,troopCounts(),kit.launcher);
  if(visit&&!landmark&&!flight)g.gunDrawn=false;
  if(landmark)g.landmark();
  if(flight){
    const v=g.heli;
    g.hero.x=v.x;g.hero.z=v.z;g.toggle();
    v.rpm=1;v.alt=124;v.y+=v.alt;v.yaw=v.body=region?-.66:-.27;g.pitch=-.61;
  }
  worldView=world(renderer,g,art,kit,coarse);
  document.body.className='game';page='game';canvas.hidden=false;
  $('menu').hidden=true;$('veil').hidden=true;$('notice').hidden=true;surface.hidden=false;
  document.activeElement?.blur();
  last=performance.now();pending=0;input.lock();
  overlay.event('start',visit?(landmark?'大好河山　寸土不让':'自由探索 · 北营地有空坦克可试射'):$('balance').textContent+' · 前 3 分钟仅限冷兵器 · 跳起后攻击可飞踹',0);
}
function panel(kind,title,desc,button){
  $('chart').hidden=kind!=='chart';
  mode=kind;$('veil').hidden=false;$('heading').textContent=title;
  $('hint').textContent=g?names[g.map.which]+'  /  '+sides[g.side]:'FROSTLINE  /  操作指南';
  $('info').innerHTML=desc;$('resume').textContent=button;$('back').hidden=kind==='help';
}
function help(){
  return '<p>前 3 分钟限用冷兵器。按住攻击可连招，跳起后点击攻击可飞踹。之后玩家或 NPC 可先开火，第一声枪响后全员换枪。6 分钟内先累计击败 '+(g?.limit??scoreLimit(troopCounts()))+' 人或结束时领先即胜。目标为人数较多一方的 4 倍。每名人员计 1，建筑和空车不计分。</p>'+
    (coarse?'<p>左摇杆移动，右侧滑动转向。点「步枪 / 火箭 / 近战」切换。近战点「大招」命中即可击倒一名敌兵。靠近载具点车形按钮，在直升机上按住升降键。地图按钮可标点。</p>':
    '<dl><dt>W A S D / Shift</dt><dd>移动、驾驶 / 冲刺</dd><dt>鼠标 / 方向键</dt><dd>转向与瞄准</dd><dt>滚轮 ↑ / ↓</dt><dd>近战 ⇄ 步枪 ⇄ 已加装的火箭</dd><dt>左键</dt><dd>连击、空中飞踹或开火</dd><dt>右键</dt><dd>近战大招击倒一人，持枪或驾驶时瞄准</dd><dt>Q / R</dt><dd>瞄准 / 换弹</dd><dt>E</dt><dd>上下车、登机、落地离机</dd><dt>空格 / C</dt><dd>步兵跳跃，直升机升高 / 降低</dd><dt>M / P</dt><dd>全图标点 / 暂停</dd><dt>G / H</dt><dd>探索前往地标 / 隐藏界面</dd></dl>')+
    '<p>南营地有轻坦，继续向南可达停机坪。前三分钟结束后，轻坦可碾压敌兵。武器配置可加装肩扛火箭，步枪再向上滚一格切换。肩射或直升机火箭直击可一发摧毁坦克。自由探索可对北营地的空坦克试射。</p>';
}
function chart(){
  if(!g||paused)return;
  paused=true;input.reset();sound.pause();document.exitPointerLock?.();
  panel('chart',names[g.map.which],' <p>点击标记目的地，再点同处取消。白色箭头是你，蓝色为队友。</p>','返回现场');
  chartView($('chart'),g);
}
$('chart').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect();
  const x=(e.clientX-r.x)/r.width*960-480,z=(e.clientY-r.y)/r.height*1200-600;
  g.pin=g.pin&&Math.hypot(g.pin.x-x,g.pin.z-z)<24?null:{x,z,y:g.map.height(x,z)};
  chartView($('chart'),g);
};
function pause(){
  if(!g||paused)return;
  paused=true;input.reset();sound.pause();document.exitPointerLock?.();
  panel('pause','行动暂停',help(),'继续行动');
}
let ceremonyTime;
function finish(){
  paused=true;input.reset();document.exitPointerLock?.();
  const [ours,theirs]=g.score;
  const reward=80+(ours>theirs?120:0)+g.kills*12+Math.floor(ours/3);
  kit.credits+=reward;sync(true);g.reward=reward;
  const living=g.units.filter(u=>u.kind==='foot'&&u.side===g.side&&!u.dead);
  if(ours<=theirs||!living.length){results();return;}
  mode='victory';surface.hidden=true;ceremonyTime=0;
  sound.play('gather');
  worldView.dispose();
  worldView=victoryScene(renderer,living,art,coarse);
  $('rollCall').textContent='加勒万河谷　/　'+living.length+' 人归队';
  $('victory').hidden=false;
  last=performance.now();
}
function ceremony(ms){
  const prev=ceremonyTime;
  const t=ceremonyTime+=clampTime((ms-last)/1000);last=ms;
  if(t>=endAt){results();return;}
  worldView.render(t);
  const caption=t<oathAt?'全体集合':t<oathAt+1.35?'我宣誓！':t<cheerAt?pledge:'行动胜利';
  if($('oath').textContent!==caption)$('oath').textContent=caption;
  if(prev<oathAt&&t>=oathAt)sound.speak('我宣誓！'+pledge);
  if(prev<cheerAt&&t>=cheerAt)sound.play('cheer');
}
function results(){
  $('victory').hidden=true;sound.pause();
  const [ours,theirs]=g.score,reward=g.reward;
  panel('end',ours===theirs?'双方平局':ours>theirs?'行动胜利':'行动失利','<h2>'+ours+'　/　'+theirs+'</h2><p>中方累计击败　/　印方累计击败</p><p>个人击败 '+g.kills+'　·　重新部署 '+g.deaths+'　·　获得 '+reward+' 积分</p>','再来一局');
}
function resume(){
  if(mode==='end'){explore=false;menu('melee');return;}
  $('veil').hidden=true;mode='';
  if(!g)return;
  sound.ready();input.reset();input.lock();last=performance.now();paused=false;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(mode==='victory'){if(d.click==='skip')results();return;}
  if(d.page){menu(d.page);return;}
  if(d.map){region=+d.map;choose('map',region);}
  if(d.soldier){figure=+d.soldier;full=Number(figure>=2);inspect();}
  if(d.range){full=+d.range;inspect();}
  if(d.blade){blade=+d.blade;inspectMelee();}
  if(d.pick){selection=+d.pick;refreshKit();}
  if(d.image)selectImage(d.image);
  switch(d.click){
    case 'flight':start(true,false,true);break;
    case 'chart':chart();break;
    case 'start':case 'visit':explore=d.click==='visit';menu('melee');break;
    case 'moves':showMoves=!showMoves;inspectMelee();break;
    case 'fight':start(explore);break;
    case 'cliff':start(true,true);break;
    case 'help':panel('help','操作说明',help(),'明白了');break;
    case 'pause':pause();break;
    case 'resume':resume();break;
    case 'mute':muted=!muted;sound.volume(!muted);$('speaker').setAttribute('href',muted?'#muted':'#volume');notify(muted?'已静音':'已开启音效');break;
    case 'fullscreen':
      if(document.fullscreenElement)document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen();
      else notify('当前浏览器未开放网页全屏，可横屏游玩');break;
    case 'equip':
      if(purchase(kit,selection)){sync(true);refreshKit();notify('装备已更新');}
      break;
  }
});
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(mode==='victory'&&(e.code==='Escape'||e.code==='Space')){e.preventDefault();results();}
  else if(mode==='chart'&&(e.code==='Escape'||e.code==='KeyM')&&!e.defaultPrevented)resume();
  else if(mode==='help'&&e.code==='Escape')resume();
  else if(mode==='pause'&&e.code==='KeyP'&&paused&&e.defaultPrevented===false)resume();
  else if(page==='arsenal'&&e.code==='Escape'&&$('arsenal').classList.contains('closeup'))inspectWeapon(false);
  else if(!g&&e.code==='Escape'&&page!=='deploy')menu('deploy');
});
const buttons=Object.fromEntries([...document.querySelectorAll('[data-key]')].map(b=>[b.dataset.key,b]));
const sightIcon=buttons.aim.innerHTML;
function touchButtons(){
  buttons.fire.textContent=g.airborne?'飞踹':g.mounted&&g.coldLeft?'锁定':g.mounted||g.gunDrawn?'开火':'连击';
  buttons.escalate.hidden=g.mounted||!!g.coldLeft;
  buttons.escalate.textContent=!g.gunDrawn?'步枪':g.hasLauncher&&!g.launcher?'火箭':'近战';
  buttons.up.hidden=g.mounted&&!g.flying;
  buttons.down.hidden=!g.flying;
  buttons.up.classList.toggle('jump',!g.mounted);
  buttons.up.textContent=g.flying?'升':'跳跃';
  buttons.reload.hidden=g.mounted||!g.gunDrawn||g.launcher;
  const chop=!g.mounted&&!g.gunDrawn;
  if(chop!==(buttons.aim.textContent==='大招'))buttons.aim.innerHTML=chop?'大招':sightIcon;
}
function animate(ms){
  requestAnimationFrame(animate);
  if(mode==='victory'){ceremony(ms);return;}
  if(page==='units'&&drawer)drawer.draw(ms*.001,$('figure').getBoundingClientRect());
  else if(page==='melee'&&showMoves&&drawer){
    const label=drawer.draw(ms*.001,$('handView').getBoundingClientRect());
    if($('stageMove').textContent!==label)$('stageMove').textContent=label;
  }
  else if(drawer){
    const r=$(page==='melee'?'handView':'viewer').getBoundingClientRect();
    drawer.draw(ms*.001,{x:(r.x+r.width*.5)/innerWidth,y:(r.y+r.height*.54)/innerHeight,w:r.width/innerHeight,h:r.height/innerHeight});
  }
  if(!g||paused)return;
  const dt=clampTime((ms-last)/1000);last=ms;pending+=dt;
  const keys=input.sample();
  while(pending>=1/45){g.step(1/45,keys);pending-=1/45;}
  if(coarse)touchButtons();
  worldView.render(dt);overlay.draw(g,worldView.cam,!!document.pointerLockElement);sound.tick(g);
  if(g.end)finish();
}
const clampTime=t=>Math.min(.15,Math.max(t,0));
menu('deploy');
requestAnimationFrame(animate);
