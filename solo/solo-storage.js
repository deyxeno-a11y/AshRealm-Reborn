/* AshRealm Solo: isolated local persistence. Never imported by the online client. */
(function (root) {
  'use strict';
  const PREFIX = 'ashrealm.solo.v1.';
  const CLASSES = new Set(['mage', 'warrior', 'archer', 'necromancer']);
  const store = () => {
    if (!root.localStorage) throw new Error('Local storage unavailable');
    return root.localStorage;
  };
  const key = (name) => PREFIX + name;
  const read = (name, fallback) => {
    try {
      const raw = store().getItem(key(name));
      return raw === null ? fallback : JSON.parse(raw);
    } catch (_) { return fallback; }
  };
  const write = (name, value) => {
    const encoded = JSON.stringify(value);
    store().setItem(key(name), encoded);
    return value;
  };
  const normalizeName = (name) => {
    if (typeof name !== 'string') throw new Error('Nickname required');
    const value = name.trim();
    if (value.length < 2 || value.length > 24) throw new Error('Nickname must be 2–24 characters');
    return value;
  };
  const createProfile = (nickname, heroClass) => {
    const name = normalizeName(nickname);
    if (!CLASSES.has(heroClass)) throw new Error('Unknown class');
    const profiles = listProfiles();
    if (profiles.some(p => p.nickname.toLowerCase() === name.toLowerCase())) throw new Error('Nickname already exists');
    const id = root.crypto && typeof root.crypto.randomUUID === 'function'
      ? root.crypto.randomUUID() : 'solo-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    const profile = { id, nickname: name, heroClass, createdAt: new Date().toISOString() };
    write('profiles', profiles.concat(profile));
    return profile;
  };
  const listProfiles = () => {
    const profiles = read('profiles', []);
    return Array.isArray(profiles) ? profiles.filter(p => p && typeof p.id === 'string' && typeof p.nickname === 'string' && CLASSES.has(p.heroClass)) : [];
  };
  const saveCharacter = (profileId, snapshot) => {
    if (!listProfiles().some(p => p.id === profileId)) throw new Error('Unknown local profile');
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) throw new Error('Invalid save data');
    return write('save.' + profileId, { version: 1, savedAt: new Date().toISOString(), state: snapshot });
  };
  const loadCharacter = (profileId) => {
    if (!listProfiles().some(p => p.id === profileId)) return null;
    const save = read('save.' + profileId, null);
    return save && typeof save === 'object' && !Array.isArray(save) && save.version === 1 && save.state && typeof save.state === 'object' && !Array.isArray(save.state) ? save : null;
  };
  const selectProfile = (profileId) => {
    if (!listProfiles().some(p => p.id === profileId)) throw new Error('Unknown local profile');
    write('activeProfile', profileId);
    return profileId;
  };
  const activeProfile = () => {
    const id = read('activeProfile', null);
    return listProfiles().find(p => p.id === id) || null;
  };
  const api = Object.freeze({ createProfile, listProfiles, saveCharacter, loadCharacter, selectProfile, activeProfile });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AshRealmSoloStorage = api;
})(typeof window !== 'undefined' ? window : globalThis);
