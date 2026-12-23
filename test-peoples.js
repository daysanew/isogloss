// node test-peoples.js [seeds]   the second people, loans, meanings that moved, the song, and the singing voice
const S = require('./sounds.js'), W = require('./world.js'), Script = require('./script.js'), Song = require('./song.js'), Voice = require('./voice.js');
const seeds = process.argv.slice(2).map(Number); if (!seeds.length) seeds.push(1, 2, 3, 8);
const fail = m => { console.log('FAIL', m); process.exitCode = 1; };
for (const seed of seeds) {
  const t = Date.now(), w = Song.add(Script.add(W.make(seed))), ms = Date.now() - t, L = w.log.find(l => l.t === 'landing'); if (!L) { fail('no landing ' + seed); continue; }
  const two = g => w.vs.filter(v => w.settled[v.i] >= 0 && w.settled[v.i] <= g && W.famAt(w, v.i, g)).length, loans = w.innos.filter(x => x.how === 'loan'), shifts = w.innos.filter(x => x.how === 'shift');
  let moved = 0, hidden = 0, crossed = 0, all = 0; for (const v of w.vs) for (let c = 0; c < w.NC; c++) { const n = W.at(w, v.i, c, 96), k = W.kin(n), f = W.famAt(w, v.i, 96); all++; if (!k.length) fail('no kin'); if (k.length === 1 && k[0].split(':')[1] != c) moved++; if (k.length > 1) hidden++; if (k.some(q => q[0] != f)) crossed++; }
  for (const v of w.vs) for (let c = 0; c < w.NS; c++) { let g = -1; for (const n of w.hist[v.i][c]) { if (n.g <= g) fail('order'); g = n.g; } if (!w.hist[v.i][c].length) fail('empty slot'); if (Script.writes(w, v.i, 96) && !Script.spell(w, v.i, c, 96)?.ids.length) fail('unspelt'); }
  const s = W.languages(w, 96), mixed = s.groups.filter(g => new Set(g.m.map(v => W.famAt(w, v, 96))).size > 1).length;
  const R = [0, 24, 48, 72, 96].map(g => { const on = w.vs.filter(v => w.settled[v.i] >= 0 && w.settled[v.i] <= g && !W.famAt(w, v.i, g)); return (on.reduce((t, v) => t + Song.count(w, v.i, g), 0) / on.length).toFixed(1); });
  console.log(`seed ${seed} ${ms}ms landing ${L.g * 25} took ${L.took.length} (${L.gone.length} lived in), strangers ${[L.g, 60, 80, 96].map(two).join('/')} languages ${s.groups.length} mixed ${mixed} | loans ${loans.length} reach ${(loans.reduce((t, x) => t + x.at.length, 0) / loans.length).toFixed(1)} shifts ${shifts.length} | words moved ${(moved / all * 100).toFixed(1)}% built ${(hidden / all * 100).toFixed(1)}% foreign ${(crossed / all * 100).toFixed(1)}% | rhymes ${R.join(' ')} ${w.song.pairs.map(p => p.map(c => S.ipa(w.proto.words[c])).join('~')).join(', ')}`);
}
// does the singer hit the note? measure pitch by autocorrelation in the middle of a long vowel
for (const st of [-3, 0, 4, 9, 12]) {
  const f0 = 205, w = S.intern({ s: ['m', 'a'], st: 1 }), d = Voice.render(w, { f0, size: 1.15, tune: [[st, 820]] }), a = Math.floor(d.length * .5), N = 2048; let best = 0, lag = 0;
  const cor = l => { let c = 0; for (let i = 0; i < N; i++) c += d[a + i] * d[a + i + l]; return c; }; for (let l = 40; l < 160; l++) { const c = cor(l); if (c > best * 1.02) { best = c; lag = l; } }
  const want = f0 * 2 ** (st / 12), got = Voice.SR / lag, cents = 1200 * Math.log2(got / want); console.log('note', st, 'want', want.toFixed(0), 'got', got.toFixed(0), 'off', cents.toFixed(0), 'cents', (d.length / Voice.SR).toFixed(2) + 's'); if (Math.abs(cents) > 60 || d.some(Number.isNaN)) fail('off key');
}
