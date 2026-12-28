// nur benötigte Clips behalten: node a_nur.mjs quelle ziel clip…
import fs from 'fs'; const [q,z,...c]=process.argv.slice(2); const b=fs.readFileSync(q); const n=b.readUInt32LE(12); const j=JSON.parse(b.subarray(20,20+n).toString());
j.animations=j.animations.filter(a=>c.includes(a.name)); if(j.animations.length!==c.length) console.log('fehlt etwas',j.animations.map(a=>a.name));
let s=Buffer.from(JSON.stringify(j)); s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]); const r=b.subarray(20+n); const h=Buffer.alloc(20); b.copy(h,0,0,20); h.writeUInt32LE(20+s.length+r.length,8); h.writeUInt32LE(s.length,12); fs.writeFileSync(z,Buffer.concat([h,s,r]));
