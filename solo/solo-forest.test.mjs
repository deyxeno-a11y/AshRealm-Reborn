import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FOREST,additionalForestSpawns,projectSoloCampSpawn,soloBanditSpawns} from './solo-forest.js';

test('existing Solo camps and legacy populations stay in place',()=>{
 assert.deepEqual(additionalForestSpawns(false),[]);
 const [first]=soloBanditSpawns().map(projectSoloCampSpawn);
 assert.ok(Math.abs(first.x-736.1421522568935)<1e-9);
 assert.ok(Math.abs(first.y-(-603.4666666666667))<1e-9);
});

test('full original populations only expand camps clear of Ashgard',()=>{
 const extras=additionalForestSpawns(true);
 assert.equal(new Set(extras.map(({x,y})=>x+':'+y)).size,extras.length);
 const deferred=new Set(['boar','wolf','bear','crypt']);
 for(const def of FOREST){
  assert.equal(extras.filter(spawn=>spawn.type===def.kind).length,deferred.has(def.kind)?0:def.count-4);
 }
 for(const spawn of extras){
  const {x,y}=projectSoloCampSpawn(spawn);
  // Include the native idle movement envelope, not just the home point.
  assert.ok(x+26<0||x-26>960||y+19<0||y-19>680,spawn.type+' overlaps Ashgard');
  assert.ok(x-26>=-1600&&x+26<=2600&&y-19>=-1000&&y+19<=1800,spawn.type+' exceeds the world');
 }
});
