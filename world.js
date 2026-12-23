// An island, its villages, and 2,400 years of what they do to one language.
'use strict';
const World = (() => {
  const S = typeof Sounds !== 'undefined' ? Sounds : require('./sounds.js');
  const W = 300, H = 236, STEP = 25, GENS = 96, NV = 112;

  function rng(seed) {
    let a = seed >>> 0;
    const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    r.int = n => Math.floor(r() * n);
    r.pick = a => a[r.int(a.length)];
    r.weighted = (a, f) => { let t = 0; const c = a.map(x => t += f(x)); if (!t) return a[0]; const k = r() * t; return a[c.findIndex(x => x > k)]; };
    r.gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
    return r;
  }

  // ---------- land ----------
  function noise2(r) {
    const N = 64, g = Float32Array.from({ length: N * N }, () => r());
    const at = (x, y) => g[((y % N + N) % N) * N + (x % N + N) % N], f = t => t * t * (3 - 2 * t);
    const one = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = f(x - X), v = f(y - Y);
      return (at(X, Y) * (1 - u) + at(X + 1, Y) * u) * (1 - v) + (at(X, Y + 1) * (1 - u) + at(X + 1, Y + 1) * u) * v; };
    return (x, y, oct = 5) => { let s = 0, a = .5, t = 0; for (let o = 0; o < oct; o++) { s += a * one(x, y); t += a; a *= .5; x = x * 2 + 11.3; y = y * 2 + 5.7; } return s / t; };
  }
  function heap() {
    const h = [], k = [];
    return {
      get size() { return h.length; },
      push(p, v) { let i = h.length; h.push(v); k.push(p); while (i) { const q = i - 1 >> 1; if (k[q] <= p) break; h[i] = h[q]; k[i] = k[q]; i = q; } h[i] = v; k[i] = p; },
      pop() { const v = h[0], pr = k[0], lv = h.pop(), lk = k.pop(), n = h.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; h[i] = h[c]; k[i] = k[c]; i = c; } h[i] = lv; k[i] = lk; } return [pr, v]; },
    };
  }
  const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  const N4 = N8.slice(0, 4);

  function makeLand(r) {
    const n = noise2(r), n2 = noise2(r), raw = new Float32Array(W * H), elev = new Float32Array(W * H);
    // two or three overlapping lobes make the main island; a small one sits offshore
    const lobes = [[.36 + r() * .06, .5 + (r() - .5) * .22, .27, .36], [.62 + r() * .06, .5 + (r() - .5) * .3, .24, .33]];
    const side = r() < .5 ? -1 : 1;
    lobes.push([.86, .5 + side * .27, .1, .15], [.12 + r() * .04, .5 - side * .3, .09, .13]);
    const ridgeA = r() * 1.4 - .7, ridgeX = .47 + r() * .08;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, wx = u + (n2(u * 5, v * 5, 3) - .5) * .16, wy = v + (n2(u * 5 + 20, v * 5, 3) - .5) * .16;
      let d = -1; for (const [a, b, c, e] of lobes) d = Math.max(d, 1 - Math.hypot((wx - a) / c, (wy - b) / e));
      const m = Math.min(u, 1 - u, v * .8, (1 - v) * .8), k = n(u * 7, v * 6) - .5;
      raw[y * W + x] = m < .015 ? -1 : Math.min(d * .9 + k * .95, (m - .075) * 5 + k * 1.1);
    }
    const land = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) land[i] = raw[i] > .02 ? 1 : 0;
    // drop specks, fill lakes
    const seen = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (!seen[i]) {
      const k = land[i], q = [i], comp = []; seen[i] = 1; let rim = false;
      while (q.length) { const c = q.pop(); comp.push(c); const x = c % W, y = c / W | 0; if (!x || !y || x === W - 1 || y === H - 1) rim = true;
        for (const [dx, dy] of N4) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!seen[j] && land[j] === k) { seen[j] = 1; q.push(j); } } }
      if (k ? comp.length < 160 : !rim) for (const c of comp) land[c] = 1 - k;
    }
    // distance from the sea, then hills and one main ridge
    const sea = new Float64Array(W * H).fill(1e9), hp = heap();
    for (let i = 0; i < W * H; i++) if (!land[i]) { sea[i] = 0; hp.push(0, i); }
    while (hp.size) { const [d, c] = hp.pop(); if (d > sea[c]) continue; const x = c % W, y = c / W | 0; for (const [dx, dy, l] of N8) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (d + l < sea[j]) { sea[j] = d + l; hp.push(d + l, j); } } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!land[i]) continue;
      const u = x / W, v = y / H, inland = 1 - Math.exp(-sea[i] / 14);
      const t = (u - ridgeX) * Math.cos(ridgeA) + (v - .5) * Math.sin(ridgeA) + (n2(u * 4 + 7, v * 4, 3) - .5) * .3;
      const ridge = Math.exp(-(t ** 2) / .0032) * (.55 + .7 * n(u * 5 + 30, v * 5, 2));
      const rough = 1 - Math.abs(2 * n(u * 11 + 50, v * 9, 4) - 1);
      elev[i] = inland * (.12 + .28 * rough ** 2 + .75 * ridge * (.6 + .5 * rough)) + .02;
    }
    // rivers: flood in from the coast, then add up what drains through each cell
    const fill = new Float64Array(W * H).fill(1e9), down = new Int32Array(W * H).fill(-1), order = [], h2 = heap();
    for (let i = 0; i < W * H; i++) if (!land[i]) { fill[i] = 0; h2.push(0, i); }
    const done = new Uint8Array(W * H);
    while (h2.size) { const [, c] = h2.pop(); if (done[c]) continue; done[c] = 1; order.push(c); const x = c % W, y = c / W | 0; for (const [dx, dy] of N8) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (done[j] || !land[j]) continue; const f = Math.max(elev[j] + r() * .012, fill[c] + 1e-4); if (f < fill[j]) { fill[j] = f; down[j] = c; h2.push(f, j); } } }
    const flow = new Float32Array(W * H);
    for (let k = order.length - 1; k >= 0; k--) { const c = order[k]; if (!land[c]) continue; flow[c] += .4 + elev[c] * 1.6; if (down[c] >= 0) flow[down[c]] += flow[c]; }
    const RIV = 210, rivers = [];
    const isR = i => land[i] && flow[i] > RIV, fed = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (isR(i) && down[i] >= 0) fed[down[i]] = 1;
    const used = new Uint8Array(W * H);
    for (const i of [...Array(W * H).keys()].filter(i => isR(i) && !fed[i]).sort((a, b) => flow[b] - flow[a])) {
      const path = []; let c = i;
      while (c >= 0) { path.push([c % W + .5, (c / W | 0) + .5, flow[c]]); if (used[c] || !land[c]) break; used[c] = 1; c = down[c]; }
      if (path.length > 7) rivers.push(path);
    }
    return { land, elev, sea, flow, rivers };
  }

  // ---------- villages, and who can walk to whom ----------
  function makeVillages(r, L) {
    const { land, elev, sea, flow } = L, vs = [], cells = [];
    for (let i = 0; i < W * H; i++) if (land[i] && sea[i] > 2.5 && elev[i] < .62) cells.push(i);
    const near = (x, y, R) => { let f = 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const j = (y + b) * W + x + a; if (land[j]) f = Math.max(f, flow[j]); } return f; };
    for (let min = 21; vs.length < NV && min > 7; min -= .5) for (let t = 0; t < 260 && vs.length < NV; t++) {
      const c = r.pick(cells), x = c % W, y = c / W | 0;
      if (r() < elev[c] * 1.5 || vs.some(v => Math.hypot(v.x - x, v.y - y) < min)) continue;
      const river = near(x, y, 4) > 210, coast = sea[c] < 9, high = elev[c] > .34;
      vs.push({ i: vs.length, x: x + .5, y: y + .5, river, coast, high, size: Math.exp(r.gauss() * .65) * (river ? 1.5 : 1) * (coast ? 1.3 : 1) * (high ? .6 : 1) });
    }
    const cost = new Float64Array(W * H).fill(1e9), owner = new Int16Array(W * H).fill(-1), hp = heap();
    for (const v of vs) { const c = (v.y | 0) * W + (v.x | 0); cost[c] = 0; owner[c] = v.i; hp.push(0, c); }
    const stepCost = (a, b) => land[a] && land[b] ? 1 + elev[b] * 3 + Math.abs(elev[a] - elev[b]) * 34 : land[a] !== land[b] ? 5 : 1.25;
    while (hp.size) { const [d, c] = hp.pop(); if (d > cost[c]) continue; const x = c % W, y = c / W | 0;
      for (const [dx, dy, l] of N8) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, e = d + l * stepCost(c, j); if (e < cost[j]) { cost[j] = e; owner[j] = owner[c]; hp.push(e, j); } } }
    const E = new Map();
    for (let c = 0; c < W * H; c++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const x = c % W + dx, y = (c / W | 0) + dy; if (x >= W || y >= H) continue;
      const j = y * W + x, a = owner[c], b = owner[j]; if (a === b) continue;
      const k = a < b ? a * NV + b : b * NV + a, d = cost[c] + cost[j] + stepCost(c, j);
      if (!E.has(k) || E.get(k).d > d) E.set(k, { a: Math.min(a, b), b: Math.max(a, b), d, water: !(land[c] && land[j]) });
    }
    const edges = [...E.values()].filter(e => e.d < 130), adj = vs.map(() => []);
    // small land borders with slivers and stray pixels go to whoever owns the ground around them
    for (const e of edges) { e.w = Math.exp(-e.d / 38); adj[e.a].push({ to: e.b, w: e.w, d: e.d, water: e.water }); adj[e.b].push({ to: e.a, w: e.w, d: e.d, water: e.water }); }
    return { vs, owner, edges, adj };
  }

  // ---------- the first language ----------
  const CONCEPTS = ['water', 'fire', 'stone', 'sun', 'moon', 'star', 'sky', 'night', 'wind', 'rain', 'snow', 'sea', 'mountain', 'river', 'island',
    'eye', 'ear', 'mouth', 'hand', 'tooth', 'tear', 'tongue', 'mother', 'child', 'person', 'name', 'tree', 'leaf', 'seed', 'fish', 'bird', 'dog', 'bee', 'honey', 'milk', 'salt', 'bread',
    'house', 'door', 'two', 'three', 'five', 'big', 'small', 'new', 'red',
    'see', 'eat', 'give', 'come', 'go', 'say', 'hold', 'sleep', 'hear', 'carry', 'finish', 'many', 'not', 'in'];
  const CI = Object.fromEntries(CONCEPTS.map((c, i) => [c, i]));
  const NC = CONCEPTS.length;
  // Forms with an ending are remembered whole and change as words in their own right. That is how mice stops looking like mouse.
  const COUNT = ['stone', 'star', 'mountain', 'river', 'island', 'eye', 'ear', 'mouth', 'hand', 'tooth', 'tear', 'mother', 'child', 'person', 'tree', 'leaf', 'seed', 'fish', 'bird', 'dog', 'bee', 'house', 'door', 'moon'];
  const VERBS = ['see', 'eat', 'give', 'come', 'go', 'say', 'hold', 'sleep', 'hear', 'carry', 'finish'];
  const SLOT = { pl: {}, acc: {}, pst: {} }, INF = [];
  for (const [k, list] of [['pl', COUNT], ['acc', COUNT.concat('water', 'fire', 'sun', 'bread', 'honey', 'milk', 'salt')], ['pst', VERBS]]) for (const n of list) { SLOT[k][CI[n]] = NC + 1 + INF.length; INF.push({ k, c: CI[n] }); }
  const NS = NC + 1 + INF.length, slotsOf = k => INF.map((x, i) => [x, NC + 1 + i]).filter(([x]) => x.k === k);
  const GSRC = { pl: ['many', 'person', 'three'], pst: ['finish', 'hold', 'come'] }; // words that turn into new endings
  // what people have said instead, when a word wore out: [describing word, main word]
  const COMPOUNDS = { tear: ['eye water'], river: ['big water'], sea: ['salt water'], island: ['sea stone'], mountain: ['big stone'], moon: ['night sun'], star: ['night fire', 'small fire'],
    rain: ['sky water'], snow: ['sky salt'], leaf: ['tree ear', 'tree tongue', 'tree hand'], seed: ['tree child', 'small stone'], child: ['small person', 'new person'], mother: ['milk person'],
    honey: ['bee water', 'bee milk'], bee: ['honey bird'], milk: ['mother water'], tooth: ['mouth stone'], tongue: ['mouth fish', 'mouth leaf'], salt: ['sea stone'], bread: ['fire seed'],
    door: ['house mouth'], fish: ['water bird'], fire: ['small sun'], house: ['fire stone'], sun: ['sky fire'], night: ['star sky'], wind: ['sky river'], bird: ['wind fish', 'sky fish'], dog: ['house child'], water: ['river milk'], sky: ['big wind'],
    see: ['eye hold'], hear: ['ear hold'], eat: ['mouth hold'], say: ['mouth give'], sleep: ['eye finish', 'night hold'], give: ['hand go'], carry: ['hand hold'], come: ['house go'], many: ['big three', 'big five'], not: ['not seed', 'not leaf', 'not bread'] };
  // a neighbouring meaning takes over the job
  const SHIFTS = { five: ['hand'], mouth: ['door'], tree: ['leaf'], water: ['rain', 'river'], stone: ['mountain'], red: ['fire'], new: ['child', 'leaf'], big: ['mountain'], small: ['child', 'seed'], hand: ['leaf'], moon: ['night'], night: ['moon'], fire: ['sun'], sky: ['wind', 'sun'], house: ['door'], person: ['name'], sea: ['water'], child: ['seed'], bread: ['seed'], wind: ['sky'], in: ['house', 'mouth'], hold: ['hand'], carry: ['hold'], finish: ['sleep'], say: ['tongue'],
    tear: ['water'], eat: ['mouth'], see: ['eye'], hear: ['ear'], star: ['fire'], tongue: ['mouth'], salt: ['sea'], name: ['tongue'], snow: ['salt'], sleep: ['night'], mountain: ['stone'], river: ['water'], island: ['stone', 'mountain'], rain: ['water', 'sky'], leaf: ['hand', 'tongue'], give: ['hand'], seed: ['stone', 'child'], many: ['big'], honey: ['bee'], sun: ['fire', 'sky'], door: ['mouth'], ear: ['leaf'], tooth: ['stone'] };
  // what people take from strangers along with the thing itself
  const LOANS = ['bread', 'honey', 'salt', 'milk', 'house', 'door', 'dog', 'bee', 'fish', 'island', 'sea', 'river', 'name', 'red', 'new', 'five', 'star', 'mountain', 'snow', 'wind', 'seed', 'carry', 'many'];
  const PLAIN = new Set(['two', 'three', 'five', 'big', 'small', 'new', 'red', 'name', 'person', 'sky', ...CONCEPTS.slice(46)]);

  function makeLexicon(r) {
    const some = (a, n) => a.map(x => [r(), x]).sort((p, q) => p[0] - q[0]).slice(0, n).map(x => x[1]);
    const cons = ['p', 't', 'k', 'm', 'n', 's', 'l', 'r', ...some(['b', 'd', 'g', 'w', 'j', 'h'], 4 + r.int(2))];
    const cw = Object.fromEntries(cons.map(c => [c, .5 + r()]));
    const vows = ['a', 'i', 'u', ...some(['e', 'o'], 1 + r.int(2) || 1)], vw = { a: 1.5, i: 1.1, u: 1, e: .8, o: .8 };
    const useKw = r() < .6, longs = r() < .7;
    const C = () => r.weighted(cons, c => cw[c]), V = () => r.weighted(vows, v => vw[v]);
    const words = [], roots = new Set();
    for (const c of CONCEPTS) for (let tries = 0; ; tries++) {
      const syl = PLAIN.has(c) && r() < .6 || r() < .6 ? 2 : 3, s = []; let st = 0;
      for (let k = 0; k < syl; k++) {
        if (k === syl - 2) st = -1;
        if (k > 0 || r() < .9) { if (useKw && r() < .06) s.push('k', 'w'); else if (k === 0 && r() < .09) s.push('s', r.pick(['p', 't', 'k'])); else s.push(C()); }
        if (st === -1) st = s.length;
        const v = V(); s.push(longs && k === syl - 2 && r() < .28 ? S.mk(v, 1, 0) : v);
        if (k < syl - 1 && r() < .24) s.push(r.pick(['n', 'l', 'r', 's', 'k'])); else if (k === syl - 1 && r() < .28) s.push(r.pick(['n', 's', 'r', 't', 'k']));
      }
      const w = S.intern(S.tidy({ s, st })), key = w.s.join('');
      if (tries < 60 && (roots.has(key) || w.s.length < 4 || words.some(x => S.wordDist(x, w) < .3))) continue;
      roots.add(key); words.push(w); break;
    }
    const end = { pl: r.pick([['i'], ['t', 'i'], ['s', 'i'], ['n', 'i'], ['r', 'i'], ['s', 'a']]), acc: r.pick([['n', 'a'], ['m', 'u'], ['n'], ['k', 'a'], ['t', 'u']]), pst: r.pick([['t', 'a'], ['k', 'i'], ['s', 'u'], ['r', 'a'], ['l', 'i']]) };
    if (end.acc[0] === end.pl[0]) end.acc = ['m', 'u'];
    return { words, cons, vows, end };
  }

  // ---------- history ----------
  // Unfolds one generation at a time, so a page can show the years going by.
  function make(seed) { const it = unfold(seed); for (;;) { const x = it.next(); if (x.done) return x.value; } }
  function* unfold(seed) {
    S.forget();
    const r = rng(seed * 7919 + 13), L = makeLand(r), T = makeVillages(r, L), { vs, adj, edges } = T, n = vs.length;
    const proto = makeLexicon(r), proto2 = makeLexicon(r), fam = vs.map(() => []), famNow = v => fam[v][fam[v].length - 1][1], landG = 30 + r.int(12), modFirst = r() < .75, small = CI.small;
    // hist[v][c] = nodes in time order. A node: { g, v, t: kind, form, prev, ... }. Slot NC holds the village's own name.
    const hist = vs.map(() => Array.from({ length: NS }, () => []));
    const settled = new Int16Array(n).fill(-1), from = new Int16Array(n).fill(-1);
    const had = vs.map(() => new Map()), cool = vs.map(() => ({})), innos = [], log = [];
    const cur = (v, c) => { const h = hist[v][c]; return h[h.length - 1]; };
    const put = (v, c, node) => { const h = hist[v][c]; if (h.length && h[h.length - 1].g === node.g) h[h.length - 1] = node; else h.push(node); };

    // ---------- endings ----------
    const order = vs.map(() => []), add = (stem, suf) => S.intern(S.tidy({ s: stem.s.concat(suf), st: stem.st }));
    // What ending does a pair of forms show? '' for none at all, null when the stem itself no longer matches.
    const ending = (a, b) => S.ending(a, b);
    function pattern(v, k) { const n = {}; let odd = 0, all = 0; for (const [x, i] of slotsOf(k)) { const e = ending(cur(v, x.c).form, cur(v, i).form); all++; if (e === null) odd++; else n[e] = (n[e] || 0) + 1; } const best = Object.keys(n).filter(e => e).sort((a, b) => n[b] - n[a])[0]; return { zero: (n[''] || 0) / all, odd: odd / all, best: best ? best.split('.') : null, share: best ? n[best] / all : 0 }; }
    function build(v, i, suf, g, t, o) { const { c } = INF[i - NC - 1]; put(v, i, { g, v, t, suf, form: suf ? add(cur(v, c).form, suf) : cur(v, c).form, prev: null, ...o }); }
    function rebuild(v, c, g) { for (const k of ['pl', 'acc', 'pst']) if (SLOT[k][c] !== undefined) { const p = pattern(v, k); build(v, SLOT[k][c], p.zero < .6 ? p.best : null, g, 'built'); } } // a new word takes the ordinary endings
    function renew(v, x, g) { const suf = clip(cur(v, x.c).form).s.slice(0, 4); for (const [, i] of slotsOf(x.k)) build(v, i, suf, g, 'renewed', { inno: x.id }); }

    const compound = (a, b, v) => { const m = modFirst !== !!famNow(v); return S.join(m ? a : b, m ? b : a); }; // the strangers put things the other way round
    // place names get said so often that each half is worn short from the start
    const clip = f => { if (f.s.length < 5) return f; let k = f.s.findIndex((x, i) => i >= 2 && S.isV(x)); if (k < 0) k = 3; const s = f.s.slice(0, k + 1 + (S.isC(f.s[k + 1]) && k < 3 ? 1 : 0)), st = s.findIndex(S.isV); return S.intern(S.tidy({ s, st })); };
    function nameFor(v, g) {
      const V = vs[v], first = [], second = ['stone', 'house', 'tree', 'door', 'mouth', 'water'];
      if (V.coast) first.push('sea', 'fish', 'salt'); if (V.river) first.push('river', 'river', 'water'); if (V.high) first.push('mountain', 'snow', 'wind');
      first.push('new', 'big', 'red', 'dog', 'bee', 'bird', 'sun', 'mother', 'three', 'two', 'honey');
      const a = first[Math.min(first.length - 1, Math.floor(r() ** 1.5 * first.length))], b = r.pick(second.filter(x => x !== a));
      put(v, NC, { g, v, t: 'named', gloss: a + ' ' + b, form: compound(clip(cur(v, CI[a]).form), clip(cur(v, CI[b]).form), v), prev: null });
    }
    function settle(v, src, g) {
      settled[v] = g; from[v] = src;
      for (let c = 0; c < NC; c++) { const p = src < 0 ? null : cur(src, c); put(v, c, src < 0 ? { g, v, t: 'root', c, fam: 0, form: proto.words[c], prev: null } : { g, v, t: 'carried', src, form: p.form, prev: p }); }
      for (let c = NC + 1; c < NS; c++) { if (src < 0) { const { k, c: b } = INF[c - NC - 1]; put(v, c, { g, v, t: 'root', c, fam: 0, form: add(proto.words[b], proto.end[k]), prev: null }); } else { const p = cur(src, c); put(v, c, { g, v, t: 'carried', src, form: p.form, prev: p }); } }
      fam[v] = [[g, src < 0 ? 0 : famNow(src)]]; order[v] = [[g, src < 0 ? 'sov' : order[src][order[src].length - 1][1]]];
      if (src >= 0) { had[v] = new Map(had[src]); cool[v] = { ...cool[src] }; }
      nameFor(v, g);
      log.push({ g, t: src < 0 ? 'first' : 'settle', v, src });
    }
    const home = r.weighted(vs, v => (v.river ? 3 : .4) * (v.coast ? 2 : 1) * (v.high ? .1 : 1) * adj[v.i].filter(e => !e.water).length).i;
    settle(home, -1, 0);

    function land(g) { // boats from somewhere else entirely
      const H = vs[home], shore = vs.filter(v => v.coast && v.i !== home && settled[v.i] >= 0); if (!shore.length) return;
      const spot = r.weighted(shore, v => Math.hypot(v.x - H.x, v.y - H.y) ** 4).i, take = [spot], want = 11 + r.int(6), gone = [];
      while (take.length < want) { const c = take.flatMap(v => adj[v]).filter(e => !take.includes(e.to) && e.to !== home); if (!c.length) break; const S0 = vs[spot]; take.push(c.sort((a, b) => Math.hypot(vs[a.to].x - S0.x, vs[a.to].y - S0.y) - Math.hypot(vs[b.to].x - S0.x, vs[b.to].y - S0.y))[0].to); }
      for (const v of take) {
        const fresh = settled[v] < 0; if (fresh) settled[v] = g; else gone.push(v);
        for (let c = 0; c < NC; c++) put(v, c, { g, v, t: 'root', c, fam: 1, form: proto2.words[c], prev: null });
        for (let c = NC + 1; c < NS; c++) { const { k, c: b } = INF[c - NC - 1]; put(v, c, { g, v, t: 'root', c, fam: 1, form: add(proto2.words[b], proto2.end[k]), prev: null }); }
        fam[v].push([g, 1]); order[v].push([g, 'svo']); had[v] = new Map(); cool[v] = {}; vs[v].size *= 1.3; if (fresh) nameFor(v, g);
      }
      log.push({ g, t: 'landing', v: spot, took: take, gone });
    }
    const intel = (a, b) => { let d = 0, k = 0; for (let c = 0; c < NC; c += 3) { d += S.wordDist(cur(a, c).form, cur(b, c).form); k++; } return Math.max(.04, 1 - 1.55 * d / k); };

    function adopt(v, inno, src, g) {
      had[v].set(inno.id, g);
      if (inno.kind === 'sound') {
        const R = S.RULE[inno.rule]; cool[v][inno.rule] = g; let hits = 0;
        for (let c = 0; c < NS; c++) { const p = cur(v, c), f = R.run(p.form); if (f !== p.form) { put(v, c, { g, v, t: 'sound', inno: inno.id, form: f, prev: p }); if (c < NC) hits++; } }
        if (!hits) return;
      } else if (inno.kind === 'gram') { if (src >= 0 && pattern(v, inno.k).zero < .35) return; renew(v, inno, g);
      } else if (inno.kind === 'order') { const o = order[v]; if (o[o.length - 1][1] === 'svo' || (src >= 0 && pattern(v, 'acc').zero < .3)) return; o.push([g, 'svo']);
      } else if (src >= 0) { const p = cur(src, inno.c); if (S.same(p.form, cur(v, inno.c).form)) return; put(v, inno.c, { g, v, t: 'borrowed', src, inno: inno.id, form: p.form, prev: p }); rebuild(v, inno.c, g); }
      inno.at.push([v, g]);
    }
    const inno = o => { const x = { id: innos.length, at: [], ...o }; innos.push(x); return x; };
    const live = [];

    for (let g = 1; g <= GENS; g++) {
      yield g;
      // people move into empty land
      const open = vs.filter(v => settled[v.i] < 0);
      for (const v of open) {
        const near = adj[v.i].filter(e => settled[e.to] >= 0 && settled[e.to] < g); if (!near.length) continue;
        const e = r.weighted(near, e => e.w * vs[e.to].size);
        if (r() < Math.min(.35, e.w * .7) * (e.water ? .3 : 1) || g > 62) settle(v.i, e.to, g);
      }
      // conquest, now and then
      if (g > 38 && r() < .045) {
        const big = r.weighted(vs.filter(v => settled[v.i] >= 0), v => v.size ** 2).i;
        const ring = adj[big].flatMap(e => adj[e.to]).map(e => e.to).filter(x => x !== big && settled[x] >= 0 && intel(big, x) < .62);
        if (ring.length) {
          const seed0 = r.pick(ring), take = new Set([seed0]), want = 2 + r.int(4);
          for (let k = 0; k < 20 && take.size < want; k++) { const e = r.pick(adj[r.pick([...take])]); if (!e.water && e.to !== big && settled[e.to] >= 0 && intel(big, e.to) < .7) take.add(e.to); }
          for (const v of take) {
            for (let c = 0; c < NC; c++) { const p = cur(big, c); put(v, c, { g, v, t: 'conquest', src: big, form: p.form, prev: p }); }
            for (let c = NC + 1; c < NS; c++) { const p = cur(big, c); put(v, c, { g, v, t: 'conquest', src: big, form: p.form, prev: p }); }
            fam[v].push([g, famNow(big)]); order[v].push([g, order[big][order[big].length - 1][1]]);
            had[v] = new Map(had[big]); cool[v] = { ...cool[big] };
          }
          log.push({ g, t: 'conquest', v: big, took: [...take] });
        }
      }
      if (g === landG) land(g);
      // where the two peoples meet, things change hands, and their names with them
      if (g > landG + 1) for (const e of edges) if (settled[e.a] >= 0 && settled[e.b] >= 0 && famNow(e.a) !== famNow(e.b) && r() < .05 * e.w) {
        const [u, v] = r() < vs[e.a].size / (vs[e.a].size + vs[e.b].size) ? [e.a, e.b] : [e.b, e.a], c = CI[r.pick(LOANS)], p = cur(u, c), old = cur(v, c); if (S.same(p.form, old.form) || p.form.s.length < 3) continue;
        const x = inno({ kind: 'word', how: 'loan', c, gloss: CONCEPTS[c], g, v, src: u, why: 'loan', twin: '', vigor: .5 + r() * .8, life: 8 + r.int(14) });
        had[v].set(x.id, g); had[u].set(x.id, g); x.at.push([v, g]); put(v, c, { g, v, t: 'borrowed', loan: true, src: u, inno: x.id, form: p.form, prev: p, lost: old }); rebuild(v, c, g); live.push(x); log.push({ g, t: 'word', v, inno: x.id });
      }
      const people = vs.filter(v => settled[v.i] >= 0);
      // someone starts saying something new
      for (const v of people) {
        if (r() < .018 * Math.min(2, Math.sqrt(v.size))) {
          const fits = S.RULES.map(R => { if (g - (cool[v.i][R.id] ?? -99) < 14) return null; let k = 0; for (let c = 0; c < NC; c++) { const f = cur(v.i, c).form; if (R.run(f) !== f) k++; } return k >= 3 ? [R, R.wt * Math.min(1, k / 10 + .3)] : null; }).filter(Boolean);
          if (fits.length) { const R = r.weighted(fits, f => f[1])[0], x = inno({ kind: 'sound', rule: R.id, g, v: v.i, vigor: .25 + r() * 1.0, life: 5 + r.int(16) }); adopt(v.i, x, -1, g); live.push(x); log.push({ g, t: 'sound', v: v.i, inno: x.id }); }
        }
        // endings wear off, and something has to replace them; odd forms get pulled back into line
        if (r() < .05) for (const k of ['pl', 'pst', 'acc']) {
          const p = pattern(v.i, k), start = o => { const x = inno({ g, v: v.i, k, vigor: .5 + r() * .8, life: 8 + r.int(12), ...o }); if (o.kind === 'order' && order[v.i][order[v.i].length - 1][1] === 'svo') { innos.pop(); return; } adopt(v.i, x, -1, g); live.push(x); log.push({ g, t: o.kind, v: v.i, inno: x.id }); };
          if (p.zero >= .6 || (k !== 'acc' && p.zero > .25 && p.share < .15)) { if (k === 'acc') start({ kind: 'order' }); else { const src = GSRC[k].filter(q => cur(v.i, CI[q]).form.s.length > 1); if (src.length && r() < .5) start({ kind: 'gram', c: CI[r.weighted(src, q => 4 - GSRC[k].indexOf(q))] }); } }
          else if (p.odd > .1 && p.share > .3) { const odd = slotsOf(k).filter(([x, i]) => ending(cur(v.i, x.c).form, cur(v.i, i).form) === null), [, i] = r.pick(odd); build(v.i, i, p.best, g, 'levelled'); }
        }
        // a word worn too short, or confused with another, gets propped up
        const forms = new Map(); for (let c = 0; c < NC; c++) { const k = cur(v.i, c).form.s.join(''); forms.set(k, (forms.get(k) || []).concat(c)); }
        const drift = r() < .007 ? r.int(NC) : -1; // and now and then a meaning simply slides
        for (let c = 0; c < NC; c++) {
          const p = cur(v.i, c), len = p.form.s.length, twins = forms.get(p.form.s.join('')).filter(x => x !== c);
          const need = (len <= 1 ? .06 : len === 2 ? .006 : 0) + (twins.length ? .009 : 0) + .00008;
          if (c !== drift && r() > need) continue;
          const name = CONCEPTS[c], opts = [];
          const usable = q => q.split(' ').every(k => cur(v.i, CI[k]).form.s.length < 6);
          if (c !== drift) for (const q of COMPOUNDS[name] || []) if (usable(q)) opts.push(['compound', q, 3]);
          for (const q of SHIFTS[name] || []) if (!twins.includes(CI[q]) && cur(v.i, CI[q]).form.s.length > 2) opts.push(['shift', q, need < .001 ? 2 : .8]);
          if (c !== drift && len < 5 && !PLAIN.has(name) && cur(v.i, small).form.s.length < 6) opts.push(['little', 'small ' + name, need < .001 ? .2 : 1.2]);
          if (c !== drift && len < 4 && PLAIN.has(name)) opts.push(['double', name + ' ' + name, 1]);
          if (!opts.length) continue;
          const [kind, gloss] = r.weighted(opts, o => o[2]), [a, b] = gloss.split(' ');
          const form = kind === 'shift' ? cur(v.i, CI[a]).form : compound(cur(v.i, CI[a]).form, cur(v.i, CI[b]).form, v.i);
          if (form.s.length > 11) continue;
          const x = inno({ kind: 'word', c, how: kind, gloss, g, v: v.i, why: twins.length ? 'twin' : len <= 2 ? 'short' : 'fresh', twin: twins.length ? CONCEPTS[twins[0]] : '', vigor: .2 + r() * .7, life: 5 + r.int(12) });
          had[v.i].set(x.id, g); x.at.push([v.i, g]);
          const parts = kind === 'shift' ? [cur(v.i, CI[a])] : [cur(v.i, CI[a]), cur(v.i, CI[b])];
          put(v.i, c, { g, v: v.i, t: 'coined', inno: x.id, form, prev: null, lost: p, parts }); rebuild(v.i, c, g);
          live.push(x); log.push({ g, t: 'word', v: v.i, inno: x.id });
        }
      }
      // and the neighbours pick it up, or don't
      for (const e of edges) e.i = settled[e.a] >= 0 && settled[e.b] >= 0 && settled[e.a] < g && settled[e.b] < g ? intel(e.a, e.b) : 0;
      const nb = vs.map(() => []); for (const e of edges) if (e.i) { nb[e.a].push([e.b, e]); nb[e.b].push([e.a, e]); }
      for (let k = live.length - 1; k >= 0; k--) {
        const x = live[k]; if (g - x.g > x.life) { live.splice(k, 1); continue; }
        if (x.g === g) continue;
        for (const [u] of x.at.slice()) for (const [v, e] of nb[u]) {
          if (had[v].has(x.id) || !had[u].has(x.id)) continue;
          const pull = vs[u].size / (vs[u].size + vs[v].size);
          if (r() < Math.min(.9, x.vigor * e.w * 1.9 * e.i * (.35 + 1.3 * pull))) adopt(v, x, u, g);
        }
      }
    }
    for (const x of innos) x.at.sort((a, b) => a[1] - b[1]);
    const rank = { first: 0, settle: 1, landing: 1.5, conquest: 2, gram: 3, order: 3, word: 4, sound: 5 };
    log.sort((a, b) => a.g - b.g || rank[a.t] - rank[b.t]);
    return { seed, W, H, STEP, GENS, land: L.land, elev: L.elev, sea: L.sea, rivers: L.rivers, vs, owner: T.owner, adj, edges, proto, hist, settled, from, innos, log, home, CONCEPTS, NC, CI, NS, SLOT, INF, order, modFirst, proto2, fam, landG };
  }

  // ---------- questions to ask a world ----------
  function at(w, v, c, g) { const h = w.hist[v][c]; let lo = 0, hi = h.length - 1; if (hi < 0 || h[0].g > g) return null; while (lo < hi) { const m = lo + hi + 1 >> 1; if (h[m].g <= g) lo = m; else hi = m - 1; } return h[lo]; }
  function orderAt(w, v, g) { let o = 'sov'; for (const [y, x] of w.order[v]) if (y <= g) o = x; return o; }
  const famAt = (w, v, g) => { let f = 0; for (const [y, x] of w.fam[v]) if (y <= g) f = x; return f; };
  const modFirst = (w, v, g) => w.modFirst !== !!famAt(w, v, g);
  // Which of the first words is a word built from? Follows it back through every loan, borrowing and compound. Keys are people:meaning.
  const kinOf = new WeakMap();
  function kin(node) { let n = node; while (n.prev) n = n.prev; let k = kinOf.get(n); if (k) return k; kinOf.set(n, k = []); if (n.t === 'root') k.push(n.fam + ':' + n.c); else for (const p of n.parts || []) for (const q of kin(p)) if (!k.includes(q)) k.push(q); return k; }
  function chain(node) { const out = []; for (let p = node; p; p = p.prev) out.push(p); return out.reverse(); }
  const TEST = [0, 2, 3, 4, 5, 7, 9, 11, 13, 15, 16, 17, 19, 21, 22, 24, 26, 28, 29, 31, 34, 37, 39, 40, 43];
  function distances(w, g) {
    const n = w.vs.length, D = new Float32Array(n * n), on = [];
    for (let v = 0; v < n; v++) if (w.settled[v] >= 0 && w.settled[v] <= g) on.push(v);
    const F = on.map(v => TEST.map(c => at(w, v, c, g).form));
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) { let d = 0; for (let k = 0; k < TEST.length; k++) d += S.wordDist(F[i][k], F[j][k]); D[on[i] * n + on[j]] = D[on[j] * n + on[i]] = d / TEST.length; }
    return { D, on };
  }
  const CUT = .3; // past this average distance, call it another language
  function languages(w, g, { D, on } = distances(w, g)) {
    const n = w.vs.length; let cl = on.map(v => ({ m: [v], h: 0 })); const N = cl.length;
    const M = cl.map((_, i) => cl.map((_, j) => D[on[i] * n + on[j]])), alive = cl.map((_, i) => i); let groups = null, tree = cl[0];
    const snap = () => alive.map(i => cl[i]);
    while (alive.length > 1) {
      let b = 1e9, p = 0, q = 0;
      for (let x = 0; x < alive.length; x++) for (let y = x + 1; y < alive.length; y++) { const d = M[alive[x]][alive[y]]; if (d < b) { b = d; p = x; q = y; } }
      if (b > CUT && !groups) groups = snap();
      const i = alive[p], j = alive[q], a = cl[i].m.length, c = cl[j].m.length;
      for (const k of alive) if (k !== i && k !== j) M[i][k] = M[k][i] = (M[i][k] * a + M[j][k] * c) / (a + c);
      cl[i] = { m: cl[i].m.concat(cl[j].m), h: b, kids: [cl[i], cl[j]] }; alive.splice(q, 1); tree = cl[i];
    }
    if (!groups) groups = [tree];
    groups = groups.map(t => { const seat = t.m.reduce((a, v) => w.vs[v].size > w.vs[a].size ? v : a, t.m[0]); return { m: t.m, seat, node: t, name: S.roman(at(w, seat, w.CI.person, g).form) }; }).sort((a, b) => b.m.length - a.m.length);
    const names = new Map(); groups.forEach(x => { const k = names.get(x.name) || 0; names.set(x.name, k + 1); if (k) x.name = S.roman(at(w, x.seat, w.NC, g).form) + ' ' + x.name; });
    const of = new Int16Array(n).fill(-1); groups.forEach((x, i) => x.m.forEach(v => of[v] = i));
    return { groups, of, tree, D, on };
  }
  return { make, unfold, at, orderAt, famAt, modFirst, kin, chain, COUNT, VERBS, distances, languages, rng, CONCEPTS, CUT, TEST };
})();
if (typeof module !== 'undefined') module.exports = World;
