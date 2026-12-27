import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const PI=Math.PI;
export const vec=(...v)=>new T.Vector3(...v);
export const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.12});
export function canvasMap(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);const t=new T.CanvasTexture(canvas);
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
export const camo=[];
export function paintwork(atlas){
  const image=atlas.image,half=image.width/2;
  for(let j=0;j<4;j++){
    const pad=j===3;
    const map=canvasMap(pad?320:640,pad?160:640,(c,w,h)=>{
      c.drawImage(image,(j%2)*half+3,(j>1?half:0)+3,pad?half*.5-5:half-6,pad?half*.25-5:half-6,0,0,w,h);
    });
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    const material=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:pad?.027:.009,vertexColors:true,
      roughness:[.82,.82,.61,.72][j],metalness:j===3?.31:.095});
    finishCoat(material,.89);
    camo[j]=material;
  }
}
// Worn finish on metal and stitched webbing. Surface marks follow the model in local space.
function finishCoat(material,scale){
  material.customProgramCacheKey=()=>'frost-'+scale;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 localPos; varying vec3 rawN;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n localPos=position; rawN=normal;');
    shader.fragmentShader='varying vec3 localPos; varying vec3 rawN;\n'+shader.fragmentShader.replace('#include <color_fragment>',[
      '#include <color_fragment>',
      'vec3 pc=localPos*'+scale.toFixed(2)+';',
      'vec2 xy=vec2(pc.x-pc.z*.72,pc.y+pc.z*.31);',
      'vec3 planes=abs(normalize(rawN));',
      'float bevel=1.-smoothstep(.85,.992,max(max(planes.x,planes.y),planes.z));',
      'float wear=fract(sin(dot(floor(xy*715.),vec2(33.44,7.21)))*836.1);',
      'float brushed=sin(xy.y*1137.+.35*sin(xy.x*301.));',
      'float mud=sin(pc.z*4.31+pc.y*2.3)*cos(pc.x*6.5-pc.y*5.2);',
      'float attenuation=1.-smoothstep(.001,.024,length(fwidth(xy)));',
      'diffuseColor.rgb*=.962+.119*mud+(.24*(wear-.5)+.065*brushed)*attenuation;',
      'diffuseColor.rgb+=vec3(.021,.018,.014)*bevel*(.5+wear)*attenuation;',
      'diffuseColor.rgb+=vec3(.012,.009,.006)*smoothstep(.44,.83,mud)*max(0.,1.-localPos.y);'
    ].join('\n'));
  };
}
finishCoat(plain,1.12);
export const gunsmith=new T.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.46});
finishCoat(gunsmith,2.84);

export const uniforms=[];
export function fabric(art){
  for(const side of [0,1]){
    const t=canvasMap(640,640,c=>{
      const im=art.image,w=im.width/2;
      c.drawImage(im,w*side+4,w+4,w-8,w-8,0,0,640,640);
    });
    t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
    uniforms[side]=new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:.94});
  }
}
export function flag(ctx,side,w,h){
  if(side){
    for(let k=0;k<3;k++){ctx.fillStyle=['#ff942d','white','#178245'][k];ctx.fillRect(0,k*h/3,w,h/3);}
    ctx.strokeStyle='#17387f';ctx.lineWidth=h*.019;
    ctx.beginPath();ctx.arc(w/2,h/2,.143*h,0,PI*2);ctx.stroke();
    ctx.lineWidth=h*.007;
    for(let n=0;n<24;n++){
      ctx.beginPath();ctx.moveTo(w/2,h/2);ctx.lineTo(w/2+.142*h*Math.sin(n*PI/12),h/2+.142*h*Math.cos(n*PI/12));ctx.stroke();
    }
  }else{
    ctx.fillStyle='#df2527';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffdf58';
    for(const [x,y,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
      const a=x===5?-PI/2:Math.atan2(5-y,5-x);ctx.beginPath();
      for(let j=0;j<10;j++){
        const f=(j%2?.382:1)*r;
        ctx.lineTo((x+Math.cos(a+j*PI/5)*f)*w/30,(y+Math.sin(a+j*PI/5)*f)*h/20);
      }
      ctx.fill();
    }
  }
}
export const flags=[0,1].map(s=>new T.MeshStandardMaterial({map:canvasMap(192,128,(c,w,h)=>flag(c,s,w,h)),side:T.DoubleSide}));
export function patch(parent,side,x,y,z,size,rotation=0){
  const m=new T.Mesh(new T.PlaneGeometry(size,size*.6667),flags[side]);
  m.position.set(x,y,z);m.rotation.y=rotation;parent.add(m);return m;
}
export class Kit{
  parts=[];
  push(geo,color,x,y,z,ax=0,ay=0,az=0){
    const g=geo.index?geo.toNonIndexed():geo;
    g.rotateX(ax);g.rotateY(ay);g.rotateZ(az);g.translate(x,y,z);
    const col=new T.Color(color),p=g.attributes.position;
    const rgb=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++)col.toArray(rgb,3*i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));this.parts.push(g);
  }
  box(x,y,z,w,h,d,color,r=0,ax=0,ay=0,az=0){
    this.push(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),color,x,y,z,ax,ay,az);
  }
  tube(x,y,z,r,l,color,axis='y',n=12,top=r){
    this.push(new T.CylinderGeometry(top,r,l,n),color,x,y,z,axis==='z'?PI*.5:0,0,axis==='x'?PI*.5:0);
  }
  oval(x,y,z,w,h,d,c,ax=0,az=0){
    this.push(new T.SphereGeometry(1,12,9).scale(w,h,d),c,x,y,z,ax,0,az);
  }
  link(a,b,r,color,top=r,n=10){
    const A=vec(...a),B=vec(...b),p=A.clone().lerp(B,.5),f=B.clone().sub(A);
    const geo=new T.CylinderGeometry(top,r,f.length(),n);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),f.normalize()));
    this.push(geo,color,p.x,p.y,p.z);
  }
  shell(rows,c){
    const points=[],indices=[],v=[];
    for(const [y,w,front,back,cut] of rows){
      for(const [x,z] of [[-w+cut,front],[w-cut,front],[w,front+cut],[w,back-cut],
        [w-cut,back],[-w+cut,back],[-w,back-cut],[-w,front+cut]]){
        points.push(x,y,z);v.push(x,z);
      }
    }
    const end=(rows.length-1)*8;
    for(let i=0;i<end;i++){
      const j=i%8===7?i-7:i+1;indices.push(i,i+8,j,j,i+8,j+8);
    }
    for(let k=1;k<7;k++)indices.push(0,k,k+1,end,end+k+1,end+k);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(indices);g.setAttribute('uv',new T.Float32BufferAttribute(v,2));
    const flat=g.toNonIndexed();flat.computeVertexNormals();this.push(flat,c,0,0,0);
  }
  finish(group,material=plain,repeat=1,cast=true){
    if(!this.parts.length)return;
    const g=mergeGeometries(this.parts);this.parts=[];
    if(material.map){
      const {position:p,uv,normal:n}=g.attributes;
      for(let i=0;i<p.count;i++){
        const side=Math.abs(n.getX(i))>.68,cap=Math.abs(n.getY(i))>.68;
        uv.setXY(i,(side?p.getZ(i):p.getX(i))*repeat,(cap?p.getZ(i):p.getY(i))*repeat);
      }
    }
    const mesh=new T.Mesh(g,material);mesh.castShadow=cast;mesh.receiveShadow=true;
    group.add(mesh);return mesh;
  }
}
