// AshRealm Reborn story-test integrity audit. Run: node tests/story-audit.cjs
// Does not touch saves or require a browser.
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'story-test-runner.js'), 'utf8');
const checks = [
  ['Reads quests from game', /rebornTestQuestData\?\.\(/.test(source), 'required'],
  ['Reads monster stats from game', /rebornTestMonsterData\?\.\(/.test(source), 'required'],
  ['Reads economy from game', /rebornTestEconomyData\?\.\(/.test(source), 'required'],
  ['Preserves player saves', !/localStorage\.setItem|\.update\(\{.*character|saveCharacter\(/.test(source), 'required'],
  ['Uses actual game combat functions, not approximate formula', !/player\.magic\s*\*\s*factor/.test(source), 'blocking'],
  ['Does not assume a fixed level 10 hero', !/level:10/.test(source), 'blocking'],
  ['Does not award a fixed 50 free potions', !/potions\s*\+=\s*50/.test(source), 'blocking'],
  ['Does not count kills after simulated death without a retry', !/if\(hp<=0\)\{x\.deaths\+\+;hp=player\.hp/.test(source), 'blocking'],
  ['Checks actual quest transitions', !/условный переход/.test(source), 'blocking'],
  ['Does not report full completion while tests are approximated', !/completed-with-errors':'completed'/.test(source) || !/approximate/.test(source), 'blocking']
];
let blocked = 0;
for (const [name, ok, severity] of checks) {
  console.log((ok ? 'PASS' : severity === 'blocking' ? 'BLOCK' : 'FAIL') + ' ' + name);
  if (!ok && severity === 'blocking') blocked++;
  if (!ok && severity === 'required') process.exitCode = 1;
}
console.log('\nBlocking gaps before a trustworthy full playthrough: ' + blocked);
if (blocked) process.exitCode = 1;
