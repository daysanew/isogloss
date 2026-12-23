// Turns a world into shapes, and draws them.
'use strict';
const Atlas = (() => {
  // ---------- borders as smooth lines ----------
  function trace(w) {
    const { W, H, land, owner } = w, id = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !land[y * W + x] ? -1 : owner[y * W + x];
    const P = W + 1, near = new Map(), link = (a, b, k) => { if (!near.has(a)) near.set(a, []); near.get(a).push({ to: b, k, used: false }); };
    const seg = (a, b, i, j) => { const k = Math.min(i, j) + ',' + Math.max(i, j); link(a, b, k); link(b, a, k); };
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
      const c = id(x, y), up = id(x, y - 1), lf = id(x - 1, y);
      if (x < W && c !== up) seg(y * P + x, y * P + x + 1, c, up);
      if (y < H && c !== lf) seg(y * P + x, (y + 1) * P + x, c, lf);
    }
    const joint = a => { const n = near.get(a); return n.length !== 2 || n[0].k !== n[1].k; };
    const arcs = [], walk = (a, e) => {
      const pts = [a], k = e.k; let cur = a;
      for (;;) { e.used = true; const nx = e.to, back = near.get(nx).find(o => o.to === cur && o.k === k && !o.used); if (back) back.used = true; pts.push(nx); if (nx === a || joint(nx)) break; cur = nx; e = near.get(nx).find(o => !o.used); if (!e) break; }
      const [i, j] = k.split(',').map(Number); arcs.push({ i, j, ends: [pts[0], pts[pts.length - 1]], pts: smooth(pts.map(p => [p % P, p / P | 0]), pts[0] === pts[pts.length - 1] && !joint(a)) });
    };
    for (const [a, es] of near) if (joint(a)) for (const e of es) if (!e.used) walk(a, e);
    for (const [a, es] of near) for (const e of es) if (!e.used) walk(a, e);
    return arcs;
  }
  function smooth(p, loop) {
    for (let k = 0; k < 5; k++) { const n = p.length; p = p.map((q, i) => { if (!loop && (i === 0 || i === n - 1)) return q; const a = p[i ? i - 1 : n - 2], b = p[i < n - 1 ? i + 1 : 1]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; }); }
    return p.filter((q, i) => i === 0 || i === p.length - 1 || i % 2 === 0);
  }
  function build(w) {
    const arcs = trace(w), cells = w.vs.map(() => new Path2D()), of = w.vs.map(() => []), coast = [];
    for (const a of arcs) { a.path = new Path2D(); a.pts.forEach((p, i) => i ? a.path.lineTo(...p) : a.path.moveTo(...p)); if (a.i >= 0) of[a.i].push(a); of[a.j].push(a); if (a.i < 0) coast.push(a); }
    const rings = (list, path) => { // join border pieces end to end into closed shapes
      const left = new Set(list);
      for (const s of list) if (left.delete(s)) { let pts = s.pts.slice(), end = s.ends[1]; const start = s.ends[0];
        while (end !== start) { let hit = null; for (const a of left) if (a.ends[0] === end || a.ends[1] === end) { hit = a; break; } if (!hit) break; left.delete(hit); const fwd = hit.ends[0] === end; pts = pts.concat(fwd ? hit.pts : hit.pts.slice().reverse()); end = hit.ends[fwd ? 1 : 0]; }
        pts.forEach((p, i) => i ? path.lineTo(...p) : path.moveTo(...p)); path.closePath(); }
      return path;
    };
    of.forEach((l, i) => rings(l, cells[i])); const landPath = rings(coast, new Path2D());
    // hill shading, lit from the north-west
    const cv = document.createElement('canvas'); cv.width = w.W; cv.height = w.H; const c = cv.getContext('2d'), im = c.createImageData(w.W, w.H), E = w.elev, at = (x, y) => E[Math.max(0, Math.min(w.H - 1, y)) * w.W + Math.max(0, Math.min(w.W - 1, x))];
    for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) { const i = y * w.W + x; if (!w.land[i]) continue; const s = ((at(x + 1, y) + at(x + 2, y + 1) - at(x - 1, y) - at(x - 2, y - 1)) + (at(x, y + 1) + at(x + 1, y + 2) - at(x, y - 1) - at(x - 1, y - 2))) * .9, d = Math.max(-1, Math.min(1, s)); const k = d < 0 ? [8, 28, 38] : [255, 255, 255]; im.data.set([...k, Math.abs(d) * (d < 0 ? 0 : 1) * 150 + (d < 0 ? -d * 165 : 0)], i * 4); }
    c.putImageData(im, 0, 0);
    let x0 = w.W, x1 = 0, y0 = w.H, y1 = 0; for (let i = 0; i < w.land.length; i++) if (w.land[i]) { const x = i % w.W, y = i / w.W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { arcs, cells, landPath, shade: cv, box: [x0 - 5, y0 - 5, x1 + 6, y1 + 6] };
  }

  // ---------- drawing ----------
  // o: { w, geo, g, fill(v), border(i, j) -> 0..1, label(v), hot(v), dim(v), sel, path, groups, dark, col, hover }
  function draw(cv, o) {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1), cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return null;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const { w, geo, col } = o, c = cv.getContext('2d'), [x0, y0, x1, y1] = geo.box, k0 = Math.min(cw / (x1 - x0), ch / (y1 - y0)), Z = o.view, k = k0 * Z.z;
    const keep = (c, a, b, size) => { const half = size / 2 / k; return b - a <= half * 2 ? (a + b) / 2 : Math.max(a + half, Math.min(b - half, c)); }; Z.x = keep(Z.x ?? (x0 + x1) / 2, x0, x1, cw); Z.y = keep(Z.y ?? (y0 + y1) / 2, y0, y1, ch);
    const ox = cw / 2 - Z.x * k, oy = ch / 2 - Z.y * k;
    const world = () => c.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, oy * dpr), screen = () => c.setTransform(dpr, 0, 0, dpr, 0, 0);
    screen(); c.fillStyle = col.sea; c.fillRect(0, 0, cw, ch); world(); c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = col.shoal; for (const [r, a] of [[24, .18], [15, .3], [7, .5]]) { c.globalAlpha = a; c.lineWidth = r / k; c.stroke(geo.landPath); } c.globalAlpha = 1;
    c.fillStyle = col.wild; c.fill(geo.landPath, 'evenodd');
    const live = v => w.settled[v] >= 0 && w.settled[v] <= o.g;
    for (const v of w.vs) if (live(v.i)) { c.fillStyle = c.strokeStyle = o.fill(v.i); c.fill(geo.cells[v.i], 'evenodd'); c.lineWidth = .35; c.stroke(geo.cells[v.i]); }
    c.save(); c.clip(geo.landPath, 'evenodd'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalAlpha = o.dark ? .6 : .62; c.drawImage(geo.shade, 0, 0); c.restore();
    c.strokeStyle = col.sea; c.globalAlpha = .75; for (const r of w.rivers) for (let i = 1; i < r.length; i += 3) { c.beginPath(); for (let j = i - 1; j <= Math.min(r.length - 1, i + 2); j++) { const p = r[j], a = r[Math.max(0, j - 1)], b = r[Math.min(r.length - 1, j + 1)]; c.lineTo((a[0] + p[0] + b[0]) / 3, (a[1] + p[1] + b[1]) / 3); } c.lineWidth = Math.min(1.1, .18 + Math.sqrt(r[i][2]) / 70); c.stroke(); } c.globalAlpha = 1;
    // the isoglosses
    c.strokeStyle = col.ink; for (const a of geo.arcs) if (a.i >= 0 && live(a.i) && live(a.j)) { const b = o.border(a.i, a.j); if (b <= 0) continue; c.globalAlpha = Math.min(1, .2 + b * 1.1); c.lineWidth = (.4 + b * 4.6) / k; c.stroke(a.path); } c.globalAlpha = 1;
    c.strokeStyle = col.ink; c.lineWidth = 1.1 / k; c.stroke(geo.landPath);
    for (const [v, lw] of [[o.hover, 1.8], [o.sel, 3.2]]) if (v >= 0 && live(v)) { c.strokeStyle = col.hot; c.lineWidth = lw / k; c.stroke(geo.cells[v]); }
    if (o.path && o.path.length > 1) { c.strokeStyle = col.hot; c.lineWidth = 3.5 / k; c.setLineDash([.1, 7 / k]); c.beginPath(); o.path.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](w.vs[v].x, w.vs[v].y)); c.stroke(); c.setLineDash([]); }
    // lettering
    screen(); const X = v => w.vs[v].x * k + ox, Y = v => w.vs[v].y * k + oy, boxes = [], small = cw < 560, fs = small ? 13 : Math.max(14, Math.min(19, cw / 62)) * (Z.z > 1.4 ? 1.12 : 1);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const free = b => b[0] > 1 && b[2] < cw - 1 && b[1] > 1 && b[3] < ch - 1 && !boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    const order = w.vs.filter(v => live(v.i)).sort((a, b) => (b.i === o.sel) - (a.i === o.sel) || o.path && (o.path.includes(b.i) - o.path.includes(a.i)) || b.size - a.size);
    const big = []; for (const g of o.groups || []) if (g.m.length >= 6) { // language names sit nearest their own middle
      const ax = g.m.reduce((s, v) => s + X(v), 0) / g.m.length, ay = g.m.reduce((s, v) => s + Y(v), 0) / g.m.length, mid = g.m.reduce((a, v) => Math.hypot(X(v) - ax, Y(v) - ay) < Math.hypot(X(a) - ax, Y(a) - ay) ? v : a, g.m[0]), mx = X(mid), my = Y(mid) + 15; let s = Math.min(small ? 24 : 44, (small ? 11 : 17) + g.m.length * (small ? .5 : 1)); c.font = `italic 400 ${s}px ${col.word}`; let m = c.measureText(g.name).width; const room = cw * .05 * Math.sqrt(g.m.length); if (m > room) { s = Math.max(small ? 11 : 15, s * room / m); c.font = `italic 400 ${s}px ${col.word}`; m = c.measureText(g.name).width; } const hw = m / 2;
      big.push([g.name, Math.max(hw + 4, Math.min(cw - hw - 4, mx)), my, s]); }
    for (const v of order) {
      const x = X(v.i), y = Y(v.i), t = o.label(v.i), hot = v.i === o.sel || o.hot(v.i), dim = o.dim && o.dim(v.i); c.font = `${hot ? 700 : 400} ${fs}px ${col.word}`;
      const pic = o.mark && o.mark(v.i, fs * .92); const tw = pic ? pic.w / 2 + 3 : c.measureText(t).width / 2 + 2, h = pic ? pic.h / 2 + 2 : fs * .62; v.pic = pic; if (o.mark && !pic) { v.at = null; v.hotNow = hot; v.dimNow = dim; continue; } let put = null;
      for (const [dx, dy] of [[0, -h - 4], [0, h + 5], [tw + 6, 0], [-tw - 6, 0]]) { const b = [x + dx - tw, y + dy - h, x + dx + tw, y + dy + h]; if (free(b)) { put = [x + dx, y + dy]; boxes.push(b); break; } }
      if (!put && v.i === o.sel) put = [x, y - h - 4];
      v.at = put; v.t = t; v.hotNow = hot; v.dimNow = dim;
    }
    c.fillStyle = col.ink; for (const [t, x, y, s] of big) { c.globalAlpha = o.dark ? .42 : .36; c.font = `italic 400 ${s}px ${col.word}`; c.fillText(t, x, y); } c.globalAlpha = 1;
    for (const v of order) {
      const x = X(v.i), y = Y(v.i); c.globalAlpha = v.dimNow ? .35 : 1; c.fillStyle = v.hotNow ? col.hot : col.ink; c.beginPath(); c.arc(x, y, v.i === o.sel ? 4.5 : Math.min(3.6, 1.7 + v.size * .5), 0, 7); c.fill();
      if (v.at && v.pic) { const p = new Path2D(v.pic.d), nib = !v.pic.line; c.save(); c.translate(v.at[0] - v.pic.w / 2, v.at[1] - v.pic.h / 2); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = o.fill(v.i); c.lineWidth = v.pic.lw + 3; c.stroke(p); c.strokeStyle = c.fillStyle; c.lineWidth = Math.max(v.pic.lw, 1.1); if (nib) c.fill(p); c.stroke(p); c.restore(); }
      else if (v.at) { c.font = `${v.hotNow ? 700 : 400} ${fs}px ${col.word}`; c.lineWidth = 3.5; c.strokeStyle = o.fill(v.i); c.strokeText(v.t, ...v.at); c.fillText(v.t, ...v.at); }
    }
    c.globalAlpha = 1;
    return { k, toMap: (mx, my) => [(mx - ox) / k, (my - oy) / k], pick: (mx, my) => { const gx = Math.floor((mx - ox) / k), gy = Math.floor((my - oy) / k); let best = -1, bd = 22; for (const v of order) { const d = Math.hypot(X(v.i) - mx, Y(v.i) - my); if (d < bd) { bd = d; best = v.i; } } if (best >= 0) return best; if (gx < 0 || gy < 0 || gx >= w.W || gy >= w.H || !w.land[gy * w.W + gx]) return -1; const v = w.owner[gy * w.W + gx]; return live(v) ? v : -1; } };
  }
  return { build, draw };
})();
