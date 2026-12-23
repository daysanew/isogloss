// node test-script.js [seed] [out.html]   checks spelling and draws how the letters changed
const S = require('./sounds.js'), W = require('./world.js'), X = require('./script.js'), fs = require('fs');
const seed = +(process.argv[2] || 1); let t = Date.now(); const w = W.make(seed), a = Date.now() - t; t = Date.now(); X.add(w);
const R = w.wr, kinds = {}; for (const x of R.innos) (kinds[x.kind] = kinds[x.kind] || []).push(x.at.length);
console.log('seed', seed, 'world', a + 'ms', 'writing', Date.now() - t + 'ms', 'literate by', [40, 56, 72, 96].map(g => w.vs.filter(v => X.writes(w, v.i, g)).length).join('/'), 'letters', [0, 1].map(s => R.letters.filter(l => l.s === s).length));
for (const k in kinds) console.log('  ', k, kinds[k].length, 'mean reach', (kinds[k].reduce((p, q) => p + q, 0) / kinds[k].length).toFixed(1));
for (const l of R.letters) console.log('  ', l.s, l.p, l.pic ? l.pic + ' ' + S.ipa(l.word) : 'from ' + R.letters[l.from].p);
const L = W.languages(w, 96), rd = (v, c) => { const s = X.spell(w, v, c, 96); return s ? s.ids.map(i => R.letters[i].p).join('') + ' (' + s.since * 25 + ')' : '-'; };
let bad = 0, gap = 0, n = 0; for (const v of w.vs) if (X.writes(w, v.i, 96)) for (let c = 0; c < w.NS; c++) { const s = X.spell(w, v.i, c, 96); if (!s.ids.length) bad++; gap += s.ids.length - W.at(w, v.i, c, 96).form.s.length; n++; }
console.log('unspellable', bad, 'letters beyond sounds per word', (gap / n).toFixed(2));
for (const g of L.groups.slice(0, 6)) console.log('  ', g.name, 'pen', X.penAt(w, g.seat, 96).name, X.penAt(w, g.seat, 96).dir, ' ', ['moon', 'fish', 'child', 'water', 'river', 'mother'].map(c => c + ' ' + S.ipa(W.at(w, g.seat, w.CI[c], 96).form, false) + ' <' + rd(g.seat, w.CI[c]) + '>').join('  '));
if (process.argv[3]) { // rows: letters; columns: first drawing, then five villages at the end
  const vs = L.groups.slice(0, 7).map(g => g.seat).filter(v => X.writes(w, v, 96)); let o = ''; const cell = (st, pen, x, y) => { const q = X.word([st], { ...pen, dir: 'ltr' }, 34); o += `<path transform="translate(${x},${y})" d="${q.d}" fill="${pen.nib ? '#123' : 'none'}" stroke="#123" stroke-width="${q.lw}" stroke-linejoin="round" stroke-linecap="round"/>`; };
  R.letters.forEach((l, i) => { const y = 14 + (i % 16) * 54, x0 = 10 + (i / 16 | 0) * 560; o += `<text x="${x0}" y="${y + 24}" font-size="18">${l.p}</text>`; cell(l.st, X.PEN0, x0 + 30, y); vs.forEach((v, k) => { if (X.writes(w, v, 96).s === l.s) cell(X.glyph(w, v, l.id, 96).st, X.penAt(w, v, 96), x0 + 110 + k * 62, y); }); });
  fs.writeFileSync(process.argv[3], `<!DOCTYPE html><meta charset="utf-8"><svg xmlns="http://www.w3.org/2000/svg" width="1700" height="890" style="background:#fff">${o}</svg>`);
}
