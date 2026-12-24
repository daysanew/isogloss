// The page: what is chosen, what year it is, and what to say about it.
'use strict';
{
  const $ = id => document.getElementById(id), S = Sounds, C = World.CONCEPTS, LAST = 96, PER = 4;
  const TABS = ['word', 'tale', 'song', 'grammar', 'writing', 'langs', 'events', 'puzzle'], view = { z: 1 };
  const st = { b: { s: 'dog', sm: false, v: 'see', o: 'bird', om: true, past: true, not: false }, letter: -1, inf: -1, seed: 8, g: LAST, c: 'moon', v: -1, tab: 'word', mode: 'all', labels: 'word', walk: null, picking: false, focus: null, lang: -1, hover: -1 };
  let w, geo, snaps, hit = null, timer = 0, idle = 0, puzzle = null;
  const year = g => (g * 25).toLocaleString('en'), node = (v, c = w.CI[st.c], g = st.g) => World.at(w, v, c, g), live = v => w.settled[v] >= 0 && w.settled[v] <= st.g;
  const place = (v, g = st.g) => { const n = node(v, w.NC, Math.max(g, w.settled[v])); return S.roman(n.form); };
  const say = (v, c, g) => S.ipa(node(v, c, g).form), voice = v => { const a = (v * 37 % 100) / 100, high = v % 2; return { f0: high ? 175 + a * 55 : 98 + a * 42, size: high ? 1.13 + a * .06 : .97 + a * .06 }; };
  const many = (n, s, p = s + 's') => `${n} ${n === 1 ? s : p}`;

  // ---------- how the languages lie, century by century ----------
  function snap(k) {
    if (snaps[k]) return snaps[k];
    const s = World.languages(w, k * PER), n = w.vs.length; s.at = []; s.fam = []; for (const v of s.on) s.fam[v] = World.famAt(w, v, k * PER);
    for (const fam of [0, 1]) { const on = s.on.filter(v => s.fam[v] === fam), m = on.length; if (!m) continue; const B = on.map(a => on.map(b => -.5 * s.D[a * n + b] ** 2)), rows = B.map(r => r.reduce((x, y) => x + y, 0) / m), all = rows.reduce((x, y) => x + y, 0) / m;
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) B[i][j] += all - rows[i] - rows[j];
    const axes = []; // the two directions in which the villages differ most
    for (let a = 0; a < 2; a++) { let x = on.map((v, i) => Math.sin(i * 1.7 + a + 1)), l = 0; for (let t = 0; t < 60; t++) { let y = B.map(r => r.reduce((q, b, j) => q + b * x[j], 0)); for (const [z, e] of axes) { const d = y.reduce((q, b, i) => q + b * z[i], 0); y = y.map((b, i) => b - d * z[i]); } l = Math.hypot(...y); if (l < 1e-9) break; x = y.map(b => b / l); } axes.push([x, l]); }
    let P = on.map((v, i) => [0, 1].map(q => axes[q] ? axes[q][0][i] * Math.sqrt(Math.max(0, axes[q][1])) : 0));
    const later = snaps.find((q, i) => i > k && q && on.some(v => q.fam[v] === fam)); // turn it to match the century after, so colours hold still
    if (later) { let a = 0, b = 0, c = 0, d = 0; on.forEach((v, i) => { if (later.fam[v] !== fam) return; const q = later.at[v], p = P[i]; a += p[0] * q[0]; b += p[0] * q[1]; c += p[1] * q[0]; d += p[1] * q[1]; });
      const r1 = Math.hypot(a + d, b - c), r2 = Math.hypot(a - d, b + c), flip = r2 > r1, t = flip ? Math.atan2(b + c, a - d) : Math.atan2(b - c, a + d), co = Math.cos(t), si = Math.sin(t); P = P.map(([x, y]) => flip ? [x * co + y * si, x * si - y * co] : [x * co - y * si, x * si + y * co]); }
    on.forEach((v, i) => s.at[v] = P[i]); }
    return snaps[k] = s;
  }
  function warm() { cancelAnimationFrame(idle); let k = LAST / PER; const go = () => { while (k >= 0 && snaps[k]) k--; bars(); if (k < 0) { if ($('riverwait')) panel(); return; } snap(k); idle = setTimeout(go, 16); }; clearTimeout(idle); idle = setTimeout(go, 120); }
  const around = () => { const f = Math.floor(st.g / PER), t = st.g / PER - f; return [snap(f), t ? snap(f + 1) : null, t]; };
  const groupsNow = () => snap(Math.floor(st.g / PER));
  const seatOf = (s, v) => s.of[v] >= 0 ? s.groups[s.of[v]] : null;

  // ---------- colours ----------
  let dark = false, col = {};
  function readColours() { const s = getComputedStyle(document.documentElement), probe = document.createElement('i'); document.body.append(probe); const get = n => { probe.style.color = `var(${n})`; return getComputedStyle(probe).color; }; for (const n of ['sea', 'shoal', 'wild', 'ink', 'hot']) col[n] = get('--' + n); probe.remove(); col.word = s.getPropertyValue('--word'); const [r, g, b] = col.ink.match(/[\d.]+/g).map(Number); dark = r + g + b > 380; }
  const lch = (l, c, h) => `oklch(${(dark ? l - .43 : l).toFixed(3)} ${(dark ? c * .85 : c).toFixed(3)} ${h.toFixed(1)})`;
  function tint(v, [a, b, t] = around()) {
    let p = a.at[v], q = b && b.at[v]; const fam = World.famAt(w, v, st.g); if (p && a.fam[v] !== fam) p = null; if (q && b.fam[v] !== fam) q = null; p = p || q || [0, 0]; if (q) p = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const r = Math.hypot(...p); if (fam) return lch(.75, .035 + Math.min(.09, r * .3), (Math.atan2(p[1], p[0]) * 57.3 + 400) % 360); return lch(.875 - Math.min(.09, r * .2), Math.min(.115, r * .45), (Math.atan2(p[1], p[0]) * 57.3 + 400) % 360);
  }
  const tintAt = (v, k) => { const g = st.g; st.g = k * PER; const c = tint(v, [snap(k), null, 0]); st.g = g; return c; };
  function origin(n) { while (n.prev) n = n.prev; return n; }
  const HUES = [28, 150, 255, 330, 200, 60, 295, 120, 0, 230, 175]; let hues = null; // each origin of a word keeps one hue
  function hueOf(o) {
    if (o.t === 'root') return o.fam ? 275 : 95;
    if (!hues || hues.w !== w) { hues = { w, map: new Map() }; const seen = {}; for (const x of w.innos.filter(x => x.kind === 'word').sort((a, b) => b.at.length - a.at.length)) { const k = seen[x.c] = (seen[x.c] ?? -1) + 1; hues.map.set(x.id, HUES[k % HUES.length]); } }
    return hues.map.get(o.inno);
  }
  const tintSong = v => { const k = Song.count(w, v, st.g); return k ? lch(.93 - k * .05, .03 + k * .028, 75) : col.wild; };
  function tintWord(v) { const n = node(v), o = origin(n); return lch(.89 - .17 * S.wordDist(o.form, n.form), .1, hueOf(o)); }

  // ---------- drawing ----------
  let queued = false; const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };
  function paint() {
    if (!geo) return; const ar = around(), [a, b, t] = ar, n = w.vs.length, c = w.CI[st.c], colour = new Map(), F = st.focus, got = F && new Set(F.at.filter(x => x[1] <= st.g).map(x => x[0])), g = groupsNow(), L = st.lang >= 0 && st.tab === 'langs' ? new Set(g.groups[st.lang]?.m) : null, P = st.walk && st.walk.path;
    const fill = v => { if (!colour.has(v)) colour.set(v, got && !got.has(v) || L && !L.has(v) ? col.wild : st.tab === 'song' ? tintSong(v) : st.mode === 'word' ? tintWord(v) : tint(v, ar)); return colour.get(v); };
    const border = (i, j) => { if (st.mode === 'word') return S.wordDist(node(i, c).form, node(j, c).form); let d = a.D[i * n + j], e = b ? b.D[i * n + j] : d; if (a.of[i] < 0 || a.of[j] < 0) d = e; return Math.max(0, d + (e - d) * t - .05) * 2.1; };
    hit = Atlas.draw($('map'), { view, mark: st.labels === 'script' ? (v, size) => { const p = Script.written(w, v, c, st.g, size); if (p) p.line = !Script.penAt(w, v, st.g).nib; return p; } : null, w, geo, g: st.g, fill, border, dark, col, sel: st.v, hover: st.hover, groups: st.labels !== 'script' && st.mode === 'all' && !F && !P ? g.groups : null, path: P,
      label: v => st.labels === 'place' ? place(v) : S.ipa(node(v, c).form, false), hot: v => P ? P.includes(v) : got && st.labels !== 'script' ? F.at.some(x => x[0] === v && x[1] === st.g) : !!timer && (x => x.g === st.g && x.t !== 'root')(node(v, st.labels === 'place' ? w.NC : c)), dim: v => got ? !got.has(v) : L ? !L.has(v) : P ? !P.includes(v) : false });
    $('year').textContent = 'Year ' + year(st.g); const vs = w.vs.filter(v => live(v.i)).length; $('count').textContent = `${many(vs, 'village')}, ${many(g.groups.length, 'language')}`;
    $('when-range').value = st.g; $('when-range').setAttribute('aria-valuetext', 'Year ' + year(st.g)); document.querySelectorAll('#bars i').forEach((x, i) => x.className = i * PER <= st.g ? 'on' : '');
    $('hint').textContent = st.picking ? `Click the village to walk to from ${place(st.v)}` : st.labels === 'script' && !w.vs.some(v => Script.writes(w, v.i, st.g)) ? `Nobody writes yet. Writing begins in year ${year(w.wr.first)}.` : '';
  }
  function bars() { const top = Math.max(4, ...snaps.filter(Boolean).map(s => s.groups.length)); $('bars').innerHTML = Array.from({ length: LAST / PER + 1 }, (_, k) => `<i style="height:${snaps[k] ? Math.round(snaps[k].groups.length / top * 100) : 0}%" class="${k * PER <= st.g ? 'on' : ''}"></i>`).join(''); $('bars').title = 'Number of languages'; }

  // ---------- telling the story ----------
  const Q = s => `“${s}”`, W = f => `<i class="w">${S.ipa(f)}</i>`;
  function coinage(x, n) {
    const lit = Q(x.gloss), old = n && n.lost ? W(n.lost.form) : '', bits = n && n.parts && n.parts.length === 2 && x.how !== 'double' ? ` That was ${W(n.parts[0].form)} and ${W(n.parts[1].form)}.` : '';
    const why = !n ? '' : x.why === 'short' ? ` The old word ${old} had worn down to almost nothing.` : x.why === 'twin' ? ` The old word ${old} had come to sound just like the word for ${x.twin}.` : ` It catches on in place of ${old}.`;
    return (x.how === 'shift' ? `The word for ${x.gloss} takes over the job.` : x.how === 'double' ? 'People say the word twice, so it gets heard.' : `People begin saying ${lit}.${bits}`) + why;
  }
  function step(n) {
    const here = place(n.v, n.g), src = n.src >= 0 ? place(n.src, n.g) : '';
    if (n.t === 'root') return st.tab === 'grammar' ? [n.fam ? 'How the strangers said it when they landed.' : 'How the first villagers said it.', ''] : n.fam ? ['The word the strangers brought with them over the sea.', ''] : ['The word the first villagers brought with them.', ''];
    if (n.t === 'carried') return [`Settlers from ${src} found ${here} and bring the word along.`, ''];
    if (n.loan) return [`${here} takes the word from ${src}, where people speak an unrelated language.${n.lost ? ` It replaces ${W(n.lost.form)}.` : ''}`, ''];
    if (n.t === 'borrowed') return [`${here} picks it up from ${src}.`, ''];
    if (n.t === 'conquest') return [`${src} takes over ${here}. Its words replace the old ones.`, ''];
    if (n.t === 'built') return [n.suf ? 'The word itself was new here, so it takes the ordinary ending.' : 'The word itself was new here, and by now it takes no ending.', ''];
    if (n.t === 'levelled') return ['The odd old form is dropped, and the word falls in line with the others.', ''];
    if (n.t === 'renewed') { const x = w.innos[n.inno]; return [`The old ending had worn away, so people add the word for ${Q(C[x.c])}, and it sticks.`, '']; }
    if (n.t === 'coined') return [coinage(w.innos[n.inno], n), ''];
    const x = w.innos[n.inno], R = S.RULE[x.rule]; return [R.say + (x.v === n.v ? `, starting here in ${here}.` : `, a habit that began in ${place(x.v, x.g)}.`), `<span class="w">${R.note}</span>. ${R.like[0].toUpperCase() + R.like.slice(1)}.`];
  }
  function sayList(list, sel) { // speaks forms in turn and marks the line being spoken
    const lines = [...$('panel').querySelectorAll(sel)]; Voice.say(list, i => { lines.forEach((l, k) => l.classList.toggle('now', k === i)); });
  }
  function neighboursPath(a, b) { const n = w.vs.length, d = Array(n).fill(1e9), p = Array(n).fill(-1), left = new Set(w.vs.map(v => v.i).filter(live)); d[a] = 0; while (left.size) { let u = -1; for (const x of left) if (u < 0 || d[x] < d[u]) u = x; left.delete(u); if (u === b || d[u] > 1e8) break; for (const e of w.adj[u]) if (left.has(e.to)) { const q = d[u] + e.d * (e.water ? 1.6 : 1) + 14; if (q < d[e.to]) { d[e.to] = q; p[e.to] = u; } } } const out = []; for (let x = b; x >= 0; x = p[x]) out.push(x); return out[out.length - 1] === a ? out.reverse() : []; }
  // Settling a coast, or passing a word along, takes many small moves in a row; tell them as one.
  function tellable(chain) {
    const out = []; for (let i = 0; i < chain.length; i++) {
      let j = i; const kind = chain[i].t; while ((kind === 'carried' || kind === 'borrowed') && !chain[i].loan && chain[j + 1] && chain[j + 1].t === kind && !chain[j + 1].loan) j++;
      const x = chain[j], [a, b] = j > i && kind === 'borrowed' ? [`It passes from ${place(chain[i].src, chain[i].g)} to its neighbours, and reaches ${place(x.v, x.g)} ${j - i + 1} villages later.`, ''] : j > i ? [`Settlers carry it on from ${place(chain[i].src, chain[i].g)}, one new village at a time, and reach ${place(x.v, x.g)} in ${many(j - i + 1, 'move')}.`, ''] : step(x); out.push([x, i = j, a, b]);
    } return out;
  }
  const villages = () => `<select id="village">${w.vs.filter(x => live(x.i)).map(x => [place(x.i), x.i]).sort((a, b) => a[0].localeCompare(b[0])).map(([t, i]) => `<option value="${i}"${i === st.v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const swatch = v => `<span class="dot" style="background:${st.mode === 'word' ? tintWord(v) : tint(v)}"></span>`;

  // ---------- writing on the page ----------
  const spelled = s => `<span class="w">${s.ids.map(i => w.wr.letters[i].p).join('-')}</span>`;
  const silent = (s, n) => { const k = s.ids.length - n.form.s.length - n.form.s.filter(x => S.isV(x) && (S.isLong(x) || S.isNas(x))).length; return k > 0 ? ` ${many(k, 'letter')} no longer said.` : ''; };
  const art = (p, pen, extra = '') => `<path d="${p.d}" fill="${pen.nib ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${Math.max(.8, p.lw).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"${extra}/>`;
  const box = (p, body) => `<svg class="ink" viewBox="-3 -5 ${(p.w + 6).toFixed(1)} ${(p.h + 12).toFixed(1)}" width="${(p.w + 6).toFixed(0)}" height="${(p.h + 12).toFixed(0)}" aria-hidden="true">${body}</svg>`;
  function svgWord(v, c, size, pen = Script.penAt(w, v, st.g)) { const p = Script.written(w, v, c, st.g, size, pen); return p ? box(p, art(p, pen)) : ''; }
  const svgLetter = (glyph, pen, size) => { const p = Script.word([glyph], { ...pen, dir: 'ltr' }, size); return box(p, art(p, pen)); };
  const WAY = { ltr: 'from left to right', rtl: 'from right to left', down: 'from top to bottom' };
  function otherWay(v) { // while a village is turning its writing round: the way fewer people write
    const t = Script.turning(w, v, st.g); if (!t) return null; const pen = Script.penAt(w, v, st.g), old = pen.dir !== t.was; return { pen: { ...pen, dir: old ? t.was : t.now }, say: old ? `Most people here now write ${WAY[t.now]}, but some still write ${WAY[t.was]}:` : `Some people have started writing ${WAY[t.now]}:` };
  }
  function svgPage(v, lines, size, W, pen = Script.penAt(w, v, st.g)) { // lines of words, laid out in the direction this village writes
    const words = lines.map(l => l.map(t => Script.written(w, v, t.slot, st.g, size, pen)).filter(Boolean)), gap = size * .7; let out = '', H = 0, n = 0;
    if (pen.dir === 'down') {
      let tall = 200, cols; for (; ; tall += 30) { cols = []; for (const l of words) { let c = { w: 0, h: 0, at: [] }; for (const p of l) { if (c.h && c.h + p.h > tall) { cols.push(c); c = { w: 0, h: 0, at: [] }; } c.at.push([p, c.h]); c.h += p.h + gap; c.w = Math.max(c.w, p.w); } cols.push(c); } if (cols.reduce((t, c) => t + c.w + gap, 0) <= W || tall > 1400) break; }
      let x = W; for (const c of cols) { x -= c.w; for (const [p, y] of c.at) { out += `<g data-w="${n++}" transform="translate(${(x + (c.w - p.w) / 2).toFixed(1)},${y.toFixed(1)})">${art(p, pen)}</g>`; H = Math.max(H, y + p.h); } x -= gap; }
    } else { let y = 0; for (const l of words) { let x = 0; for (const p of l) { if (x && x + p.w > W) { x = 0; y += size * 1.75; } out += `<g data-w="${n++}" transform="translate(${(pen.dir === 'rtl' ? W - x - p.w : x).toFixed(1)},${y.toFixed(1)})">${art(p, pen)}</g>`; x += p.w + gap; } y += size * 2.3; } H = y - size * 1.1; }
    return `<svg class="ink" viewBox="-2 -5 ${W + 4} ${(H + 12).toFixed(0)}" width="100%" role="img" aria-label="The text in the local script">${out}</svg>`;
  }
  const taleWords = v => Speech.TALE.map(l => l.say.flatMap(x => Speech.build(w, v, st.g, x))), gloss = ws => ws.map(t => `<span data-t>${S.ipa(t.form, false)}<small>${t.gloss}</small></span>`).join('');
  function tellAloud(lines) { // light up each word, on the page and below it, as it is said
    const list = [], all = [...$('panel').querySelectorAll('[data-t]')], page = [...$('panel').querySelectorAll('#page [data-w]')], start = lines.from || 0; for (const l of lines) l.forEach((t, i) => list.push([t.form, voice(st.v), i === l.length - 1 ? .5 : .05]));
    Voice.say(list, i => { for (const a of [all, page]) a.forEach((e, k) => e.classList.toggle('lit', i >= 0 && k === start + i)); });
  }
  const sentence = () => { const b = st.b, x = { s: { c: b.s, many: b.sm }, v: b.v, past: b.past, not: b.not }; if (b.o) x.o = { c: b.o, many: b.om }; return x; };
  const pick = (id, list, val, none) => `<select id="${id}" aria-label="${id === 'b-v' ? 'Does what' : id === 'b-s' ? 'Who' : 'To whom'}">${none ? `<option value="">${none}</option>` : ''}${list.slice().sort().map(c => `<option${c === val ? ' selected' : ''}>${c}</option>`).join('')}</select>`, tick = (id, on, text) => `<label class="tick"><input type="checkbox" id="${id}"${on ? ' checked' : ''}>${text}</label>`;
  function endings(k) { const v = st.v, rows = w.INF.map((x, i) => [x, w.NC + 1 + i]).filter(([x]) => x.k === k).map(([x, i]) => { const a = node(v, x.c), b = node(v, i); return { c: x.c, i, a, b, e: S.ending(a.form, b.form) }; }), n = {}; for (const r of rows) if (r.e) n[r.e] = (n[r.e] || 0) + 1; const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return { rows, best, share: best ? n[best] / rows.length : 0, zero: rows.filter(r => r.e === '').length / rows.length, odd: rows.filter(r => r.e === null || (r.e && r.e !== best)) }; }
  function kinHtml(v) { // where the oldest word for this has got to, all over the island
    const c = w.CI[st.c], fam = World.famAt(w, v, st.g), key = fam + ':' + c, root = (fam ? w.proto2 : w.proto).words[c], by = new Map(); let total = 0;
    for (const x of w.vs) if (live(x.i)) { total++; for (let q = 0; q < w.NC; q++) { const n = node(x.i, q), k = World.kin(n); if (!k.includes(key)) continue; const id = q + (k.length > 1 ? 'b' : 'a'); if (!by.has(id)) by.set(id, { q, built: k.length > 1, n: 0, v: x.i }); by.get(id).n++; } }
    const kept = by.get(c + 'a'), rest = [...by.values()].filter(x => x !== kept).sort((a, b) => b.n - a.n).slice(0, 8); if (!rest.length) return '';
    return `<h3>Where the old word went</h3><p>The ${fam ? 'strangers' : 'first villagers'} said ${W(root)} for ${Q(st.c)}. ${kept ? `It still means that in ${many(kept.n, 'village')} of ${total}.` : 'Nobody uses it for that any more.'} It has also ended up in other words:</p><div class="gap">${rest.map(x => `<button class="says" type="button" data-kin="${x.v},${x.q}"><span class="n">${x.built ? `part of ${Q(C[x.q])}` : `now means ${Q(C[x.q])}`}, ${many(x.n, 'village')}</span><b>${S.ipa(node(x.v, x.q).form)}</b></button>`).join('')}</div>`;
  }

  // ---------- the song ----------
  function songWords(v, k, second) { const [, x] = Song.LINES[k][second], c = w.song.pairs[k][second], word = (q, gloss) => ({ slot: q, form: node(v, q).form, gloss }); return Speech.build(w, v, st.g, x).concat(word(w.CI.sleep, 'sleep'), { ...word(c, C[c]), end: true }); }
  function singAloud(lines) { const list = [], all = [...$('panel').querySelectorAll('[data-t]')], start = lines.from || 0; for (const { ws, k, second } of lines) { const T = Song.tune(ws.map(t => t.form), k, second); ws.forEach((t, i) => list.push([t.form, { f0: 205, size: 1.15, tune: T[i] }, i === ws.length - 1 ? .3 : 0])); } Voice.say(list, i => all.forEach((e, k) => e.classList.toggle('lit', i >= 0 && k === start + i))); }
  const verse = (v, k) => [0, 1].map(second => ({ ws: songWords(v, k, second), k, second }));
  function broken(v, k) { const b = Song.broke(w, v, k, st.g); if (!b) return 'These never rhymed here.'; const n = b.n, why = !n ? '' : n.t === 'sound' ? `: ${S.RULE[w.innos[n.inno].rule].say.toLowerCase()}` : n.t === 'root' ? ': the strangers came, and brought other words' : `: a new word for ${C[b.c]} came in`; return `The rhyme was lost in year ${year(b.g)}${why}.`; }

  // ---------- the river of languages ----------
  // Every language in every century, as a stream as wide as its villages. Older is higher.
  function river() {
    if (snaps.some(x => !x)) return '<p id="riverwait" class="soft gap">Working out who came from whom…</p>';
    const X0 = 40, WD = 360, U = 2.05, ROW = 27, n = snaps.length, was = [], rows = snaps.map((s, k) => {
      const gs = s.groups.map((g, i) => { const xs = g.m.map(v => was[v] ?? was[w.from[v]]).filter(x => x !== undefined); return { g, i, fam: World.famAt(w, g.seat, k * PER), at: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0 }; });
      for (const x of gs) if (x.fam) x.at += 1e4; gs.sort((a, b) => a.at - b.at); const gap = Math.min(6, (WD - X0 - s.on.length * U) / Math.max(1, gs.length)), wide = s.on.length * U + gap * (gs.length - 1); let x = X0 + (WD - X0 - wide) / 2;
      for (const q of gs) { q.x = x; q.w = q.g.m.length * U; x += q.w + gap; } for (const q of gs) q.g.m.slice().sort((a, b) => (was[a] ?? 0) - (was[b] ?? 0)).forEach((v, i) => was[v] = q.x + (i + .5) * U); return gs; });
    let out = '', hits = '', names = ''; const F = x => x.toFixed(1), y = k => 10 + k * ROW;
    rows.forEach((row, k) => {
      const next = rows[k + 1]; for (const q of row) hits += `<rect data-river="${k},${q.i}" x="${F(q.x - 2)}" y="${y(k) - ROW / 2}" width="${F(q.w + 4)}" height="${ROW}" fill="transparent"/>`; if (!next) return;
      const links = []; for (const a of row) for (const b of next) if (a.fam === b.fam) { const set = new Set(b.g.m), c = a.g.m.filter(v => set.has(v)).length; if (c) links.push({ a, b, c }); }
      for (let i = links.length - 1; i >= 0; i--) { const { a, b, c } = links[i]; if (c < 3 && c < a.g.m.length * .4 && c < b.g.m.length * .4) links.splice(i, 1); } // a village or two changing sides is not a branch
      for (const a of row) { const mine = links.filter(l => l.a === a), sum = mine.reduce((t, l) => t + l.c, 0); let p = a.x; for (const l of mine) { l.x0 = p; l.w0 = l.c / sum * a.w; p += l.w0; } }
      for (const b of next) { const mine = links.filter(l => l.b === b), sum = mine.reduce((t, l) => t + l.c, 0); let p = b.x; for (const l of mine) { l.x1 = p; l.w1 = l.c / sum * b.w; p += l.w1; } }
      const y0 = y(k), y1 = y(k + 1), m = (y0 + y1) / 2; for (const l of links) { const a0 = l.x0, a1 = a0 + l.w0, b0 = l.x1, b1 = b0 + l.w1; out += `<path d="M${F(a0)} ${y0}C${F(a0)} ${m} ${F(b0)} ${m} ${F(b0)} ${y1 + .4}L${F(b1)} ${y1 + .4}C${F(b1)} ${m} ${F(a1)} ${m} ${F(a1)} ${y0}Z" fill="${l.b.ink || (l.b.ink = tintAt(l.b.g.seat, k + 1))}"/>`; }
    });
    for (const q of rows[n - 1]) if (q.w > 34) { const fit = Math.floor(q.w / 7.2), t = q.g.name; if (t.length <= fit) names += `<text class="nm" x="${F(q.x + q.w / 2)}" y="${y(n - 1) + 18}">${t}</text>`; }
    const L = w.log.find(l => l.t === 'landing'), ticks = [0, 4, 8, 12, 16, 20, 24].map(k => `<text x="0" y="${y(k) + 5}">${year(k * PER)}</text>`).join(''), now = y(st.g / PER);
    return `<svg id="river" viewBox="0 0 ${WD} ${y(n - 1) + 26}" role="img" aria-label="Every language through time, from one in the first year to ${rows[n - 1].length} in year 2,400">${out}${ticks}<line x1="${X0 - 6}" x2="${WD}" y1="${now}" y2="${now}" stroke="var(--hot)" stroke-width="2"/>${names}${hits}</svg><p class="note">Time runs downward, and the red line is the year on the map. Each stream is a language, as wide as the number of villages that speak it. Select one to go there.${L ? ` The stream that starts on its own at the right is the strangers, who land in year ${year(L.g)}. On the map their country is the darker one, behind the thickest border.` : ''}</p>`;
  }
  const suffix = e => `<i class="w">-${e.split('.').join('')}</i>`;

  const panels = {
    tale() {
      const v = st.v, lines = taleWords(v), can = Script.writes(w, v, st.g); let n = 0;
      return `<h2>The two moons, told in ${place(v)}</h2><p class="gap">Every village tells this story. ${can ? 'Here is how it is written and told in year ' + year(st.g) + '.' : 'No one in ' + place(v) + ' can write in year ' + year(st.g) + ', so it is only told.'} Pick other villages and years to see what becomes of it.</p>
        ${can ? `<div id="page">${svgPage(v, lines, 21, Math.max(230, Math.min(420, $('panel').clientWidth - 88)))}</div>${(o => o ? `<p>${o.say}</p><div class="page">${svgPage(v, lines.slice(0, 2), 21, Math.max(230, Math.min(420, $('panel').clientWidth - 88)), o.pen)}</div>` : '')(otherWay(v))}` : ''}
        <div class="row gap"><button class="btn main" id="telltale" type="button">Hear the tale</button><button class="btn" id="hush" type="button">Stop</button></div>
        ${lines.map((l, i) => { n += l.length; return `<div class="line"><button class="words" type="button" data-line="${i}" data-from="${n - l.length}" aria-label="Hear line ${i + 1}">${gloss(l)}</button><p>${Speech.TALE[i].en}</p></div>`; }).join('')}`;
    },
    song() {
      const v = st.v, fam = World.famAt(w, v, st.g), P = w.song.pairs, first = P.filter((p, k) => Song.rhyme(w.proto.words[p[0]], w.proto.words[p[1]]) === 2).length, on = w.vs.filter(x => live(x.i)).map(x => [Song.count(w, x.i, st.g), x.i]).sort((a, b) => b[0] - a[0]), none = on.filter(x => !x[0]).length, mine = Song.count(w, v, st.g); let n = 0;
      const cells = P.map((p, k) => Array.from({ length: 49 }, (_, i) => { const l = Song.level(w, v, k, i * 2); return l < 1 ? '' : `<rect x="${i * 7}" y="${k * 16}" width="6.4" height="12" rx="1.5" fill="${l === 2 ? 'var(--hot)' : 'var(--soft)'}" opacity="${l === 2 ? 1 : .35}"/>`; }).join('')).join('');
      return `<h2>A lullaby, as sung in ${place(v)}</h2><p class="gap">The first villagers sang this to their children, and ${first === 4 ? 'all four pairs of lines' : (['none', 'one', 'two', 'three'][first]) + ' of the four pairs of lines'} rhymed. ${fam ? 'The people here came later, over the sea. They learned the song from their neighbours and put it into their own words.' : 'Each village kept singing it in its own changing speech.'} ${mine ? `Here ${many(mine, 'pair')} still ${mine === 1 ? 'rhymes' : 'rhyme'}.` : 'Here none of them rhyme now.'}</p>
        <div class="row gap"><button class="btn main" id="singall" type="button">Hear it sung</button><button class="btn" id="hush" type="button">Stop</button></div>
        ${P.map((p, k) => { const lv = Song.level(w, v, k, st.g), said = verse(v, k); return `<div class="verse"><div class="r${lv}">${said.map(({ ws }, i) => { n += ws.length; return `<button class="words" type="button" data-sing="${k},${i}" data-from="${n - ws.length}" aria-label="Hear this line">${ws.map(t => `<span data-t${t.end ? ' class="end"' : ''}>${S.ipa(t.form, false)}<small>${t.gloss}</small></span>`).join('')}</button>`; }).join('')}</div><p>${Song.LINES[k].map(([en], i) => `${en} Sleep, ${C[p[i]]}.`).join('<br>')}</p><p class="note">${lv === 2 ? 'Still rhymes.' : lv === 1 ? 'Almost rhymes: only the last vowel and what follows it match. ' + broken(v, k) : broken(v, k)}</p></div>`; }).join('')}
        <h3>How long the rhymes last</h3><p>One row for each pair of lines, from the first year to year 2,400. Red means it rhymes in the speech that led to ${place(v)}, and grey means it almost does.</p>
        <svg id="rhymes" viewBox="0 0 343 64" role="img" aria-label="When each pair of lines rhymed">${cells}<line x1="${st.g / 2 * 7 + 3}" x2="${st.g / 2 * 7 + 3}" y1="-2" y2="64" stroke="var(--ink)" stroke-width="1.5"/></svg>
        <p>${on[0][0] ? `On the map, stronger colour means more of the song still rhymes. It has gone completely in ${many(none, 'village')} of ${on.length}, and holds up best in ${place(on[0][1])}.` : 'In no village does any of it rhyme now.'} Shakespeare rhymed ${Q('love')} with ${Q('prove')}, and that is one of the ways we know how he spoke.</p>${on[0][0] && on[0][1] !== v ? `<div class="row gap"><button class="btn" data-go="${on[0][1]}" type="button">Go to ${place(on[0][1])}</button></div>` : ''}`;
    },
    grammar() {
      const v = st.v, b = st.b, ws = Speech.build(w, v, st.g, sentence()), pl = endings('pl'), pst = endings('pst'), acc = endings('acc'), svo = World.orderAt(w, v, st.g) === 'svo', nouns = World.COUNT, sel = st.inf >= 0 && node(v, st.inf);
      const show = (r, lab) => `<button class="says" type="button" data-inf="${r.i}"><span class="n">${lab}</span><b>${S.ipa(r.a.form, false)} → ${S.ipa(r.b.form, false)}</b></button>${st.inf === r.i ? `<ol class="life">${tellable(World.chain(r.b)).map(([x, i, a, q]) => `<li><time>${year(x.g)}</time><div><button type="button" data-formof="${r.i},${i}">${S.ipa(x.form)}</button><p>${a}</p>${q ? `<p class="soft">${q}</p>` : ''}</div></li>`).join('')}</ol>` : ''}`;
      const rule = (e, what) => e.zero >= .6 ? `Most words no longer change at all for ${what}.` : e.best && e.share < .2 ? `There is hardly a usual ending left for ${what}. The commonest, ${suffix(e.best)}, is on only ${many(Math.round(e.share * e.rows.length), 'word')}.` : e.best ? `The usual ending is ${suffix(e.best)}, on ${Math.round(e.share * 100)}% of words.` : `There is no usual ending for ${what} left.`;
      const strange = e => e.rows.filter(r => r.e === null).sort((a, b) => S.wordDist(b.a.form, b.b.form) - S.wordDist(a.a.form, a.b.form)), easy = e => e.rows.filter(r => r.e && r.e === e.best);
      const some = e => strange(e).slice(0, 5).concat(easy(e).slice(0, 2)).concat(e.zero > .3 ? e.rows.filter(r => r.e === '').slice(0, 2) : []);
      return `<h2>Say something in ${place(v)}</h2>
        <div class="build">${pick('b-s', nouns, b.s)}${tick('b-sm', b.sm, 'many')}${pick('b-v', World.VERBS, b.v)}${tick('b-past', b.past, 'past')}${pick('b-o', nouns, b.o, 'no one')}${tick('b-om', b.om, 'many')}</div>${tick('b-not', b.not, 'say that it is not so')}
        <div id="page">${Script.writes(w, v, st.g) ? svgPage(v, [ws], 24, Math.max(230, Math.min(420, $('panel').clientWidth - 88))) + '<div class="gap"></div>' : ''}<button class="words" type="button" id="hearsent" aria-label="Hear the sentence">${gloss(ws)}</button><p class="note">${Speech.english(sentence())}</p></div>
        <h3>Who did it to whom</h3><p>${World.famAt(w, v, st.g) ? `The people who came over the sea put the action in the middle: doer, action, done-to. ${acc.best && acc.zero < .6 ? `The done-to takes an ending too, usually ${suffix(acc.best)}.` : 'They once had an ending for the done-to as well, but it has worn away.'}` : svo ? 'The endings that told the doer from the done-to wore away here, so order does the job: doer, action, done-to. English went the same way.' : acc.best ? `The done-to takes an ending, usually ${suffix(acc.best)}, and the action comes last.` : 'The action comes last. The ending that marked the done-to is nearly gone, and people are starting to mix things up.'}</p>
        <h3>One and many</h3><p>${rule(pl, 'more than one')} ${strange(pl).length ? 'Where the ending changed the word before it fell off or blended in, odd pairs are left behind, like mouse and mice.' : ''} Select a pair to see how it came about.</p><div class="gap">${some(pl).map(r => show(r, C[r.c] + ', ' + Speech.plural(C[r.c]))).join('')}</div>
        <h3>Now and then</h3><p>${rule(pst, 'the past')}</p><div class="gap">${some(pst).map(r => show(r, C[r.c])).join('')}</div>`;
    },
    writing() {
      const v = st.v, e = Script.writes(w, v, st.g), R = w.wr; if (!e) return `<h2>No one writes in ${place(v)}</h2><p class="gap">${st.g < R.first ? `Nobody on the island can write in year ${year(st.g)}. The first letters are drawn in year ${year(R.first)}.` : `Writing exists by year ${year(st.g)}, but it has not reached this village.`}</p><div class="row gap"><button class="btn main" id="towriting" type="button">Go to when they learn</button></div>`;
      const pen = Script.penAt(w, v, st.g), mine = R.letters.filter(l => l.s === e.s), first = R.ep[v][0], c = w.CI[st.c], sp = Script.spell(w, v, c, st.g), n = node(v, c); let L = R.letters[st.letter]; if (!L || L.s !== e.s) L = mine.find(l => l.pic && l.pic === 'fish') || mine.find(l => l.id === sp.ids[0]) || mine[0];
      const stages = []; for (let x = Script.glyph(w, v, L.id, st.g); x; x = x.prev) stages.push(x); stages.reverse(); if (!stages.length) stages.push({ st: L.st, year: L.g });
      const keep = stages.length > 7 ? stages.filter((x, i) => i === 0 || i === stages.length - 1 || Math.floor(i * 6 / stages.length) !== Math.floor((i - 1) * 6 / stages.length)) : stages, two = R.letters.some(l => l.s === 1 && l.g <= st.g);
      return `<h2>How ${place(v)} writes</h2><p class="gap">${first.kind === 'invent' ? `Someone here invented these letters in year ${year(first.g)}.` : `The village learned its letters from ${place(first.src, first.g)} in year ${year(first.g)}.`} ${Script.turning(w, v, st.g) ? 'Most people' : 'People'} write ${WAY[pen.dir]}, with ${{ reed: 'a reed', chisel: 'a chisel', brush: 'a brush', quill: 'a quill', hurry: 'a quick, leaning hand' }[pen.name] || 'a reed'}. ${two ? 'There are two separate scripts on the island, invented by people who never met.' : ''}</p>
        <div id="page"><div class="written" style="margin:0">${svgWord(v, c, 46)}<p>${st.c}</p></div></div>${(o => o ? `<p>${o.say}</p><div class="page">${svgWord(v, c, 46, o.pen)}</div>` : '')(otherWay(v))}
        <p>It is spelled ${spelled(sp)} and said <i class="w">${S.ipa(n.form)}</i>. ${sp.since < st.g - 3 ? `The spelling goes back to year ${year(sp.since)}, and nobody has fixed it since.${silent(sp, n)}` : 'It is spelled just as it sounds, because it was written down so recently.'}</p>
        <h3>The letters</h3><div class="abc">${mine.map(l => `<button type="button" data-letter="${l.id}" aria-pressed="${l === L}" aria-label="Letter ${l.p}">${svgLetter(Script.glyph(w, v, l.id, st.g).st, pen, 30)}${l.p}</button>`).join('')}</div>
        <h3>The life of the letter <span class="w">${L.p}</span></h3><p>${L.pic ? L.first ? `It began as a picture of ${L.pic === 'see' ? 'someone looking' : L.pic === 'give' ? 'giving' : L.pic === 'hold' ? 'holding' : L.pic === 'go' ? 'going' : (['moon','sun','sea','sky','night'].includes(L.pic) ? 'the ' : ['water','fire','rain','bread','snow','salt','smoke','blood','wind','sand','honey','milk','two','three','five'].includes(L.pic) ? '' : /^[aeiou]/.test(L.pic) ? 'an ' : 'a ') + L.pic}, because the word for ${Q(L.pic)} in ${place(L.v, L.g)} was ${W(L.word)}, and that starts with the sound.` : `It began as a picture for ${Q(L.pic)}, which was ${W(L.word)} in ${place(L.v, L.g)}. No drawable word began with the sound, so one that had it inside had to do.` : `It is the letter for <i class="w">${R.letters[L.from].p}</i> with a mark added, because the two sounds are close. That is also how G was made from C.`}</p>
        <ol class="past">${keep.map((x, i) => `<li>${svgLetter(x.st, i === keep.length - 1 ? pen : Script.PEN0, 42)}<span>${year(x.year ?? L.g)}</span></li>`).join('')}</ol>`;
    },
    word() {
      const v = st.v, n = node(v), chain = World.chain(n), nm = node(v, w.NC), first = World.chain(nm)[0], s = groupsNow(), g = seatOf(s, v), others = s.groups.filter(x => x !== g).slice(0, 9);
      let html = `<label class="soft" for="village">Village</label>${villages()}
        <p class="gap">Named ${Q(first.gloss)} in ${st.g ? 'year ' + year(first.g) : 'the first year'}${S.roman(first.form) !== S.roman(nm.form) ? `, when that came out as <i class="w">${S.roman(first.form)}</i>` : ''}. ${g ? `The people here speak ${g.name}${World.famAt(w, v, st.g) ? ', which came over the sea with the strangers and is related to nothing else here' : ''}.` : ''}</p>
        <button class="big" id="hear" type="button" aria-label="Hear ${S.ipa(n.form)}"><span class="w">${S.ipa(n.form)}</span><span class="soft">${st.c}</span><span class="ear"></span></button>`;
      const sp = Script.spell(w, v, w.CI[st.c], st.g); if (sp) html += `<div class="written">${svgWord(v, w.CI[st.c], 34)}<p class="soft">Spelled ${spelled(sp)}${sp.since < st.g - 7 ? `, much as it was said in year ${year(sp.since)}` : ''}.${silent(sp, n)}</p></div>`;
      if (st.walk && st.walk.path) html += `<h3>Walking from ${place(st.walk.path[0])} to ${place(st.walk.path[st.walk.path.length - 1])}</h3><p class="soft">${walkNote()}</p>
        <div>${st.walk.path.map(x => `<button class="says stop" data-hear="${x}" type="button">${swatch(x)}<span class="n">${place(x)}</span><b>${say(x)}</b></button>`).join('')}</div>
        <div class="row gap"><button class="btn main" id="hearwalk" type="button">Hear the walk</button><button class="btn" id="endwalk" type="button">End the walk</button></div>`;
      else html += `<div class="row"><button class="btn${st.picking ? ' on' : ''}" id="walk" type="button">${st.picking ? 'Pick a village on the map' : 'Walk to another village'}</button>${chain.length > 1 ? '<button class="btn" id="hearlife" type="button">Hear its whole life</button>' : ''}</div>`;
      if (st.mode === 'word') { // where each version of the word comes from
        const by = new Map(); for (const x of w.vs) if (live(x.i)) { const o = origin(node(x.i)), k = o.t === 'root' ? 'root' + o.fam : o.inno; if (!by.has(k)) by.set(k, { o, n: 0, v: x.i }); by.get(k).n++; }
        const what = o => { if (o.t === 'root') return o.fam ? 'The strangers’ word' : 'The first villagers’ word'; const x = w.innos[o.inno]; return x.how === 'double' ? 'The old word, said twice' : (x.how === 'shift' ? 'The word for ' : '') + Q(x.gloss); };
        html += `<h3>What the colours show</h3><p>Villages share a colour when their word goes back to the same origin. Darker means it has changed more since.</p><div class="gap">${[...by.values()].sort((a, b) => b.n - a.n).map(({ o, n, v }) => `<button class="says" data-go="${v}" type="button"><span class="dot" style="background:${lch(.82, .1, hueOf(o))}"></span><span class="n">${what(o)}, ${many(n, 'village')}</span><b>${S.ipa(o.form)}</b></button>`).join('')}</div>`;
      }
      html += `<h3>How it got here</h3><ol class="life">${tellable(chain).map(([x, i, a, b]) => `<li><time>${year(x.g)}</time><div><button type="button" data-life="${i}" aria-label="Hear ${S.ipa(x.form)}">${S.ipa(x.form)}</button><p>${a}</p>${b ? `<p class="soft">${b}</p>` : ''}</div></li>`).join('')}</ol>`;
      html += kinHtml(v);
      if (others.length) html += `<h3>${st.c[0].toUpperCase() + st.c.slice(1)} in the other languages</h3>${others.map(x => `<button class="says" data-go="${x.seat}" type="button">${swatch(x.seat)}<span class="n">${x.name}</span><b>${say(x.seat)}</b></button>`).join('')}`;
      return html;
    },
    langs() {
      const s = groupsNow(), n = w.vs.length; if (s.groups.length < 2) return `<h2>One language, so far</h2>${river()}<p class="gap">${st.g ? 'Every village can still follow every other, even if some of them sound odd.' : 'There is only one village, so there is only one way to say anything.'} Move the year forward to watch it come apart.</p>`;
      const set = new Map(s.groups.map((g, i) => [g.node, i])), rows = [], H = 38, top = s.tree.h, xo = h => 6 + (1 - Math.min(1, h / top)) * 34;
      const lay = t => { if (set.has(t)) { const i = set.get(t); rows.push(i); return [rows.length * H - H / 2]; } const [a] = lay(t.kids[0]), [b] = lay(t.kids[1]), x = xo(t.h); const kid = (k, y) => { const x2 = set.has(k) ? 42 : xo(k.h); lines.push([x, y, x2, y]); }; kid(t.kids[0], a); kid(t.kids[1], b); lines.push([x, a, x, b]); return [(a + b) / 2]; };
      const lines = []; lay(s.tree);
      let near = [9, 0, 0]; for (const e of w.edges) if (s.of[e.a] >= 0 && s.of[e.b] >= 0 && s.of[e.a] !== s.of[e.b]) { const d = s.D[e.a * n + e.b]; if (d < near[0]) near = [d, e.a, e.b]; }
      const ga = s.groups[s.of[near[1]]], gb = s.groups[s.of[near[2]]]; let far = 0, fp = [0, 0], fg = s.groups[0]; for (const g of s.groups) for (const a of g.m) for (const b of g.m) if (s.D[a * n + b] > far) { far = s.D[a * n + b]; fp = [a, b]; fg = g; }
      return `<h2>${s.groups.length} languages, if you insist on counting</h2>${river()}<h3>Who sounds like whom in year ${year(st.g)}</h3><p>Each is named after its own word for ${Q('person')}. On the map, closer colours mean closer speech and thicker lines mean bigger differences. In the tree, languages that join further right sound more alike. Select one to see where it is spoken.</p>
        <svg id="tree" height="${rows.length * H}" role="group" aria-label="Languages by likeness">${lines.map(([a, b, c, d]) => `<line x1="${a}%" y1="${b}" x2="${c}%" y2="${d}" stroke="var(--soft)" stroke-width="1.5"/>`).join('')}${rows.map((i, r) => { const g = s.groups[i]; return `<g data-lang="${i}" role="button" tabindex="0" aria-label="${g.name}, ${many(g.m.length, 'village')}"><rect x="42%" y="${r * H + 2}" width="58%" height="${H - 4}" rx="6" fill="${st.lang === i ? 'var(--wash)' : 'transparent'}"/><circle cx="45%" cy="${r * H + H / 2}" r="7" fill="${tint(g.seat)}" stroke="var(--soft)" stroke-width=".5"/><text x="49%" y="${r * H + H / 2 + 6}">${g.name.length > 17 ? g.name.slice(0, 16) + '…' : g.name}</text><text class="f" x="99%" y="${r * H + H / 2 + 6}">${g.m.length}</text></g>`; }).join('')}</svg>
        <h3>Where the count goes wrong</h3><p>${place(near[1])} speaks ${ga.name} and ${place(near[2])}, next door, speaks ${gb.name}, yet they sound ${Math.round((1 - near[0]) * 100)}% alike. ${far > near[0] ? `Meanwhile ${place(fp[0])} and ${place(fp[1])} both count as speaking ${fg.name}, and sound only ${Math.round((1 - far) * 100)}% alike.` : ''}</p>
        <p class="gap">The line has to go somewhere, but the people living beside it would not notice it.</p>
        <div class="row gap"><button class="btn" id="walkborder" data-a="${near[1]}" data-b="${near[2]}" type="button">Show me that border</button></div>`;
    },
    events() {
      let evs = w.log.filter(l => l.g <= st.g && (l.t === 'first' || l.t === 'landing' || l.t === 'conquest' || (l.t === 'settle' && w.adj[l.v].find(e => e.to === l.src)?.water) || l.t === 'script' || (change(l) && change(l).at.length >= 5))).reverse();
      const minor = l => ['word', 'sound', 'gram', 'order', 'hand', 'reform'].includes(l.t); for (let k = 6; evs.length > 260 && k < 113; k++) evs = evs.filter(l => !minor(l) || change(l).at.length >= k); // too much to list: keep what spread furthest
      const line = l => { const p = place(l.v, l.g); if (l.t === 'first') return [`<b>${p} is founded.</b> Everyone on the island speaks alike.`]; if (l.t === 'settle') return [`<b>People cross the water</b> from ${place(l.src, l.g)} and found ${p}.`];
        if (l.t === 'landing') return [`<b>Strangers land at ${p}.</b> They speak a language no one here has ever heard, and settle in ${many(l.took.length, 'village')}. They keep the old village names without knowing what they mean.`];
        if (l.t === 'conquest') return [`<b>${p} takes over ${many(l.took.length, 'village')}</b>: ${l.took.map(v => place(v, l.g)).join(', ')}. The old names stay on the map.`];
        if (l.t === 'script') return [`<b>Someone in ${p} invents writing.</b> ${l.n} letters, each a picture of something that starts with the right sound.${l.s ? ' They have never seen the other script.' : ''}`];
        const x = change(l), k = x.at.filter(a => a[1] <= st.g).length, r = `Heard in ${many(k, 'village')} so far.`; if (l.t === 'hand') return [`<b>Scribes in ${p} ${Script.HANDS.find(h => h.id === x.hand).say}.</b> ${r.replace('Heard', 'Seen')}`]; if (l.t === 'reform') return [`<b>${p} fixes its spelling.</b> Words are written as they sound again. ${r.replace('Heard', 'Taken up')}`];
        if (l.t === 'gram') return [`<b>The word for ${C[x.c]} becomes an ending.</b> The old mark for ${x.k === 'pl' ? 'more than one' : 'the past'} had worn away in ${p}. ${r}`]; if (l.t === 'order') return [`<b>Word order takes over.</b> In ${p} the ending for the done-to has worn away, so the action moves to the middle. ${r}`];
        return x.kind === 'sound' ? [`<b>${S.RULE[x.rule].say}.</b> It starts in ${p}. ${r}<br><span class="soft w">${S.RULE[x.rule].note}</span>`] : [`<b>${x.how === 'loan' ? `The word for ${C[x.c]} crosses over` : x.how === 'shift' ? `The word for ${x.gloss} now also means ${C[x.c]}` : x.how === 'double' ? `People say ${Q(C[x.c])} twice, to be heard` : `A new word for ${C[x.c]}: ${Q(x.gloss)}`}.</b> ${x.how === 'loan' ? `${p} takes it from ${place(x.src, l.g)}, whose language is unrelated.` : `It starts in ${p}.`} ${r}`]; };
      const F = st.focus;
      return `<h2>What happened</h2><p class="gap">The changes that spread furthest, newest first. Select one to see who took it up.</p>${F ? `<div class="row gap"><button class="btn main" id="watch" type="button">Watch it spread</button><button class="btn" id="unfocus" type="button">Show everyone</button></div>` : ''}<div class="gap">${evs.map(l => `<button class="ev" type="button" data-ev="${w.log.indexOf(l)}" aria-pressed="${!!F && change(l) === F}"><time>${year(l.g)}</time><span>${line(l)[0]}</span></button>`).join('')}</div>`;
    },
    puzzle() {
      const p = puzzle || (puzzle = newPuzzle()); if (!p) return `<h2>Rebuild the lost word</h2><p class="gap">On this island too many words were replaced along the way, so there is nothing fair to rebuild. Try a new island.</p>`;
      const guess = p.guess.join('');
      return `<h2>Rebuild the lost word</h2><p class="gap">Nobody wrote the first language down. Two of its words are given here beside what became of them. Use them to work out what the first villagers said for ${Q(C[p.c])}.</p>
        <table class="gap"><thead><tr><th scope="col">Language</th>${p.given.map(c => `<th scope="col">${C[c]}</th>`).join('')}<th scope="col">${C[p.c]}</th></tr></thead>
        <tbody>${p.langs.map(g => `<tr><th scope="row">${g.name}</th>${[...p.given, p.c].map(c => `<td><button type="button" data-say="${g.seat},${c}" aria-label="Hear ${say(g.seat, c, LAST)}">${S.ipa(node(g.seat, c, LAST).form, false)}</button></td>`).join('')}</tr>`).join('')}</tbody>
        <tfoot><tr><th scope="row">First villagers</th>${p.given.map(c => `<td>${w.proto.words[c].s.join('')}</td>`).join('')}<td>${p.done ? w.proto.words[p.c].s.join('') : '?'}</td></tr></tfoot></table>
        <div id="guess" aria-live="polite">${guess || '<span>Tap sounds below</span>'}</div>
        ${p.msg ? `<p>${p.msg}</p>` : ''}
        ${p.done ? '' : `<div class="keys gap">${p.keys.map(k => `<button type="button" data-key="${k}">${k}</button>`).join('')}</div><div class="keys"><button class="wide" type="button" data-key="back">Delete</button></div>`}
        <div class="row gap">${p.done ? '' : `<button class="btn main" id="check" type="button"${p.guess.length ? '' : ' disabled'}>Check</button><button class="btn" id="reveal" type="button">Show me</button>`}<button class="btn" id="nextpuzzle" type="button">Another word</button></div>`;
    },
  };
  function walkNote() { const p = st.walk.path, n = w.vs.length, s = groupsNow(), hop = p.slice(1).map((v, i) => s.D[p[i] * n + v] || 0), end = s.D[p[0] * n + p[p.length - 1]] || 0, worst = Math.max(...hop); return p.length > 2 ? `Every village on this road sounds at least ${Math.round((1 - worst) * 100)}% like the one before it. The two ends are only ${Math.round((1 - end) * 100)}% alike.` : `These two are neighbours, and sound ${Math.round((1 - end) * 100)}% alike.`; }

  const change = l => l.t === 'landing' || l.t === 'conquest' ? l.seen || (l.seen = { kind: l.t, g: l.g, at: (l.t === 'conquest' ? l.took.map(v => [v, l.g]) : w.vs.flatMap(v => w.fam[v.i].filter(x => x[1]).slice(0, 1).map(x => [v.i, x[0]]))).sort((a, b) => a[1] - b[1]) }) : l.inno !== undefined ? w.innos[l.inno] : l.t === 'hand' || l.t === 'reform' ? w.wr.innos[l.s] : null;
  function newPuzzle() {
    const s = snap(LAST / PER), pure = (v, c) => (o => o.t === 'root' && !o.fam)(origin(node(v, c, LAST))) && !World.famAt(w, v, LAST), langs = s.groups.slice(0, 9), scored = [];
    for (let c = 0; c < w.NC; c++) { const ok = langs.filter(g => pure(g.seat, c)); const forms = new Set(ok.map(g => node(g.seat, c, LAST).form.s.join(''))); scored.push({ c, ok, n: forms.size }); }
    const fair = k => scored.filter(x => x.n >= k && w.proto.words[x.c].s.length <= 7), good = fair(5).length > 3 ? fair(5) : fair(4).length > 3 ? fair(4) : fair(3); if (!good.length) return null;
    const used = newPuzzle.used || (newPuzzle.used = new Set()); let pool = good.filter(x => !used.has(x.c)); if (!pool.length) { used.clear(); pool = good; }
    const t = pool[Math.floor(Math.random() * pool.length)]; used.add(t.c); const mine = new Set(w.proto.words[t.c].s.map(x => x[0]));
    const helpers = scored.filter(x => x.c !== t.c && w.proto.words[x.c].s.length <= 7).map(x => { const both = t.ok.filter(g => x.ok.includes(g)); return { c: x.c, both, k: both.length * 1.2 + new Set(w.proto.words[x.c].s.map(q => q[0]).filter(q => mine.has(q))).size }; }).filter(x => x.both.length >= 3).sort((a, b) => b.k - a.k);
    if (!helpers.length) return null; const h1 = helpers[0]; let h2 = null; for (const h of helpers.slice(1)) { const b = h.both.filter(g => h1.both.includes(g)); if (b.length >= 3) { h2 = { ...h, both: b }; break; } }
    const long = w.proto.words.some(x => x.s.some(S.isLong)), vs = w.proto.vows;
    return { c: t.c, given: h2 ? [h1.c, h2.c] : [h1.c], langs: (h2 || h1).both.slice(0, 6), keys: [...new Set(w.proto.words.flatMap(x => x.s.filter(S.isC)))].sort((a, b) => S.place(a) - S.place(b)).concat(vs, long ? vs.map(v => v + 'ː') : []), guess: [], msg: '', done: false };
  }
  function check() {
    const p = puzzle, want = w.proto.words[p.c], got = p.guess.join(''); if (got === want.s.join('')) { p.done = true; p.msg = `<b>That is it.</b> The first villagers said ${W(want)}, and no one has said it for centuries.`; Voice.say([[want, voice(w.home)]]); return; }
    if (!p.guess.some(S.isV)) { p.msg = 'A word needs at least one vowel.'; return; }
    const alike = 1 - S.wordDist(want, S.intern({ s: p.guess.slice(), st: p.guess.findIndex(S.isV) })), dl = want.s.length - p.guess.length, right = p.guess.filter((x, i) => x === want.s[i]).length;
    p.msg = `${alike > .85 ? 'Very close.' : alike > .6 ? 'Getting warm.' : 'Not yet.'} ${many(right, 'sound')} in the right place. ${dl > 0 ? `The real word has ${many(dl, 'more sound', 'more sounds')}.` : dl < 0 ? `The real word has ${many(-dl, 'fewer sound', 'fewer sounds')}.` : 'The length is right.'}`;
  }

  // ---------- keeping the page in step ----------
  function panel(top) { const p = $('panel'); const chooser = ['tale', 'song', 'grammar', 'writing'].includes(st.tab) ? `<label class="soft" for="village">Village</label>${villages()}<div class="gap"></div>` : ''; p.innerHTML = chooser + panels[st.tab](); p.setAttribute('aria-labelledby', 'tab-' + st.tab); if (top) p.scrollTop = 0; for (const t of TABS) { $('tab-' + t).setAttribute('aria-selected', t === st.tab); } }
  function show(top) { if (st.v < 0 || !live(st.v)) st.v = w.home; if (st.walk && !st.walk.path.every(live)) st.walk = null; panel(top); redraw(); }
  const lookUp = () => { if (matchMedia('(max-width: 1080px)').matches) $('stage').scrollIntoView({ block: 'center' }); }; // on a phone the map is above the panel
  function pause() { clearInterval(timer); timer = 0; $('play').textContent = 'Play'; }
  function play(until = LAST) { if (st.g >= until) st.g = 0; $('play').textContent = 'Pause'; clearInterval(timer); st.picking = false; timer = setInterval(() => { st.g++; if (st.g >= until) { st.g = until; pause(); show(); } else if (st.g % 4 === 0) show(); else redraw(); }, 190); show(); }
  function tab(t) { st.tab = t; if (t !== 'events') st.focus = null; if (t !== 'langs') st.lang = -1; Voice.stop(); if (t !== 'word') { st.picking = false; st.walk = null; } show(true); }
  function choose(v) { if (v < 0) return; if (st.picking && v !== st.v) { const path = neighboursPath(st.v, v); st.picking = false; if (path.length) st.walk = { path }; show(true); return; } st.picking = false; st.walk = null; st.v = v; st.focus = null; st.lang = -1; if (!['tale', 'song', 'grammar', 'writing'].includes(st.tab)) st.tab = 'word'; Voice.say([[node(v).form, voice(v)]]); show(); }
  function open(seed, then = {}) {
    pause(); Voice.stop(); let q = $('wait'); if (!q) { q = document.createElement('div'); q.id = 'wait'; q.setAttribute('role', 'status'); document.body.append(q); } q.textContent = 'Year 0'; open.turn = (open.turn || 0) + 1; const me = open.turn, life = World.unfold(seed);
    const grow = () => { if (me !== open.turn) return; const t = performance.now(); let x; do x = life.next(); while (!x.done && performance.now() - t < 40); if (x.done) { ready(x.value); return; } q.textContent = 'Year ' + year(x.value); setTimeout(grow, 0); };
    const ready = made => {
      w = Song.add(Script.add(made)); view.z = 1; view.x = view.y = undefined; $('stage').classList.remove('big'); st.letter = st.inf = -1; geo = Atlas.build(w); snaps = Array(LAST / PER + 1); puzzle = null; newPuzzle.used = null;
      Object.assign(st, { seed, g: LAST, v: -1, walk: null, focus: null, lang: -1, picking: false, hover: -1 }, then); $('seed').value = seed; $('todig').href = 'dig.html?island=' + seed;
      if (st.v < 0) { const s = snap(LAST / PER); let best = -1, bs = -1; for (const v of w.vs) { const n = node(v.i, w.CI[st.c], LAST), k = World.chain(n).length + (origin(n).t === 'root' && !origin(n).fam ? 6 : 0) + (s.groups.indexOf(seatOf(s, v.i)) < 3 ? 2 : 0) - Math.abs(World.chain(n).length - 9); if (k > bs) { bs = k; best = v.i; } } st.v = best; }
      readColours(); bars(); show(true); paint(); q.remove(); warm();
    }; setTimeout(grow, 30);
  }

  $('concept').innerHTML = C.slice().sort().map(c => `<option>${c}</option>`).join('');
  $('concept').onchange = e => { st.c = e.target.value; if (['puzzle', 'events', 'tale', 'song', 'grammar'].includes(st.tab)) tab('word'); else show(); };
  $('play').onclick = () => { if (timer) { pause(); show(); } else { st.focus = null; if (st.tab === 'puzzle') st.tab = 'word'; play(); } };
  $('when-range').oninput = e => { pause(); st.g = +e.target.value; st.picking = false; show(); };
  for (const n of ['mode', 'labels']) document.querySelectorAll(`[name=${n}]`).forEach(r => r.onchange = () => { st[n] = r.value; show(); });
  $('seedform').onsubmit = e => { e.preventDefault(); const n = parseInt($('seed').value, 10); if (n >= 0) open(n); else $('seed').value = st.seed; };
  $('another').onclick = () => open(1 + Math.floor(Math.random() * 99999));
  for (const t of TABS) $('tab-' + t).onclick = () => tab(t);
  document.querySelector('nav').onkeydown = e => { const o = TABS, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const t = o[(o.indexOf(st.tab) + d + o.length) % o.length]; tab(t); $('tab-' + t).focus(); } };
  const cv = $('map'), where = e => { const r = cv.getBoundingClientRect(); return hit ? hit.pick(e.clientX - r.left, e.clientY - r.top) : -1; };
  const fingers = new Map(); let moved = 0, grip = null;
  function zoom(f, x = cv.clientWidth / 2, y = cv.clientHeight / 2) { if (!hit) return; const [a, b] = hit.toMap(x, y), z = Math.max(1, Math.min(6, view.z * f)), k = hit.k * z / view.z; view.z = z; view.x = a - (x - cv.clientWidth / 2) / k; view.y = b - (y - cv.clientHeight / 2) / k; $('stage').classList.toggle('big', z > 1); cv.style.touchAction = z > 1 ? 'none' : 'pan-y'; paint(); }
  cv.style.touchAction = 'pan-y'; const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('wheel', e => { if (view.z === 1 && e.deltaY > 0) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), ...spot(e)); }, { passive: false });
  cv.onpointerdown = e => { fingers.set(e.pointerId, spot(e)); if (fingers.size === 1) moved = 0; grip = null; };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { fingers.delete(e.pointerId); grip = null; });
  cv.onclick = e => { if (moved > 6) return; if (timer) pause(); choose(where(e)); };
  cv.ondblclick = e => zoom(1.8, ...spot(e));
  $('zoom-in').onclick = () => zoom(1.6); $('zoom-out').onclick = () => zoom(1 / 1.6);
  cv.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m && view.z > 1) { e.preventDefault(); view.x += m[0] * 60 / hit.k; view.y += m[1] * 60 / hit.k; redraw(); } else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1 / 1.4); };
  cv.onpointermove = e => {
    const p = spot(e), was = fingers.get(e.pointerId);
    if (was) { moved += Math.hypot(p[0] - was[0], p[1] - was[1]); fingers.set(e.pointerId, p);
      if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (grip) zoom(d / grip, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); grip = d; moved = 99; }
      else if (view.z > 1 && hit) { view.x -= (p[0] - was[0]) / hit.k; view.y -= (p[1] - was[1]) / hit.k; redraw(); } return; }
    if (e.pointerType === 'touch') return; const v = where(e); if (v !== st.hover) { st.hover = v; cv.title = v >= 0 ? place(v) : ''; redraw(); }
  };
  cv.onpointerleave = () => { st.hover = -1; redraw(); };
  $('panel').onchange = e => { const t = e.target, k = { 'b-s': 's', 'b-v': 'v', 'b-o': 'o', 'b-sm': 'sm', 'b-om': 'om', 'b-past': 'past', 'b-not': 'not' }[t.id]; if (t.id === 'village') choose(+t.value); else if (k) { st.b[k] = t.type === 'checkbox' ? t.checked : t.value; const id = t.id, y = $('panel').scrollTop; panel(); $(id).focus({ preventScroll: true }); $('panel').scrollTop = y; tellAloud([Speech.build(w, st.v, st.g, sentence())]); } };
  $('panel').onclick = e => {
    const b = e.target.closest('button, [data-lang], [data-river]'); if (!b) return; const d = b.dataset, me = voice(st.v);
    const stay = f => { const y = $('panel').scrollTop, sel = d.letter !== undefined ? `[data-letter="${d.letter}"]` : `[data-inf="${d.inf}"]`; f(); panel(); $('panel').scrollTop = y; $('panel').querySelector(sel)?.focus({ preventScroll: true }); };
    if (d.letter !== undefined) stay(() => st.letter = +d.letter);
    else if (d.inf !== undefined) { const i = +d.inf, o = w.INF[i - w.NC - 1]; stay(() => st.inf = st.inf === i ? -1 : i); Voice.say([[node(st.v, o.c).form, me], [node(st.v, i).form, me]]); }
    else if (d.formof) { const [i, k] = d.formof.split(',').map(Number); Voice.say([[World.chain(node(st.v, i))[k].form, me]]); }
    else if (d.line !== undefined) { const l = [taleWords(st.v)[+d.line]]; l.from = +d.from; tellAloud(l); }
    else if (d.sing) { const [k, i] = d.sing.split(',').map(Number), l = [verse(st.v, k)[i]]; l.from = +d.from; singAloud(l); }
    else if (d.kin) { const [v, c] = d.kin.split(',').map(Number); st.c = C[c]; $('concept').value = st.c; choose(v); $('panel').scrollTop = 0; }
    else if (d.river) { const [k, i] = d.river.split(',').map(Number); pause(); st.g = k * PER; st.lang = i; const y = $('panel').scrollTop; show(); $('panel').scrollTop = y; }
    else if (d.life !== undefined) { const c = World.chain(node(st.v)); sayList([[c[+d.life].form, me]], `.life li:has([data-life="${d.life}"])`); }
    else if (d.hear !== undefined) Voice.say([[node(+d.hear).form, voice(+d.hear)]]);
    else if (d.go !== undefined) choose(+d.go);
    else if (d.lang !== undefined) { st.lang = st.lang === +d.lang ? -1 : +d.lang; const i = d.lang; show(); $('panel').querySelector(`[data-lang="${i}"]`)?.focus({ preventScroll: true }); if (st.lang >= 0) lookUp(); }
    else if (d.ev !== undefined) { const l = w.log[+d.ev]; if (change(l)) { const x = change(l); st.focus = st.focus === x ? null : x; if (x.kind === 'word') { st.c = C[x.c]; $('concept').value = st.c; } const y = $('panel').scrollTop; show(); $('panel').scrollTop = y; } else { st.v = l.v; st.focus = null; redraw(); } }
    else if (d.say) { const [v, c] = d.say.split(',').map(Number); Voice.say([[node(v, c, LAST).form, voice(v)]]); }
    else if (d.key) { const p = puzzle; if (d.key === 'back') p.guess.pop(); else if (p.guess.length < 10) p.guess.push(d.key); p.msg = ''; const k = d.key; panel(); $('panel').querySelector(`[data-key="${k}"]`)?.focus({ preventScroll: true }); }
    else ({
      singall: () => singAloud([0, 1, 2, 3].flatMap(k => verse(st.v, k))),
      telltale: () => tellAloud(taleWords(st.v)), hush: () => Voice.stop(), hearsent: () => tellAloud([Speech.build(w, st.v, st.g, sentence())]),
      towriting: () => { st.g = w.wr.ep[st.v].length ? w.wr.ep[st.v][0].g : LAST; show(true); },
      hear: () => Voice.say([[node(st.v).form, me]]), hearlife: () => sayList(tellable(World.chain(node(st.v))).map(x => [x[0].form, me]), '.life li'),
      walk: () => { st.picking = !st.picking; st.walk = null; show(); if (st.picking) lookUp(); }, hearwalk: () => sayList(st.walk.path.map(v => [node(v).form, voice(v)]), '.stop'), endwalk: () => { st.walk = null; Voice.stop(); show(); },
      walkborder: () => { st.v = +d.a; st.tab = 'word'; st.lang = -1; st.walk = { path: [+d.a, +d.b] }; show(true); lookUp(); },
      watch: () => { const F = st.focus; st.g = F.g; play(Math.min(LAST, F.at[F.at.length - 1][1] + 1)); lookUp(); }, unfocus: () => { st.focus = null; show(); },
      check: () => { check(); panel(); }, reveal: () => { puzzle.done = true; puzzle.msg = `The first villagers said ${W(w.proto.words[puzzle.c])}.`; Voice.say([[w.proto.words[puzzle.c], voice(w.home)]]); panel(); }, nextpuzzle: () => { puzzle = newPuzzle(); panel(true); },
    }[b.id] || (() => {}))();
  };
  $('panel').onkeydown = e => { const g = e.target.closest && e.target.closest('[data-lang]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } };
  const sized = new ResizeObserver(redraw); sized.observe(cv);
  const recolour = () => { if (w) { readColours(); show(); } };
  const themed = new MutationObserver(recolour); themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour);
  if (document.fonts) Promise.all([document.fonts.load('20px "Gentium Book Plus"', 'aʃŋɛː'), document.fonts.load('700 20px "Gentium Book Plus"', 'aʃ'), document.fonts.load('italic 20px "Gentium Book Plus"')]).then(redraw, () => {});

  const hot = window.claude && window.claude.hot, boot = d => { d = d || {}; if (C.includes(d.c)) st.c = d.c; $('concept').value = st.c; open(Number.isInteger(d.seed) ? d.seed : st.seed, Number.isInteger(d.g) ? { g: d.g, v: d.v } : {}); };
  if (hot && hot.snapshot) hot.snapshot(() => ({ seed: st.seed, g: st.g, v: st.v, c: st.c }));
  const asked = parseInt(new URLSearchParams(location.search).get('island'), 10); // the Dig links back to one island
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || (asked >= 0 ? { seed: asked } : null));
}
