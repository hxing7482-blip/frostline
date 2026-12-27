import {river} from './river.mjs';
import * as T from 'three';
import {random,smooth} from './field.mjs';
import {PI,vec,Kit,plain} from './mesh.mjs';

function panorama(parent,t){
  const dome=new T.Mesh(new T.SphereGeometry(1820,72,38),new T.ShaderMaterial({
    uniforms:{sky:{value:t}},side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:[
      'varying vec3 dir;uniform sampler2D sky;',
      'void main(){vec3 d=normalize(dir);float u=atan(d.x,-d.z)/3.141593+.5;',
      'float h=asin(d.y);vec3 col=texture2D(sky,vec2(u,clamp(.185+h*.91,.012,.99))).rgb;',
      'col=mix(col,vec3(.052,.161,.329),smoothstep(.56,1.19,h));',
      'col=mix(col,vec3(.73,.59,.48),.71*(1.-smoothstep(-.14,.20,h)));',
      'float halo=max(0.,dot(d,normalize(vec3(.86,.34,-.61))));',
      'col=col*vec3(1.16,1.01,.89)+vec3(.56,.32,.14)*pow(halo,13.);',
      'gl_FragColor=vec4(col,1.);',
      '#include <colorspace_fragment>',
      '}'].join('\n')}));
  dome.renderOrder=-10;parent.add(dome);return dome;
}
function floor(parent,map,art,rng){
  const g=new T.PlaneGeometry(2,2,462,584);
  g.rotateX(-PI/2);
  const p=g.attributes.position,col=[];
  for(let i=0;i<p.count;i++){
    // Dense centre with progressively wider spacing beyond the walkable terrain.
    const spread=(v,core,bound)=>Math.sign(v)*(core*Math.abs(v)+bound*Math.abs(v)**3+570*Math.abs(v)**10);
    let x=spread(p.getX(i),148,395);
    const z=spread(p.getZ(i),185,483);
    // Concentrate existing columns on the steep face without adding a second surface.
    if(!map.lake&&Math.abs(z-37)<42){
      const center=map.face(z)-1.91,d=x-center;
      x-=d*.74*(1-smooth(7.5,23,Math.abs(d)))*(1-smooth(14,42,Math.abs(z-37)));
    }
    const height=map.height(x,z);
    p.setXYZ(i,x,height,z);
    const slope=smooth(7,28,height);
    const snowline=map.lake?10:72;
    const snow=smooth(snowline-6,snowline+17,height+4.5*Math.sin(x*.081+z*.12)+3*Math.sin(z*.14)+rng()*3);
    const ochre=.92+.12*Math.sin(x*.059+z*.183)+.11*Math.cos(x*.168-z*.14)+rng()*.09;
    col.push(slope,snow,ochre);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({map:art.ground,vertexColors:true,roughness:.97,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.inscription={value:art.inscription};
    s.uniforms.cliff={value:art.rock};
    s.uniforms.isLake={value:map.lake?1:0};
    s.vertexShader='varying vec3 terrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n terrain=position;');
    s.fragmentShader='uniform sampler2D cliff,inscription; uniform float isLake; varying vec3 terrain;\n'+s.fragmentShader.replace('#include <map_fragment>',[
      'vec2 p=terrain.xz;vec3 lo=texture2D(map,p*.09).rgb;vec3 fine=texture2D(map,p*.38+lo.rb*.044).rgb;',
      'float lakeBank=-59.+.43*clamp(p.y,-190.,182.)+6.*sin(p.y*.047)-22.*smoothstep(94.,149.,p.y);',
      'float galBank=-43.+5.2*sin(p.y*.044)+2.8*cos(p.y*.089)+49.*sin(p.y*.013)*smoothstep(65.,260.,abs(p.y));',
      'float bank=mix(galBank,lakeBank,isLake);',
      'float lane=max(bank+10.,(1.-2.*isLake)*(6.*sin(p.y*.052)+53.*sin(p.y*.015)*smoothstep(145.,335.,abs(p.y))));',
      'float fork=206.+43.*sin(p.y*.014)+17.*cos(p.y*.037);',
      'float crossroad=mix(212.+smoothstep(82.,258.,abs(p.x))*(91.+45.*sin(p.x*.021)+17.*cos(.058*p.x)),320.+30.*sin(p.x*.017),isLake);',
      'float road=min(min(abs(p.x-lane),abs(p.x-fork)),min(abs(abs(p.y)-crossroad),abs(p.x-bank-10.)));',
      'vec3 base=texture2D(map,p*.024).rgb;',
      'vec3 dry=mix(lo,fine,.57)*(.71+1.23*base.r);',
      'vec3 bed=texture2D(cliff,(terrain.xz+terrain.y*vec2(.62,.44))*.044).rgb;',
      'vec3 snow=vec3(.71,.76,.79)*(.76+.54*lo.r+.27*fine.r);',
      'vec3 grit=mix(dry*mix(vec3(1.23,.991,.785),vec3(.86,.895,.88),isLake),bed*1.44,vColor.r);',
      'float sand=smoothstep(.1,1.,smoothstep(.14,.84,vColor.g+.54*(lo.r-.21)));',
      'grit=mix(grit,snow,sand);',
      'float wash=lo.r-.2,track=road+.26*wash+.064*sin(p.y*1.78);',
      'float rim=1.-smoothstep(2.98,4.77,track+wash*3.6+.52*sin(p.y*.77));',
      'float skid=1.-smoothstep(.19,.59,abs(track-1.21));',
      'float lug=.57+.16*step(.44,fract(p.y*4.7+track*.81+wash))+.53*wash;',
      'vec3 ochre=mix(lo,dry,.65)*vec3(1.72,1.29,.85)*mix(1.,lug,skid);',
      'diffuseColor.rgb=mix(grit,ochre,rim)*vColor.b;',
      'if(isLake<.5 && abs(p.y-37.)<35. && p.x< -46. && p.x> -86.){',
      ' float bankWeight=(1.-smoothstep(12.,35.,abs(p.y-37.)))*smoothstep(-86.,-61.,p.x)*(1.-smoothstep(-50.,-46.,p.x));',
      ' vec3 shale=texture2D(cliff,vec2(p.y,-terrain.y)*.037+bed.rg*.035).rgb;',
      ' vec3 crust=mix(shale,bed,.22)*vec3(.49,.47,.32)*(.75+fine.r);',
      ' diffuseColor.rgb=mix(diffuseColor.rgb,crust,bankWeight);',
      ' vec2 photo=vec2(.5-(p.y-37.)/18.,(terrain.y+.14)/21.2);',
      ' float mask=length((photo-vec2(.5,.36))*vec2(1.09,.84));',
      ' float fade=1.-smoothstep(.224,.524,mask+clamp(shale.g-.164,-.05,.05));',
      ' fade*=smoothstep(0.,.055,photo.y)*smoothstep(-60.,-57.6,p.x);',
      ' vec3 carved=texture2D(inscription,vec2(clamp(photo.x,.002,.998),.336+clamp(photo.y,0.,1.)*.664)).rgb;',
      ' diffuseColor.rgb=mix(diffuseColor.rgb,carved*1.33,fade);',
      '}'

    ].join('\n')).replace('#include <color_fragment>','');
  };
  const mesh=new T.Mesh(g,mat);mesh.name="terrain";mesh.receiveShadow=true;parent.add(mesh);
}
function outcrop(parent,map,art,rng){
  const granite=new T.MeshStandardMaterial({map:art.rock,vertexColors:true,roughness:.98});
  const k=new Kit();
  function boulder(x,y,z,w,h,d,far=false){
    const g=new T.DodecahedronGeometry(1,far?0:1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      const noise=1+.089*Math.sin(a*15+c*8+b*3)+.06*Math.cos(c*28+b*4);
      p.setXYZ(i,(a*noise+.156*b)*w,b*noise*h,c*noise*d);
    }
    g.computeVertexNormals();
    k.push(g,new T.Color().setScalar(.82+.78*rng()),x,y,z);
  }
  for(const o of map.blocks)if(o.kind==='rock')boulder(o.x,o.y+.13,o.z,o.w,o.h,o.d);
  for(let i=0;i<1670;i++){
    let z=(.5-rng())*180,x=map.bank(z)+rng()*112;
    if(Math.abs(x-map.road(z))<3.7)continue;
    const outer=x>54,s=outer?.21+1.47*rng()**2:.035+.23*rng()**3;
    boulder(x,map.height(x,z),z,s,s*(.34+.44*rng()),s*.7,true);
  }
  k.finish(parent,granite,.36);
  const grass=new T.BufferGeometry(),p=[],col=[];
  for(let i=0;i<(map.lake?6300:3500);i++){
    const x=rng()*96-42,z=rng()*177-88,y=map.height(x,z);
    if(y<.58||Math.abs(x-map.bank(z)-10)<3.8||Math.abs(x-map.road(z))<3.7||y>4.1)continue;
    const s=.122+rng()*.32;
    for(let j=0;j<7;j++){
      const dx=x+.32*rng(),dz=z+.42*rng(),h=s*rng();
      p.push(dx-.018,y-.05,dz,dx+.033,y-.05,dz,dx+(rng()-.24)*s,y+h,dz+rng()*.16);
      col.push(.083,.061,.045,.105,.083,.057,.52,.39,.21);
    }
  }
  grass.setAttribute('position',new T.Float32BufferAttribute(p,3));grass.setAttribute('color',new T.Float32BufferAttribute(col,3));
  parent.add(new T.Mesh(grass,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));
}
export function makeLand(scene,map,art){
  const rng=random(83412+map.which);
  const sky=panorama(scene,map.lake?art.ridge:art.valley);
  floor(scene,map,art,rng);outcrop(scene,map,art,rng);
  const clock=river(scene,map,art);

  return (t,camera)=>{sky.position.copy(camera.position);clock.value=t;};
}
