// Apply canonical monster stats to the Solo forest catalog without importing server code.
// Existing Solo-only fields (loot, level, spawn count) and gameplay functions are preserved.
// New monster kinds require models/spawn support and are staged for later integration.
const fs=require('node:fs');
const path=require('node:path');
const root=process.argv[2]||'.';
const file=path.join(root,'solo/solo-forest.js');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'solo/online-sources/forest-definitions.json'),'utf8'));
if(manifest.schema!==1||!Array.isArray(manifest.monsters))throw Error('Unsupported forest manifest');
const source=fs.readFileSync(file,'utf8');
const start=source.indexOf('export const FOREST=Object.freeze(');
const end=source.indexOf('].map(Object.freeze));',start);
if(start<0||end<0)throw Error('Solo forest declaration changed; manual review required');
const arrayStart=source.indexOf('[',start);
const original=JSON.parse(source.slice(arrayStart,end+1));
const known=new Map(manifest.monsters.map(def=>[def.kind,def]));
if(known.size!==manifest.monsters.length)throw Error('Duplicate canonical kinds');
const merged=original.map(row=>{
 const canonical=known.get(row.kind);
 if(!canonical)return row;
 if(!(canonical.hp>0&&canonical.damage>=0&&canonical.respawnSeconds>0))throw Error('Invalid stats '+row.kind);
 return {...row,name:canonical.name,territory:canonical.territory,hp:canonical.hp,damage:canonical.damage,ranged:canonical.ranged,respawnSeconds:canonical.respawnSeconds};
});
const changed=merged.filter((row,i)=>JSON.stringify(row)!==JSON.stringify(original[i])).length;
const updated=source.slice(0,arrayStart)+JSON.stringify(merged,null,2)+source.slice(end+1);
fs.writeFileSync(file,updated);
console.log('Updated '+changed+' Solo monster definitions; '+(manifest.monsters.length-original.length)+' potential new kinds remain staged');
