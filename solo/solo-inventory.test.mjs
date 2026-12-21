// Run from repository root: node solo/solo-inventory.test.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('./solo-inventory.js',import.meta.url),'utf8');
const {ITEMS,normalizeInventory,addItem,rewardForMob,grantLoot}=await import('data:text/javascript,'+encodeURIComponent(source));
const bag=normalizeInventory({leather:5,unknown:99,steel:-2});
assert.deepEqual(bag,{leather:5});
assert.equal(addItem(bag,'leather',10),15);
assert.deepEqual(rewardForMob('wolf'),{id:'leather',count:10});
assert.deepEqual(rewardForMob('boar'),{id:'leather',count:10});
assert.equal(rewardForMob('other'),null);
assert.deepEqual(grantLoot(bag,'wolf'),{id:'leather',count:10});
assert.equal(bag.leather,25);
assert.throws(()=>addItem(bag,'invalid',1),/Invalid/);
assert.throws(()=>addItem(bag,'leather',-1),/Invalid/);
assert.equal(ITEMS.leather.name,'Кожа');
console.log('Solo inventory tests passed');
