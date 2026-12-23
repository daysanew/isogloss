// node test-voice.js   measures the synthesised vowels against the resonances they should have
const V = require('./voice.js'), S = require('./sounds.js');
const mag = (d, f) => { let a = 0, b = 0; d.forEach((x, i) => { const h = .5 - .5 * Math.cos(2 * Math.PI * i / d.length); a += h * x * Math.cos(2 * Math.PI * f * i / V.SR); b += h * x * Math.sin(2 * Math.PI * f * i / V.SR); }); return Math.hypot(a, b); };
for (const v of ['a', 'i', 'u', 'e', 'o', 'y']) {
  const t = Date.now(), d = V.render({ s: [v + 'ː'], st: 0 }), ms = Date.now() - t, mid = Array.from(d.slice(d.length / 2 - 1024, d.length / 2 + 1024)), e = [];
  for (let f = 180; f < 3300; f += 60) { let m = 0; for (let k = -60; k <= 60; k += 15) m = Math.max(m, mag(mid, f + k)); e.push([f, m]); }
  const pk = e.filter((x, i) => i && i < e.length - 1 && x[1] >= e[i - 1][1] && x[1] > e[i + 1][1]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]).sort((a, b) => a - b);
  console.log(v, 'wants', S.VOWELS[v] && V.VOWELS[v].join(' '), ' has', pk.join(' '), ' ', ms + 'ms');
}
for (const w of ['s p a n u s', 'ʃ iː n w ə', 'm i ɲ e\u0303', 'r a ʔ a', 'ʧ e x r o t']) {
  const s = w.split(' '), d = V.render({ s, st: s.findIndex(S.isV) }), n = 36, L = d.length / n | 0;
  console.log(w.padEnd(14), (d.length / V.SR).toFixed(2) + 's', d.some(Number.isNaN) ? 'BROKEN' : 'ok', '|' + Array.from({ length: n }, (_, k) => { let q = 0; for (let i = 0; i < L; i++) q += d[k * L + i] ** 2; return ' .:-=+*#%@'[Math.min(9, Math.sqrt(q / L) * 34 | 0)]; }).join('') + '|');
}
