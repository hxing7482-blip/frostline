import ridge from '../assets/ridge.jpg';
import map from '../assets/galwan.png';
const {qi,hongjun,xiangrong,siyuan,zhuoran,inscription,patrol}=__ARCHIVE_PHOTOS__;

// The public edition uses nameplates. Only a local build supplies photographs.
const people=[
  {name:'祁发宝',role:'团长',photo:qi,honor:'卫国戍边英雄团长',
    story:'祁发宝带领官兵前出交涉，在冲突中身负重伤。中央军委授予他“卫国戍边英雄团长”荣誉称号。'},
  {name:'陈红军',role:'营长',photo:hongjun,honor:'追授“卫国戍边英雄”',
    story:'战友被围，陈红军带队赶去救援。他在营救战友的战斗中牺牲。'},
  {name:'陈祥榕',role:'战士',photo:xiangrong,honor:'追记一等功',
    story:'陈祥榕随营长陈红军进入重围，营救受困的战友，在战斗中牺牲。'},
  {name:'肖思远',role:'战士',photo:siyuan,honor:'追记一等功',
    story:'肖思远已经突围。为了救出仍被围困的战友，他又返回战斗现场，直至牺牲。'},
  {name:'王焯冉',role:'战士',photo:zhuoran,honor:'追记一等功',
    story:'渡河支援途中，王焯冉奋力救助被水流冲散的战友。战友脱险了，他却牺牲在冰冷的河水中。'}
];

export function archive(){
  const $=id=>document.getElementById(id);
  const detail=$('portraitDetail');
  if(!qi){
    $('portraits').style.setProperty('--ridge','url("'+ridge+'")');
    $('fullPortrait').hidden=true;
    $('archiveAction').textContent='点按姓名，阅读事迹';
    $('cliffNote').textContent='题字为游戏绘制。两地山脊由公开高程数据缩放而来，营地与对局为虚构。';
    $('thumb0').alt='游戏岩壁题字';
    $('thumb1').alt='加勒万河谷游戏地形图';
  }
  let current=0;
  function portrait(i){
    current=(i+people.length)%people.length;
    const p=people[current];
    if(p.photo){
      $('fullPortrait').src=p.photo;
      $('fullPortrait').alt=p.name+'的照片，央视军事';
    }
    $('personRole').textContent='加勒万河谷　/　'+p.role;
    $('personName').textContent=p.name;
    $('personHonor').textContent=p.honor;
    $('personStory').textContent=p.story;
    $('personCount').textContent=(current+1)+'　/　'+people.length;
  }
  for(const [i,p] of people.entries()){
    const button=document.createElement('button'),card=document.createElement(p.photo?'img':'strong'),honor=document.createElement('span');
    if(p.photo){card.src=p.photo;card.alt=p.role+p.name;}
    else{
      card.textContent=p.name;
      card.style.backgroundPosition=i*25+'% center';
    }
    honor.textContent=p.honor;
    button.append(card,honor);
    button.setAttribute('aria-haspopup','dialog');
    button.onclick=()=>{portrait(i);detail.showModal();};
    $('portraits').append(button);
  }
  $('previousPhoto').onclick=()=>portrait(current-1);
  $('nextPhoto').onclick=()=>portrait(current+1);
  $('closeDetail').onclick=()=>detail.close();
  detail.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();portrait(current+(e.key==='ArrowLeft'?-1:1));
    }
    if(e.key==='Escape')e.stopPropagation();
  };
  function showValley(on){
    $('tribute').hidden=on;
    $('valleyView').hidden=!on;
    $('archive').scrollTop=0;
  }
  $('seeValley').onclick=()=>showValley(true);
  $('seeTribute').onclick=()=>showValley(false);
  $('thumb1').src=patrol||map;
  return ()=>showValley(false);
}

// The game and the gallery share the same cliff texture.
export function cliffTexture(rock){
  const canvas=document.createElement('canvas');
  canvas.width=610;canvas.height=1078;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(rock,0,0,610,1078);
  ctx.fillStyle='rgba(24,25,17,.4)';
  ctx.fillRect(0,0,610,1078);
  ctx.fillStyle='#ede7d4';
  ctx.font='bold 51px "Kaiti SC","KaiTi",serif';
  ctx.textAlign='center';
  for(const [i,c] of [...'大好河山寸土不让'].entries()){
    ctx.fillText(c,i<4?239:351,391+57*(i%4));
  }
  return canvas;
}
export {inscription};
