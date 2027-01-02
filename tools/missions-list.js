// Writes MISSIONS.md from missions.js and npcs.js: node tools/missions-list.js
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const { MISSIONS, NPCS } = vm.runInNewContext(read('npcs.js') + read('missions.js') + ';({ MISSIONS, NPCS })', {});
const names = ['Rethan', 'Rustin', 'Yaya', 'Gerliviry', 'Ciela'];
const KINDS = { event: 'in the game', visit: 'go there', tour: 'tour', run: 'against the clock', collect: 'collect', quiz: 'questions', memory: 'memory', timing: 'timing', race: 'race on foot', hide: 'hide and seek' };
const text = (s, m) => s.replace('{who}', names[m.with]).replace(/\|/g, '/');
const who = m => [m.npc && `${NPCS.list[m.npc].name} (${NPCS.list[m.npc].job[0]})`, m.with !== undefined && `with ${names[m.with]}`].filter(Boolean).join(', ') || '–';
const table = list => ['| # | | Mission | What to do | Kind | Who | id |', '|---|---|---|---|---|---|---|', ...list.map(m => `| ${m.n} | ${m.i} | ${text(m.t[0], m)} | ${text(m.d[0], m)} | ${m.free ? 'walk' : KINDS[m.k]} | ${who(m)} | \`${m.id}\` |`)].join('\n');
const out = [`# Missions

All ${MISSIONS.all.length} missions of the game, and ${MISSIONS.extras.length} extras that do not count towards them. In the game they are on the mission sheet (📋 under the small map, or key L).

Whoever has done all ${MISSIONS.all.length} gets nitro for the cars: hold 🔥 (or Shift) while driving.

To give feedback, name a mission by its number or its id, for example "41: too hard" or "\`pizza\`: two more stops".

This file is written from \`missions.js\`; after a change there run \`node tools/missions-list.js\`.
`];
for (const r of MISSIONS.REGIONS) { const list = MISSIONS.all.filter(m => m.r === r.key); out.push(`## ${r.icon} ${r.names[0]} (${list.length})\n\n${table(list)}\n`); }
const moon = MISSIONS.extras.filter(m => m.r === 'moon'), others = MISSIONS.extras.filter(m => m.r === 'extra');
out.push(`## ⭐ Extras (${others.length})\n\nThese depend on luck, on the date or on friends, so they are not needed to finish the game.\n\n${table(others)}\n`);
out.push(`## ${MISSIONS.MOON.icon} ${MISSIONS.MOON.names[0]} (${moon.length})\n\nExtras too: take the spaceship from the space center, on the island west of Coral Bay. Its gate opens when 10 of the 100 missions are done.\n\n${table(moon)}\n`);
fs.writeFileSync(path.join(root, 'MISSIONS.md'), out.join('\n'));
console.log(MISSIONS.all.length, 'missions,', MISSIONS.extras.length, 'extras');
