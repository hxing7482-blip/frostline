// One-off import of public Mapzen Skadi HGT tiles. Normal builds use the baked regional relief.
// Source attribution: https://github.com/tilezen/joerd/blob/master/docs/attribution.md
import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
const sources=process.argv.slice(2);
if(sources.length!==2)throw Error('Pass the region and lake HGT gzip files in order');
const tables=[];
for(const [i,source] of sources.entries()){
  const heights=gunzipSync(await readFile(source));
  if(heights.length!==3601*3601*2)throw Error('Expected one arc-second sample grid');
  const at=(x,y)=>heights.readInt16BE((y*3601+x)*2);
  const tile=Buffer.alloc(321*321);
  // Rotate the canyon along the game valley. Scale both catchments down to the play area.
  for(let row=0;row<=320;row++)for(let col=0;col<=320;col++){
    const x=(col-160)*5,z=(row-160)*5;
    const u=i?365+(x+119)*.112:651-z*.178;
    const v=i?1766+z*.099:868-(x+49)*.145;
    const a=Math.floor(u),b=Math.floor(v),rx=u-a,ry=v-b;
    const h=(at(a,b)*(1-rx)+at(a+1,b)*rx)*(1-ry)+(at(a,b+1)*(1-rx)+at(a+1,b+1)*rx)*ry;
    tile[row*321+col]=Math.max(0,Math.min(255,Math.round((h-(i?3810:4110))/(i?5:9))));
  }
  tables.push(tile.toString('base64'));
}
await writeFile(new URL('./assets/relief.mjs',import.meta.url),
  '// Derived from Mapzen Terrain Tiles. SRTM data courtesy of the U.S. Geological Survey.\nexport default '+JSON.stringify(tables)+'.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)));\n');
