import {crc32,deflateSync} from 'node:zlib';
import {writeFile} from 'node:fs/promises';
import {field,spanX,spanZ,clamp,smooth} from './src/field.mjs';

// One pixel per simulated metre. The relief map is generated from the playable ground.
function chunk(tag,bytes){
  const buf=Buffer.alloc(bytes.length+12);
  buf.writeUInt32BE(bytes.length);buf.write(tag,4);bytes.copy(buf,8);
  buf.writeUInt32BE(crc32(buf.subarray(4,-4)),bytes.length+8);return buf;
}
for(let region=0;region<2;region++){
  const map=field(region),width=spanX*2,height=spanZ*2;
  const grid=new Float32Array(width*height);
  for(let i=0;i<grid.length;i++)grid[i]=map.height(i%width-spanX,Math.floor(i/width)-spanZ);
  const data=Buffer.alloc((width+1)*height);
  const colors=Buffer.alloc(768);
  for(let i=0;i<grid.length;i++){
    const x=i%width-spanX,z=Math.floor(i/width)-spanZ,h=grid[i];
    const k=i+z+spanZ+1;
    const slope=((grid[i+2]??h)-(grid[i-2]??h))*.206+((grid[i+width*2]??h)-(grid[i-width*2]??h))*.166;
    let shade=clamp(.93+.53*Math.tanh(slope),.47,1.5);
    if(Math.abs(h%10)<.42)shade*=.72;
    const snow=smooth(region?32:86,region?93:150,h);
    const wet=h<.207&&x<=map.bank(z)+1&&x>=map.bank(z)-map.breadth(z)-1;
    data[k]=wet?clamp(240+Math.floor(h*.44),224,240):map.track(x,z)<2.6?250:
      clamp(Math.floor(shade*52-14),0,55)+Math.round(snow*3)*56;
  }
  for(let k=0;k<256;k++){
    const ground=region?[84,96,86]:[113,91,68];
    for(let c=0;c<3;c++){
      const tone=(ground[c]+[68,80,97][c]*Math.floor(k/56)/3)*((k%56+14)/52);
      colors[k*3+c]=k===250?[196,167,120][c]:k>=224?[19,72,89][c]+k-240:clamp(Math.round(tone),0,255);
    }
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);
  header[8]=8;header[9]=3;
  const name=region?'sela':'galwan';
  await writeFile(new URL('./assets/'+name+'.png',import.meta.url),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('PLTE',colors),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]));
}
