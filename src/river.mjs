import * as T from 'three';
import {random,smooth} from './field.mjs';

const vertex=`
uniform float clock,lake;
attribute vec3 shoal;
varying vec3 wp,wake;
varying vec2 channel;
varying float rising;
void main(){
  float z=position.z;
  float across=(uv.x-.5)*16.;
  float edge=abs(across);
  float center=1.-smoothstep(4.,7.9,edge);
  float speed=clock*(1.-.93*lake);
  float x=across+shoal.y*.7;
  float s=z-4.68*speed;
  float swell=sin(s*1.99+.96*sin(x*1.64+z*.51))*.67+sin(3.64*(z-3.73*speed)-x*1.81)*.33;
  float chop=sin(5.93*(z-3.41*speed)+x*3.1+1.52*sin(z*.96-.71*x));
  float standing=sin(3.4*z+1.8*x+2.2*sin(3.1*speed+.5*x));
  rising=.74*swell+.21*chop+.32*shoal.x*standing;
  wp=position;
  wp.y+=mix((.062+.108*center)*rising+shoal.x*(.085+.114*standing),.038*swell+.011*chop,lake);
  channel=vec2(across,z);
  wake=shoal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.);
}`;

const fragment=`
uniform sampler2D peaks;
uniform float clock,lake;
varying vec3 wp,wake;
varying vec2 channel;
varying float rising;
float hash(vec2 p){
  vec3 r=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  r+=dot(r,r.yzx+19.19);
  return fract((r.x+r.y)*r.z);
}
float field(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
  float t=clock*(1.-lake*.93);
  float x=channel.x,z=channel.y;
  float rim=smoothstep(5.6,7.65,abs(x));
  float nearBank=smoothstep(6.42,7.45,abs(x));
  vec2 p=vec2(x-wake.y*.75,z-4.68*t);
  float curl=field(p*vec2(.83,.54)+vec2(.43*t,0.))-.5;
  p.x+=.55*curl+.2*sin(z*1.36+x+.71*t);
  p.y+=1.41*curl+.31*sin(2.28*x+.71*z);
  float lineA=field(p*vec2(4.6,1.14));
  float lineB=field(p*vec2(9.4,3.58)+vec2(.44*t,1.23*t));
  float patchy=field(p*vec2(.923,.49));
  float eddy=field(vec2(x*3.8+1.3*sin(1.75*z-t),z*1.47+1.73*t+curl));
  float streak=mix(.69*lineA+.31*lineB,eddy,rim);
  float farFade=1.-smoothstep(28.,145.,distance(cameraPosition,wp));
  float ripple=field(vec2(x*5.5+curl*2.,(z-3.67*t)*9.6));
  vec3 dir=normalize(wp-cameraPosition);
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
  if(N.y<0.)N=-N;
  vec2 rippleSlope=(vec2(lineA+curl*.32,mix(lineB,ripple,farFade))-.5)*mix(.67,.23,lake);
  N=normalize(vec3(.73*N.x+rippleSlope.x,1.,N.z+rippleSlope.y));
  vec3 refl=reflect(dir,N);
  vec2 sky=vec2(.5+atan(refl.x,-refl.z)/6.283185,.17+.798*max(0.,refl.y));
  float fresnel=.075+.56*pow(1.-clamp(dot(-dir,N),0.,1.),3.5);
  vec3 water=mix(vec3(.047,.107,.105),vec3(.014,.156,.176),lake);
  water*=.69+.54*patchy+.32*streak+.21*rising;
  vec3 c=mix(water,texture2D(peaks,sky).rgb,fresnel);
  float crest=smoothstep(.28,.81,rising+.35*curl);
  float shoal=clamp(wake.x*.87+wake.z*.62,0.,1.);
  float lather=.63*streak+.26*patchy+.24*crest+shoal*.38+nearBank*.22+.1*(ripple-.45)*farFade;
  float flecks=field(p*vec2(29.,15.)+vec2(t,-t)+lineB);
  float lace=field(p*vec2(16.,8.)+vec2(curl*1.3,t*.79));
  float bubbles=mix(.48,.63*lace+.37*flecks,farFade);
  float foam=smoothstep(.572,.831,lather+.27*(bubbles-.55))+.33*smoothstep(.72,.93,streak)*patchy;
  float threads=1.-smoothstep(.008,.053,abs(lace-.51));
  foam=clamp(foam+.21*shoal*(.32+lineB),0.,1.)*(.48+.58*smoothstep(.21,.63,bubbles));
  foam+=threads*.21*smoothstep(.44,.7,lather)*farFade;
  foam=clamp(foam,0.,1.)*(1.-lake);
  float spec=pow(max(dot(refl,normalize(vec3(.86,.34,-.61))),0.),82.);
  c+=vec3(1.,.93,.79)*spec*.68;
  c=mix(c,vec3(.75,.84,.81)*(.65+.28*ripple+.15*lineA+.28*bubbles),foam);
  gl_FragColor=vec4(mix(c,vec3(.62,.54,.48),smoothstep(72.,645.,distance(wp,cameraPosition))),1.);
  #include <colorspace_fragment>
}`;

function spray(parent,rocks,clock){
  const position=[],speed=[],rng=random(5481);
  for(const r of rocks)for(let i=0;i<38;i++){
    const side=i%2?1:-1;
    position.push(r.x+side*r.w*(.56+.4*rng()),.31,r.z-r.d*.64+.68*rng());
    speed.push(side*(.27+rng()*.72),.17+.52*rng(),rng());
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('impulse',new T.Float32BufferAttribute(speed,3));
  const mat=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 impulse;
      uniform float clock;
      varying float alpha;
      void main(){
        float f=fract(clock*(1.65+impulse.y)+impulse.z);
        vec3 p=position+vec3(f*impulse.x,4.*f*(1.-f)*impulse.y,2.21*f);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        alpha=sin(f*3.14159)*(1.-smoothstep(28.,93.,-mv.z));
        gl_PointSize=clamp((38.+42.*impulse.z)/max(1.,-mv.z),1.,8.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float a=1.-smoothstep(.07,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.91,.97,1.,.69*alpha*a);
        #include <colorspace_fragment>
      }`
  });
  const mist=new T.Points(geo,mat);mist.name='spray';parent.add(mist);
}
export function river(parent,map,art){
  const clock={value:0},rocks=map.blocks.filter(b=>b.rapid);
  const uniforms={clock,lake:{value:+map.lake},peaks:{value:map.lake?art.ridge:art.valley}};
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:vertex,fragmentShader:fragment});
  const geo=new T.PlaneGeometry(1,1,48,map.lake?344:1776);
  const p=geo.attributes.position,shoal=[];
  for(let i=0;i<p.count;i++){
    const u=geo.attributes.uv.getX(i),v=p.getY(i)*2;
    const z=map.lake?v*208-7:v*243+v**5*567;
    const x=map.bank(z)+.74-u*(map.breadth(z)+1.48);
    let white=0,bend=0,train=0;
    for(const r of rocks){
      const a=(z-r.z)/r.w;
      if(a< -2.6||a>9)continue;
      const lateral=(x-r.x)/r.w;
      const radius=Math.hypot(lateral,a);
      const splash=1-smooth(.69,2.21,radius);
      white=Math.max(white,splash);
      bend+=lateral*splash;
      const vshape=Math.abs(Math.abs(lateral)-.77-.238*a);
      train=Math.max(train,(1-smooth(.11,.98,vshape))*smooth(-.8,1.21,a)*(1-smooth(1.5,9,a)));
    }
    shoal.push(white,bend,train);
    p.setXYZ(i,x,.217,z);
  }
  geo.setAttribute('shoal',new T.Float32BufferAttribute(shoal,3));
  const mesh=new T.Mesh(geo,mat);mesh.name='water';parent.add(mesh);
  if(!map.lake)spray(parent,rocks,clock);
  return clock;
}
