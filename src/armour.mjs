import {runningGear} from './running-gear.mjs';
import * as T from 'three';
import {Kit,PI,camo,patch,plain} from './mesh.mjs';
const charcoal=0x202322,iron=0x484943,steel=0x666962,glass=0x273d45,black=0x111516;
export function vehicle(side,ifv){
  const body=new T.Group(),k=new Kit(),turret=new T.Group(),gun=new T.Group();
  const track=side?0x817454:0x565d4b;
  runningGear(body,track);
  const top=ifv?1.87:1.61;
  turret.position.set(0,top,ifv?-.48:-.22);turret.name='turret';body.add(turret);
  gun.name='gun';gun.position.set(0,ifv?.39:.56,0);turret.add(gun);
  const skin=0xe6e1d7;
  // Sloped glacis and driver station.
  for(let j=-3;j<=3;j++){
    const x=.304*j;
    k.box(x,1.367,-2.971,.295,.115,1.07,skin,.017,-.421);
    k.box(x,1.555,-2.542,.291,.102,.368,skin,.018,-.42);
  }
  k.box(-.61,top+.024,-1.954,.657,.119,.52,skin,.064);
  if(ifv){
    for(let j=-2;j<=2;j++)k.box(.48*j,top+.072,.86,.449,.12,1.271,skin,.041);
    k.box(0,1.178,3.27,1.73,1.239,.214,skin,.04);
  }
  k.shell([[.36,1.12,-2.72,2.89,.33],[1.04,1.54,-3.5,3.25,.23],
    [top,1.45,ifv?-2.5:-2.26,3.11,.26]],skin);
  for(const s of [-1,1]){
    k.box(s*1.46,1.31,-.08,.76,.21,6.52,skin,.036);
    for(let n=0;n<7;n++){
      k.box(1.782*s,1.05,n*.877-2.67,.108,.617,.861,n%3?0xd9d8cc:skin,.02,0,0,s*.096);
      k.box(1.688*s,1.45,n*.877-2.67,.361,.179,.832,skin,.025);
    }
  }
  k.finish(body,camo[side],.326);
  for(const x of [-.81,-.6,-.39]){
    k.box(x,top+.137,-2.11,.195,.127,.199,iron,.012);
    k.box(x,top+.15,-2.211,.156,.061,.026,0x304949);
    k.box(x,top+.17,-2.227,.141,.009,.008,0x819b90);
  }
  for(let j=-3;j<=3;j++)for(const side of [-1,1]){
    k.tube(j*.304+.088*side,1.586,-2.63,.014,.039,steel,'y',6);
    k.tube(j*.304+.088*side,1.311,-3.259,.015,.039,steel,'y',6);
  }
  k.box(0,1.52,-2.808,1.713,.048,.081,iron,.007,-.38);
  k.box(0,.497,.016,2.33,.27,5.73,charcoal);
  for(const s of [-1,1]){
    const x=1.393*s;
    for(const a of [-1,1]){
      k.link([x+a*.206,1.33,-3.339],[x+a*.206,1.594,-3.402],.023,iron);
      k.link([s*.89+a*.105,.88,-3.31],[s*.89+a*.04,.794,-3.525],.048,steel);
    }
    k.link([x-.214,1.59,-3.4],[x+.214,1.59,-3.4],.024,iron);
    k.link([x-.204,1.436,-3.474],[x+.204,1.436,-3.474],.012,iron);
    k.link([s*.84,.794,-3.525],[s*.94,.794,-3.525],.052,iron);
    k.tube(s*.741,.931,-3.458,.026,.61,iron,'x');
    for(let j=0;j<9;j++)k.tube(s*(.50+.06*j),.931,-3.46,.032,.013,steel,'x',8);
    k.box(x,1.03,-3.313,.68,.72,.066,charcoal,.033,-.064);
    k.box(x,1.422,-3.269,.362,.221,.241,iron,.033);
    k.tube(x,1.42,-3.401,.085,.06,0xdacba2,'z');
    k.tube(x,1.42,-3.441,.058,.032,0xeee8c9,'z');
    k.box(x,1.21,3.236,.312,.14,.081,0x8e3320,.013);
    for(let n=0;n<7;n++)k.box(s*1.846,1.172,n*.877-2.672,.051,.073,.485,iron);
    for(let n=0;n<10;n++)k.box(s*.58,top+.045,1.83+n*.119,.972,.087,.069,iron);
    k.tube(.88*s,top+.046,1.613,.082,.097,steel);
    k.box(s*.84,1.042,3.262,.261,.14,.13,steel,.013);
    for(let j=0;j<5;j++){
      k.box(.71*s,.91+j*.096,3.256,.74,.047,.067,black);
      k.box(.71*s,.93+j*.096,3.286,.74,.023,.061,steel);
    }
    for(let j=0;j<7;j++){
      const panelZ=j*.877-2.67;
      for(const offset of [-.31,.31])k.tube(s*1.844,1.2,panelZ+offset,.031,.038,steel,'x',7);
      k.box(s*1.529,1.568,panelZ,.41,.062,.054,iron);
    }
    k.link([s*.76,.827,3.25],[s*.59,.692,3.36],.04,steel);
    k.link([s*.59,.692,3.36],[s*.43,.837,3.25],.04,steel);
    k.box(s*1.4,.736,3.21,.592,.73,.112,0x34342e,.026);
    k.box(s*1.355,1.32,3.267,.245,.058,.028,0xd99b4f);
    for(let i=0;i<7;i++){
      const z=i*.877-2.67;
      for(const t of [-1,1])k.box(s*1.845,1.36,z+t*.27,.064,.083,.145,steel,.012);
      k.box(s*1.83,.842,z,.05,.112,.857,0x393934);
      k.box(s*1.845,.98,z,.016,.034,.67,track);
    }
    patch(body,side,s*1.884,1.009,-.915,.462,s*PI/2);
  }
  k.finish(body);
  const w=ifv?.93:side?1.27:1.48,h=ifv?.695:side?1.092:.971;
  const shape=ifv?[[.01,.81,-.79,.99,.21],[.26,1,-1.08,1.31,.23],[h,.68,-.74,.91,.24]]:
    side?[[.04,1.11,-1.27,1.31,.48],[.38,w,-1.56,1.64,.53],[.88,1.18,-1.29,1.54,.54],[h,.97,-.89,1.41,.47]]:
      [[.04,1.34,-1.36,1.45,.35],[.36,w,-1.86,1.86,.62],[.61,1.45,-1.58,1.81,.51],[h,1.27,-1.01,1.63,.38]];
  k.shell(shape,skin);
  k.box(0,.65,1.645,w*1.34,.57,.59,skin,.046);
  for(const s of [-1,1]){
    if(!ifv&&!side)for(let n=0;n<5;n++)k.box(s*w*.988,.61,-.945+n*.5,.253,.62,.474,skin,.021,0,0,s*.22);
    if(!ifv&&!side){
      for(let i=0;i<3;i++){
        k.box(s*(.524+.289*i),.59,-1.584+.079*i,.285,.213,.91,skin,.027,-.51,-s*.21);
        k.box(s*(.524+.289*i),.298,-1.72+.088*i,.284,.201,.528,0xc1bdaa,.015,.185,-s*.24);
      }
    }else if(side&&!ifv){
      for(let j=0;j<4;j++)k.box(s*1.217,.55,-.704+j*.532,.202,.522,.511,skin,.033,0,0,s*.079);
      k.box(s*.832,.591,-1.187,.726,.538,.326,skin,.035,.12,-s*.64);
    }else k.box(s*.89,.52,-.061,.398,.388,1.717,skin,.04);
  }
  k.finish(turret,camo[side],.34);
  k.tube(0,.033,0,w*.8,.196,iron);
  for(const s of [-1,1]){
    k.tube(s*.481,h,.131,.366,.127,track,'y',22);
    k.tube(s*.481,h+.086,.131,.305,.078,iron,'y',21);
    k.box(s*.488,h+.209,-.388,.324,.42,.334,track,.031);
    k.box(s*.488,h+.23,-.56,.232,.18,.043,glass,.011);
    k.tube(.776*s,h+.81,1.38,.013,1.82,charcoal);
    for(let a=0;a<4;a++)k.link([s*(w-.11),.621,.17+a*.18],[s*(w+.23),.89,.09+a*.18],.071,iron);
    k.box(s*w*.73,.7,1.72,.296,.6,.436,track,.054);
    k.tube(s*.48,h+.107,.135,.218,.093,track);
  }
  if(!ifv){
    for(const s of [-1,1]){
      k.tube(s*.62,.71,2.04,.188,.892,0x706b50,'x',15);
      for(const d of [-1,1])k.tube(s*.62+.27*d,.71,2.04,.202,.056,0x363832,'x',14);
      k.tube(s*.91,.68,2.22,.024,.56,iron);
      k.tube(s*.16,.68,2.22,.024,.56,iron);
      k.link([s*1.12,.47,1.68],[s*1.12,.91,2.23],.033,steel);
    }
    for(let j=0;j<3;j++)k.box(0,.47+j*.184,2.23,2.37,.035,.062,steel);
    k.box(0,.95,1.961,.52,.21,.048,0x303835);
  }
  for(const s of [-1,1]){
    for(let n=0;n<4;n++){
      const a=PI*(.14+n*.227);
      k.box(s*.481+.321*Math.cos(a),h+.173,.13-.31*Math.sin(a),.115,.072,.112,0x283637,.013,0,a);
    }
    if(!ifv)for(let j=0;j<6;j++){
      const x=s*(side?1.321:1.119);
      if(side)k.box(x,.584,-.682+j*.271,.026,.047,.211,iron);
      else k.tube(s*(.469+.158*j),.746,-1.646+.039*j,.021,.03,iron,'z',6);
    }
    if(ifv)for(const y of [.423,.592])k.tube(s*.895,y,-.938,.085,.17,black,'z',12);
    k.tube(s*.776,h+.04,1.38,.051,.35,iron);
    k.tube(s*.776,h+.241,1.38,.034,.12,steel);
    k.link([s*.97,.976,1.33],[s*.97,1.11,1.519],.021,steel);
    k.link([s*.97,1.11,1.519],[s*.97,.99,1.72],.021,steel);
  }
  k.tube(.689,h+.237,.681,.192,.446,track,'y',18);
  k.tube(.689,h+.458,.681,.206,.11,iron,'y',18);
  k.box(.689,h+.627,.681,.398,.352,.337,track,.038);
  k.box(.69,h+.624,.492,.327,.231,.052,charcoal,.02);
  for(const x of [.614,.763]){
    k.tube(x,h+.633,.457,.065,.038,0x2d484d,'z',15);
    k.tube(x-.017,h+.653,.435,.021,.01,0x90a89b,'z',12);
  }
  k.box(.69,h+.791,.642,.443,.038,.467,steel);
  k.box(0,h+.265,.19,.13,.435,.143,iron);
  k.box(0,h+.493,-.052,.168,.174,.682,charcoal,.014);
  k.tube(0,h+.493,-.662,.033,.666,charcoal,'z');
  k.box(.16,h+.442,.086,.214,.246,.418,track,.025);
  k.finish(turret);
  const length=ifv?2.2:side?3.56:3.94,r=ifv?.073:.104;
  k.box(0,0,-1.364,.633,.655,.735,track,.076);
  k.tube(0,0,-1.74,.205,.672,iron,'z',18);
  k.tube(0,0,-1.68-length/2,r,length,track,'z',20);
  for(let i=0;i<6;i++)k.tube(0,0,-2.02-i*.265,r*1.17,.047,iron,'z',18);
  k.tube(0,0,-2.56,r*1.47,.51,track,'z',20);
  k.tube(0,0,-1.6-length,r*1.31,.26,iron,'z',20);
  k.tube(0,0,-1.74-length,r*.82,.039,black,'z',20);
  for(let j=0;j<3;j++){
    const z=-1.83-length*.63-.282*j;
    k.tube(0,0,z,r*1.095,.025,steel,'z',18);
  }
  k.finish(gun);return body;
}
// Each station specifies longitudinal position, half-width, floor, roof and shoulder.
function airframe(k,rows,color){
  const p=[],uv=[],index=[];
  for(let i=0;i<rows.length;i++){
    const [z,w,floor,roof,shoulder=.68]=rows[i],h=roof-floor;
    for(const [x,v] of [[-.63,0],[.63,0],[1,.23],[.98,shoulder],[.74,1],[-.74,1],[-.98,shoulder],[-1,.23]]){
      p.push(x*w,floor+h*v,z);uv.push(z,x+v);
    }
    if(!i)continue;
    for(let j=0;j<8;j++){
      const a=i*8-8+j,b=i*8-8+(j+1)%8;
      index.push(a,b,a+8,b,b+8,a+8);
    }
  }
  const n=rows.length*8-8;
  for(let j=1;j<7;j++)index.push(0,j+1,j,n,n+j,n+j+1);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const flat=g.toNonIndexed();flat.computeVertexNormals();k.push(flat,color,0,0,0);
}
function cockpit(body,k,skin){
  const panes=new Kit();
  // Two stepped, framed cockpit bays with real interior volume.
  const stations=[[-3.72,.41,-.03,.11],[-2.62,.607,.098,.948],[-1.77,.641,.211,1.02],
    [-.99,.667,.332,1.433],[-.164,.606,.411,1.46],[.21,.58,.54,1.056]];
  const ring=([z,w,y,top])=>[[-w,y,z],[-w*.76,top-.127,z],[-w*.57,top,z],[w*.57,top,z],[w*.76,top-.127,z],[w,y,z]];
  const points=stations.map(ring);
  for(const [j,row] of points.entries()){
    for(let n=0;n<5;n++){
      k.link(row[n],row[n+1],.041,skin);
      if(!j)continue;
      const back=points[j-1];
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([...back[n],...row[n],...row[n+1],...back[n+1]],3));
      g.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));
      g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
      const roof=n===2&&(j===2||j===4);
      (roof||j===5?k:panes).push(g,roof||j===5?skin:n===2?0x59828d:0x304851,0,0,0);
    }
    if(j)for(let n=0;n<6;n++)k.link(points[j-1][n],row[n],n===0||n===5?.063:.032,skin);
  }
  const pane=panes.finish(body,new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.57,
    depthWrite:false,roughness:.16,metalness:.25,side:T.DoubleSide}));
  pane.name='canopy';pane.castShadow=false;
  for(const [z,h] of [[-2.12,.64],[-.584,1.037]]){
    k.box(0,h-.213,z+.19,.633,.9,.149,black,.074,-.14);
    k.oval(0,h-.324,z,.249,.334,.196,0x716b4e);
    k.oval(0,h,z-.083,.151,.179,.176,0xa5a694);
    k.oval(0,h+.026,z-.207,.147,.099,.088,0x11191f);
    k.box(0,h-.357,z-.498,.758,.329,.224,0x242b28,.045,-.25);
    for(const s of [-1,1]){
      k.link([s*.148,h-.185,z-.156],[s*.099,h-.434,z-.201],.042,0x3c4139);
      k.tube(s*.151,h-.012,z-.071,.074,.042,iron,'x');
    }
  }
}
export function helicopter(){
  const side=0;
  const body=new T.Group(),k=new Kit(),skin=0x454a43,panels=new Kit();
  airframe(panels,[[-4.24,.248,-.438,-.128],[-3.66,.485,-.62,.01],[-2.63,.658,-.846,.124],
    [-1.77,.73,-.908,.237],[-.99,.764,-.911,.369],[-.135,.764,-.912,.438],[.256,.753,-.851,1.027],
    [1.468,.741,-.681,1.132],[2.468,.55,-.182,.968],[3.22,.421,.089,.839]],0xdddcd1);
  cockpit(body,k,skin);
  airframe(panels,[[1.44,.52,-.44,.946],[3.52,.414,.05,.883],[5.31,.268,.471,1.108],[7.66,.153,.895,1.253]],0xdddcd1);
  airframe(panels,[[6.56,.116,1.02,1.35],[7.11,.161,.704,2.41],[7.65,.143,.81,2.981],[8.13,.081,2.239,2.943]],0xdddcd1);
  k.box(0,-.843,.06,.55,.128,3.31,iron,.047);
  panels.finish(body,camo[2],.627);
  k.oval(0,-.39,-4.096,.389,.358,.386,iron);
  k.tube(0,-.353,-4.416,.211,.091,black,'z',20);
  k.tube(0,-.353,-4.472,.151,.036,glass,'z',19);
  k.tube(-.039,-.299,-4.5,.068,.012,0x679798,'z',15);
  k.tube(.215,-.357,-4.386,.059,.123,steel,'z',15);
  k.link([0,.38,4.739],[0,-1.32,5.191],.076,steel);
  k.link([0,.21,4.011],[0,-1.27,5.104],.045,iron);
  k.tube(0,-1.39,5.183,.204,.164,black,'x',18);
  k.tube(0,-1.39,5.183,.11,.177,steel,'x',16);
  k.box(0,1.32,5.45,3.91,.126,.65,skin,.039);
  for(const s of [-1,1]){
    k.link([s*.264,-.195,-4.19],[s*.526,-.022,-4.715],.017,steel);
    k.link([s*.67,.17,-2.39],[s*.72,.256,-1.24],.015,steel);
    k.link([s*.662,.391,-.88],[s*.642,.442,-.286],.012,steel);
    k.link([s*.76,-.392,-1.92],[s*.74,-.345,-.716],.014,iron);
    k.link([s*.706,-.478,-2.12],[s*.73,-.414,-.68],.013,black);
    k.link([s*.747,-.486,-1.324],[s*.789,.242,-1.23],.011,iron);
    k.link([s*.397,.666,3.183],[s*.161,1.118,7.365],.022,iron);
    for(let n=0;n<11;n++)k.tube(s*.754,-.183,-1.63+.114*n,.015,.029,steel,'x',7);
    panels.oval(s*.75,.69,.816,.43,.389,1.354,0xd4d6ce);
    k.tube(s*.773,.724,1.998,.311,.498,iron,'z');
    panels.box(s*1.87,-.094,.155,2.46,.112,1.063,0xe0e1d8,.047,0,-s*.1,-s*.09);
    k.tube(s*1.745,-.465,.101,.239,1.424,iron,'z',20);
    k.box(s*2.61,-.23,.095,.167,.38,.524,skin,.031);
    k.box(s*2.61,-.36,.095,.689,.096,1.55,iron,.023);
    for(const off of [-.161,.161]){
      const x=s*2.61+off;
      k.tube(x,-.52,.006,.096,2.216,0x989780,'z',14);
      k.tube(x,-.52,-1.19,.023,.185,0x273334,'z',14,.096);
      k.tube(x,-.52,-.691,.101,.066,0xc6a648,'z',12);
      k.tube(x,-.52,1.131,.069,.061,black,'z');
      k.box(x,-.52,.92,.316,.024,.304,steel);
      k.box(x,-.56,.92,.023,.276,.304,steel);
    }
    k.link([s*.9,-.033,.418],[s*2.913,-.198,.681],.036,steel);
    k.link([s*.79,-.417,-.27],[s*1.247,-.13,-.19],.044,iron);
    k.link([s*.492,-.643,-1.855],[s*.956,-1.33,-1.91],.055,steel);
    k.tube(s*.957,-1.349,-1.943,.245,.156,black,'x');
    k.tube(s*.957,-1.349,-1.943,.154,.173,steel,'x',16);
    k.tube(s*.957,-1.349,-1.943,.067,.181,iron,'x',15);
    k.box(.671*s,.372,-1.55,.052,.042,.329,steel,.009);
    k.tube(.77*s,.725,2.25,.246,.028,black,'z',17);
    k.tube(.77*s,.749,-.424,.272,.183,iron,'z',21);
    k.tube(.77*s,.749,-.529,.228,.015,black,'z',18);
    for(let i=0;i<6;i++){
      k.box(1.141*s,.789,.512+.126*i,.047,.216,.046,iron,.004,.15);
      k.box(.811*s,.086,.111+i*.117,.042,.111,.04,black,.006,.15);
    }
    {
      const x=1.745*s;
      k.box(x,-.192,.11,.133,.386,.482,skin);
      k.tube(x,-.465,.814,.169,.02,black,'z',16);
      for(let n=0;n<7;n++)k.tube(x+.112*Math.cos(n*.898),-.465+.112*Math.sin(n*.898),-.62,.036,.047,black,'z',8);
      k.tube(x,-.465,-.34,.22,.041,steel,'z',18);
    }
    k.box(3.087*s,-.241,.191,.071,.19,.359,s===1?0x61a990:0xcb4433,.025);
    patch(body,side,.77*s,.008,-.675,.397,s*PI/2);
  }
  panels.finish(body,camo[2],.64);
  k.tube(0,-.786,-3.576,.226,.418,iron);
  k.box(0,-.923,-3.758,.251,.197,.571,charcoal,.038);
  k.tube(0,-.914,-4.424,.048,1.068,black,'z');
  k.tube(0,-.914,-4.934,.069,.187,iron,'z');
  k.box(0,1.22,.423,.57,.39,.773,skin,.061);
  for(let j=0;j<3;j++)k.tube(0,1.534+j*.112,.26,.224,.058,iron);
  k.oval(0,2.987,7.701,.05,.067,.08,0xdc4531);
  k.tube(0,1.396,.26,.136,1.22,steel);k.tube(0,1.97,.26,.394,.147,iron);
  k.finish(body);
  for(let i=0;i<2;i++){
    const rotor=new T.Group();rotor.name=i?'tail':'rotor';
    rotor.position.set(i?.19:0,i?1.69:2.06,i?7.52:.26);
    if(i)rotor.rotation.z=PI/2;
    for(let n=0;n<(i?4:5);n++){
      const a=n*PI*2/(i?4:5),r=i?.65:3.55;
      k.box(Math.sin(a)*r,0,Math.cos(a)*r,i?.14:.254,.041,r*2,charcoal,0,0,a);
      k.box(Math.sin(a)*r*1.953,.001,Math.cos(a)*r*1.953,i?.146:.264,.05,r*.057,0xcfb673,0,0,a);
      if(!i){
        const shaft=(r,y,off=0)=>[Math.sin(a)*r+Math.cos(a)*off,y,Math.cos(a)*r-Math.sin(a)*off];
        k.link(shaft(.12,-.067),shaft(.961,.012),.079,steel);
        k.link(shaft(.164,-.369),shaft(.661,-.051,.071),.027,iron);
        k.link(shaft(.664,.012,.098),shaft(6.88,.012,.098),.012,steel);
        k.tube(Math.sin(a)*.437,0,Math.cos(a)*.437,.145,.128,iron);
        k.tube(Math.sin(a)*.437,.069,Math.cos(a)*.437,.065,.054,steel);
      }
    }
    k.finish(rotor,plain,1,false);body.add(rotor);
  }
  return body;
}
