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
console.log('AshRealm Solo storage tests passed');
