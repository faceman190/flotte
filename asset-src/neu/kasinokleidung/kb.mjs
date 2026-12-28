// node kb.mjs out.jpg hoehe a.jpg b.jpg …   Bilder nebeneinander
import { createRequire } from 'module'; const sharp=createRequire('C:/Users/seeli/Desktop/CLAUDE/lf-kasino/package.json')('sharp');
const [out,h,...f]=process.argv.slice(2),H=+h; let x=0; const L=[]; for(const p of f){const b=await sharp(p).resize({height:H}).toBuffer({resolveWithObject:true}); L.push({input:b.data,left:x,top:0}); x+=b.info.width+4;}
await sharp({create:{width:x-4,height:H,channels:3,background:'#000'}}).composite(L).jpeg({quality:90}).toFile(out);
