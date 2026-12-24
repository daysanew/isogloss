// The Dig: takes a finished island, buries it, and works out which finds are enough to read it again.
'use strict';
const Dig = (() => {
  const node = typeof require !== 'undefined' && typeof module !== 'undefined';
  const S = node ? require('./sounds.js') : Sounds, W = node ? require('./world.js') : World, X = node ? require('./script.js') : Script, P = node ? require('./speech.js') : Speech, L = node ? require('./song.js') : Song;
  const TALE = ['child', 'moon', 'river', 'see', 'say', 'fish', 'hold', 'give', 'bread', 'eat', 'not', 'mother', 'come', 'two', 'big', 'small', 'bird', 'in'];
  const SONG = ['night', 'come', 'bird', 'sleep', 'rain', 'not', 'wind', 'mother', 'hold', 'child', 'dog', 'see', 'say'];
  const MORE = ['stone', 'tree', 'house', 'dog', 'three', 'go', 'water', 'person', 'leaf', 'sea'];
  const WHO = ['child', 'mother', 'person', 'bird', 'fish', 'dog'], FOOD = ['bread', 'fish', 'honey', 'leaf', 'seed', 'milk', 'salt'], PLACE = ['river', 'house', 'sea', 'tree', 'island', 'mountain', 'water', 'door'];
  const HELD = ['bread', 'fish', 'bird', 'stone', 'leaf', 'seed', 'honey', 'milk', 'salt', 'child', 'dog', 'bee', 'star', 'moon', 'fire', 'water'];
  const VERB = new Set(W.VERBS), OTHER = new Set(['not', 'in', 'big', 'small', 'two', 'three', 'five', 'many', 'new', 'red']);
  const noun = c => !VERB.has(c) && !OTHER.has(c), cap = s => s[0].toUpperCase() + s.slice(1);

  // ---------- working out what can be worked out ----------
  // Each clue is a line of words and what the whole line means, but not which word is which.
  // clues: { units: [unit...], means: [concept...] }. prior: unit -> the only meanings it could have. known: unit -> meaning.
  // It uses only what a patient reader would: words shared between lines, how often each comes up, and what is left over.
  function solve(clues, units, vocab, prior = {}, known = {}) {
    const can = {}, done = {}, order = []; let pass = 0;
    for (const u of units) can[u] = new Set(prior[u] || vocab);
    const settle = (u, c, q) => { if (done[u]) return; done[u] = c; can[u] = new Set([c]); if (!known[u]) order.push({ u, c, pass, q }); };
    for (const u in known) if (can[u]) settle(u, known[u]);
    const count = a => a.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {}), ready = clues.map((q, i) => ({ i, us: count(q.units), cs: count(q.means) }));
    for (let again = true; again && pass < 60;) {
      again = false; pass++;
      for (const { i, us, cs } of ready) {
        const left = { ...cs }, open = [];
        for (const u in us) if (done[u]) left[done[u]] = (left[done[u]] || 0) - us[u]; else open.push(u);
        for (const u of open) { const n = can[u].size; for (const c of can[u]) if (!(left[c] >= us[u])) can[u].delete(c); if (can[u].size < n) again = true; }
        for (const c in left) if (left[c] > 0) { const who = open.filter(u => !done[u] && can[u].has(c)); if (who.length === 1 && can[who[0]].size > 1) { settle(who[0], c, i); again = true; } }
        for (const u of open) if (!done[u] && can[u].size === 1) { settle(u, [...can[u]][0], i); again = true; }
      }
    }
    return { can, done, order };
  }
  // Can the gate stones be matched to the names on the chart in only one way?
  function readings(stones, names, fixed = -1) {
    let n = 0; const order = stones.map((_, i) => i).sort((a, b) => (b === fixed) - (a === fixed) || stones[b].length - stones[a].length), used = new Set();
    const go = (k, map, back) => {
      if (n > 1) return; if (k === order.length) { n++; return; }
      const i = order[k], s = stones[i];
      for (let j = 0; j < names.length; j++) {
        if (used.has(j) || names[j].length !== s.length || i === fixed && j !== i) continue;
        const m = { ...map }, b = { ...back }; let ok = true;
        for (let q = 0; ok && q < s.length; q++) { const l = s[q], p = names[j][q]; if (m[l] === undefined && b[p] === undefined) { m[l] = p; b[p] = l; } else if (m[l] !== p) ok = false; }
        if (ok) { used.add(j); go(k + 1, m, b); used.delete(j); }
      }
    };
    go(0, {}, {}); return n;
  }

  // ---------- one buried language ----------
  const base = (w, slot) => slot < w.NC ? slot : w.INF[slot - w.NC - 1].c, keyOf = ids => ids.join('.');
  const akin = (a, b) => { let k = 0; while (k < Math.min(a.length, b.length) && a[k] === b[k]) k++; return k >= 2 && k >= Math.min(a.length, b.length) * .5; };
  const heard = (w, ids) => { const s = ids.map(i => w.wr.letters[i].p), st = Math.max(0, s.findIndex(S.isV)); return S.intern({ s, st }); }; // as spelled, not as said
  const english = x => P.english(x).slice(0, -1) + (x.at ? (x.v === 'give' ? ' to the ' : ' in the ') + x.at.c : '') + '.';

  function chapter(w, kind, site, before) {
    const { v, g } = site, r = W.rng(w.seed * 331 + v * 17 + g + kind.length), C = w.CONCEPTS, s = X.writes(w, v, g).s, keys = {}, forms = {};
    let bad = false;
    const token = t => {
      const c = C[base(w, t.slot)], q = X.spell(w, v, t.slot, g); if (!q || q.ids.length < 2) { bad = true; return null; }
      const key = keyOf(q.ids); if (keys[key] && keys[key] !== c) { bad = true; return null; } // two meanings, one spelling: not fair
      keys[key] = c; (forms[c] = forms[c] || {})[key] = q.ids; return { slot: t.slot, form: t.form, gloss: t.gloss, c, key, ids: q.ids };
    };
    const line = x => P.build(w, v, g, x).map(token), slotted = (sl, c) => token({ slot: sl, form: W.at(w, v, sl, g).form, gloss: c }), one = c => slotted(w.CI[c], c);
    const pair = (a, c, many) => { const i = w.CI[c], n = slotted(many && w.SLOT.pl[i] || i, c), m = one(a); return W.modFirst(w, v, g) ? [m, n] : [n, m]; };
    const target = kind === 'song' ? [...new Set(SONG.concat(w.song.pairs.flat().map(c => C[c])))] : TALE;
    const goal = kind === 'song' ? L.LINES.flatMap((two, k) => two.map(([en, x], i) => { const c = C[w.song.pairs[k][i]]; return { en: `${en} Sleep, ${c}.`, tokens: [...line(x), one('sleep'), one(c)], verse: [k, i] }; }))
      : P.TALE.map(l => ({ en: l.en, tokens: l.say.flatMap(line) }));
    target.forEach(one); if (bad) return null;
    const attempt = make => { bad = false; const was = new Set(Object.keys(keys)), x = make(); if (bad) for (const q in keys) if (!was.has(q)) delete keys[q]; return bad ? null : x; };
    const extra = []; for (const c of MORE) if (!target.includes(c) && extra.length < 4 && attempt(() => one(c))) extra.push(c);
    const vocab = target.concat(extra), has = c => vocab.includes(c);

    // things that could have been buried
    const pool = [], put = (kind, en, make, pics, plain) => { const tokens = attempt(make); if (tokens) pool.push({ kind, en, tokens, pics, plain }); };
    for (const c of vocab) if (noun(c)) {
      put(FOOD.includes(c) || c === 'water' ? 'jar' : PLACE.includes(c) ? 'tile' : 'charm', cap(c) + '.', () => [one(c)], [[c, 1]], true);
      if (!W.COUNT.includes(c)) continue;
      for (const n of ['two', 'three']) if (has(n)) put('tally', `${cap(n)} ${P.plural(c)}.`, () => pair(n, c, true), Array(n === 'two' ? 2 : 3).fill([c, 1]));
      for (const a of ['big', 'small']) if (has(a)) put('tile', `A ${a} ${c}.`, () => pair(a, c), [[c, a === 'big' ? 1.5 : .6]]);
    }
    const who = WHO.filter(has), food = FOOD.filter(has), held = HELD.filter(has), where = PLACE.filter(has), things = vocab.filter(noun).filter(c => !['night', 'wind', 'sky'].includes(c)), verbs = vocab.filter(c => VERB.has(c)), told = new Set();
    for (let i = 0; i < 320; i++) {
      const vb = r.pick(verbs), a = r.pick(who), other = l => r.pick(l.filter(c => c !== a)), x = { s: { c: a, many: r() < .3 && W.COUNT.includes(a) }, v: vb, past: r() < .5 };
      if (vb === 'see') x.o = { c: other(things) }; else if (vb === 'eat') x.o = { c: other(food) }; else if (['hold', 'give', 'carry'].includes(vb)) x.o = { c: other(held) }; else if (vb === 'hear') x.o = { c: other(who) };
      if (x.o && !x.o.c) continue;
      if (vb === 'give') { const to = who.filter(c => c !== a && c !== x.o.c); if (has('in') && to.length && r() < .5) x.at = { c: r.pick(to) }; }
      if (x.o && r() < .25 && W.COUNT.includes(x.o.c)) x.o.many = true;
      if (has('in') && where.length && ['sleep', 'come', 'see', 'hold'].includes(vb) && r() < .3) { const p = r.pick(where); if (p !== a && p !== (x.o && x.o.c)) x.at = { c: p }; }
      if (has('not') && r() < .16) x.not = true;
      if (a === 'fish' && ['go', 'come', 'give'].includes(vb)) continue;
      const en = english(x); if (told.has(en)) continue; told.add(en);
      const pics = [[a, 1, x.s.many]]; if (X.PICS[vb]) pics.push([vb, .8]); if (x.o) pics.push([x.o.c, 1, x.o.many]); if (x.at) pics.push([x.at.c, 1]);
      put(x.not || vb === 'say' || x.past && r() < .5 ? 'note' : 'carving', en, () => line(x), pics);
    }

    // Forms of a word that start alike count as one word to a reader. Odd ones have to be worked out afresh.
    const unitOf = {}, all = goal.flatMap(l => l.tokens).concat(pool.flatMap(p => p.tokens));
    for (const t of all) { if (unitOf[t.key]) continue; const mates = Object.entries(forms[t.c]).filter(([k]) => unitOf[k]), home = mates.find(([, ids]) => akin(ids, t.ids)); unitOf[t.key] = home ? unitOf[home[0]] : t.c + (mates.length ? '~' + mates.length : ''); }
    for (const t of all) t.u = unitOf[t.key];
    const clue = f => f.clue || (f.clue = { units: f.tokens.map(t => t.u), means: f.tokens.map(t => t.c) }), uGoal = [...new Set(goal.flatMap(l => l.tokens.map(t => t.u)))];

    // words that sound like ones already known from a sister language
    const prior = {}, like = {}, know = before.flatMap(ch => ch.words.map(x => ({ c: x.c, key: x.key, ids: x.ids, kind: ch.kind, h: heard(w, x.ids) })));
    if (know.length) for (const t of all) if (!like[t.key]) {
      const h = heard(w, t.ids), near = know.map(k => [S.wordDist(h, k.h), k]).sort((a, b) => a[0] - b[0]), out = [];
      for (const [d, k] of near) { if (d > .34 || out.length > 2) break; if (!out.some(o => o.c === k.c)) out.push({ c: k.c, d, key: k.key, ids: k.ids, kind: k.kind }); }
      like[t.key] = out; if (kind === 'song' && !prior[t.u] && out.some(o => o.c === t.c)) prior[t.u] = [...new Set(out.map(o => o.c).filter(has))];
    }

    // choose finds one at a time, preferring those that settle something without giving it away
    const strange = kind === 'strangers', finds = strange ? goal.map((l, i) => ({ kind: 'slab', en: l.en, tokens: l.tokens, line: i, pics: [] })) : [];
    const open = fs => { const us = [...new Set(uGoal.concat(fs.flatMap(f => f.tokens.map(t => t.u))))], q = solve(fs.map(clue), us, vocab, prior); return { q, left: us.filter(u => !q.done[u]), size: us.reduce((t, u) => t + Math.log2(q.can[u].size || 1), 0) }; };
    let plain = 0; const pure = pool.filter(p => p.plain && target.includes(p.tokens[0].c));
    if (kind === 'tale') for (let i = 0; i < 2; i++) { finds.push(r.pick(pure.filter(p => !finds.includes(p)))); plain++; }
    let state = open(finds); const again = p => finds.some(f => f.tokens.length === p.tokens.length && f.tokens.every(t => p.tokens.some(q => q.u === t.u)));
    for (let turn = 0; state.left.length; turn++) {
      if (turn > 40) return null;
      let best = null; const wanted = pool.filter(p => !finds.includes(p) && p.tokens.some(t => state.left.includes(t.u))), mix = wanted.filter(p => p.plain).concat(wanted.filter(p => !p.plain).map(p => [r(), p]).sort((a, b) => a[0] - b[0]).slice(0, 60).map(p => p[1]));
      for (const p of mix) {
        const n = open(finds.concat(p)), fresh = new Set(p.tokens.map(t => t.u).filter(u => !state.q.done[u])).size;
        const gain = (state.left.length - n.left.length) * 2.2 + (state.size - n.size) - (fresh < 2 ? 3.2 : 0) - (p.plain ? 2.5 + plain : 0) - (again(p) ? 9 : 0); if (!best || gain > best[0]) best = [gain, p, n];
      }
      if (!best) return null; finds.push(best[1]); if (best[1].plain) plain++; state = best[2];
    }
    for (let i = finds.length - 1; i >= 0; i--) if (finds[i].line === undefined) { const rest = finds.filter((_, k) => k !== i); if (!open(rest).left.length) finds.splice(i, 1); }

    const met = new Set(uGoal.concat(finds.flatMap(f => f.tokens.map(t => t.u)))), spare = pool.filter(p => !p.plain && !finds.includes(p) && p.tokens.length > 1 && !again(p) && p.tokens.every(t => met.has(t.u))); // two more, to check a guess against
    if (!strange) for (let i = 0; i < 2 && spare.length; i++) finds.push(spare.splice(r.int(spare.length), 1)[0]);

    // gate stones, and the names on the chart
    const lines = goal.concat(finds), used = [...new Set(lines.flatMap(l => l.tokens.flatMap(t => t.ids)))], carried = new Set(before.flatMap(ch => ch.letters)), lacking = new Set(used.filter(l => !carried.has(l))), rom = {}, taken = {};
    const plainly = l => S.roman({ s: [l.p], st: 0 }).toLowerCase() || '’';
    for (const l of w.wr.letters.filter(l => l.s === s).sort((a, b) => (plainly(b) === b.p) - (plainly(a) === a.p))) { let t = plainly(l); if (taken[t]) t = l.p; taken[t] = 1; rom[l.id] = t; }
    const near = w.vs.filter(u => w.settled[u.i] >= 0 && w.settled[u.i] <= g).map(u => [Math.hypot(u.x - w.vs[v].x, u.y - w.vs[v].y), u.i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    let stones = []; if (lacking.size > 3) {
      const seen = new Set(), list = near.filter(u => X.writes(w, u, g)?.s === s).map(u => ({ v: u, ids: X.spell(w, u, w.NC, g).ids })).filter(q => q.ids.length > 3 && q.ids.length < 11 && !seen.has(keyOf(q.ids)) && seen.add(keyOf(q.ids))), miss = new Set(lacking);
      while (stones.length < 8) {
        let b = null; for (const q of list) if (!stones.includes(q)) { const k = new Set(q.ids.filter(l => miss.has(l))).size - q.ids.length * .08 - near.indexOf(q.v) * .004; if (!b || k > b[0]) b = [k, q]; }
        if (!b || stones.length >= 5 && b[0] < .2) break; stones.push(b[1]); for (const l of b[1].ids) miss.delete(l);
      }
      if (stones.length < 3) stones = []; const n = stones.map(q => q.ids.map(l => rom[l])), anchor = stones.findIndex((_, i) => readings(stones.map(q => q.ids), n, i) === 1); // one was still standing, so its name is known
      if (stones.length && anchor < 0) return null; stones = stones.map((q, i) => ({ ...q, name: n[i], anchor: i === anchor }));
    }
    const onStones = new Set(stones.flatMap(q => q.ids)), letters = [...new Set([...used, ...onStones])], given = letters.filter(l => !onStones.has(l) && !carried.has(l));

    // bury it all
    const spots = [...new Set([v, ...stones.map(q => q.v), ...near])].slice(0, Math.max(stones.length + 1, Math.min(9, Math.ceil(finds.length * .7))));
    const order = finds.map((f, i) => [f.line !== undefined ? f.line * .1 : 1 + r() * (f.plain ? .7 : 1.4), i]).sort((a, b) => a[0] - b[0]);
    order.forEach(([, i], k) => { finds[i].at = spots[k % spots.length]; finds[i].n = k; }); finds.sort((a, b) => a.n - b.n);
    const words = [], got = new Set(); for (const t of lines.flatMap(l => l.tokens)) if (!got.has(t.key)) { got.add(t.key); words.push({ key: t.key, ids: t.ids, c: t.c, u: t.u, slot: t.slot, form: t.form }); }
    for (const f of finds) delete f.clue;
    return { kind, v, g, s, fam: W.famAt(w, v, g), vocab: vocab.filter(c => words.some(x => x.c === c)).sort(), goal, finds, stones, letters, given, rom, words, like, prior, spots, name: S.roman(W.at(w, v, w.NC, g).form), tongue: S.roman(W.at(w, v, w.CI.person, g).form) };
  }

  // ---------- which villages to dig ----------
  function build(w) {
    const C = w.CI, out = [], langs = W.languages(w, w.GENS), big = v => langs.of[v] < 0 ? 0 : langs.groups[langs.of[v]].m.length;
    const sites = (fam, g, keep = () => true, most = 20) => w.vs.filter(u => w.settled[u.i] >= 0 && w.settled[u.i] <= g && W.famAt(w, u.i, g) === fam && X.writes(w, u.i, g) && keep(u.i)).sort((a, b) => b.size - a.size).slice(0, most).map(u => ({ v: u.i, g, size: u.size }));
    const first = (kind, list) => { for (const s of list) { const ch = chapter(w, kind, s, out); if (ch) { out.push(ch); return ch; } } return null; };
    const one = first('tale', [...sites(0, 96).sort((a, b) => big(b.v) * b.size - big(a.v) * a.size), ...[90, 84, 78, 72, 66, 60].flatMap(g => sites(0, g)), ...[96, 84, 72, 60].flatMap(g => sites(0, g, undefined, 112).slice(20))]); if (!one) return { chapters: out };
    const test = ['fish', 'mother', 'child', 'bird', 'see', 'come', 'not', 'moon', 'hold', 'say'], far = s => test.reduce((d, c) => d + S.wordDist(W.at(w, s.v, C[c], s.g).form, W.at(w, one.v, C[c], one.g).form), 0) / test.length;
    const sisters = [96, 90, 84, 78, 72, 66].flatMap(g => sites(0, g, v => langs.of[v] !== langs.of[one.v])).map(s => ({ ...s, k: Math.abs(far(s) - .22) * 7 - (X.writes(w, s.v, s.g).s !== one.s ? .8 : 0) + (96 - s.g) * .012 - Math.min(1, s.size / 5) * .3 })).sort((a, b) => a.k - b.k);
    first('song', sisters); first('strangers', [96, 90, 84, 78, 72, 66, 60, 54, 48].filter(g => g > w.landG + 3).flatMap(g => sites(1, g, undefined, 40)));
    return { chapters: out };
  }
  return { build, solve, readings, akin, heard, TALE };
})();
if (typeof module !== 'undefined') module.exports = Dig;
