/* Run: node solo/solo-storage.test.js */
'use strict';
const assert = require('node:assert/strict');
const memory = new Map();
global.localStorage = {
  getItem: k => memory.has(k) ? memory.get(k) : null,
  setItem: (k, v) => memory.set(k, String(v))
};
const solo = require('./solo-storage.js');
assert.deepEqual(solo.listProfiles(), []);
const mage = solo.createProfile('SoloMage', 'mage');
const warrior = solo.createProfile('SoloWarrior', 'warrior');
assert.equal(solo.listProfiles().length, 2);
assert.throws(() => solo.createProfile('solomage', 'archer'), /exists/);
assert.throws(() => solo.createProfile('Test', 'invalid'), /class/);
solo.selectProfile(mage.id);
assert.equal(solo.activeProfile().id, mage.id);
solo.saveCharacter(mage.id, { level: 8, gold: 120, inventory: [{ id: 'leather', count: 10 }] });
solo.saveCharacter(warrior.id, { level: 2, gold: 3 });
assert.equal(solo.loadCharacter(mage.id).state.level, 8);
assert.equal(solo.loadCharacter(warrior.id).state.level, 2);
assert.equal(solo.loadCharacter('unknown'), null);
assert.throws(() => solo.saveCharacter('unknown', {}), /Unknown/);
assert.equal([...memory.keys()].every(k => k.startsWith('ashrealm.solo.v1.')), true);
// Corrupted browser storage must not prevent character selection from opening.
const profilesKey='ashrealm.solo.v1.profiles';
const savedProfiles=memory.get(profilesKey);
memory.set(profilesKey,'{"unexpected":"object"}');
assert.deepEqual(solo.listProfiles(), []);
assert.equal(solo.activeProfile(), null);
memory.set(profilesKey,JSON.stringify([null,{id:'bad',nickname:'Broken',heroClass:'unknown'},mage]));
assert.deepEqual(solo.listProfiles(), [mage]);
memory.set(profilesKey,'{"unexpected":"object"}');
const recovered=solo.createProfile('RecoveredMage','mage');
assert.equal(solo.listProfiles().length,1);
assert.equal(solo.listProfiles()[0].id,recovered.id);
memory.set(profilesKey,savedProfiles);
// A damaged save for one character must not affect another character.
const mageSaveKey='ashrealm.solo.v1.save.'+mage.id;
const validMageSave=memory.get(mageSaveKey);
for(const broken of ['{not-json','null','[]','{"version":1,"state":[]}','{"version":1,"state":null}']){
 memory.set(mageSaveKey,broken);
 assert.equal(solo.loadCharacter(mage.id),null);
 assert.equal(solo.loadCharacter(warrior.id).state.level,2);
}
memory.set(mageSaveKey,validMageSave);
assert.equal(solo.loadCharacter(mage.id).state.level,8);
console.log('AshRealm Solo storage tests passed');
