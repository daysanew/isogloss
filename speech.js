// Whole sentences, put together the way each village puts them together.
'use strict';
const Speech = (() => {
  const World_ = typeof World !== 'undefined' ? World : require('./world.js');
  const past = (s, v, o, x) => ({ s, v, o, past: true, ...x }), now = (s, v, o, x) => ({ s, v, o, ...x }), one = c => ({ c }), all = c => ({ c, many: true });
  const TALE = [
    { en: 'A child saw the moon in the river.', say: [past(one('child'), 'see', one('moon'), { at: one('river') })] },
    { en: 'The child said: “Fish hold the moon.”', say: [past(one('child'), 'say'), now(all('fish'), 'hold', one('moon'))] },
    { en: 'The child gave bread to the fish.', say: [past(one('child'), 'give', one('bread'), { at: all('fish') })] },
    { en: 'The fish ate the bread.', say: [past(all('fish'), 'eat', one('bread'))] },
    { en: 'The fish did not give the moon.', say: [past(all('fish'), 'give', one('moon'), { not: true })] },
    { en: 'The mother came, and saw two moons.', say: [past(one('mother'), 'come'), past(null, 'see', { c: 'moon', many: true, num: 'two' })] },
    { en: 'The mother said: “Birds hold the big moon. Fish hold the small moon.”', say: [past(one('mother'), 'say'), now(all('bird'), 'hold', { c: 'moon', adj: 'big' }), now(all('fish'), 'hold', { c: 'moon', adj: 'small' })] },
  ];
  // A sentence as a list of { slot, form, gloss }
  function build(w, v, g, x) {
    const I = c => w.CI[c], svo = World_.orderAt(w, v, g) === 'svo', form = c => World_.at(w, v, c, g).form;
    const word = (slot, base, mark) => ({ slot, form: form(slot), gloss: base + (mark && form(slot) !== form(I(base)) ? ', ' + mark : '') });
    const noun = (n, obj) => { const i = I(n.c), many = n.many && w.SLOT.pl[i], acc = obj && !n.many && w.SLOT.acc[i], head = many ? word(many, n.c, 'many') : acc ? word(acc, n.c, 'object') : word(i, n.c), out = [head]; for (const m of [n.adj, n.num]) if (m) World_.modFirst(w, v, g) ? out.unshift(word(I(m), m)) : out.push(word(I(m), m)); return out; };
    const S = x.s ? noun(x.s) : [], O = x.o ? noun(x.o, true) : [], where = x.at ? (svo ? [word(I('in'), 'in'), ...noun(x.at)] : [...noun(x.at), word(I('in'), 'in')]) : [], N = x.not ? [word(I('not'), 'not')] : [], V = [x.past ? word(w.SLOT.pst[I(x.v)], x.v, 'past') : word(I(x.v), x.v)];
    return svo ? [...S, ...N, ...V, ...O, ...where] : [...S, ...where, ...O, ...N, ...V];
  }
  const PL = { tooth: 'teeth', child: 'children', person: 'people', leaf: 'leaves', fish: 'fish' }, VB = { see: ['sees', 'saw'], eat: ['eats', 'ate'], give: ['gives', 'gave'], come: ['comes', 'came'], go: ['goes', 'went'], say: ['says', 'said'], hold: ['holds', 'held'], sleep: ['sleeps', 'slept'], hear: ['hears', 'heard'], carry: ['carries', 'carried'], finish: ['finishes', 'finished'] };
  const plural = c => PL[c] || c + 's';
  function english(x) { const n = q => 'the ' + (q.many ? plural(q.c) : q.c), v = x.not ? (x.past ? 'did not ' : x.s.many ? 'do not ' : 'does not ') + x.v : x.past ? VB[x.v][1] : x.s.many ? x.v : VB[x.v][0], t = n(x.s) + ' ' + v + (x.o ? ' ' + n(x.o) : '') + '.'; return t[0].toUpperCase() + t.slice(1); }
  return { TALE, build, english, plural };
})();
if (typeof module !== 'undefined') module.exports = Speech;
