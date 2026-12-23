// node test.js [seeds]   checks the words stay sayable and prints what the histories look like
const S = require('./sounds.js'), W = require('./world.js');
const seeds = process.argv.slice(2).map(Number); if (!seeds.length) seeds.push(1, 2, 3, 4, 5, 6);
const W1 = (s, st) => S.intern({ s: s.split(' '), st });
const eq = (rule, w, want) => { const got = S.ipa(S.RULE[rule].run(w), false); if (got !== want) { console.log('FAIL', rule, S.ipa(w), '->', got, 'wanted', want); process.exitCode = 1; } };
eq('voice', W1('w i t a', 1), 'wida'); eq('softloss', W1('v i ð a', 1), 'via'); eq('palatal', W1('k e n t u', 1), 'ʧentu');
eq('syncope', W1('o k u l u s', 0), 'oklus'); eq('nasalise', W1('b o n', 1), 'bo\u0303'); eq('umlaut', W1('m u s i', 1), 'mysi');
eq('gvs', W1('t iː m e', 1), 'tajme'); eq('mono', W1('a w r u', 0), 'ɔːru'); eq('break', W1('t e r a', 1), 'tjera');
eq('metath', W1('g o r d', 1), 'grod'); eq('kwp', W1('a k w a', 0), 'apa'); eq('geminate', W1('n o k t e', 1), 'notte');
eq('compens', W1('t e s t e', 1), 'teːte'); eq('prothesis', W1('s k o l a', 2), 'eskola'); eq('apocope', W1('n a m a', 1), 'nam');
eq('epenth', W1('o m r e', 0), 'ombre'); eq('wgw', W1('w i n', 1), 'gwin');
for (const seed of seeds) {
  let t = Date.now(); const w = W.make(seed); const tm = Date.now() - t; let bad = 0, lens = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], odd = new Set();
  for (const h of w.hist) for (const c of h) for (const x of c) { const s = x.form.s; if (!S.isV(s[x.form.st])) { bad++; odd.add(s.join(' ') + '@' + x.form.st); } for (let i = 2; i < s.length; i++) if (S.isC(s[i]) && S.isC(s[i - 1]) && S.isC(s[i - 2]) && !(S.manner(s[i]) >= 4)) odd.add(s.join('')); }
  for (const v of w.vs) if (w.settled[v.i] >= 0) for (let c = 0; c < w.NC; c++) lens[W.at(w, v.i, c, 96).form.s.length]++;
  t = Date.now(); const L = [0, 24, 48, 72, 96].map(g => W.languages(w, g)); const tl = Date.now() - t;
  const snd = w.innos.filter(x => x.kind === 'sound'), wrd = w.innos.filter(x => x.kind === 'word');
  const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(`\nseed ${seed}: make ${tm}ms, 5 snapshots ${tl}ms, villages ${w.vs.length}, settled by`, [12, 24, 36, 48, 64].map(g => [...w.settled].filter(s => s >= 0 && s <= g).length).join('/'), 'bad', bad, [...odd].slice(0, 6).join(' | '));
  console.log('  land', w.land.reduce((a, b) => a + b, 0) / w.land.length | 0, 'rivers', w.rivers.length, 'languages', L.map(l => l.groups.length).join(' '), 'sizes', L[4].groups.map(g => g.m.length).join(','), 'sound', snd.length, 'reach', avg(snd.map(x => x.at.length)), 'max', Math.max(...snd.map(x => x.at.length)), 'word', wrd.length, 'reach', avg(wrd.map(x => x.at.length)), 'conquests', w.log.filter(l => l.t === 'conquest').length);
  console.log('  lengths', lens.join(' '));
  for (const c of ['water', 'eye', 'tear', 'moon', 'honey', 'mother', 'three', 'person']) console.log('   ', c.padEnd(7), '*' + S.ipa(w.proto.words[w.CI[c]]), '→', L[4].groups.slice(0, 8).map(g => S.ipa(W.at(w, g.seat, w.CI[c], 96).form)).join('  '));
  console.log('    names  ', L[4].groups.slice(0, 8).map(g => g.name + '/' + S.roman(W.at(w, g.seat, w.NC, 96).form)).join('  '));
}
