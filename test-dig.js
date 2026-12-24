// node test-dig.js [-v] [seeds...]   checks that every buried language can be read again from what is buried with it
const W = require('./world.js'), X = require('./script.js'), L = require('./song.js'), D = require('./dig.js');
let fails = 0; const fail = m => { fails++; console.log('  FAIL', m); }, show = process.argv.includes('-v');
for (const seed of process.argv.slice(2).filter(x => x !== '-v').map(Number)) {
  const t0 = Date.now(), w = L.add(X.add(W.make(seed))), t = Date.now(), d = D.build(w);
  console.log('seed', seed, `world ${t - t0}ms dig ${Date.now() - t}ms\n  `, d.chapters.map(c => `${c.kind} ${c.name}@${c.g * 25} script ${c.s} ${X.penAt(w, c.v, c.g).dir}: ${c.finds.length} finds (${c.finds.filter(f => f.plain).length} plain), ${c.stones.length} stones, ${c.given.length}/${c.letters.length} given, ${new Set(c.words.map(x => x.u)).size} words, ${c.spots.length} spots`).join('\n   '));
  if (d.chapters.length < 3) console.log('   only', d.chapters.map(c => c.kind).join(), 'here'); if (!d.chapters.length) fail('nothing to dig');
  for (const c of d.chapters) {
    const us = [...new Set(c.words.map(x => x.u))], q = D.solve(c.finds.map(f => ({ units: f.tokens.map(t => t.u), means: f.tokens.map(t => t.c) })), us, c.vocab, c.prior), said = c.goal.concat(c.finds).flatMap(l => l.tokens);
    for (const u of us) { const want = c.words.find(x => x.u === u).c; if (q.done[u] !== want) fail(`${c.kind}: ${u} read as ${q.done[u]}`); }
    for (const x of c.words) if (said.some(t => t.key === x.key && t.c !== x.c)) fail('two meanings for one spelling');
    if (c.stones.length && D.readings(c.stones.map(s => s.ids), c.stones.map(s => s.name), c.stones.findIndex(s => s.anchor)) !== 1) fail('stones match the chart in more than one way');
    if (new Set(c.letters.map(l => c.rom[l])).size !== c.letters.length && new Set(c.letters.map(l => w.wr.letters[l].s)).size === 1) fail('two letters with one sound');
    if (c.letters.some(l => !c.rom[l])) fail('a letter with no sound');
    if (show) { for (const f of c.finds) console.log('     ', f.kind.padEnd(8), f.en.padEnd(48), f.tokens.map(t => t.ids.map(i => c.rom[i]).join('') + '=' + t.u).join('  ')); console.log('      names', c.stones.map(s => s.name.join('')).join(' '), ' passes', Math.max(...q.order.map(o => o.pass)), 'priors', Object.keys(c.prior).length); }
  }
}
console.log(fails ? fails + ' FAILED' : 'all readable'); process.exitCode = fails ? 1 : 0;
