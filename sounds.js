// The sounds, the words made of them, and the ways they change.
// A word is { s: [segments], st: index of the stressed vowel }. Words are never mutated.
'use strict';
const Sounds = (() => {
  // vowel: [height 0 high..3 low, backness 0 front..2 back, rounded]
  const VOWELS = {
    i: [0, 0, 0], y: [0, 0, 1], u: [0, 2, 1],
    e: [1, 0, 0], 'ø': [1, 0, 1], 'ə': [1.5, 1, 0], o: [1, 2, 1],
    'ɛ': [2, 0, 0], 'ɔ': [2, 2, 1], a: [3, 1, 0],
  };
  // consonant: [place 0 lips..5 glottis, manner, voiced]
  // manner: 0 stop, 1 affricate, 2 fricative, 3 nasal, 4 liquid, 5 glide
  const CONS = {
    p: [0, 0, 0], b: [0, 0, 1], f: [0, 2, 0], v: [0, 2, 1], m: [0, 3, 1], w: [0, 5, 1],
    t: [1, 0, 0], d: [1, 0, 1], 'θ': [1, 2, 0], 'ð': [1, 2, 1], s: [1.4, 2, 0], z: [1.4, 2, 1],
    'ʦ': [1.4, 1, 0], 'ʣ': [1.4, 1, 1], n: [1, 3, 1], l: [1, 4, 1], r: [1.4, 4, 1],
    'ʃ': [2.3, 2, 0], 'ʒ': [2.3, 2, 1], 'ʧ': [2.3, 1, 0], 'ʤ': [2.3, 1, 1],
    'ɲ': [3, 3, 1], 'ʎ': [3, 4, 1], j: [3, 5, 1],
    k: [4, 0, 0], g: [4, 0, 1], x: [4, 2, 0], 'ɣ': [4, 2, 1], 'ŋ': [4, 3, 1],
    'ʔ': [5, 0, 0], h: [5, 2, 0],
  };
  const LONG = 'ː', NAS = '\u0303';
  const isV = s => s !== undefined && s[0] in VOWELS;
  const isC = s => s !== undefined && s[0] in CONS;
  const isLong = s => s.includes(LONG);
  const isNas = s => s.includes(NAS);
  const mk = (b, long, nas) => b + (nas ? NAS : '') + (long ? LONG : '');
  const recolor = (s, b) => mk(b, isLong(s), isNas(s));
  const manner = s => isC(s) ? CONS[s][1] : -1;
  const place = s => isC(s) ? CONS[s][0] : -1;
  const voiced = s => isC(s) ? CONS[s][2] === 1 : true;
  const isObs = s => isC(s) && CONS[s][1] <= 2;
  const isStop = s => isC(s) && CONS[s][1] === 0;
  const isNasC = s => manner(s) === 3;
  const isLiq = s => manner(s) === 4;
  const isGlide = s => manner(s) === 5;
  const isFront = s => s === 'j' || (isV(s) && VOWELS[s[0]][1] === 0);
  const VOICE = { p: 'b', t: 'd', k: 'g', f: 'v', 'θ': 'ð', s: 'z', 'ʃ': 'ʒ', x: 'ɣ', 'ʦ': 'ʣ', 'ʧ': 'ʤ' };
  const UNVOICE = Object.fromEntries(Object.entries(VOICE).map(([a, b]) => [b, a]));
  const same = (a, b) => a.st === b.st && a.s.length === b.s.length && a.s.every((x, i) => x === b.s[i]);

  // One shared object per distinct word, so each change to it is only ever worked out once.
  const pool = new Map(); let count = 0;
  function intern(w) { const k = w.s.join('.') + '@' + w.st; let x = pool.get(k); if (!x) { x = { s: w.s, st: w.st, id: ++count }; pool.set(k, x); } return x; }
  const forget = () => { pool.clear(); wordCache.clear(); };

  // ---------- keeping words pronounceable ----------
  function rebuild(w, out) { // out: for each old segment, the segments that replace it
    const s = []; let st = -1;
    out.forEach((r, i) => {
      if (i === w.st) { const k = r.findIndex(isV); if (k >= 0) st = s.length + k; }
      s.push(...r);
    });
    if (st < 0) { // the stressed vowel went, so stress lands on the nearest one left
      let left = 0; for (let i = 0; i < w.st; i++) left += out[i].length;
      let best = 1e9;
      s.forEach((x, i) => { if (isV(x) && Math.abs(i - left) < best) { best = Math.abs(i - left); st = i; } });
    }
    return { s, st };
  }
  function edit(w, fn) {
    let hit = false;
    const out = w.s.map((x, i) => {
      const r = fn(x, w.s[i - 1], w.s[i + 1], i, w);
      if (r === undefined || r === x) return [x];
      hit = true;
      return r === '' ? [] : Array.isArray(r) ? r : [r];
    });
    return hit ? rebuild(w, out) : w;
  }
  const drop = (w, i) => ({ s: w.s.filter((_, k) => k !== i), st: w.st > i ? w.st - 1 : w.st });
  const NASAL_AT = { p: 'm', b: 'm', f: 'm', v: 'm', t: 'n', d: 'n', s: 'n', z: 'n', 'θ': 'n', 'ð': 'n', 'ʦ': 'n', 'ʣ': 'n', 'ʧ': 'n', 'ʤ': 'n', 'ʃ': 'n', 'ʒ': 'n', k: 'ŋ', g: 'ŋ', x: 'ŋ', 'ɣ': 'ŋ' };
  const okOnset = (a, b) =>
    (isObs(a) && a !== 'ʔ' && a !== 'h' && (isGlide(b) || (isLiq(b) && b !== 'ʎ')) && !(place(a) === 1 && b === 'l')) ||
    (a === 's' && (isStop(b) || isNasC(b)) && b !== 'ʔ') || (isNasC(a) && isGlide(b)) || (isLiq(a) && b === 'j');
  const okCoda = (a, b) => a !== b && (
    ((isGlide(a) || isLiq(a) || isNasC(a)) && isObs(b) && b !== 'ʔ' && b !== 'h') || (isGlide(a) && (isLiq(b) || isNasC(b))) ||
    (isLiq(a) && isNasC(b)) || (isStop(a) && b === 's') || (a === 's' && isStop(b)));

  function tidy(w) {
    for (let pass = 0; pass < 6; pass++) {
      const before = w.s.join(' ');
      for (let i = 0; i < w.s.length - 1; i++) { // twin vowels become one long vowel
        const a = w.s[i], b = w.s[i + 1];
        if (isV(a) && isV(b) && a[0] === b[0]) {
          const s = w.s.slice(); s.splice(i, 2, mk(a[0], true, isNas(a) || isNas(b)));
          w = { s, st: w.st > i ? w.st - 1 : w.st }; i--;
        }
      }
      w = edit(w, (x, p, n, i) => {
        if (i !== w.st && (x === 'i' || x === 'u') && (isV(p) || isV(n)) && !(isC(p) && isC(w.s[i - 2]))) return x === 'i' ? 'j' : 'w';
        if (x === 'ə' && i !== w.st && (isV(p) || isV(n))) return '';
      });
      w = edit(w, (x, p, n) => {
        if (x === 'j' && ((p && p[0] === 'i') || (n && n[0] === 'i' && isC(p)))) return '';
        if (x === 'w' && ((p && p[0] === 'u') || (n && n[0] === 'u' && isC(p)))) return '';
        if (x === 'j' && 'ʃʒʧʤɲʎ'.includes(p || '-')) return '';
        if (isNasC(x) && NASAL_AT[n]) return NASAL_AT[n];
        if (isObs(x) && isObs(n) && !'ʔh'.includes(x) && !'ʔh'.includes(n)) { // neighbours agree on voicing
          if (voiced(n) && VOICE[x]) return VOICE[x];
          if (!voiced(n) && UNVOICE[x]) return UNVOICE[x];
        }
        if ((x === 'h' || x === 'ʔ') && (isC(n) || n === undefined)) return '';
        if (x === 'h' && isObs(p)) return '';
        if ('jwhʔɣðv'.includes(x) && x === p) return '';
        if (isC(x) && x === p && (n === undefined || isC(n))) return ''; // doubles need vowels round them
        if (isC(x) && x === n && isC(p)) return '';
      });
      while (w.s.length > 2 && isC(w.s[0]) && isC(w.s[1])) { // word beginnings
        const [a, b, c] = w.s;
        if (okOnset(a, b) && (!isC(c) || (a === 's' && okOnset(b, c)))) break;
        w = drop(w, 0);
      }
      for (;;) { // word endings
        const n = w.s.length, z = w.s[n - 1], y = w.s[n - 2];
        if (n < 3 || !isC(z) || !isC(y) || (okCoda(y, z) && !isC(w.s[n - 3]))) break;
        w = isGlide(z) ? { s: w.s.slice(0, -1).concat(z === 'j' ? 'i' : 'u'), st: w.st } : drop(w, n - 1);
      }
      for (let i = 2; i < w.s.length - 1; i++) { // no three-consonant pile-ups inside
        const a = w.s[i - 1], b = w.s[i], c = w.s[i + 1];
        if (isC(a) && isC(b) && isC(c) && !okOnset(b, c)) { w = drop(w, i); i--; }
      }
      if (w.s.join(' ') === before) break;
    }
    return w;
  }

  // ---------- sound changes ----------
  // Each: the change in symbols, in plain words, a real language that did it, and the change itself.
  const between = (p, n) => isV(p) && isV(n);
  const always = () => true;
  const map = (table, cond = always) => w => edit(w, (x, p, n, i) => table[x] !== undefined && cond(p, n, i, w, x) ? table[x] : undefined);
  const vmap = (table, cond = always) => w => edit(w, (x, p, n, i) => isV(x) && table[x[0]] && cond(x, i, w) ? recolor(x, table[x[0]]) : undefined);
  const nV = w => w.s.filter(isV).length;
  const last = (i, w) => i === w.s.length - 1;

  const RULES = [
    { id: 'voice', wt: 1.3, note: 'p t k s → b d g z between vowels', say: 'Consonants between vowels begin to hum', like: 'Latin vita became Spanish vida',
      f: map({ p: 'b', t: 'd', k: 'g', s: 'z', f: 'v', 'θ': 'ð', x: 'ɣ', 'ʃ': 'ʒ', 'ʧ': 'ʤ' }, between) },
    { id: 'spirant', wt: 1.2, note: 'b d g → v ð ɣ between vowels', say: 'b, d and g go soft between vowels', like: 'Latin habere became Italian avere',
      f: map({ b: 'v', d: 'ð', g: 'ɣ' }, between) },
    { id: 'softloss', wt: 1.1, note: 'ð ɣ → nothing between vowels', say: 'The softest consonants vanish between vowels', like: 'Latin regina became Spanish reina',
      f: map({ 'ð': '', 'ɣ': '' }, between) },
    { id: 'grimm', wt: .9, note: 'p t k → f θ x', say: 'Hard stops turn breathy', like: 'Latin tres keeps the old t, English three has the new sound',
      f: map({ p: 'f', t: 'θ', k: 'x' }, (p, n, i, w, x) => !isObs(p) && x !== n) },
    { id: 'grimm2', wt: .6, note: 'b d g → p t k', say: 'b, d and g lose their hum', like: 'Latin duo keeps the old d, English two has the new sound',
      f: map({ b: 'p', d: 't', g: 'k' }) },
    { id: 'highgerman', wt: .7, note: 't → ʦ', say: 't picks up a hiss', like: 'English ten is German zehn',
      f: map({ t: 'ʦ' }, (p, n) => !isObs(p) && n !== 't' && !isLiq(n)) },
    { id: 'thstop', wt: .9, note: 'θ ð → t d', say: 'th-sounds harden to t and d', like: 'English thing is German Ding',
      f: map({ 'θ': 't', 'ð': 'd' }) },
    { id: 'thf', wt: .5, note: 'θ ð → f v', say: 'th-sounds move to the lips', like: 'many Londoners say fink for think',
      f: map({ 'θ': 'f', 'ð': 'v' }) },
    { id: 'palatal', wt: 1.3, note: 'k g → ʧ ʤ before i, e', say: 'k and g slide forward before i and e', like: 'Latin centum, said with a k, became Italian cento',
      f: map({ k: 'ʧ', g: 'ʤ', x: 'ʃ' }, (p, n) => isFront(n)) },
    { id: 'tpalatal', wt: .9, note: 't d s → ʧ ʤ ʃ before i, j', say: 't, d and s blur before i', like: 'Japanese has chi where it once had ti',
      f: map({ t: 'ʧ', d: 'ʤ', s: 'ʃ' }, (p, n) => n && (n[0] === 'i' || n === 'j')) },
    { id: 'deaffric', wt: .8, note: 'ʧ ʤ → ʃ ʒ', say: 'ʧ wears down to ʃ', like: 'French chambre once began the way English chamber still does',
      f: map({ 'ʧ': 'ʃ', 'ʤ': 'ʒ' }) },
    { id: 'tsas', wt: .8, note: 'ʦ ʣ → s z', say: 'ʦ wears down to s', like: 'Old French cent began with ts, and now begins with plain s',
      f: map({ 'ʦ': 's', 'ʣ': 'z' }) },
    { id: 'shx', wt: .4, note: 'ʃ ʒ → x', say: 'ʃ retreats to the back of the mouth', like: 'Spanish Quixote was once said with a sh',
      f: map({ 'ʃ': 'x', 'ʒ': 'x' }) },
    { id: 'sh', wt: .8, note: 's → h before vowels', say: 's fades to a breath', like: 'Latin septem keeps the s that Greek hepta lost',
      f: map({ s: 'h' }, (p, n) => isV(n) && !isC(p)) },
    { id: 'hloss', wt: 1.2, note: 'h → nothing', say: 'h is dropped', like: 'Latin hora became Italian ora',
      f: map({ h: '' }) },
    { id: 'fh', wt: .5, note: 'f → h', say: 'f fades to a breath', like: 'Latin farina became Spanish harina',
      f: map({ f: 'h' }, (p, n) => isV(n)) },
    { id: 'xh', wt: .7, note: 'x → h', say: 'x relaxes to h', like: 'the h of English hundred was once an x-sound',
      f: map({ x: 'h' }, (p, n) => isV(n)) },
    { id: 'apocope', wt: 1.1, note: 'last unstressed vowel → nothing', say: 'The last vowel falls off', like: 'the e of English name was once spoken',
      f: w => nV(w) < 2 ? w : edit(w, (x, p, n, i) => isV(x) && last(i, w) && i !== w.st && !isLong(x) && isC(p) && (isV(w.s[i - 2]) || okCoda(w.s[i - 2], p)) ? '' : undefined) },
    { id: 'reduce', wt: .9, note: 'unstressed end vowels → ə', say: 'End vowels all blur into one', like: 'Old English nama became Middle English name',
      f: w => edit(w, (x, p, n, i) => isV(x) && i > w.st && i >= w.s.length - 2 ? 'ə' : undefined) },
    { id: 'syncope', wt: .9, note: 'unstressed middle vowel → nothing', say: 'The middle of long words collapses', like: 'Latin oculus was already oclus in everyday speech',
      f: w => { const s = w.s, k = s.findIndex((x, i) => isV(x) && i !== w.st && i > 1 && i < s.length - 2 && isC(s[i - 1]) && isC(s[i + 1]) && isV(s[i - 2]) && isV(s[i + 2])); return k < 0 ? w : drop(w, k); } },
    { id: 'aphaer', wt: .45, note: 'unstressed first vowel → nothing', say: 'Words lose their opening vowel', like: 'Latin apotheca became Italian bottega',
      f: w => nV(w) > 2 && isV(w.s[0]) && w.st !== 0 && isC(w.s[1]) ? drop(w, 0) : w },
    { id: 'finaldev', wt: .8, note: 'final b d g z → p t k s', say: 'Words stop humming at the end', like: 'German Tag ends in a k-sound',
      f: w => edit(w, (x, p, n, i) => last(i, w) && UNVOICE[x] ? UNVOICE[x] : undefined) },
    { id: 'finalloss', wt: .8, note: 'final stops and fricatives → nothing', say: 'The last consonant goes silent', like: 'French petit ends in a vowel, whatever the spelling says',
      f: w => edit(w, (x, p, n, i) => last(i, w) && isObs(x) && w.s.length > 2 ? '' : undefined) },
    { id: 'finalnas', wt: .5, note: 'final m n → nothing', say: 'n and m drop off the end', like: 'Latin nomen became Italian nome',
      f: w => edit(w, (x, p, n, i) => last(i, w) && isNasC(x) && w.s.length > 2 ? '' : undefined) },
    { id: 'nasalise', wt: .9, note: 'vowel + n → nasal vowel', say: 'n melts into the vowel before it', like: 'French bon is said with no n at all',
      f: w => { const hit = i => isV(w.s[i]) && isNasC(w.s[i + 1]) && !isV(w.s[i + 2]) && !isGlide(w.s[i + 2]) && w.s[i + 1] !== w.s[i + 2];
        return edit(w, (x, p, n, i) => hit(i) ? mk(x[0], isLong(x), true) : hit(i - 1) ? '' : undefined); } },
    { id: 'denasal', wt: .5, note: 'nasal vowels → plain vowels', say: 'Nasal vowels clear up', like: 'Slovene lost the nasal vowels that Polish keeps',
      f: w => edit(w, x => isV(x) && isNas(x) ? mk(x[0], isLong(x), false) : undefined) },
    { id: 'umlaut', wt: 1.0, note: 'a o u → ɛ ø y when i follows', say: 'Vowels lean toward an i in the next syllable', like: 'this is why English has mouse but mice',
      f: w => edit(w, (x, p, n, i) => { if (!isV(x) || !'aouɔ'.includes(x[0])) return; let k = i + 1; while (isC(w.s[k]) && w.s[k] !== 'j') k++; const t = w.s[k]; if (k > i + 1 && k < i + 4 && t && (t[0] === 'i' || t === 'j')) return recolor(x, { a: 'ɛ', o: 'ø', 'ɔ': 'ø', u: 'y' }[x[0]]); }) },
    { id: 'unround', wt: .9, note: 'y ø → i e', say: 'Rounded front vowels lose their pout', like: 'Old English mys became mice',
      f: vmap({ y: 'i', 'ø': 'e' }) },
    { id: 'fronting', wt: .7, note: 'u → y', say: 'u moves to the front of the mouth', like: 'Latin luna became French lune',
      f: vmap({ u: 'y' }) },
    { id: 'gvs', wt: .9, note: 'aː eː oː → eː iː uː, and iː uː → aj aw', say: 'Long vowels climb, and the highest ones break', like: 'before the Great Vowel Shift, English time sounded like today’s team',
      f: w => edit(w, x => { if (!isV(x) || !isLong(x)) return; const N = isNas(x); return { a: mk('e', 1, N), 'ɛ': mk('i', 1, N), e: mk('i', 1, N), 'ɔ': mk('u', 1, N), o: mk('u', 1, N), i: [mk('a', 0, N), 'j'], u: [mk('a', 0, N), 'w'] }[x[0]]; }) },
    { id: 'mono', wt: 1.0, note: 'aj aw → ɛː ɔː', say: 'Gliding vowels flatten out', like: 'Latin aurum became Italian oro',
      f: w => { const hit = i => isV(w.s[i]) && w.s[i][0] === 'a' && isGlide(w.s[i + 1]) && !isV(w.s[i + 2]);
        return edit(w, (x, p, n, i) => hit(i) ? mk(n === 'j' ? 'ɛ' : 'ɔ', 1, isNas(x)) : hit(i - 1) ? '' : undefined); } },
    { id: 'break', wt: .8, note: 'stressed e o → je we', say: 'Stressed e and o split in two', like: 'Latin terra and porta became Spanish tierra and puerta',
      f: w => edit(w, (x, p, n, i) => i === w.st && !isLong(x) && !isGlide(p) && !(isC(p) && isC(w.s[i - 2])) ? ('eɛ'.includes(x[0]) ? ['j', recolor(x, 'e')] : 'oɔ'.includes(x[0]) ? ['w', recolor(x, 'e')] : undefined) : undefined) },
    { id: 'lower', wt: .5, note: 'short i u → e o', say: 'Short high vowels sag', like: 'Latin bucca became Italian bocca',
      f: vmap({ i: 'e', u: 'o' }, x => !isLong(x)) },
    { id: 'raise', wt: .7, note: 'unstressed e o → i u', say: 'Unstressed vowels close up', like: 'Lisbon says a final o as u',
      f: vmap({ e: 'i', o: 'u', 'ɛ': 'i', 'ɔ': 'u' }, (x, i, w) => i !== w.st) },
    { id: 'akanje', wt: .6, note: 'unstressed o → a', say: 'Unstressed o opens to a', like: 'Russians say the first o of Moskva as an a',
      f: vmap({ o: 'a', 'ɔ': 'a' }, (x, i, w) => i !== w.st) },
    { id: 'around', wt: .5, note: 'stressed a → ɔ', say: 'Stressed a rounds toward o', like: 'Old English stan became stone',
      f: vmap({ a: 'ɔ' }, (x, i, w) => i === w.st) },
    { id: 'shorten', wt: .6, note: 'long vowels → short', say: 'Long vowels stop being long', like: 'Spanish kept none of the long vowels of Latin',
      f: w => edit(w, x => isV(x) && isLong(x) ? mk(x[0], 0, isNas(x)) : undefined) },
    { id: 'lengthen', wt: .6, note: 'stressed vowels lengthen in open syllables', say: 'Stressed vowels stretch', like: 'Middle English stretched the a in name',
      f: w => edit(w, (x, p, n, i) => i === w.st && !isLong(x) && isC(n) && isV(w.s[i + 2]) ? mk(x[0], 1, isNas(x)) : undefined) },
    { id: 'compens', wt: .7, note: 's x → vowel length before a consonant', say: 'A lost s or x leaves its vowel longer', like: 'French tête was once teste, and the circumflex marks the gap',
      f: w => { const hit = i => isV(w.s[i]) && 'szxɣ'.includes(w.s[i + 1] || '-') && isC(w.s[i + 2]) && w.s[i + 1] !== w.s[i + 2];
        return edit(w, (x, p, n, i) => hit(i) ? mk(x[0], 1, isNas(x)) : hit(i - 1) ? '' : undefined); } },
    { id: 'lvocal', wt: .8, note: 'l → w at the end of a syllable', say: 'l at the end of a syllable turns to w', like: 'Brazilians say Brasil with a w at the end',
      f: w => edit(w, (x, p, n) => x === 'l' && isV(p) && !isV(n) && n !== 'l' && n !== 'j' ? 'w' : undefined) },
    { id: 'rhota', wt: .6, note: 'z → r between vowels', say: 'z becomes r between vowels', like: 'it is why English has was but were',
      f: map({ z: 'r' }, between) },
    { id: 'lr', wt: .45, note: 'l → r between vowels', say: 'l becomes r between vowels', like: 'Latin gula became Romanian gură',
      f: map({ l: 'r' }, between) },
    { id: 'wv', wt: .8, note: 'w → v', say: 'w tightens to v', like: 'English water is German Wasser, said with a v',
      f: map({ w: 'v' }, (p, n) => isV(n) && !isC(p)) },
    { id: 'wgw', wt: .4, note: 'w → gw at the start', say: 'Words in w grow a g in front', like: 'Latin vinum, said with a w, became Welsh gwin',
      f: w => w.s[0] === 'w' && isV(w.s[1]) ? { s: ['g'].concat(w.s), st: w.st + 1 } : w },
    { id: 'jdzh', wt: .6, note: 'j → ʤ at the start', say: 'Opening j-glides harden', like: 'Latin iam became Italian già',
      f: map({ j: 'ʤ' }, (p, n, i) => i === 0 && isV(n)) },
    { id: 'geminate', wt: .7, note: 'kt pt → tt', say: 'Consonant pairs become doubles', like: 'Latin nocte became Italian notte',
      f: w => edit(w, (x, p, n, i) => isObs(x) && x !== 's' && isObs(n) && x !== n && isV(p) && isV(w.s[i + 2]) ? n : undefined) },
    { id: 'degem', wt: .7, note: 'tt kk ss → t k s', say: 'Doubles become single', like: 'Latin gutta became Spanish gota',
      f: w => edit(w, (x, p) => isC(x) && x === p ? '' : undefined) },
    { id: 'kwp', wt: .6, note: 'kw gw → p b', say: 'kw closes up into p', like: 'Latin aqua became Romanian apă',
      f: w => edit(w, (x, p, n) => x === 'k' && n === 'w' ? 'p' : x === 'g' && n === 'w' ? 'b' : x === 'w' && (p === 'k' || p === 'g') ? '' : undefined) },
    { id: 'kwk', wt: .5, note: 'kw gw → k g', say: 'kw loses its w', like: 'Latin qui, said kwi, is ki in French',
      f: w => edit(w, (x, p) => x === 'w' && (p === 'k' || p === 'g') ? '' : undefined) },
    { id: 'prothesis', wt: .6, note: 'e appears before s + consonant', say: 'An e grows in front of s-clusters', like: 'Latin schola became Spanish escuela',
      f: w => w.s[0] === 's' && isC(w.s[1]) && !isGlide(w.s[1]) ? { s: ['e'].concat(w.s), st: w.st + 1 } : w },
    { id: 'jpal', wt: .9, note: 'nj lj → ɲ ʎ', say: 'n and l fuse with the glide after them', like: 'Latin vinea became Spanish viña',
      f: w => edit(w, (x, p, n) => x === 'n' && n === 'j' ? 'ɲ' : x === 'l' && n === 'j' ? 'ʎ' : x === 'j' && (p === 'n' || p === 'l') ? '' : undefined) },
    { id: 'yeismo', wt: .7, note: 'ʎ → j', say: 'ʎ relaxes to a glide', like: 'most Spanish speakers now say llave this way',
      f: map({ 'ʎ': 'j' }) },
    { id: 'epenth', wt: .6, note: 'mr ml nr → mbr mbl ndr', say: 'A stop pops up between a nasal and r or l', like: 'Latin hominem, worn down to homre, became Spanish hombre',
      f: w => edit(w, (x, p, n) => x === 'm' && isLiq(n) ? ['m', 'b'] : x === 'n' && n === 'r' ? ['n', 'd'] : undefined) },
    { id: 'kglot', wt: .5, note: 'k → ʔ', say: 'k drops to a catch in the throat', like: 'Samoan has the catch where Māori has k',
      f: map({ k: 'ʔ' }, (p, n) => isV(n) && !isC(p)) },
    { id: 'tk', wt: .3, note: 't → k', say: 't moves back to k', like: 'Tongan tapu, the source of taboo, is kapu in Hawaiian',
      f: map({ t: 'k' }, (p, n) => isV(n) && !isC(p)) },
    { id: 'glotloss', wt: .8, note: 'ʔ → nothing', say: 'The catch in the throat disappears', like: 'everyday Hebrew mostly skips the catch it still writes',
      f: map({ 'ʔ': '' }) },
    { id: 'ng', wt: .5, note: 'ŋ → n', say: 'ŋ becomes plain n', like: 'many English speakers say singin’ for singing',
      f: map({ 'ŋ': 'n' }, (p, n) => !NASAL_AT[n]) },
    { id: 'nginit', wt: .35, note: 'g → ŋ between vowels', say: 'g goes through the nose', like: 'older Tokyo speakers say kagi, key, with ŋ',
      f: map({ g: 'ŋ' }, between) },
    { id: 'metath', wt: .5, note: 'or ar → ro ra before consonants', say: 'r and l jump over the vowel', like: 'an old Slavic gord- became Bulgarian grad',
      f: w => { for (let i = 1; i < w.s.length - 2; i++) if (isV(w.s[i]) && isLiq(w.s[i + 1]) && isC(w.s[i + 2]) && w.s[i + 2] !== w.s[i + 1] && okOnset(w.s[i - 1], w.s[i + 1]) && !isC(w.s[i - 2])) {
        const s = w.s.slice(); [s[i], s[i + 1]] = [s[i + 1], s[i]]; return { s, st: w.st === i ? i + 1 : w.st }; } return w; } },
    { id: 'stressfirst', wt: .7, note: 'stress moves to the first syllable', say: 'People lean on the first syllable', like: 'the Germanic languages did this, and their word endings have been wearing away since',
      f: w => { const k = w.s.findIndex(isV); return k === w.st ? w : { s: w.s, st: k }; } },
    { id: 'stresslast', wt: .3, note: 'stress moves to the last syllable', say: 'People lean on the last syllable', like: 'Persian nouns are stressed at the end',
      f: w => { const k = w.s.findLastIndex(isV); return k === w.st ? w : { s: w.s, st: k }; } },
  ].map(r => ({ ...r, run: w => {
    const had = w.done || (w.done = {}); if (had[r.id]) return had[r.id];
    const x = r.f(w); let y = x === w ? w : tidy(x);
    if (y !== w && (!y.s.some(isV) || same(y, w))) y = w;
    return had[r.id] = y === w ? w : intern(y);
  } }));
  const RULE = Object.fromEntries(RULES.map(r => [r.id, r]));

  // ---------- how far apart two words sound ----------
  const segCache = new Map(), wordCache = new Map();
  function segDist(a, b) {
    if (a === b) return 0;
    const key = a + '|' + b; let d = segCache.get(key);
    if (d !== undefined) return d;
    if (isV(a) !== isV(b)) {
      const g = isV(a) ? b : a, v = isV(a) ? a : b;
      d = (g === 'j' && v[0] === 'i') || (g === 'w' && v[0] === 'u') ? .3 : 1;
    } else if (isV(a)) {
      const [h1, k1, r1] = VOWELS[a[0]], [h2, k2, r2] = VOWELS[b[0]];
      d = Math.min(.8, .2 * Math.abs(h1 - h2) + .2 * Math.abs(k1 - k2) + .1 * Math.abs(r1 - r2)) + (isLong(a) !== isLong(b) ? .12 : 0) + (isNas(a) !== isNas(b) ? .15 : 0);
    } else {
      const [p1, m1, v1] = CONS[a], [p2, m2, v2] = CONS[b];
      d = Math.min(1, .2 * Math.abs(p1 - p2) + .17 * Math.abs(m1 - m2) + .18 * Math.abs(v1 - v2) + .08);
    }
    segCache.set(key, d); return d;
  }
  const gap = s => 'hʔə'.includes(s[0]) ? .35 : isGlide(s) ? .45 : .7;
  function wordDist(a, b) {
    if (a === b) return 0;
    const key = a.id < b.id ? a.id * 1048576 + b.id : b.id * 1048576 + a.id;
    let d = wordCache.get(key); if (d !== undefined) return d;
    const n = a.s.length, m = b.s.length; let prev = [0];
    for (let j = 1; j <= m; j++) prev[j] = prev[j - 1] + gap(b.s[j - 1]);
    for (let i = 1; i <= n; i++) {
      const cur = [prev[0] + gap(a.s[i - 1])];
      for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j - 1] + segDist(a.s[i - 1], b.s[j - 1]), prev[j] + gap(a.s[i - 1]), cur[j - 1] + gap(b.s[j - 1]));
      prev = cur;
    }
    d = Math.min(1, prev[m] / Math.max(n, m) * 1.25);
    if (wordCache.size > 600000) wordCache.clear();
    wordCache.set(key, d); return d;
  }

  // The ending that turns a into b: '' if there is none, null if the stem has changed under it.
  function ending(a, b) {
    const n = a.s.length; if (b.s.length < n) return null;
    for (let i = 0; i < n; i++) { const x = a.s[i], y = b.s[i]; if (x !== y && !(x[0] === y[0]) && !(isC(x) && isC(y) && segDist(x, y) < .3)) return null; }
    return b.s.slice(n).join('.');
  }

  // ---------- writing words down ----------
  function ipa(w, stress = true) {
    if (!stress || nV(w) < 2) return w.s.join('');
    let k = w.st;
    if (k > 0 && isC(w.s[k - 1])) { k--; if (k > 0 && isC(w.s[k - 1]) && okOnset(w.s[k - 1], w.s[k]) && (w.s[k - 1] !== 's' || k === 1)) k--; }
    return w.s.map((x, i) => (i === k ? 'ˈ' : '') + x).join('');
  }
  const ROM = { 'ʃ': 'sh', 'ʒ': 'zh', 'ʧ': 'ch', 'ʤ': 'j', 'ʦ': 'ts', 'ʣ': 'dz', 'θ': 'th', 'ð': 'dh', 'ŋ': 'ng', 'ɲ': 'ny', 'ʎ': 'ly', j: 'y', x: 'kh', 'ɣ': 'gh', 'ʔ': '’', 'ɛ': 'e', 'ɔ': 'o', 'ə': 'e', 'ø': 'ö', y: 'ü' };
  const LONGV = { a: 'ā', e: 'ē', i: 'ī', o: 'ō', u: 'ū' };
  function roman(w) {
    const t = w.s.map((x, i) => {
      if (x === 'ŋ' && 'kgxɣ'.includes(w.s[i + 1] || '-')) return 'n';
      let r = ROM[x[0]] || x[0];
      if (isC(x) && x === w.s[i + 1] && r.length > 1) return '';
      if (isV(x)) { if (isLong(x)) r = LONGV[r] || r; if (isNas(x)) r += 'n'; }
      return r;
    }).join('').replace(/^’/, '');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const join = (a, b) => intern(tidy({ s: a.s.concat(b.s), st: a.s.length + b.st }));
  return { VOWELS, CONS, RULES, RULE, intern, forget, tidy, join, ending, wordDist, segDist, gap, ipa, roman, same, isV, isC, isLong, isNas, mk, voiced, manner, place };
})();
if (typeof module !== 'undefined') module.exports = Sounds;
