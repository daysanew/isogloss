// Writing: someone draws a fish for the first sound of "fish", and two thousand years later it is three strokes and nobody remembers the fish.
'use strict';
const Script = (() => {
  const S = typeof Sounds !== 'undefined' ? Sounds : require('./sounds.js');
  const World_ = typeof World !== 'undefined' ? World : require('./world.js');
  // pictures: strokes of x,y points in a ten-by-ten box
  const PICS = {
    water: '0,3 2,1 4,3 6,1 8,3 10,1|0,6 2,4 4,6 6,4 8,6 10,4|0,9 2,7 4,9 6,7 8,9 10,7', fire: '2,10 1,6 3,3 4,5 5,0 7,4 8,3 9,7 8,10|4,10 5,7 6,10', stone: '1,9 2,4 5,2 8,4 9,9 1,9|4,5 6,7',
    sun: '5,1 8,2 9,5 8,8 5,9 2,8 1,5 2,2 5,1|4.4,5 5.6,5', moon: '7,0 3,2 2,5 3,8 7,10 5,7 5,3 7,0', star: '5,0 5,10|1,2 9,8|9,2 1,8', sky: '0,4 2,1 5,0 8,1 10,4|3,6 3,9|7,6 7,9', night: '0,3 5,0 10,3|5,3 5,6|3,8 5,6 7,8',
    wind: '0,4 6,4 8,2 6,0 4,2|0,7 8,7 10,9 8,10', rain: '1,3 3,1 7,1 9,3 1,3|2,5 1,9|5,5 4,9|8,5 7,9', snow: '5,0 5,10|0,5 10,5|2,2 8,8', sea: '0,4 3,1 5,4 8,1 10,4|0,8 10,8', mountain: '0,10 3,3 5,6 7,1 10,10',
    river: '3,0 1,3 4,6 2,10|7,0 5,3 8,6 6,10', island: '1,7 3,3 7,3 9,7|0,9 3,8 6,9 10,8', eye: '0,5 5,2 10,5 5,8 0,5|5,4 5,6', ear: '3,3 5,0 8,2 7,6 5,7 5,10 3,9|5,3 6,5', mouth: '0,4 3,3 5,4 7,3 10,4 5,8 0,4|0,4 10,4',
    hand: '3,10 2,6 0,4|3,6 3,1|5,6 5,0|7,6 7,1|3,10 7,10 8,6 9,3', tooth: '2,1 8,1 8,5 7,10 5,6 3,10 2,5 2,1', tear: '5,0 8,6 5,10 2,6 5,0', tongue: '1,2 9,2|3,2 3,7 5,10 7,7 7,2|5,3 5,7',
    mother: '5,0 7,2 5,4 3,2 5,0|5,4 5,10|1,6 9,6|6,7 8,8', child: '5,1 6,3 5,4 4,3 5,1|5,4 5,8|3,10 5,8 7,10', person: '5,0 6,2 5,3 4,2 5,0|5,3 5,7|2,5 8,5|3,10 5,7 7,10', tree: '5,10 5,0|1,5 5,7|9,3 5,5|2,1 5,3',
    leaf: '5,10 5,7 1,4 5,0 9,4 5,7|5,7 5,3', seed: '5,2 8,6 5,10 2,6 5,2|5,2 7,0', fish: '0,5 4,2 8,5 10,2 10,8 8,5 4,8 0,5|2.4,4.6 3.2,4.6', bird: '0,3 3,1 5,4 9,2 7,7 3,7 3,1|5,7 5,10', dog: '1,4 3,1 3,4 9,4 10,1|3,4 3,10|8,4 8,10|1,4 3,5',
    bee: '2,5 5,3 8,5 5,7 2,5|4,3 2,0|6,3 8,0|5,3 5,7', honey: '3,1 7,1 9,5 7,9 3,9 1,5 3,1|4,5 6,5', milk: '2,4 8,4 7,10 3,10 2,4|5,0 5,3', salt: '2,2 8,2 8,8 2,8 2,2|5,2 5,8|2,5 8,5', bread: '0,8 1,4 5,2 9,4 10,8 0,8|3,4 4,7|6,4 7,7',
    house: '1,10 1,5 5,0 9,5 9,10|4,10 4,7 6,7 6,10', door: '2,10 2,1 8,1 8,10|6,5 6,6.4', two: '3,1 3,9|7,1 7,9', three: '2,1 2,9|5,1 5,9|8,1 8,9', five: '1,1 1,9|3,1 3,9|5,1 5,9|7,1 7,9|0,8 9,2',
    see: '1,4 5,1 9,4 5,6 1,4|4,6 3,10|6,6 7,10', give: '0,7 4,5 9,7|6,1 8,3 6,5 4,3 6,1', go: '0,2 4,5 0,8|5,2 9,5 5,8', hold: '2,1 1,5 5,9 9,5 8,1|5,3 5,5',
  };
  for (const k in PICS) PICS[k] = PICS[k].split('|').map(s => s.split(' ').map(p => p.split(',').map(Number)));
  const PEN0 = { round: .8, nib: 0, ang: .7, slant: 0, dir: 'ltr', w: .95, name: 'reed' };
  const HANDS = [
    { id: 'chisel', set: { round: 0, nib: 0, w: 1.15, slant: 0 }, say: 'carve their letters with a chisel, and the curves go straight' },
    { id: 'brush', set: { round: 1, nib: 1.5, ang: .75, w: .35 }, say: 'take up the brush, and the letters swell and thin' },
    { id: 'quill', set: { round: .6, nib: 1.05, ang: -.6, w: .4 }, say: 'cut a quill, and write with a slanted edge' },
    { id: 'hurry', set: { slant: .28, round: .9 }, say: 'write in a hurry, and the letters start to lean' },
    { id: 'rtl', set: { dir: 'rtl' }, say: 'start writing from right to left' },
    { id: 'down', set: { dir: 'down' }, say: 'start writing from top to bottom' },
  ];

  // ---------- shapes ----------
  const len = s => { let d = 0; for (let i = 1; i < s.length; i++) d += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return d; };
  const cost = g => g.reduce((t, s) => t + .6 + (s.length - 1) * .5, 0);
  function fit(g) { // scale back to letter height
    let x0 = 99, x1 = -99, y0 = 99, y1 = -99; for (const s of g) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = Math.max(.1, x1 - x0), h = Math.max(.1, y1 - y0), kx = w < 2.5 ? 1 : Math.min(9, Math.max(5, w)) / w, ky = h < 2.5 ? 1 : Math.max(8, h) / h, oy = h * ky < 4 ? 5 - h * ky / 2 : 10 - h * ky;
    return g.map(s => s.map(([x, y]) => [+((x - x0) * kx).toFixed(2), +((y - y0) * ky + oy).toFixed(2)]));
  }
  function dots(g) { const L = g.reduce((t, s) => t + len(s), 0) || 1, out = []; for (const s of g) { const n = Math.max(2, Math.round(len(s) / L * 22)); let tot = len(s) / n, acc = 0; out.push(s[0]); for (let i = 1; i < s.length; i++) { const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); let t = tot - acc; while (t <= d && d > 0) { out.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t / d, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t / d]); t += tot; } acc = d - (t - tot); } } return out; }
  const known = new WeakMap(), pairs = new Map(); let shapes = 0; // the same shape is shared by many villages, so compare each pair once
  const about = g => { let k = known.get(g); if (!k) known.set(g, k = { id: ++shapes, d: dots(g) }); return k; };
  function unlike(a, b) {
    const A = about(a), B = about(b), key = A.id < B.id ? A.id * 1048576 + B.id : B.id * 1048576 + A.id; let u = pairs.get(key); if (u !== undefined) return u;
    const one = (P, Q) => { let t = 0; for (const p of P) { let m = 1e9; for (const q of Q) { const x = p[0] - q[0], y = p[1] - q[1], d = x * x + y * y; if (d < m) m = d; } t += Math.sqrt(m); } return t / P.length; };
    u = Math.max(one(A.d, B.d), one(B.d, A.d)); pairs.set(key, u); return u;
  }
  function simpler(g, r) { // what a tired hand does to a letter
    g = g.map(s => s.map(p => p.slice())); const k = r();
    if (k < .34 && g.length > 1 && cost(g) > 2.6) { let i = 0; g.forEach((s, j) => { if (len(s) * (.7 + .6 * r()) < len(g[i])) i = j; }); g.splice(i, 1); } // lose the smallest mark
    else if (k < .78) { let best = null; g.forEach((s, i) => { for (let j = 1; j < s.length - 1; j++) { const [a, b, c] = [s[j - 1], s[j], s[j + 1]], ar = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) * (.7 + .6 * r()); if (!best || ar < best[0]) best = [ar, i, j]; } }); if (best && cost(g) > 2) g[best[1]].splice(best[2], 1); } // cut a corner
    else if (k < .84) g = g.map(s => s.map(([x, y]) => [y, 10 - x])); // turn on its side
    else if (k < .88) g = g.map(s => s.map(([x, y]) => [10 - x, y])); // flip
    else if (k < .94 && g.length > 1) { const i = r.int(g.length - 1); if (Math.hypot(g[i][g[i].length - 1][0] - g[i + 1][0][0], g[i][g[i].length - 1][1] - g[i + 1][0][1]) < 4) { g[i] = g[i].concat(g[i + 1]); g.splice(i + 1, 1); } } // don't lift the pen
    else { const s = r.pick(g), e = r() < .5 ? 0 : s.length - 1; s[e] = [s[e][0], Math.max(-2, Math.min(12, s[e][1] + (r() < .5 ? -3 : 3)))]; } // let a tail run on
    return fit(g.filter(s => s.length > 1 && len(s) > .3));
  }

  // ---------- the history of writing ----------
  function add(w) {
    const r = World_.rng(w.seed * 104729 + 71), n = w.vs.length, G = w.GENS, letters = [], ep = w.vs.map(() => []), gl = w.vs.map(() => ({})), pen = w.vs.map(() => []), innos = [], log = [], had = w.vs.map(() => new Set()), live = []; pairs.clear();
    const form = (v, c, g) => World_.at(w, v, c, g).form, scriptOf = v => ep[v].length ? ep[v][ep[v].length - 1].s : -1, last = a => a[a.length - 1];
    const alike = (a, b, g) => { let d = 0, k = 0; for (let c = 0; c < w.NC; c += 5) { d += S.wordDist(form(a, c, g), form(b, c, g)); k++; } return Math.max(.05, 1 - 1.5 * d / k); };
    function invent(v, g, s) {
      const count = {}, words = []; for (let c = 0; c < w.NC; c++) { const f = form(v, c, g); words.push([w.CONCEPTS[c], f]); for (const x of f.s) count[x[0]] = (count[x[0]] || 0) + 1; }
      const used = new Set(), need = Object.keys(count).filter(p => count[p] > 1 || S.isV(p)).sort((a, b) => count[b] - count[a]), mine = [], waiting = [];
      for (const p of need) { const ok = words.filter(([c, f]) => PICS[c] && !used.has(c) && f.s[0][0] === p); if (!ok.length) { waiting.push(p); continue; } const [c, f] = r.pick(ok); used.add(c); mine.push({ p, pic: c, word: f, first: true, st: fit(PICS[c]) }); }
      for (const p of waiting) {
        const near = mine.filter(m => S.isV(m.p) === S.isV(p)).map(m => [S.segDist(m.p, p), m]).sort((a, b) => a[0] - b[0])[0];
        if (near && near[0] < .32) { mine.push({ p, from: near[1].id ?? mine.indexOf(near[1]), twin: near[1], st: fit(near[1].st.concat([r() < .5 ? [[2, 11.5], [8, 11.5]] : [[7.5, -2.2], [9.5, -.6]]])) }); continue; } // borrow a neighbour's letter and add a mark
        const ok = words.filter(([c, f]) => PICS[c] && !used.has(c) && f.s.some(x => x[0] === p)); if (ok.length) { const [c, f] = r.pick(ok); used.add(c); mine.push({ p, pic: c, word: f, first: false, st: fit(PICS[c]) }); }
      }
      for (const m of mine) { m.id = letters.length; m.v = v; m.g = g; m.s = s; if (m.twin) { m.from = m.twin.id; delete m.twin; } letters.push(m); gl[v][m.id] = [{ g, v, st: m.st, year: g, prev: null }]; }
      ep[v].push({ g, kind: 'invent', src: -1, s }); pen[v].push({ g, ...PEN0 }); log.push({ g, t: 'script', v, s, n: mine.length });
    }
    function learn(v, u, g, kind) { const s = scriptOf(u); ep[v].push({ g, kind, src: u, s }); for (const l of letters) if (l.s === s) { const h = last(gl[u][l.id]); (gl[v][l.id] = gl[v][l.id] || []).push({ ...h, g }); } pen[v].push({ ...last(pen[u]), g }); had[v] = new Set(had[u]); }
    const first = w.vs.filter(v => w.settled[v.i] >= 0).sort((a, b) => b.size - a.size)[r.int(3)].i, g0 = Math.max(26 + r.int(12), w.settled[first] + 6), g1 = g0 + 8 + r.int(14);
    const wars = w.log.filter(l => l.t === 'conquest');
    for (let g = g0; g <= G; g++) {
      if (g === g0) invent(first, g, 0);
      if (g === g1) { const far = w.vs.filter(v => !ep[v.i].length && w.settled[v.i] < g - 4).map(v => [Math.hypot(v.x - w.vs[first].x, v.y - w.vs[first].y) * (.6 + Math.sqrt(v.size)), v.i]).sort((a, b) => b[0] - a[0]); if (far.length > 12) invent(far[r.int(3)][1], g, 1); } // someone far away has the same idea
      for (const l of wars) if (l.g === g && ep[l.v].length) for (const v of l.took) learn(v, l.v, g, 'conquest');
      for (const e of w.edges) for (const [u, v] of [[e.a, e.b], [e.b, e.a]]) if (ep[u].length && !ep[v].length && w.settled[v] < g && last(ep[u]).g < g && r() < e.w * .75 * w.vs[u].size / (w.vs[u].size + w.vs[v].size) + .01) learn(v, u, g, 'learn');
      const start = o => { const x = { id: innos.length, g, at: [[o.v, g]], life: 6 + r.int(14), vigor: .5 + r() * .9, ...o }; innos.push(x); had[o.v].add(x.id); live.push(x); return x; };
      for (const { i: v, size } of w.vs) if (ep[v].length && last(ep[v]).g < g) {
        const mine = letters.filter(l => l.s === scriptOf(v));
        if (r() < .13 * Math.min(1.6, Math.sqrt(size))) {
          const l = r.weighted(mine, l => cost(last(gl[v][l.id]).st) ** 2.2); let st = simpler(last(gl[v][l.id]).st, r); if (cost(st) > 5) st = simpler(st, r);
          if (st.length && mine.every(m => m === l || unlike(last(gl[v][m.id]).st, st) > .8)) { const x = start({ kind: 'letter', v, l: l.id }); gl[v][l.id].push({ g, v, st, inno: x.id, year: g, prev: last(gl[v][l.id]) }); }
        }
        if (g > g0 + 7 && r() < .0042) { const now = last(pen[v]), opts = HANDS.filter(h => Object.keys(h.set).some(k => now[k] !== h.set[k]) && now.name !== h.id); const h = r.weighted(opts, h => h.id === 'rtl' || h.id === 'down' ? .5 : 1), x = start({ kind: 'hand', v, hand: h.id }); x.vigor *= 1.6; pen[v].push({ ...now, ...h.set, g, name: h.id.length > 4 ? h.id : now.name }); log.push({ g, t: 'hand', v, s: x.id }); }
        if (g - last(ep[v]).g > 20 && r() < .0035) { const x = start({ kind: 'reform', v }); ep[v].push({ g, kind: 'reform', src: -1, s: scriptOf(v), inno: x.id }); log.push({ g, t: 'reform', v, s: x.id }); }
      }
      for (let k = live.length - 1; k >= 0; k--) { const x = live[k]; if (g - x.g > x.life) { live.splice(k, 1); continue; } if (x.g === g) continue; const s = letters[x.l]?.s ?? scriptOf(x.v);
        for (const [u] of x.at.slice()) for (const e of w.adj[u]) { const v = e.to; if (!ep[v].length || had[v].has(x.id) || scriptOf(v) !== s || scriptOf(u) !== s || last(ep[v]).g >= g && x.kind === 'reform') continue;
          const p = x.vigor * e.w * 2.4 * w.vs[u].size / (w.vs[u].size + w.vs[v].size) * (x.kind === 'reform' ? alike(u, v, g) : .8); if (r() >= p) continue;
          had[v].add(x.id); x.at.push([v, g]);
          if (x.kind === 'letter') { const h = last(gl[u][x.l]); if (letters.every(m => m.s !== s || m.id === x.l || unlike(last(gl[v][m.id]).st, h.st) > .6)) gl[v][x.l].push({ ...h, g }); }
          else if (x.kind === 'hand') { const q = HANDS.find(h => h.id === x.hand), now = last(pen[v]); pen[v].push({ ...now, ...q.set, g, name: q.id.length > 4 ? q.id : now.name }); }
          else ep[v].push({ g, kind: 'reform', src: -1, s, inno: x.id }); } }
    }
    w.wr = { letters, ep, gl, pen, innos, log, memo: new Map(), first: g0 }; w.log = w.log.concat(log).sort((a, b) => a.g - b.g); return w;
  }

  // ---------- reading it back ----------
  const upto = (a, g) => { let x = null; for (const y of a || []) { if (y.g > g) break; x = y; } return x; };
  const writes = (w, v, g) => upto(w.wr.ep[v], g);
  // Nobody turns their writing round overnight. For a hundred years after a change both ways are in use, and the old one leads for the first half.
  const TURN = 4;
  function turning(w, v, g) { let was = null, now = null, at = -99; for (const p of w.wr.pen[v]) { if (p.g > g) break; if (now && p.dir !== now) { was = now; at = p.g; } now = p.dir; } return was && was !== now && g - at < TURN ? { was, now, at, share: (g - at + .6) / TURN } : null; }
  const penAt = (w, v, g) => { const p = upto(w.wr.pen[v], g) || PEN0, t = turning(w, v, g); return t && t.share < .5 ? { ...p, dir: t.was } : p; };
  const glyph = (w, v, l, g) => upto(w.wr.gl[v][l], g) || { st: w.wr.letters[l].st, g: w.wr.letters[l].g };
  function sound(w, f, s) { // write down what is heard, with the letters there are
    const L = w.wr.letters.filter(l => l.s === s), pickL = p => { let b = null, d = 9; for (const l of L) if (S.isV(l.p) === S.isV(p)) { const q = S.segDist(l.p, p); if (q < d) { d = q; b = l.id; } } return b; }, out = [];
    f.s.forEach((x, i) => { const id = pickL(x[0]); if (id === null) return; out.push(id); if (S.isLong(x)) out.push(id); if (S.isNas(x)) { const k = pickL('n'); if (k !== null) out.push(k); } }); return out;
  }
  // The spelling is as old as the last time anyone had reason to think about it.
  function spell(w, v, c, g) {
    const e = writes(w, v, g); if (!e) return null; const h = w.hist[v][c]; let k = h.length - 1; while (k > 0 && h[k].g > g) k--;
    let b = e.g, why = e; for (; k >= 0 && h[k].g > e.g; k--) if (h[k].t !== 'sound') { b = h[k].g; why = h[k]; break; }
    const key = v + '.' + c + '.' + b; let x = w.wr.memo.get(key); if (x !== undefined) return x; w.wr.memo.set(key, null); // null while working, in case two villages lent it to each other
    let ids = null, since = b; const f = World_.at(w, v, c, b).form, from = u => { const y = writes(w, u, b), s = y && y.s === e.s && spell(w, u, c, b); return s && S.wordDist(World_.at(w, u, c, b).form, f) < .45 ? s : null; };
    if (why === e) { if (e.kind === 'learn' || e.kind === 'conquest') { const s = from(e.src); if (s) { ids = s.ids; since = s.since; } } }
    else if (why.t === 'borrowed') { const s = from(why.src); if (s) { ids = s.ids; since = s.since; } }
    else if (why.t === 'coined' && why.parts) { const parts = w.innos[why.inno].gloss.split(' ').map(q => w.CI[q]); if (parts.length === why.parts.length && !parts.includes(c)) { const ss = parts.map(q => spell(w, v, q, b)); if (ss.every(Boolean)) { ids = parts.length === 2 && !World_.modFirst(w, v, b) ? ss[1].ids.concat(ss[0].ids) : ss.flatMap(s => s.ids); since = Math.min(...ss.map(s => s.since)); } } }
    else if (why.suf && c > w.NC) { const s = spell(w, v, w.INF[c - w.NC - 1].c, b); if (s) { ids = s.ids.concat(sound(w, { s: why.suf }, e.s)); since = s.since; } }
    x = { ids: ids || sound(w, f, e.s), since, set: b }; w.wr.memo.set(key, x); return x;
  }

  // ---------- drawing letters ----------
  function ink(st, pen, k, ox, oy) { // one glyph as path data, k pixels to a tenth of a letter
    let d = ''; const nx = Math.cos(pen.ang) * pen.nib * .5, ny = -Math.sin(pen.ang) * pen.nib * .5, F = q => (Math.round(q * 100) / 100), P = (x, y) => F(ox + (x + (10 - y) * pen.slant) * k) + ' ' + F(oy + y * k);
    for (const s of st) {
      let p = s; if (pen.round > .05 && s.length > 2) { p = []; const shut = Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < .3, n = s.length, at = i => shut ? s[(i + n - 1) % (n - 1)] : s[Math.max(0, Math.min(n - 1, i))], q = pen.round * .5; for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = s[i], c = s[i + 1], e = at(i + 2); for (let t = 0; t < 1; t += .2) { const t2 = t * t, t3 = t2 * t, h = j => (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * q * (c[j] - a[j]) + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * q * (e[j] - b[j]); p.push([h(0), h(1)]); } } p.push(s[n - 1]); }
      if (!pen.nib) { d += 'M' + p.map(q => P(...q)).join('L'); continue; }
      for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], q = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]; const area = (b[0] - a[0]) * ny - (b[1] - a[1]) * nx; if (area > 0) q.reverse(); d += 'M' + q.map(z => P(...z)).join('L') + 'Z'; }
    } return d;
  }
  // Lays out words (lists of glyph strokes). Returns boxes with path data, plus the pen width to stroke with.
  function word(glyphs, pen, size) {
    const k = size / 10, down = pen.dir === 'down', gap = 2.4 * k; let at = 0, d = '', wide = 0; const list = pen.dir === 'rtl' ? glyphs.slice().reverse() : glyphs, W = g => Math.max(1.5, ...g.flat().map(p => p[0])) * k, wmax = down ? Math.max(1, ...glyphs.map(W)) : 0;
    for (const g of list) { const w = W(g); d += down ? ink(g, pen, k, (wmax - w) / 2, at) : ink(g, pen, k, at, 0); at += (down ? 10 * k + 1.8 * k : w + gap); wide = Math.max(wide, w); }
    const lean = pen.slant * 10 * k; return down ? { d, w: wide + lean, h: Math.max(1, at - 1.8 * k), lw: pen.w * k } : { d, w: Math.max(1, at - gap) + lean, h: size, lw: pen.w * k };
  }
  const written = (w, v, c, g, size, pen = penAt(w, v, g)) => { const s = spell(w, v, c, g); return s && word(s.ids.map(l => glyph(w, v, l, g).st), pen, size); };
  return { add, writes, turning, penAt, glyph, spell, word, written, PICS, HANDS, PEN0, cost, fit, unlike };
})();
if (typeof module !== 'undefined') module.exports = Script;
