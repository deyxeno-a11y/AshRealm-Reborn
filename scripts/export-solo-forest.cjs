// Generate an offline-safe monster definition snapshot from the canonical SQL catalog.
// No network, Supabase credentials or server-side spawn IDs are embedded.
const fs=require('node:fs');
const sql=fs.readFileSync(process.argv[2]||'supabase/migrations/reborn_canonical_forest_catalog.sql','utf8');
const start=sql.indexOf('with defs(kind,name,label,territory,model,spot_index,max_hp,attack,ranged,magic,style,center_x,center_y,min_radius,spread,phase,respawn_seconds) as (values');
if(start<0)throw Error('Canonical SQL definitions not found');
const end=sql.indexOf(')',start+'with defs('.length);
const tail=sql.slice(end+1);
const rows=[];
for(const match of tail.matchAll(/^\s*\('([a-z]+)','((?:''|[^'])*)','((?:''|[^'])*)','((?:''|[^'])*)','((?:''|[^'])*)',(\d+),(\d+),(\d+),(true|false),(true|false),'((?:''|[^'])*)',([\d.]+),([\d.]+),([\d.]+),([\d.]+),([\d.]+),(\d+)\)/gm)){
 const [,kind,name,label,territory,model,spot,hp,damage,ranged,magic,style,x,y,minRadius,spread,phase,respawn]=match;
 rows.push({kind,name:name.replaceAll("''","'"),label,territory,model,spot:Number(spot),hp:Number(hp),damage:Number(damage),ranged:ranged==='true',magic:magic==='true',style,centerX:Number(x),centerY:Number(y),minRadius:Number(minRadius),spread:Number(spread),phase:Number(phase),respawnSeconds:Number(respawn)});
}
if(rows.length<12)throw Error('Too few canonical monster definitions: '+rows.length);
for(const [index,row] of rows.entries())if(row.spot!==index)throw Error('Nonsequential spot: '+row.kind);
const output=process.argv[3]||'solo/online-sources/forest-definitions.json';
fs.mkdirSync(require('node:path').dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify({schema:1,source:'canonical-sql',monsters:rows},null,2)+'\n');
console.log('Generated '+rows.length+' offline monster definitions');
