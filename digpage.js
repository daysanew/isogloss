// The desk: what has been dug up, what has been pencilled in, and what is settled.
'use strict';
{
  const $ = id => document.getElementById(id), S = Sounds, params = new URLSearchParams(location.search);
  let w, geo, D, st, view = { z: 1 }, hit = null, turn = 0, stored = 0;
  // st: { part, tab, sel, stone, letter, parts: [{ dug, pencil, ink, spare, told }], let, inked, helps }
  const ch = () => D.chapters[st.part], me = () => st.parts[st.part], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const many = (n, s, p = s + 's') => `${n} ${n === 1 ? s : p}`, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], cap = s => s[0].toUpperCase() + s.slice(1);
  const TITLES = { tale: c => `The tale of ${c.name}`, song: c => `The song of ${c.name}`, strangers: () => 'The strangers' };

  // ---------- what is known ----------
  const word = (key, c = ch()) => c.words.find(x => x.key === key), unit = key => word(key).u;
  const isInk = key => me().ink.includes(unit(key)), right = key => me().pencil[key] === word(key).c;
  const dugSpot = v => me().dug.includes(v), finds = () => ch().finds.filter(f => dugSpot(f.at)), stones = () => ch().stones.filter(q => dugSpot(q.v));
  const goals = () => ch().kind === 'strangers' ? ch().goal.filter((_, i) => ch().finds.some(f => f.line === i && dugSpot(f.at))) : ch().goal;
  const tokens = () => finds().concat(goals()).flatMap(f => f.tokens), seen = () => [...new Set(tokens().map(t => t.key))];
  const goalUnits = c => [...new Set(c.goal.flatMap(l => l.tokens.map(t => t.u)))], allUnits = c => [...new Set(c.words.map(x => x.u))];
  const sound = l => st.let[l] ?? null, sure = l => st.inked.includes(l), spelt = ids => ids.map(l => sound(l) ?? '•').join(''), readable = ids => ids.every(sure);
  const stoneRight = q => q.ids.every(l => st.let[l] === ch().rom[l]), stoneSet = q => q.ids.every(sure);
  const wordsLeft = (c = ch(), p = me()) => allUnits(c).filter(u => !p.ink.includes(u)), lettersLeft = (c = ch()) => c.letters.filter(l => !sure(l));
  const doneNow = (c = ch(), p = me()) => goalUnits(c).every(u => p.ink.includes(u)) && !lettersLeft(c).length;
  const placeName = v => { const q = ch().stones.find(q => q.v === v); return q && dugSpot(v) && stoneSet(q) ? cap(q.name.join('')) : null; };
  const placeOf = v => placeName(v) || `ruin ${ch().spots.indexOf(v) + 1}`;

  function save() { try { localStorage.setItem('isogloss-dig-' + w.seed, JSON.stringify(st)); } catch (e) { /* private window: play on without saving */ } }
  function load() { try { const x = JSON.parse(localStorage.getItem('isogloss-dig-' + w.seed)); return x && x.v === 1 && x.parts.length === D.chapters.length && x.parts.every((p, i) => p.site === D.chapters[i].v + '@' + D.chapters[i].g && p.ink.every(u => D.chapters[i].words.some(x => x.u === u))) ? x : null; } catch (e) { return null; } }
  const begin = () => ({ v: 1, part: 0, tab: 'finds', sel: null, stone: 0, letter: null, let: {}, inked: [], helps: 0, parts: D.chapters.map(c => ({ site: c.v + '@' + c.g, dug: [], pencil: {}, ink: [], told: false, open: false })) });
  function enter(i) { // letters nothing here could teach are handed over at the start
    st.part = i; st.sel = null; st.stone = 0; st.letter = null; st.tab = 'finds'; const c = ch(); if (!me().open) { me().open = true; for (const l of c.given) inkLetter(l, c); } save(); show(true);
  }
  const inkLetter = (l, c = ch()) => { for (const k in st.let) if (st.let[k] === c.rom[l] && +k !== l && !sure(+k) && w.wr.letters[k].s === c.s) delete st.let[k]; st.let[l] = c.rom[l]; if (!sure(l)) st.inked.push(l); };

  // ---------- telling right from wrong, three at a time ----------
  function toast(t) { $('toast').textContent = t; clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').textContent = '', 3200 + t.length * 45); }
  function weigh() { // three right answers together turn to ink; one alone says nothing
    const good = [...new Set(Object.keys(me().pencil).filter(k => right(k) && !isInk(k)).map(unit))], left = wordsLeft().length; let fresh = false;
    if (good.length && good.length >= Math.min(3, left)) {
      me().ink.push(...good); for (const k of Object.keys(me().pencil)) if (isInk(k)) delete me().pencil[k];
      fresh = true; toast(`${cap(list(good.map(u => `“${ch().words.find(x => x.u === u).c}”`)))} ${good.length > 1 ? 'fit together, so they are' : 'fits, so it is'} in ink now.`);
    } return finish(fresh);
  }
  function weighStones() {
    const good = stones().filter(q => stoneRight(q) && !stoneSet(q)), left = ch().stones.filter(q => !stoneSet(q)).length; let fresh = false;
    if (good.length && good.length >= Math.min(3, left)) { for (const q of good) q.ids.forEach(l => inkLetter(l)); fresh = true; toast(`${list(good.map(q => cap(q.name.join(''))))}: the names agree with each other, so those letters are in ink now.`); Voice.say(good.map(q => [World.at(w, q.v, w.NC, ch().g).form, voice(q.v)])); }
    return finish(fresh);
  }
  function finish(fresh) { if (fresh && doneNow() && !me().told) { me().told = true; st.sel = null; st.tab = 'text'; toast(ch().kind === 'song' ? 'That was the last of it. You can read the whole song.' : 'That was the last of it. You can read the whole tale.'); $('page').scrollTop = 0; } return fresh; }

  // ---------- drawing ----------
  const voice = v => { const a = (v * 37 % 100) / 100, high = v % 2; return { f0: high ? 175 + a * 55 : 98 + a * 42, size: high ? 1.13 + a * .06 : .97 + a * .06 }; };
  const pen = c => Script.penAt(w, c.v, c.g), strokes = (l, c) => Script.glyph(w, c.v, l, c.g).st;
  function svg(ids, size, c = ch(), upright) { const n = upright ? { ...pen(c), dir: 'ltr' } : pen(c), p = Script.word(ids.map(l => strokes(l, c)), n, size); return `<svg viewBox="-2 -3 ${(p.w + 4).toFixed(1)} ${(p.h + 7).toFixed(1)}" width="${(p.w + 4).toFixed(0)}" height="${(p.h + 7).toFixed(0)}" aria-hidden="true"><path d="${p.d}" fill="${n.nib ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${Math.max(1, p.lw).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"/></svg>`; }
  const pic = (c, k) => { const g = Script.PICS[c]; if (!g) return ''; const n = 46 * k; return `<svg viewBox="0 0 10 10" width="${n}" height="${n}" aria-hidden="true"><path d="${g.map(s => 'M' + s.map(p => p.join(' ')).join('L')).join('')}" fill="none" stroke="currentColor" stroke-width="${(.75 / k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };
  function meaning(t) { // what stands under a word: ink, pencil or a blank
    if (isInk(t.key)) return `<span class="mean ink">${esc(t.gloss || t.c)}</span>`; const p = me().pencil[t.key]; return p ? `<span class="mean pen">${p}?</span>` : '<span class="mean none"></span>';
  }
  const spoken = key => { const p = me().pencil[key]; return isInk(key) ? word(key).c : p ? `${p}, in pencil` : 'not known'; };
  const token = (t, id, size = 24) => `<button type="button" class="tok${st.sel === t.key ? ' sel' : ''}" data-word="${t.key}" data-f="${id}" aria-label="Word ${spelt(t.ids)}: ${spoken(t.key)}">${svg(t.ids, size)}<span class="snd">${spelt(t.ids)}</span>${meaning(t)}</button>`;
  const text = (ts, id, size) => `<div class="text ${pen(ch()).dir}">${ts.map((t, i) => token(t, id + '-' + i, size)).join('')}</div>`;

  const KIND = { jar: 'Jar', tile: 'Painted tile', charm: 'Charm', tally: 'Tally stone', carving: 'Carving', note: 'Sailor’s note', slab: 'Broken slab' };
  const SAYS = { jar: 'Painted on the side: ', tile: 'It shows: ', charm: 'Carved on it: ', tally: 'It shows: ', carving: 'The picture shows: ', note: 'A sailor was told it means: ', slab: 'From the tale you know: ' };
  function findHtml(f) {
    const lower = f.kind === 'jar' || f.kind === 'charm' || f.kind === 'tally' || f.kind === 'tile' ? f.en[0].toLowerCase() + f.en.slice(1) : f.en, pics = f.pics.flatMap(([c, k, two]) => two ? [pic(c, k), pic(c, k)] : [pic(c, k)]).join('');
    return `<article class="find ${f.kind}${show.fresh === f.at ? ' fresh' : ''}" id="find-${f.n}"><header><b>${KIND[f.kind]} ${f.n + 1}</b><span>${placeOf(f.at)}</span></header><div class="pics">${pics}</div><p class="said">${SAYS[f.kind]}${esc(lower)}</p>${text(f.tokens, 'f' + f.n)}</article>`;
  }

  const LEAD = {
    tale: c => `This was ${c.name}, once. People here told a story, and carved it on a slab of seven lines. You have the slab, but not one word of it. Everything else you dig up shows what a line means, though never which word is which.`,
    song: c => `Across the hills they spoke a different language, but a related one. Some of these words will sound like words you already know. Trust that, but not too far: a word can change its meaning on the road.`,
    strangers: c => `These people came by sea, and their language has no relatives here. ${c.stones.length ? '' : 'They borrowed the letters you know, so you can read every word aloud and not understand any of it. '}But a slab was found in pieces, seven lines long. Could it be the tale you have already read?`,
  };
  const way = c => ({ rtl: ' They wrote from right to left.', down: ' They wrote from top to bottom, and the first word stands on the right.', ltr: '' })[pen(c).dir];
  const PAGES = {
    finds() {
      const c = ch(), f = finds(), rest = c.spots.filter(v => !dugSpot(v)).length;
      return `<p class="lead">${LEAD[c.kind](c)}${way(c)}</p><div class="bar">${rest ? `<button class="btn ${f.length ? '' : 'main'}" type="button" id="dignext" data-f="dignext">${f.length ? 'Dig the next ruin' : 'Start digging'}</button><span class="soft">${rest === 1 ? 'One ruin' : rest + ' ruins'} left. You can also pick one on the map.</span>` : '<span class="soft">Everything has been dug up. The rest is reading.</span>'}</div>
        ${f.length ? `<p class="note" style="margin-bottom:12px">Tap a word to pencil in what you think it means. Get three right and they turn to ink.</p>` : ''}<div id="finds">${f.slice().sort((a, b) => (b.at === show.fresh) - (a.at === show.fresh) || a.n - b.n).map(findHtml).join('')}</div>${f.length || c.kind === 'strangers' ? '' : `<h3>The first lines</h3>${c.goal.slice(0, 2).map((l, i) => `<div class="goal">${text(l.tokens, 'i' + i, 26)}</div>`).join('')}`}`;
    },
    stones() {
      const c = ch(), qs = stones(), hid = c.stones.length - qs.length, n = qs.filter(stoneSet).length, cur = c.stones[st.stone] && qs.includes(c.stones[st.stone]) ? c.stones[st.stone] : qs.find(q => !stoneSet(q)); if (cur) st.stone = c.stones.indexOf(cur);
      const ab = c.letters.filter(l => sure(l) || seen().some(k => word(k).ids.includes(l)) || qs.some(q => q.ids.includes(l))), L = ab.includes(st.letter) && !sure(st.letter) ? st.letter : null, free = [...new Set(c.letters.filter(l => !sure(l)).map(l => c.rom[l]))].sort();
      const work = c.stones.length ? `<p class="lead">Every village had its name on a stone at the gate. An old sea chart lists the same names, spelled letter for letter, but not which place is which. Match them, and the letters give up their sounds.${pen(c).dir === 'rtl' ? ' Remember to read the stones from right to left.' : ''}</p>${hid ? `<p class="note">${hid === 1 ? 'One more gate stone is' : hid + ' more gate stones are'} still in the ground.</p>` : ''}
        <div id="stonework" class="gap"><div>${qs.map(q => { const i = c.stones.indexOf(q), set = stoneSet(q); return `<button type="button" class="stone ${pen(c).dir}${set ? ' set' : ''}" data-stone="${i}" data-f="s${i}" aria-pressed="${q === cur && !set}" aria-label="Gate stone, ${q.ids.length} letters, reads ${spelt(q.ids)}">${set ? cap(q.name.join('')) + (q.anchor ? ', still standing where the chart puts it' : '') : `${cap(placeOf(q.v))}, ${q.ids.length} letters`}<span class="glyphs">${q.ids.map(l => `<span>${svg([l], 30, c, true)}${sure(l) ? `<b>${sound(l)}</b>` : `<em>${sound(l) ?? '•'}</em>`}</span>`).join('')}</span></button>`; }).join('') || '<p class="soft">None dug up yet.</p>'}</div>
        ${qs.length ? `<div id="chart"><h3 style="margin-top:0">Names on the chart</h3><div id="names">${c.stones.map((q, i) => [q, i]).sort((a, b) => a[0].name.join('').localeCompare(b[0].name.join(''))).map(([q, i]) => { const set = stoneSet(q) && dugSpot(q.v), used = !set && qs.some(x => !stoneSet(x) && x.ids.every((l, k) => x.ids.length === q.name.length && st.let[l] === q.name[k])); return `<button type="button" class="name${used ? ' used' : ''}" data-name="${i}" data-f="n${i}"${set || !cur ? ' disabled' : ''}><span>${cap(q.name.join(q.name.some(x => x.length > 1) ? '·' : ''))}</span><small>${set ? 'placed' : q.name.length + ' letters'}</small></button>`; }).join('')}</div></div>` : ''}</div>`
        : `<p class="lead">${st.part ? 'These people wrote with letters you already know, though a hand here may shape them its own way.' : 'You already know what these letters sound like.'}</p>`;
      return `${work}<h3>The letters so far</h3><div class="abc">${ab.map(l => `<button type="button" data-letter="${l}" data-f="l${l}" aria-pressed="${l === L}"${sure(l) ? ' disabled' : ''} aria-label="Letter ${sound(l) ?? 'unknown'}">${svg([l], 28, c, true)}<span>${sure(l) ? `<b>${sound(l)}</b>` : `<em>${sound(l) ?? '•'}</em>`}</span></button>`).join('')}</div>${L !== null ? `<p class="gap">What sound is this letter?</p><div class="pick">${free.map(s => `<button type="button" data-sound="${esc(s)}" data-f="q${esc(s)}" aria-pressed="${sound(L) === s}">${s}</button>`).join('')}<button type="button" data-sound="" data-f="q-">Rub out</button></div>` : lettersLeft(c).length ? '<p class="note">Letters in italics are only pencil. Tap one to change it by hand.</p>' : ''}${c.stones.length && n < c.stones.length ? '<div class="row gap"><button class="btn" type="button" id="helpstone" data-f="helpstone">Give me a hint</button></div>' : ''}`;
    },
    words() {
      const ks = seen().map(k => word(k)), ink = ks.filter(x => isInk(x.key)), left = ks.filter(x => !isInk(x.key)), of = new Map(); for (const t of tokens()) of.set(t.key, (of.get(t.key) || 0) + 1);
      const grid = (a, id) => `<div id="words">${a.map((x, i) => token({ ...x, gloss: null }, id + i, 22)).join('')}</div>`;
      return `<p class="lead">${ks.length ? `${many(ink.length, 'word')} in ink, ${left.length} still to settle.` : 'Dig something up first.'} Endings change with the sentence, so forms of one word usually start alike.</p>${left.length ? `<div class="row gap"><button class="btn" type="button" id="help" data-f="help">Give me a hint</button></div><h3>Not settled</h3>${grid(left.sort((a, b) => of.get(b.key) - of.get(a.key)), 'w')}` : ''}${ink.length ? `<h3>In ink</h3>${grid(ink.sort((a, b) => a.c.localeCompare(b.c)), 'k')}` : ''}`;
    },
    text() {
      const c = ch(), done = doneNow(), gl = goals(), last = st.part === D.chapters.length - 1, all = last && D.chapters.every((x, i) => doneNow(x, st.parts[i])), next = D.chapters[st.part + 1];
      const head = done ? `<div class="done"><h2>${c.kind === 'song' ? 'You can sing it now' : c.kind === 'tale' ? 'You can read it now' : 'It was the same tale'}</h2><p class="gap">${c.kind === 'tale' ? 'This is how it sounded here, told aloud for the first time since the island went quiet. They spelled their words the way their great-grandparents had said them, so listen for how far the voice has moved from the letters.' : c.kind === 'song' ? 'A lullaby. When it was first sung, each pair of lines ended in a rhyme. The language moved on and took most of the rhymes with it.' : 'Two peoples with nothing in common told the same story about the moon and the fish. You could not have read theirs without the other.'}</p><div class="row gap"><button class="btn main" type="button" id="hear" data-f="hear">${c.kind === 'song' ? 'Hear it sung' : 'Hear it told'}</button><button class="btn" type="button" id="hush" data-f="hush">Stop</button>${next ? `<button class="btn" type="button" data-part="${st.part + 1}" data-f="next">${next.kind === 'song' ? 'Go over the hills' : 'Go down to the shore'}</button>` : ''}</div>${all ? `<p class="gap"><b>That is every language on this island.</b> ${st.helps ? `You asked for ${many(st.helps, 'hint')}.` : 'You did it without a single hint.'} The map has its colours back. See <a href="./?island=${w.seed}">how it all really happened</a>, from the first village to the last.</p>` : ''}</div>` : `<p class="lead">${c.kind === 'song' ? 'Eight lines, cut into a doorpost. Every line has the same word near the end.' : c.kind === 'tale' ? 'Seven lines, cut deep. Words you settle elsewhere fill in here by themselves.' : 'The pieces you have found so far, in order.'}</p>`;
      let n = 0; return head + gl.map((l, i) => { const at = n; n += l.tokens.length; const open = l.tokens.every(t => isInk(t.key)); return `<div class="goal">${text(l.tokens, 'g' + i, 26)}<p class="en">${open ? esc(l.en) : ''}</p>${done ? `<button class="btn" type="button" data-line="${i}" data-from="${at}" data-f="h${i}">Hear this line</button>` : ''}</div>`; }).join('');
    },
  };

  function card() {
    const box = $('card'), x = st.sel && seen().includes(st.sel) ? word(st.sel) : null; box.hidden = !x; document.body.classList.toggle('carded', !!x); if (!x) return; const c = ch(), ink = isInk(x.key), p = me().pencil[x.key], where = finds().filter(f => f.tokens.some(t => t.key === x.key)), inGoal = c.kind !== 'strangers' && c.goal.some(l => l.tokens.some(t => t.key === x.key));
    const link = k => `<button type="button" class="link" data-word="${k}" data-f="r${k}">${spelt(word(k).ids)}${isInk(k) ? ` “${word(k).c}”` : ''}</button>`, kin = seen().filter(k => k !== x.key && Dig.akin(word(k).ids, x.ids)).slice(0, 4), inside = seen().filter(k => k !== x.key && !kin.includes(k) && isInk(k) && word(k).ids.length > 2 && ('.' + x.key + '.').includes('.' + k + '.') && word(k).u !== x.u).slice(0, 2);
    const like = readable(x.ids) && !ink ? (c.like[x.key] || []).filter(o => { const i = D.chapters.findIndex(q => q.kind === o.kind); return i >= 0 && i < st.part; }) : [], said = S.ipa(x.form, false), src = o => D.chapters.find(q => q.kind === o.kind);
    box.innerHTML = `<div class="top">${svg(x.ids, pen(c).dir === 'down' ? Math.min(30, 110 / x.ids.length / 1.18) : 40)}<div><h2>${ink ? cap(x.c) : p ? `<em>${cap(p)}?</em>` : 'What does it mean?'}</h2>
      <p>${where.length ? `On ${where.map(f => `<button type="button" class="link" data-find="${f.n}" data-f="o${f.n}">${KIND[f.kind].toLowerCase()} ${f.n + 1}</button>`).join(', ')}` : ''}${inGoal ? (where.length ? ', and in ' : 'In ') + `<button type="button" class="link" data-tab="text" data-f="otext">the ${c.kind === 'song' ? 'song' : 'tale'}</button>` : ''}.</p>
      ${kin.length ? `<p>Starts like ${kin.map(link).join(', ')}.</p>` : ''}${inside.length ? `<p>Has ${inside.map(link).join(' and ')} inside it.</p>` : ''}
      ${like.length ? `<p>Sounds like ${like.map(o => `<b>${o.ids.map(l => src(o).rom[l]).join('')}</b> “${o.c}”`).join(', ')}, which you know from ${src(like[0]).name}.</p>` : ''}
      ${ink && readable(x.ids) ? `<p>Spelled <b>${spelt(x.ids)}</b>, and said <b class="w">${said}</b>. <button type="button" class="link" id="hearword" data-f="hearword">Hear it</button></p>` : ''}</div><button type="button" class="shut" id="shut" data-f="shut" aria-label="Close">×</button></div>
      ${ink ? '' : `<div class="pick" role="group" aria-label="Meanings">${c.vocab.map(v => `<button type="button" data-mean="${v}" data-f="m${v}" aria-pressed="${p === v}"${c.words.some(y => y.c === v && me().ink.includes(y.u)) ? ' class="was" title="Already found"' : ''}>${v}</button>`).join('')}${p ? '<button type="button" data-mean="" data-f="m-">Rub out</button>' : ''}</div>`}`;
  }

  function tabs() {
    const c = ch(), T = [['finds', 'Finds', `${finds().length} of ${c.finds.length}`], ['stones', 'Letters', `${c.letters.filter(sure).length} of ${c.letters.length}`], ['words', 'Words', `${allUnits(c).length - wordsLeft().length} of ${allUnits(c).length}`], ['text', c.kind === 'song' ? 'The song' : 'The tale', '']];
    document.querySelector('#desk nav').innerHTML = T.map(([id, t, n]) => `<button role="tab" type="button" id="tab-${id}" aria-controls="page" aria-selected="${st.tab === id}" data-tab="${id}" data-f="t${id}">${t} <small>${n}</small></button>`).join('');
    $('parts').innerHTML = D.chapters.map((x, i) => { const open = !i || doneNow(D.chapters[i - 1], st.parts[i - 1]); return `<li><button type="button" data-part="${i}" data-f="p${i}"${open ? '' : ' disabled'} aria-current="${i === st.part}">${i + 1}. ${open ? TITLES[x.kind](x) : 'Not yet'}</button></li>`; }).join('');
  }
  function show(top) {
    const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : null, page = $('page'), y = page.scrollTop, cy = $('card').scrollTop;
    tabs(); page.innerHTML = PAGES[st.tab](); card(); page.scrollTop = top ? 0 : y; $('card').scrollTop = top ? 0 : cy; if (f) document.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); paint();
  }

  // ---------- the island: grey until its words come back ----------
  let col = {}, dark = false, queued = false; const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };
  function colours() { const probe = document.createElement('i'); document.body.append(probe); for (const n of ['sea', 'shoal', 'wild', 'ink', 'hot']) { probe.style.color = `var(--${n})`; col[n] = getComputedStyle(probe).color; } probe.remove(); col.word = getComputedStyle(document.documentElement).getPropertyValue('--word'); const [r, g, b] = col.ink.match(/[\d.]+/g).map(Number); dark = r + g + b > 380; }
  function awake() { // the more of a language is read, the further its colour spreads from where it was dug
    const m = new Map(), hue = { tale: 75, song: 150, strangers: 275 }, all = D.chapters.every((c, i) => doneNow(c, st.parts[i]));
    D.chapters.forEach((c, i) => { const n = allUnits(c).length, p = st.parts[i].ink.length / n; if (!p) return; const fam = w.vs.filter(v => World.famAt(w, v.i, c.g) === c.fam).map(v => [Math.hypot(v.x - w.vs[c.v].x, v.y - w.vs[c.v].y), v.i]).sort((a, b) => a[0] - b[0]), top = all ? fam.length : Math.round(p * fam.length * (c.fam ? 1 : .5)); fam.slice(0, top).forEach(([d, v]) => { const o = m.get(v); if (!o || o.d > d) m.set(v, { d, h: hue[c.kind] }); }); });
    return m;
  }
  function paint() {
    if (!geo) return; const c = ch(), live = awake(), fill = v => { const a = live.get(v); return a ? `oklch(${dark ? .42 : .86} .085 ${a.h + (v * 29 % 24) - 12})` : col.wild; };
    hit = Atlas.draw($('map'), { w, geo, view, g: w.GENS, fill, border: () => 0, dark, col, sel: -1, hover: -1, groups: null, path: null, label: () => '', hot: () => false });
    if (!hit) return; const [mx, my] = hit.toMap(0, 0), k = hit.k; $('marks').innerHTML = ''; const at = c.spots.map(v => [(w.vs[v].x - mx) * k, (w.vs[v].y - my) * k]);
    for (let n = 0; n < 30; n++) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], d = Math.hypot(dx, dy) || 1; if (d < 32) { const s = (32 - d) / 2 / d; at[i][0] -= dx * s; at[i][1] -= dy * s; at[j][0] += dx * s; at[j][1] += dy * s; } } // keep neighbours far enough apart to tap
    c.spots.forEach((v, i) => { const b = document.createElement('button'), dug = dugSpot(v); b.type = 'button'; b.className = 'mark ' + (dug ? 'dug' : 'new'); b.dataset.dig = v; b.dataset.f = 'd' + v; b.style.left = at[i][0] + 'px'; b.style.top = at[i][1] + 'px'; b.title = dug ? cap(placeOf(v)) : `Dig at ruin ${i + 1}`; b.setAttribute('aria-label', b.title); b.innerHTML = `<i>${i + 1}</i>`; $('marks').append(b); });
  }

  // ---------- doing things ----------
  function dig(v) {
    const c = ch(), was = dugSpot(v), fs = c.finds.filter(f => f.at === v), q = c.stones.find(q => q.v === v);
    if (!was) { me().dug.push(v); if (q && q.anchor) q.ids.forEach(l => inkLetter(l)); toast([fs.length ? `You find ${list(fs.map(f => { const k = KIND[f.kind].toLowerCase(); return (/^[aeiou]/.test(k) ? 'an ' : 'a ') + k; }))}` : '', q ? (fs.length ? 'and a gate stone' : 'You find a gate stone') : ''].filter(Boolean).join(', ') + '.'); }
    show.fresh = was ? null : v; st.tab = fs.length ? 'finds' : 'stones'; st.sel = null; if (q && !fs.length) st.stone = c.stones.indexOf(q); weighStones(); save(); show(true); if (was && fs.length) reveal(fs[0].n); show.fresh = null; if (matchMedia('(max-width: 1080px)').matches) $('desk').scrollIntoView({ behavior: 'smooth' });
  }
  function reveal(n) { document.getElementById('find-' + n)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  function pick(key) { st.sel = st.sel === key ? null : key; save(); show(); if (st.sel) document.querySelector('#page .tok.sel')?.scrollIntoView({ block: 'nearest' }); }
  function write(i) { // copy a chart name onto the chosen stone, letter by letter, and so onto every stone with those letters
    const c = ch(), q = c.stones[st.stone], n = c.stones[i].name; if (!q || stoneSet(q)) return;
    if (q.ids.length !== n.length) { toast(`That name has ${n.length} letters, and the stone has ${q.ids.length}.`); return; }
    const m = {}, b = {}; for (let k = 0; k < n.length; k++) { const l = q.ids[k]; if (sure(l) && sound(l) !== n[k]) { toast(`That cannot be it. Letter ${k + 1} is ${sound(l)}, in ink.`); return; } if (!sure(l) && st.inked.some(z => st.let[z] === n[k] && w.wr.letters[z].s === c.s)) { toast(`That cannot be it. You already know the letter for ${n[k]}, and it is not letter ${k + 1}.`); return; } if (m[l] !== undefined && m[l] !== n[k] || b[n[k]] !== undefined && b[n[k]] !== l) { toast('That cannot be it. The repeated letters are in different places.'); return; } m[l] = n[k]; b[n[k]] = l; }
    for (const l in st.let) if (!sure(+l) && w.wr.letters[l].s === c.s && b[st.let[l]] !== undefined) delete st.let[l]; Object.assign(st.let, m); weighStones(); save(); show();
  }
  function setSound(s) { const l = st.letter, c = ch(); if (l === null || sure(l)) return; for (const k in st.let) if (!sure(+k) && st.let[k] === s && w.wr.letters[k].s === c.s) delete st.let[k]; if (s) st.let[l] = s; else delete st.let[l]; weighStones(); save(); show(); }
  function pencil(m) { const k = st.sel; if (!k || isInk(k)) return; if (!m || me().pencil[k] === m) delete me().pencil[k]; else me().pencil[k] = m; weigh(); save(); show(); }

  function help() { // point at the finds that settle a word; asked again about the same word, give it
    const c = ch(), known = {}; for (const u of me().ink) known[u] = c.words.find(x => x.u === u).c; for (const k in me().pencil) if (right(k)) known[unit(k)] = word(k).c;
    const fs = finds(), us = [...new Set(tokens().map(t => t.u))], prior = {}; for (const u in c.prior) if (c.words.some(x => x.u === u && readable(x.ids))) prior[u] = c.prior[u];
    const q = Dig.solve(fs.map(f => ({ units: f.tokens.map(t => t.u), means: f.tokens.map(t => t.c) })), us, c.vocab, prior, known).order.find(o => !known[o.u] && c.words.some(x => x.u === o.u && x.c === o.c));
    if (!q) { toast(c.spots.some(v => !dugSpot(v)) ? 'Nothing more can be settled with what you have. Dig at another ruin.' : 'Everything you need is on the desk. Look again at the words in pencil.'); return; }
    const keys = seen().filter(k => unit(k) === q.u), k = keys.find(k => fs.some(f => f.tokens.some(t => t.key === k))) || keys[0], on = fs.filter(f => f.tokens.some(t => t.u === q.u)).slice(0, 3); st.helps++; st.sel = k; st.tab = on.length ? 'finds' : st.tab;
    if (help.last === st.part + q.u) { me().pencil[k] = q.c; help.last = null; toast(`This one is “${q.c}”.`); weigh(); }
    else { help.last = st.part + q.u; toast(`${on.length > 1 ? `This word is on ${list(on.map(f => `${KIND[f.kind].toLowerCase()} ${f.n + 1}`))}. What do they have in common?` : on.length ? `Look at ${KIND[on[0].kind].toLowerCase()} ${on[0].n + 1}. Which of its words do you already know, and what is left?` : 'Compare this with the words it sounds like.'}${prior[q.u] ? ' And think about what it sounds like.' : ''} Ask again and I will tell you.`); }
    save(); show(); if (on.length) reveal(on[0].n);
  }
  function helpStone() {
    const c = ch(), q = stones().find(q => !stoneRight(q)); st.helps++; if (!q) { toast('Every stone you have is right. Dig up more of them.'); save(); return; }
    const i = c.stones.indexOf(q); st.stone = i; if (helpStone.last === st.part + '.' + i) { helpStone.last = null; for (const l of q.ids) inkLetter(l); toast(`This stone says ${cap(q.name.join(''))}.`); weighStones(); } else { helpStone.last = st.part + '.' + i; const same = c.stones.filter(x => x.name.length === q.name.length).length, twice = q.name.find((s, k) => q.name.indexOf(s) !== k); toast(`Count the letters: ${same === 1 ? 'only one name on the chart is that long' : `${same} names are that long`}. ${twice ? 'And look for a letter that comes twice. ' : ''}Ask again and I will tell you.`); }
    save(); show();
  }

  function aloud(lines, from = 0) {
    const c = ch(), out = [], toks = [...document.querySelectorAll('#page .goal .tok')], who = voice(c.v);
    for (const l of lines) { const tune = l.verse ? Song.tune(l.tokens.map(t => t.form), l.verse[0], !!l.verse[1]) : null; l.tokens.forEach((t, i) => out.push([t.form, tune ? { f0: 205, size: 1.15, tune: tune[i] } : who, i === l.tokens.length - 1 ? (tune ? .3 : .5) : tune ? 0 : .05])); }
    Voice.say(out, i => toks.forEach((e, k) => { const on = i >= 0 && k === from + i; e.classList.toggle('lit', on); if (on && k % 4 === 0) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || !D) return; const d = b.dataset; $('toast').textContent = '';
    if (d.dig !== undefined) dig(+d.dig); else if (d.part !== undefined) { Voice.stop(); enter(+d.part); if (matchMedia('(max-width: 1080px)').matches) scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (d.tab) { if (st.tab === 'text') Voice.stop(); st.tab = d.tab; if (b.closest('nav')) st.sel = null; save(); show(true); }
    else if (d.word) { if (b.closest('#card')) st.sel = null; pick(d.word); } else if (d.find !== undefined) { st.tab = 'finds'; show(); reveal(+d.find); }
    else if (d.mean !== undefined) pencil(d.mean); else if (d.stone !== undefined) { const q = ch().stones[+d.stone]; if (!stoneSet(q)) st.stone = +d.stone; else Voice.say([[World.at(w, q.v, w.NC, ch().g).form, voice(q.v)]]); show(); }
    else if (d.name !== undefined) write(+d.name); else if (d.letter !== undefined) { st.letter = st.letter === +d.letter ? null : +d.letter; show(); } else if (d.sound !== undefined) setSound(d.sound);
    else if (d.line !== undefined) aloud([ch().goal[+d.line]], +d.from);
    else ({ dignext: () => dig(ch().spots.find(v => !dugSpot(v))), shut: () => { const k = st.sel; st.sel = null; show(); document.querySelector(`#page [data-word="${k}"]`)?.focus({ preventScroll: true }); }, help, helpstone: helpStone, hear: () => aloud(ch().goal), hush: () => Voice.stop(), hearword: () => Voice.say([[word(st.sel).form, voice(ch().v)]]), another: () => open(1 + Math.floor(Math.random() * 99999)) }[b.id] || (() => {}))();
  });
  document.querySelector('#desk nav').addEventListener('keydown', e => { const o = ['finds', 'stones', 'words', 'text'], k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { const t = o[(o.indexOf(st.tab) + k + 4) % 4]; $('tab-' + t).click(); $('tab-' + t).focus(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && st && st.sel) $('shut').click(); });
  $('seedform').onsubmit = e => { e.preventDefault(); const n = parseInt($('seed').value, 10); if (n >= 0) open(n); else $('seed').value = w.seed; };
  new ResizeObserver(redraw).observe($('map')); const recolour = () => { if (w) { colours(); paint(); } }; matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour); new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function open(seed) {
    Voice.stop(); let q = $('wait'); if (!q) { q = document.createElement('div'); q.id = 'wait'; q.setAttribute('role', 'status'); document.body.append(q); } q.textContent = 'Year 0'; const mine = ++turn, life = World.unfold(seed);
    const grow = () => { if (mine !== turn) return; const t = performance.now(); let x; do x = life.next(); while (!x.done && performance.now() - t < 40); if (!x.done) { q.textContent = 'Year ' + (x.value * 25).toLocaleString('en'); setTimeout(grow, 0); return; } q.textContent = 'Everyone leaves'; setTimeout(() => { if (mine === turn) ready(x.value); }, 30); };
    const ready = made => {
      const world = Song.add(Script.add(made)), d = Dig.build(world); if (!d.chapters.length) { if (stored++ < 5) open(seed + 1); return; } stored = 0; // a rare island has nothing readable on it, so sail on
      w = world; D = d; geo = Atlas.build(w); view = { z: 1 }; $('seed').value = w.seed; $('atlas').href = './?island=' + w.seed; history.replaceState(null, '', '?island=' + w.seed); help.last = helpStone.last = null; st = load() || begin(); colours(); q.remove(); if (!me().open) enter(st.part); else show(true); window.theDig = { get state() { return st; }, D, w };
    }; setTimeout(grow, 30);
  }
  const n = parseInt(params.get('island'), 10); open(n >= 0 ? n : 8);
}
