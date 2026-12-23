// node test-grammar.js [seeds]   prints plurals, pasts and word order at the end of each history
const S = require('./sounds.js'), W = require('./world.js');
const seeds = process.argv.slice(2).map(Number); if (!seeds.length) seeds.push(1, 2, 3);
for (const seed of seeds) {
  let t = Date.now(); const w = W.make(seed); t = Date.now() - t; const L = W.languages(w, 96), f = (v, c) => S.ipa(W.at(w, v, c, 96).form, false);
  const kinds = {}; for (const x of w.innos) kinds[x.kind] = (kinds[x.kind] || 0) + 1;
  console.log(`\nseed ${seed} ${t}ms villages ${w.vs.length} languages ${L.groups.length} [${L.groups.map(g => g.m.length)}]`, JSON.stringify(kinds), 'svo', w.vs.filter(v => W.orderAt(w, v.i, 96) === 'svo').length, 'endings', JSON.stringify(w.proto.end));
  for (const x of w.innos.filter(x => x.kind === 'gram' && x.at.length > 3).slice(0, 5)) console.log('   new', x.k, 'from', w.CONCEPTS[x.c], 'year', x.g * 25, 'reach', x.at.length);
  for (const g of L.groups.slice(0, 5)) for (const k of ['pl', 'acc', 'pst']) {
    const rows = Object.entries(w.SLOT[k]).map(([c, i]) => [w.CONCEPTS[c], f(g.seat, +c), f(g.seat, i), S.ending(W.at(w, g.seat, +c, 96).form, W.at(w, g.seat, i, 96).form)]);
    const odd = rows.filter(r => r[3] === null), zero = rows.filter(r => r[3] === '').length;
    console.log('  ', g.name.slice(0, 14).padEnd(14), k.padEnd(3), `zero ${zero} odd ${odd.length}/${rows.length}`, ' regular', rows.filter(r => r[3]).slice(0, 2).map(r => `${r[0]} ${r[1]}/${r[2]}`).join(', '), ' odd', odd.slice(0, 4).map(r => `${r[0]} ${r[1]}/${r[2]}`).join(', '));
  }
}
