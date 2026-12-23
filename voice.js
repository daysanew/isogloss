// A small formant synthesiser: a buzzing larynx, a hissing breath, and a throat that changes shape.
'use strict';
const Voice = (() => {
  const S = typeof Sounds !== 'undefined' ? Sounds : require('./sounds.js');
  const SR = 22050, FR = 44; // samples a second, samples per control frame (2 ms)
  const V = { i: [280, 2250, 2950], y: [280, 1850, 2150], u: [310, 850, 2250], e: [400, 2050, 2600], 'ø': [400, 1580, 2200], 'ə': [500, 1450, 2450], o: [430, 850, 2400], 'ɛ': [580, 1800, 2500], 'ɔ': [600, 930, 2450], a: [760, 1300, 2500] };
  const locus = (p, f2) => p === 0 ? [250, 900, 2200] : p < 2 ? [280, 1700, 2650] : p < 3 ? [280, 1900, 2500] : p === 3 ? [270, 2200, 2950] : [280, f2 > 1500 ? 2150 : 1050, 2300];
  // hiss: centre, width, loudness
  const HISS = { s: [5800, 1900, .42], z: [5600, 1900, .24], 'ʃ': [2900, 1000, .42], 'ʒ': [2800, 1000, .24], f: [4200, 5000, .13], v: [3800, 5000, .05], 'θ': [6300, 4500, .14], 'ð': [5500, 4500, .04], x: [1500, 500, .3], 'ɣ': [1400, 600, .07] };
  const BURST = { 0: [900, 1200, .35], 1: [4200, 1800, .5], 1.4: [4800, 1800, .4], 2.3: [2900, 1100, .4], 4: [1700, 500, .6], 5: [900, 900, .1] };

  function phases(w, who = {}) {
    let syl = 0; const T = who.tune, note = k => T ? who.f0 * 2 ** (T[Math.min(k, T.length - 1)][0] / 12) : 0;
    const out = [], s = w.s, vf = i => { // the nearest vowel shapes the consonants beside it
      for (let d = 1; d < s.length; d++) { if (S.isV(s[i + d])) return V[s[i + d][0]]; if (S.isV(s[i - d])) return V[s[i - d][0]]; } return V['ə']; };
    const add = (ms, f, o) => out.push({ ms, f, av: 0, ah: 0, af: 0, hc: 3000, hw: 2000, bw: 1, nas: 0, st: 0, hz: note(syl), ...o });
    s.forEach((x, i) => {
      if (S.isV(x)) {
        const st = i === w.st, end = i >= s.length - 2;
        let ms = (x[0] === 'ə' ? 70 : st ? 145 : 92) * (S.isLong(x) ? 1.7 : 1) * (end ? 1.25 : 1);
        add(ms, V[x[0]], { av: st ? 1 : .78, nas: S.isNas(x) ? 1 : 0, bw: S.isNas(x) ? 2.4 : 1, st: st ? 1 : 0 }); if (T) { const p = out[out.length - 1]; p.ms = T[Math.min(syl, T.length - 1)][1] - (i ? 60 : 0); syl++; } return;
      }
      const m = S.manner(x), p = S.place(x), vo = S.voiced(x), near = vf(i), f = p === 5 ? near : locus(p, near[1]);
      if (m === 0 || m === 1) {
        if (x === 'ʔ') { add(i ? 70 : 20, near, {}); return; }
        add(i === 0 ? (vo ? 45 : 12) : vo ? 55 : 78, f, { av: vo ? .13 : 0, bw: 1.5 });
        if (s[i + 1] === x) return; // first half of a double: hold it
        const b = BURST[p] || BURST[4], c = p === 4 ? Math.max(1100, near[1] * 1.05) : b[0];
        add(9, f, { af: b[2] * (vo ? .55 : 1), hc: c, hw: b[1], av: vo ? .3 : 0 });
        if (m === 1) { const h = p < 2 ? HISS.s : HISS['ʃ']; add(vo ? 45 : 70, f, { af: h[2] * (vo ? .6 : 1), hc: h[0], hw: h[1], av: vo ? .35 : 0 }); }
        else if (!vo) add(i === s.length - 1 ? 30 : 20, near, { ah: .22 });
        return;
      }
      if (m === 2) {
        if (x === 'h') { add(62, near, { ah: .42 }); return; }
        const h = HISS[x]; add(vo ? 68 : 98, f, { af: h[2], hc: x === 'x' || x === 'ɣ' ? Math.max(1100, near[1] * .9) : h[0], hw: h[1], av: vo ? .42 : 0, bw: 1.3 }); return;
      }
      if (m === 3) { add(70, [260, [1000, 1500, 1500, 2050, 1200][Math.round(p)], 2400], { av: .5, bw: 2.6, nas: 1 }); return; }
      if (x === 'r') { const n = S.isV(s[i - 1]) && S.isV(s[i + 1]) ? 1 : 2, q = [430, 1350, 2000]; for (let k = 0; k < n; k++) { add(20, q, { av: .16 }); add(n > 1 ? 24 : 8, q, { av: .6 }); } return; }
      if (x === 'l') { add(66, [360, 1150, 2700], { av: .62 }); return; }
      if (x === 'ʎ') { add(74, [300, 2050, 2800], { av: .62 }); return; }
      add(58, x === 'w' ? [310, 720, 2200] : [275, 2250, 2950], { av: .66 });
    });
    return out;
  }
  const blur = (a, r) => { for (let k = 0; k < 2; k++) { const b = a.slice(); let s = 0; const n = a.length, g = i => b[Math.max(0, Math.min(n - 1, i))]; for (let i = -r; i <= r; i++) s += g(i); for (let i = 0; i < n; i++) { a[i] = s / (2 * r + 1); s += g(i + r + 1) - g(i - r); } } return a; };
  function reson() { let y1 = 0, y2 = 0, a = 0, b = 0, c = 0; return { set(f, w) { const r = Math.exp(-Math.PI * w / SR); c = -r * r; b = 2 * r * Math.cos(2 * Math.PI * Math.min(f, SR * .47) / SR); a = 1 - b - c; }, go(x) { const y = a * x + b * y1 + c * y2; y2 = y1; y1 = y; return y; } }; }

  function render(w, who = { f0: 125, size: 1 }) {
    const ph = phases(w, who), pad = 14, n = ph.reduce((t, p) => t + Math.max(1, Math.round(p.ms / 2)), 0) + pad * 2;
    const T = {}; for (const k of ['f1', 'f2', 'f3', 'av', 'ah', 'af', 'hc', 'hw', 'bw', 'nas', 'st', 'hz']) T[k] = new Float32Array(n);
    let t = 0; const lay = (p, m, quiet) => { for (let i = 0; i < m; i++, t++) { [T.f1[t], T.f2[t], T.f3[t]] = p.f; for (const k of ['av', 'ah', 'af', 'hc', 'hw', 'bw', 'nas', 'st', 'hz']) T[k][t] = quiet && 'avahaf'.includes(k) ? 0 : p[k]; } };
    lay(ph[0], pad, true); for (const p of ph) lay(p, Math.max(1, Math.round(p.ms / 2))); lay(ph[ph.length - 1], pad, true);
    for (const k of ['f1', 'f2', 'f3']) blur(T[k], 9);
    blur(T.av, 3); blur(T.ah, 3); blur(T.af, 1); blur(T.bw, 4); blur(T.nas, 5); blur(T.st, 22); blur(T.hz, 12);
    const out = new Float32Array(n * FR), R = [0, 1, 2, 3, 4].map(reson), N = reson(), Hs = reson(); let ph0 = 0, g0 = 0, seed = 7, lp = 0;
    const noise = () => { seed = Math.imul(seed, 1103515245) + 12345 | 0; return seed / 2147483648; };
    for (let i = 0; i < n; i++) {
      const z = who.size, f0 = who.tune ? T.hz[i] * (1 + .011 * Math.sin(i * .069)) : who.f0 * (1.06 - .24 * i / n + .2 * T.st[i]) * (1 + .008 * Math.sin(i * .071));
      R[0].set(T.f1[i] * z, 65 * T.bw[i]); R[1].set(T.f2[i] * z, 90 * T.bw[i]); R[2].set(T.f3[i] * z, 140); R[3].set(3500 * z, 230); R[4].set(4500 * z, 320); N.set(270 * z, 110); Hs.set(T.hc[i], T.hw[i]);
      for (let k = 0; k < FR; k++) {
        ph0 += f0 / SR; if (ph0 >= 1) ph0 -= 1;
        const g = ph0 < .4 ? .5 - .5 * Math.cos(Math.PI * ph0 / .4) : ph0 < .58 ? Math.cos(Math.PI / 2 * (ph0 - .4) / .18) : 0, d = g - g0; g0 = g;
        const nz = noise(); lp += .5 * (nz - lp);
        let x = d * 5 * T.av[i] + nz * .035 * T.av[i] * (ph0 < .58 ? 1 : .2) + lp * T.ah[i] * .55;
        const nasal = N.go(x) * T.nas[i] * .5;
        for (const r of R) x = r.go(x);
        out[i * FR + k] = x + nasal + Hs.go(nz) * T.af[i] * .5;
      }
    }
    let pk = 0; for (const x of out) pk = Math.max(pk, Math.abs(x)); const g = pk ? .72 / pk : 0; for (let i = 0; i < out.length; i++) out[i] *= g;
    return out;
  }

  let ctx = null, playing = [], turn = 0;
  function stop() { turn++; for (const p of playing) { try { p.stop(); } catch (e) { /* already over */ } } playing = []; }
  // Says a list of [word, speaker] one after another; onStep(i) fires as each begins, onStep(-1) at the end.
  function say(list, onStep = () => {}, gap = .28) {
    stop(); const me = turn;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { return false; }
    let i = 0; const next = () => {
      if (me !== turn) return; if (i >= list.length) { onStep(-1); return; }
      const [w, who, rest = gap] = list[i], d = render(w, who), b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0);
      const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(); playing = [s]; onStep(i++);
      setTimeout(next, (d.length / SR + rest) * 1000);
    }; next(); return true;
  }
  return { render, say, stop, SR, VOWELS: V };
})();
if (typeof module !== 'undefined') module.exports = Voice;
