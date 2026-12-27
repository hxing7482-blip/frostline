import './maps.mjs';
import {build} from 'esbuild';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const root=dirname(fileURLToPath(import.meta.url));
const three=dirname(dirname(fileURLToPath(import.meta.resolve('three'))));
const local=process.argv.includes('--local-photos');
const photos={};
if(local){
  const files={qi:'qi-fabao.jpg',hongjun:'chen-hongjun.jpg',xiangrong:'chen-xiangrong.jpg',
    siyuan:'xiao-siyuan.jpg',zhuoran:'wang-zhuoran.jpg',inscription:'inscription.png',patrol:'patrol.png'};
  for(const [key,name] of Object.entries(files)){
    const data=await readFile(join(root,'assets',name),'base64');
    photos[key]='data:image/'+(name.endsWith('.png')?'png':'jpeg')+';base64,'+data;
  }
}
const result=await build({entryPoints:[join(root,'src/main.mjs')],bundle:true,write:false,
  define:{__ARCHIVE_PHOTOS__:JSON.stringify(photos)},
  format:'iife',target:'es2020',minify:true,legalComments:'inline',
  loader:{'.jpg':'dataurl','.png':'dataurl','.glsl':'text','.wav':'binary'}});
const read=name=>readFile(join(root,'src',name),'utf8');
const license=await readFile(join(root,'LICENSE'),'utf8');
const script='/* Frostline · Copyright (C) 2026 hxing7482-blip · GPL-3.0-only\n'+
  'Source: https://github.com/hxing7482-blip/frostline\n'+license+
  '\nThree.js\n'+await readFile(join(three,'LICENSE'),'utf8')+'\n*/\n'+result.outputFiles[0].text;
const css=await read('style.css');
const html=(await read('index.html')).replace('/* STYLE */',()=>css).replace('/* GAME */',()=>script.replace(/<\/script/gi,'<\\/script'));
const folder=local?root:join(root,'dist');
if(!local)await mkdir(folder,{recursive:true});
const output=join(folder,'雪线交锋.html');
await writeFile(output,html);
console.log(output,Buffer.byteLength(html));
