/* Finds each question in a question paper, and its answer in the mark scheme. */
const SC = 2, FOOT = /©|UCLES|CambridgeUniversityPress|^\[Turn|^Page\d/;
/* Reads a page's text the way it is drawn, leaving out anything cropped off. Cambridge's papers hold a lot of cropped-off text from other questions. */
async function readPage(doc, n, O) {
  const pg = await doc.getPage(n), v = pg.getViewport({ scale: 1 }), L = await pg.getOperatorList(), runs = [];
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const crop = (c, m, pts) => { const q = pts.map(p => at(m, p[0], p[1])), X = q.map(p => p[0]), Y = q.map(p => p[1]); return [Math.max(c[0], Math.min(...X)), Math.max(c[1], Math.min(...Y)), Math.min(c[2], Math.max(...X)), Math.min(c[3], Math.max(...Y))]; };
  let g = { m: v.transform, c: [0, 0, v.width, v.height], size: 1, cs: 0, ws: 0, hs: 1, lead: 0, rise: 0 }, tm = [1, 0, 0, 1, 0, 0], lm = tm, path = []; const stack = [];
  const move = (x, y) => { lm = mul(lm, [1, 0, 0, 1, x, y]); tm = lm; };
  L.fnArray.forEach((fn, i) => {
    const a = L.argsArray[i] || [];
    if (fn === O.save) stack.push({ ...g }); else if (fn === O.restore) g = stack.pop() || g;
    else if (fn === O.transform) g.m = mul(g.m, a);
    else if (fn === O.paintFormXObjectBegin) { stack.push({ ...g }); if (a[0]) g.m = mul(g.m, a[0]); if (a[1]) { const [x, y, X, Y] = a[1]; g.c = crop(g.c, g.m, [[x, y], [X, y], [x, Y], [X, Y]]); } }
    else if (fn === O.paintFormXObjectEnd) g = stack.pop() || g;
    else if (fn === O.constructPath) { path = []; let k = 0; const d = a[1]; for (const op of a[0]) { if (op === O.rectangle) { const [x, y, w, h] = [d[k], d[k + 1], d[k + 2], d[k + 3]]; k += 4; path.push([x, y], [x + w, y], [x, y + h], [x + w, y + h]); } else { const c = op === O.moveTo || op === O.lineTo ? 1 : op === O.curveTo ? 3 : op === O.curveTo2 || op === O.curveTo3 ? 2 : 0; for (let j = 0; j < c; j++, k += 2) path.push([d[k], d[k + 1]]); } } }
    else if (fn === O.clip || fn === O.eoClip) { if (path.length) g.c = crop(g.c, g.m, path); }
    else if (fn === O.beginText) tm = lm = [1, 0, 0, 1, 0, 0];
    else if (fn === O.setFont) g.size = a[1]; else if (fn === O.setCharSpacing) g.cs = a[0]; else if (fn === O.setWordSpacing) g.ws = a[0]; else if (fn === O.setHScale) g.hs = a[0] / 100; else if (fn === O.setLeading) g.lead = -a[0]; else if (fn === O.setTextRise) g.rise = a[0];
    else if (fn === O.setTextMatrix) tm = lm = a.length === 6 ? [...a] : [...a[0]];
    else if (fn === O.moveText) move(a[0], a[1]); else if (fn === O.setLeadingMoveText) { g.lead = a[1]; move(a[0], a[1]); } else if (fn === O.nextLine) move(0, g.lead);
    else if (fn === O.showText) for (const k of a[0]) {
      if (typeof k === 'number') { tm = mul(tm, [1, 0, 0, 1, -k * .001 * g.size * g.hs, 0]); continue; } if (!k) continue;
      const w = (k.width * .001 * g.size + g.cs + (k.isSpace ? g.ws : 0)) * g.hs, M = mul(g.m, tm), [x, y] = at(M, 0, g.rise), [x2] = at(M, w, g.rise), cx = (x + x2) / 2, cy = y - 2.5;
      if (k.unicode && k.unicode.trim() && cx > g.c[0] && cx < g.c[2] && cy > g.c[1] && cy < g.c[3]) runs.push({ s: k.unicode, x, y, x2 });
      tm = mul(tm, [1, 0, 0, 1, w, 0]);
    }
  });
  const t = []; runs.sort((a, b) => Math.abs(a.y - b.y) > 1 ? a.y - b.y : a.x - b.x);
  for (const r of runs) { const l = t[t.length - 1]; if (l && Math.abs(l.y - r.y) <= 1 && r.x - l.x2 < 2 && r.x >= l.x - .5) { l.s += r.s; l.x2 = Math.max(l.x2, r.x2); } else t.push({ ...r }); }
  for (const x of t) x.w = x.x2 - x.x;
  return { n, pg, w: v.width, h: v.height, t };
}
async function paint(p) { // 'print' keeps drawing when the app is in the background
  if (p.c) return p.c;
  const vp = p.pg.getViewport({ scale: SC }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  await p.pg.render({ canvasContext: c.getContext('2d', { willReadFrequently: true }), viewport: vp, intent: 'print' }).promise; return p.c = c;
}
const free = p => { if (p.c) p.c.width = p.c.height = 0; p.c = null; };
/* How many dark dots are printed in a box. */
function ink(c, x, y, w, h) {
  x = Math.max(0, x * SC | 0); y = Math.max(0, y * SC | 0); w = Math.min(c.width - x, Math.ceil(w * SC)); h = Math.min(c.height - y, Math.ceil(h * SC)); if (w < 1 || h < 1) return 0;
  const d = c.getContext('2d').getImageData(x, y, w, h).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 380) k++; return k;
}
/* Shrinks a slice to what is printed in it; null when it is blank */
function trim(c, y0, y1, x0, x1) {
  let a = y0, b = y1; while (a < b && !ink(c, x0, a, x1 - x0, 1)) a++; while (b > a && !ink(c, x0, b - 1, x1 - x0, 1)) b--;
  return b - a < 4 ? null : [Math.max(y0, a - 5), Math.min(y1, b + 5)];
}
async function findQuestions(doc, O) {
  const pages = [], starts = [], marks = []; let want = 1;
  for (let n = 2; n <= doc.numPages; n++) {
    const p = await readPage(doc, n, O), c = await paint(p); pages.push(p);
    const seen = x => x.y > 50 && x.y < p.h - 30 && ink(c, x.x, x.y - 8, Math.max(x.w, 5), 8) > 6;
    p.end = Math.max(0, ...p.t.filter(x => FOOT.test(x.s) && x.y > p.h * .6 && x.y < p.h - 20 && seen(x)).map(x => x.y - 12)) || p.h - 50;
    for (const x of p.t) {
      const m = x.s.match(/^(\d{1,2})$/); if (m && x.x < 62 && +m[1] === want && x.y < p.end && seen(x)) { starts.push({ n, y: x.y - 14 }); want++; }
      const k = x.s.match(/\[(\d{1,2})\]$/); if (k && x.x2 > p.w * .85 && x.y < p.end && seen(x)) marks.push({ n, y: x.y, k: +k[1] });
    }
  }
  const found = starts.map((s, i) => {
    const e = starts[i + 1] || { n: 99, y: 0 }, after = (a, b) => a.n > b.n || (a.n === b.n && a.y >= b.y), parts = [];
    for (const p of pages) { if (p.n < s.n || p.n > e.n) continue; const y0 = p.n === s.n ? s.y : 54, y1 = p.n === e.n ? e.y : p.end, r = y1 > y0 && trim(p.c, y0, y1, 40, p.w - 40); if (r) parts.push({ p, y0: r[0], y1: r[1], x0: 44, x1: p.w - 42 }); }
    return { q: i + 1, parts, marks: marks.filter(k => after(k, s) && !after(k, e)).reduce((a, k) => a + k.k, 0) };
  });
  for (const p of pages) free(p); return found;
}
/* Mark scheme: a list of slices for each question number. Pages are only drawn when shown. */
async function findAnswers(doc, O) {
  const out = {}; let cur = 0;
  for (let n = 2; n <= doc.numPages; n++) {
    const p = await readPage(doc, n, O), heads = p.t.filter(x => x.s === 'Question' && x.x < 130); if (!heads.length) continue;
    const foot = Math.min(p.h - 30, ...p.t.filter(x => FOOT.test(x.s) && x.y > p.h * .8).map(x => x.y - 12));
    const rows = p.t.filter(x => x.y > heads[0].y + 3 && x.y < foot && x.x >= heads[0].x - 12 && x.x <= heads[0].x + heads[0].w).map(x => ({ y: x.y, q: +(x.s.match(/^\.?(\d{1,2})(\(.*)?$/) || [])[1] })).filter(r => r.q === cur || r.q === cur + 1 ? (cur = r.q, true) : false);
    const cuts = []; let last = 0;
    for (const r of rows) if (r.q !== last) { const h = heads.filter(h => h.y < r.y && (!cuts.length || h.y > cuts[cuts.length - 1].row)).pop(); cuts.push({ q: r.q, row: r.y, y: h ? h.y - 14 : r.y - 14 }); last = r.q; }
    if (!cuts.length && cur) cuts.push({ q: cur, row: 0, y: heads[0].y - 14 });
    cuts.forEach((k, i) => (out[k.q] ||= []).push({ p, y0: k.y, y1: cuts[i + 1] ? cuts[i + 1].y : foot, x0: heads[0].x - 14, x1: p.w - 58 }));
  }
  return out;
}
/* The page where Question 1's answer starts, after the general marking rules */
async function firstAnswer(doc, O) {
  for (let n = 2; n <= doc.numPages; n++) { const { t } = await readPage(doc, n, O), h = t.find(x => x.s === 'Question' && x.x < 130); if (h && t.some(x => x.y > h.y + 3 && x.x >= h.x - 12 && x.x <= h.x + h.w && /^\.?1(\(.*)?$/.test(x.s))) return n; }
  return 1;
}
async function slice(a, label) {
  const c = await paint(a.p), y1 = (trim(c, a.y0, a.y1, a.x0, a.x1) || [0, a.y1])[1], o = document.createElement('canvas'), w = (a.x1 - a.x0) * SC, h = (y1 - a.y0) * SC;
  o.width = w; o.height = h; o.getContext('2d').drawImage(c, a.x0 * SC, a.y0 * SC, w, h, 0, 0, w, h); free(a.p); o.setAttribute('role', 'img'); o.setAttribute('aria-label', label); return o;
}
