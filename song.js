// A lullaby from the first village. It rhymed once.
'use strict';
const Song = (() => {
  const S = typeof Sounds !== 'undefined' ? Sounds : require('./sounds.js'), W_ = typeof World !== 'undefined' ? World : require('./world.js');
  const ENDS = ['water', 'fire', 'stone', 'sun', 'moon', 'star', 'sky', 'snow', 'sea', 'mountain', 'river', 'island', 'eye', 'ear', 'hand', 'tear', 'tree', 'leaf', 'seed', 'fish', 'bee', 'honey', 'milk', 'salt', 'bread', 'house', 'door'];
  // each line is a small sentence, then "sleep", then the word that has to rhyme
  const LINES = [
    [['Night comes.', { s: { c: 'night' }, v: 'come' }], ['The bird sleeps.', { s: { c: 'bird' }, v: 'sleep' }]],
    [['The rain does not come.', { s: { c: 'rain' }, v: 'come', not: true }], ['The wind does not come.', { s: { c: 'wind' }, v: 'come', not: true }]],
    [['The mother holds the child.', { s: { c: 'mother' }, v: 'hold', o: { c: 'child' } }], ['The dog sleeps.', { s: { c: 'dog' }, v: 'sleep' }]],
    [['The child sees the night.', { s: { c: 'child' }, v: 'see', o: { c: 'night' } }], ['The mother says:', { s: { c: 'mother' }, v: 'say' }]],
  ];
  // Two words rhyme when they share every vowel from the stress on, and end the same way. 2 yes, 1 only the last vowel and what follows, 0 no.
  function rhyme(a, b) {
    const tail = w => { let e = w.s.length - 1; while (e >= 0 && !S.isV(w.s[e])) e--; return { v: w.s.slice(Math.min(w.st, e)).filter(S.isV), end: w.s.slice(e + 1).join(' '), last: w.s[e][0] }; }, x = tail(a), y = tail(b);
    if (x.end !== y.end || x.last !== y.last) return 0; return x.v.join(' ') === y.v.join(' ') ? 2 : 1;
  }
  function add(w) { // find the four best rhymes the first language has to offer
    const P = w.proto.words, all = []; for (let i = 0; i < ENDS.length; i++) for (let j = i + 1; j < ENDS.length; j++) { const a = P[w.CI[ENDS[i]]], b = P[w.CI[ENDS[j]]], k = rhyme(a, b); if (k) { let same = 0; while (same < Math.min(a.s.length, b.s.length) && a.s[a.s.length - 1 - same] === b.s[b.s.length - 1 - same]) same++; all.push([k * 10 + same, w.CI[ENDS[i]], w.CI[ENDS[j]]]); } }
    const deg = {}; for (const [k, a, b] of all) if (k >= 20) for (const c of [a, b]) deg[c] = (deg[c] || 0) + 1; // take the words with fewest partners first, so four pairs fit
    all.sort((a, b) => (b[0] >= 20) - (a[0] >= 20) || (deg[a[1]] || 0) + (deg[a[2]] || 0) - (deg[b[1]] || 0) - (deg[b[2]] || 0) || b[0] - a[0]); const used = new Set(), pairs = []; for (const [, a, b] of all) if (pairs.length < 4 && !used.has(a) && !used.has(b)) { used.add(a); used.add(b); pairs.push([a, b]); }
    for (const c of ENDS.map(e => w.CI[e])) { if (pairs.length >= 4) break; if (!used.has(c)) { const d = ENDS.map(e => w.CI[e]).find(x => x !== c && !used.has(x)); used.add(c); used.add(d); pairs.push([c, d]); } }
    w.song = { pairs }; return w;
  }
  // the form a village's own forebears used, even before the village stood
  function formAt(w, v, c, g) { while (w.settled[v] > g) { v = w.from[v]; if (v < 0) return null; } return W_.at(w, v, c, g); }
  function level(w, v, k, g) { const [a, b] = w.song.pairs[k], x = formAt(w, v, a, g), y = formAt(w, v, b, g); return x && y ? rhyme(x.form, y.form) : -1; }
  const count = (w, v, g) => w.song.pairs.filter((p, k) => level(w, v, k, g) === 2).length;
  function broke(w, v, k, g) { // when the rhyme was last lost, and to what
    let y = g; while (y >= 0 && level(w, v, k, y) !== 2) y--; if (y < 0 || y === g) return null; const [a, b] = w.song.pairs[k];
    for (const c of [a, b]) { const n = formAt(w, v, c, y + 1); if (n && n.form !== formAt(w, v, c, y).form) return { g: y + 1, c, n }; } return { g: y + 1, c: a, n: null };
  }
  const TUNES = [[[7, 9, 7, 4, 7, 9, 7, 2], [4, 7, 4, 2, 4, 2, -3, 0]], [[12, 9, 7, 9, 7, 4, 7, 4], [4, 7, 9, 7, 4, 2, 4, 0]]];
  // The tune has eight notes a line however many syllables a language needs, so worn-down languages sing it with fewer.
  function tune(words, k, second) { const T = TUNES[k % 2][second ? 1 : 0], n = words.reduce((t, f) => t + f.s.filter(S.isV).length, 0); let j = 0; return words.map((f, wi) => { let last = -1; f.s.forEach((x, i) => { if (S.isV(x)) last = i; }); return f.s.map((x, i) => [x, i]).filter(([x]) => S.isV(x)).map(([, i]) => { const end = wi === words.length - 1 && i === last, q = end ? 7 : Math.floor(j * 8 / n); j++; return [T[q], end ? 820 : i === f.st ? 330 : 230]; }); }); }
  return { LINES, rhyme, add, level, count, broke, tune, formAt };
})();
if (typeof module !== 'undefined') module.exports = Song;
