// Validate that Solo's real imports still resolve after syncing original class modules.
// Run from the root of the staged Solo checkout: node tests/solo-shared-contract.cjs
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=process.cwd();
const world=fs.readFileSync(path.join(root,'solo/solo-world.js'),'utf8');
const expected={
  'legacy-mage.js':'drawLegacyMage',
  'reborn-warrior.js':'drawLegacyWarrior',
  'reborn-archer.js':'drawLegacyArcher',
  'reborn-necromancer.js':'drawNecromancerModel'
};
for(const [file,name] of Object.entries(expected)){
  const importPattern=new RegExp('import\\s*\\{[^}]*\\b'+name+'\\b[^}]*\\}\\s*from\\s*[\\x27\\x22]\\.\\./'+file.replaceAll('.','\\.')+'[\\x27\\x22]');
  assert.match(world,importPattern,'Solo must import '+name+' from '+file);
  const source=fs.readFileSync(path.join(root,file),'utf8');
  assert.match(source,new RegExp('\\bexport\\s+(?:function|const|let|class)\\s+'+name+'\\b|\\bexport\\s*\\{[^}]*\\b'+name+'\\b'),file+' must export '+name);
}
const story=JSON.parse(fs.readFileSync(path.join(root,'story-chapters.json'),'utf8'));
assert.ok(story&&typeof story==='object'&&!Array.isArray(story),'Story chapters must be a JSON object');
console.log('Solo shared class imports and story contract OK');

const offlineOnly=['solo/solo-world.js','solo/solo-forest.js','solo/solo-inventory.js','solo/solo-story.js'];
for(const file of offlineOnly){
 const source=fs.readFileSync(path.join(root,file),'utf8');
 assert.doesNotMatch(source,/import\\s*(?:[^;]*?)from\\s*['"]\\.\\.\\/(?:forest-catalog|forest-rewards|shared-forest|shared-wolf)\\.js['"]/,
   file+' must not import online server-only forest modules');
}
const offlineForest=fs.readFileSync(path.join(root,'solo/solo-forest.js'),'utf8');
assert.match(offlineForest,/export\\s+const\\s+FOREST\\b/,'Solo must retain local forest definitions');
const offlineInventory=fs.readFileSync(path.join(root,'solo/solo-inventory.js'),'utf8');
assert.match(offlineInventory,/export\\s+const\\s+ITEMS\\b/,'Solo must retain local inventory definitions');
console.log('Solo server isolation and local content contracts OK');
