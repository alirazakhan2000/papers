'use strict';
const FOLDER = matchMedia('(pointer:fine)').matches && 'webkitdirectory' in HTMLInputElement.prototype;
const $ = id => document.getElementById(id), main = $('main'), KEY = 'mvpapers';
const blank = () => ({ papers: {}, qs: {}, own: [], timer: null, days: null, last: null });
let S = blank(), canSave = true, picked = null;
const orders = {}, order = k => orders[k] || (orders[k] = [0, 1, 2, 3].map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]));
const labs = {}, lab = id => labs[id] || (labs[id] = Object.assign({}, LABS[id].s));
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') S = Object.assign(blank(), s); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { canSave = false; } };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const m = s => esc(s).replace(/\([^()\n]{1,26}\)(\^\{[^}]*\})?/g, '<span class="nb">$&</span>').replace(/(^|[\s(])([a-zθ]) = /gi, '$1$2\u00a0= ').replace(/= /g, '=\u00a0').replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>').replace(/_\{([^}]*)\}/g, '<sub>$1</sub>')
  .replace(/\[\[(.*?)\|(.*?)\]\]/g, '<span class="fr"><span>$1</span><span class="vh"> over </span><span>$2</span></span>');
const topic = id => TOPICS.find(t => t.id === id);
const allPapers = () => [...OFFICIAL, ...TRACK, ...S.own];
const paper = id => allPapers().find(p => p.id === id);
const years = [...new Set(TRACK.map(p => p.year))];
const ofYear = y => [...OFFICIAL, ...TRACK].filter(p => p.id.slice(1, 3) === String(y).slice(2) && /^[msw]\d/.test(p.id)).sort((p, q) => 'msw'.indexOf(p.id[0]) - 'msw'.indexOf(q.id[0]) || p.code.localeCompare(q.code));
/* Papers someone adds from their own device. They stay in this browser's storage (cache "mvmine") and are never uploaded; sw.js serves them back at my/. */
const mine = new Set(), myUrl = (id, k) => `my/${id}-${k}.pdf`;
const fileId = name => {
  let f = /9709_([msw])(\d\d)_(qp|ms)_(1\d)/i.exec(name); if (f) return [(f[1] + f[2]).toLowerCase() + '-' + f[4], f[3].toLowerCase()];
  f = /(march|june|november)-20(\d\d)-(question-paper|mark-scheme)(?:-paper)?-(1\d)/i.exec(name); if (f) return [({ m: 'm', j: 's', n: 'w' })[f[1][0].toLowerCase()] + f[2] + '-' + f[4], /^q/i.test(f[3]) ? 'qp' : 'ms'];
  f = /(March|May|Oct)\D*20(\d\d)\D+(1\d)\D.*(Question|Mark)/i.exec(name); return f && [({ mar: 'm', may: 's', oct: 'w' })[f[1].slice(0, 3).toLowerCase()] + f[2] + '-' + f[3], /q/i.test(f[4][0]) ? 'qp' : 'ms'];
};
let adding = 0;
async function addFiles(list) { adding++; try { return await putAll(list); } finally { adding--; } }
async function putAll(list) {
  const box = await caches.open('mvmine'); let ok = 0;
  for (const f of list) {
    const x = fileId(f.name); if (!x || !paper(x[0]) || await f.slice(0, 5).text() !== '%PDF-') continue;
    await box.put(myUrl(...x), new Response(f, { headers: { 'Content-Type': 'application/pdf' } })); mine.add(x.join('-')); delete packs[x[0]]; ok++;
    if ($('adding')) $('adding').textContent = 'Adding ' + ok + '…';
  }
  navigator.storage?.persist?.(); return ok;
}
/* Where a paper comes from: a PDF on this device first, then the paper source. The source is the address saved in this browser, or paperSourceBaseUrl in config.js. */
const SRCKEY = 'paperSourceBaseUrl';
const cleanSource = v => { try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(u.hostname) ? u.origin + u.pathname.replace(/%7B(year|session)%7D/gi, (_, k) => `{${k.toLowerCase()}}`).replace(/\/*$/, '/') : ''; } catch (e) { return ''; } };
const savedSource = () => { try { return cleanSource(localStorage.getItem(SRCKEY)); } catch (e) { return ''; } };
let SOURCE = savedSource() || cleanSource(CONFIG.paperSourceBaseUrl), FILENAMES = {};
function setSource(v) { const u = cleanSource(v); try { u ? localStorage.setItem(SRCKEY, u) : localStorage.removeItem(SRCKEY); } catch (e) {} SOURCE = u || cleanSource(CONFIG.paperSourceBaseUrl); for (const k in packs) delete packs[k]; }
/* ?source=https://... in the link. Always asks first, so someone else's link can't quietly change where papers load from. */
function sourceFromLink() {
  const q = new URLSearchParams(location.search); if (!q.has('source')) return; const v = q.get('source'), u = cleanSource(v);
  q.delete('source'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash);
  if (!v) { if (savedSource() && confirm('Stop loading papers from ' + new URL(savedSource()).host + '?')) setSource(''); }
  else if (!u) alert('That paper source is not a valid https address, so nothing was changed.');
  else if (u !== SOURCE && confirm('This link wants to load papers from:\n\n' + u + '\n\nOnly say yes if you trust this address. Use it?')) setSource(u);
}
const fileName = (id, k) => FILENAMES[id]?.[k] || `9709_${id.slice(0, 3)}_${k}_${id.slice(4)}.pdf`;
/* {year} and {session} in the source are filled in for each paper: s24-11 gives 2024 and may-june */
const SESSIONS = { m: 'feb-march', s: 'may-june', w: 'oct-nov' };
const fillSource = id => SOURCE.replaceAll('{year}', '20' + id.slice(1, 3)).replaceAll('{session}', SESSIONS[id[0]]);
const srcUrl = (id, k) => SOURCE ? fillSource(id) + encodeURIComponent(fileName(id, k)) : '';
const isPdf = async b => (await b.slice(0, 1024).text()).includes('%PDF-');
/* Gives { blob }, or { why }: 'none' (no source set), 'missing' (not at the source), 'blocked' (the source refuses embedding) or 'offline' */
async function getPdf(id, k) {
  const hit = 'caches' in window && await (await caches.open('mvmine')).match(myUrl(id, k)); if (hit) return { blob: await hit.blob() };
  if (!SOURCE) return { why: 'none' }; if (!navigator.onLine) return { why: 'offline' };
  try {
    const res = await fetch(srcUrl(id, k), { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!res.ok) return { why: 'missing' };
    const blob = await res.blob(); return await isPdf(blob) ? { blob } : { why: 'missing' };
  } catch (e) { return { why: 'blocked' }; }
}
/* When embedding is blocked, open the PDF in a tab by itself, once per file. Browsers may refuse, so the button stays on the page too. */
const opened = new Set();
function popOut(id, k) { const u = srcUrl(id, k); if (opened.has(u) || navigator.userActivation?.isActive === false) return; opened.add(u); const t = window.open(u, '_blank'); if (t) try { t.opener = null; } catch (e) {} }
const NAMES = { qp: 'question paper', ms: 'mark scheme' };
const picker = (id, k, label, cls) => `<label class="${cls}">${label}<input class="vh" type="file" accept="application/pdf,.pdf" data-put="${id}/${k}"></label>`;
/* Shown wherever a PDF can't be: open it in a new tab if there is a source, or choose one from this device */
const needPdf = (id, k, why) => `<div class="need"><p>${why === 'none' ? `Choose your PDF of the ${NAMES[k]} to see it here.` : why === 'blocked' ? `This ${NAMES[k]} can't be shown inside the app. Open it in a new tab and keep this page beside it.` : why === 'offline' ? `You're offline, so the ${NAMES[k]} can't load.` : why === 'unread' ? `This question could not be found in the PDF. Open the whole ${NAMES[k]}, or choose a different file.` : `The ${NAMES[k]} isn't available from the paper source.`}</p>
  ${why === 'blocked' ? `<a class="btn" href="${esc(srcUrl(id, k))}" target="_blank" rel="noopener noreferrer">Open ${NAMES[k]} in a new tab</a>` : why === 'unread' ? `<a class="btn" href="#/view/${id}/${k}">Open ${NAMES[k]}</a>` : ''}${picker(id, k, 'Choose a PDF', 'btn alt')}<p class="small" role="status" data-putmsg></p></div>`;
async function putFile(input) {
  const [id, k] = input.dataset.put.split('/'), f = input.files[0], say = t => { const e = input.closest('.need')?.querySelector('[data-putmsg]'); if (e) e.textContent = t; else alert(t); }; input.value = ''; if (!f) return;
  const x = fileId(f.name); if (!await isPdf(f)) return say('That file isn\'t a PDF.');
  if (x && x.join('-') !== id + '-' + k) return say('That looks like a different paper: ' + f.name);
  try { await (await caches.open('mvmine')).put(myUrl(id, k), new Response(f, { headers: { 'Content-Type': 'application/pdf' } })); } catch (e) { return say('This device ran out of space.'); }
  mine.add(id + '-' + k); delete packs[id]; navigator.storage?.persist?.(); render(false);
}
async function download(id, k) {
  const p = paper(id), hit = await getPdf(id, k); if (!hit.blob) return alert('This file can\'t be downloaded here.');
  const a = document.createElement('a'); a.href = URL.createObjectURL(hit.blob);
  a.download = `${p.title.replace('/', '-')} - Paper ${p.code.slice(-2)} - ${k === 'qp' ? 'Question Paper' : 'Mark Scheme'}.pdf`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
const rec = id => S.papers[id] || {};
const setRec = (id, o) => { S.papers[id] = Object.assign({}, rec(id), o); save(); };
const got = t => t.qs.filter((q, i) => S.qs[t.id + i]).length;
const back = (href, label) => `<a class="back" href="${href}">‹ ${label}</a>`;
const scoreBox = (p, label) => `<input class="score" type="number" inputmode="numeric" min="0" max="75" step="1" aria-label="${label}" data-score="${p.id}" value="${rec(p.id).score ?? ''}">`;

/* Every topic has a colour and a graph that draws itself. d = drawn line, f = filled shape. */
const ax = '<path class="ax" d="M10 70H112M24 8V76"/>';
const LOOK = {
  quadratics: ['#F2BC45', ax + '<path class="d" pathLength="1" d="M30 12Q66 118 102 12"/>'],
  functions: ['#ff8f6b', ax + '<path class="ax" stroke-dasharray="3 5" d="M24 70L92 8"/><path class="d" pathLength="1" d="M28 66Q74 64 82 10"/><path class="d two" pathLength="1" d="M28 68Q36 28 104 22"/>'],
  coordinate: ['#7fe0e4', '<path class="ax" d="M8 70H112M18 6V76"/><circle class="d" pathLength="1" cx="58" cy="42" r="24"/><path class="d two" pathLength="1" d="M60 4L108 52"/><circle class="f" cx="75" cy="19" r="4"/>'],
  circular: ['#F2BC45', '<path class="f soft" d="M22 66L98 66A76 76 0 0076 13Z"/><path class="d" pathLength="1" d="M22 66L98 66A76 76 0 0076 13Z"/><path class="d two" pathLength="1" d="M42 66A20 20 0 0036 52"/>'],
  trigonometry: ['#ff8f6b', '<path class="ax" d="M6 40H114M14 6V74"/><path class="d" pathLength="1" d="M14 40C22 6 32 6 40 40S58 74 66 40 84 6 92 40 104 70 110 58"/>'],
  binomial: ['#7fe0e4', '<g class="f" font-family="Georgia,serif" font-style="italic" text-anchor="middle"><text x="53" y="52" font-size="36">(a+b)</text><text x="104" y="34" font-size="24">n</text></g>'],
  apgp: ['#7fe0e4', '<path class="d" pathLength="1" d="M60 14H18A12 12 0 006 26V56A12 12 0 0018 68H60"/><path class="f" d="M60 12.200H102A13.800 13.800 0 01115.800 26V56A13.800 13.800 0 01102 69.800H60Z"/><g font-size="28" font-weight="700" text-anchor="middle" style="font-family:var(--head)"><text class="f" x="33" y="51">AP</text><text x="87" y="51" fill="#7fe0e4" stroke="none">GP</text></g>'],
  differentiation: ['#F2BC45', '<g class="f" font-family="Georgia,serif" font-style="italic" font-size="36" text-anchor="middle"><text x="60" y="31">dy</text><text x="60" y="73">dx</text></g><path class="d" pathLength="1" d="M34 42H86"/>'],
  integration: ['#ff8f6b', '<path class="d" pathLength="1" style="stroke-width:6" d="M78 15C76 3 63 4 61 18L57 62C55 76 43 77 41 65"/><circle class="f" cx="77" cy="15" r="5"/><circle class="f" cx="42" cy="65" r="5"/>']
};
const art = id => `<svg class="art" viewBox="0 0 120 80" aria-hidden="true">${LOOK[id][1]}</svg>`;
const pips = t => `<span class="pips" role="img" aria-label="${got(t)} of ${t.qs.length} done">${t.qs.map((q, i) => `<i${S.qs[t.id + i] ? ' class="on"' : ''}></i>`).join('')}</span>`;
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toDateString(); };
const streak = () => S.days && (S.days.last === day() || S.days.last === day(1)) ? S.days.n : 0;
const touchDay = () => { if (!S.days || S.days.last !== day()) S.days = { n: streak() + 1, last: day() }; };
const CHEER = ['Nice one!', 'Spot on!', 'Sharp!', 'Exam ready!', 'Brilliant!'];
let run = 0, lastPic = '';
function burst(text) {
  const el = document.createElement('div'); el.className = 'burst'; el.setAttribute('role', 'status');
  el.innerHTML = `<b>${text}</b>`; document.body.append(el);
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) for (let i = 0; i < 22; i++) {
    const x = document.createElement('i'), a = Math.random() * 6.28, d = 90 + Math.random() * 150; x.textContent = 'π∫√∑θ∞x²+÷='[i % 11]; x.style.color = ['#F2BC45', '#ff8f6b', '#34A3A9'][i % 3]; el.append(x);
    x.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d}px)) rotate(${Math.random() * 360}deg) scale(1.3)`, opacity: 0 }], { duration: 1000 + Math.random() * 400, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' });
  }
  setTimeout(() => el.remove(), 1400);
}

/* Question by question. For a paper on this device, questions.js finds each question and its answer in the PDFs. */
const packs = {}; let docs = [];
const known = id => (MARKS[id] || []).map((marks, i) => ({ q: i + 1, marks, parts: [] }));
async function pack(id) {
  if (packs[id]?.live) return packs[id];
  const [qp, ms] = await Promise.all([getPdf(id, 'qp'), getPdf(id, 'ms')]), k = { q: known(id), ans: {}, why: { qp: qp.why || 'unread', ms: ms.why || 'unread' }, live: !SOURCE || !!(qp.blob && ms.blob) }, open_ = [];
  if (qp.blob || ms.blob) {
    const lib = await import('./pdfjs/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.mjs';
    const read = async (f, find) => { if (!f) return null; try { const d = await lib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise; open_.push(d); return await find(d, lib.OPS); } catch (e) { return null; } };
    const q = await read(qp.blob, findQuestions), ans = await read(ms.blob, findAnswers);
    if (q && q.length > 4 && q.every(x => x.marks && x.parts.length) && (!k.q.length || q.map(x => x.marks).join() === k.q.map(x => x.marks).join())) k.q = q;
    if (ans) k.ans = ans;
  }
  for (const d of docs) d.destroy(); docs = open_; for (const x in packs) packs[x].live = false;
  return packs[id] = k;
}
let loading = Promise.resolve();
const ready = id => loading = loading.catch(() => {}).then(() => pack(id));
const qMark = (id, n) => (rec(id).q || {})[n];
/* Marks so far on the questions marked, e.g. [18, 24]; null before the first one */
function soFar(id) { const k = packs[id]?.q || known(id), on = k.filter(x => qMark(id, x.q) != null); return on.length ? [on.reduce((a, x) => a + qMark(id, x.q), 0), on.reduce((a, x) => a + x.marks, 0)] : null; }
function grid(id) {
  const k = packs[id]?.q || known(id);
  return k.length ? k.map(({ q, marks }) => { const g = qMark(id, q); return `<a class="qb${g != null ? ' done' : ''}" href="#/q/${id}/${q}">Q${q}<small>${g != null ? '✓ ' + g + '/' + marks : marks + ' marks'}</small></a>`; }).join('') : '<p class="soft small" role="status">Finding the questions…</p>';
}
async function fillGrid(id) {
  const box = () => main.querySelector(`[data-qs="${id}"]`); if (!box() || packs[id] || MARKS[id]) return;
  let k = null; try { k = await ready(id); } catch (e) {} const b = box(); if (!b) return; if (k?.q.length) b.innerHTML = grid(id); else b.remove();
}
async function openQ() {
  const here = location.hash, [, , id, n] = here.split('/'); let k = null; try { k = await ready(id); } catch (e) {}
  if (location.hash !== here || !$('qq')) return; const q = k?.q[+n - 1];
  if (!q) { $('qq').innerHTML = needPdf(id, 'qp', k?.why.qp || 'none'); $('after').innerHTML = ''; return; }
  $('steps').innerHTML = k.q.map(x => `<a href="#/q/${id}/${x.q}" class="${qMark(id, x.q) != null ? 'done' : ''}"${x === q ? ' aria-current="true"' : ''} aria-label="Question ${x.q}">${x.q}</a>`).join('');
  const s = $('steps'), c = s.querySelector('[aria-current]'); s.scrollLeft = c.offsetLeft - s.offsetLeft - s.clientWidth / 2 + 22;
  const pics = []; for (const a of q.parts) pics.push(await slice(a, 'Question ' + q.q)); if (location.hash !== here) return; if (pics.length) { $('qq').replaceChildren(...pics); S.last = [id, q.q]; save(); } else { $('qq').innerHTML = needPdf(id, 'qp', k.why.qp); if (k.why.qp === 'blocked') popOut(id, 'qp'); } main.querySelector('[data-big]').hidden = !pics.length;
  $('after').hidden = false;
}
async function showAnswer(btn) {
  const here = location.hash, [, , id, n] = here.split('/'), k = await ready(id), q = k.q[+n - 1]; btn.textContent = 'Opening…'; let body = [];
  for (const a of k.ans[q.q] || []) body.push(await slice(a, 'Mark scheme for question ' + q.q)); if (location.hash !== here) return;
  $('after').innerHTML = `<h2 id="ans" tabindex="-1">Mark scheme</h2><div class="qsheet ms" tabindex="0" role="region" aria-label="Mark scheme">${body.length ? '' : needPdf(id, 'ms', k.why.ms)}</div>
    <section class="card"><p><strong>How many marks did you get?</strong></p><div class="mk">${Array.from({ length: q.marks + 1 }, (_, i) => `<button data-qmark="${i}" aria-pressed="${qMark(id, q.q) === i}">${i}</button>`).join('')}</div><div id="nx"></div></section>`;
  if (body.length) main.querySelector('.ms').append(...body); else if (k.why.ms === 'blocked') popOut(id, 'ms');
  nextQ(id, q, k); $('ans').focus({ preventScroll: true }); $('ans').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
function nextQ(id, q, k) {
  if (qMark(id, q.q) == null) return; const rest = k.q.find(x => x.q > q.q && qMark(id, x.q) == null) || k.q.find(x => qMark(id, x.q) == null);
  const t = soFar(id);
  $('nx').innerHTML = rest ? `<p class="soft" role="status">Your total so far: <b>${t[0]} out of ${t[1]}</b></p><a class="btn" href="#/q/${id}/${rest.q}">Next: question ${rest.q}</a>` : `<p class="mid"><b class="big">${rec(id).score} / 75</b>Paper complete</p><a class="btn" href="#/paper/${id}">Back to the paper</a>`;
}
async function setMark(btn) {
  const [, , id, n] = location.hash.split('/'), k = packs[id], q = k.q[+n - 1], all = Object.assign({}, rec(id).q, { [q.q]: +btn.dataset.qmark }), full = k.q.every(x => all[x.q] != null), was = rec(id).done;
  touchDay(); setRec(id, full ? { q: all, done: true, score: Object.values(all).reduce((a, b) => a + b, 0) } : { q: all });
  main.querySelectorAll('.mk button').forEach(x => x.setAttribute('aria-pressed', x === btn)); $('steps').querySelector('[aria-current]').classList.add('done');
  if (full && !was) burst('Paper complete!'); else if (+btn.dataset.qmark === q.marks) burst('Full marks!'); nextQ(id, q, k);
}

/* One paper in the list, with its drop-down menu */
let openId = null;
const scoreTag = id => rec(id).score != null ? rec(id).score + '/75' : soFar(id) ? soFar(id).join('/') + ' so far' : '';
const sub = p => `<span class="soft small"> Paper ${p.code.slice(-2)}</span>`;
function menu(p) {
  const { id } = p, file = (k, name) => SOURCE || mine.has(id + '-' + k) ? `<a href="#/view/${id}/${k}">${name}<span>View</span></a>` : picker(id, k, name + '<span>Choose PDF</span>', 'pick');
  return `<details class="pp" name="paper" data-paper="${id}"${id === openId ? ' open' : ''}><summary><span>${p.title}${sub(p)}</span><b class="tag">${scoreTag(id)}</b></summary>
    <div class="menu">${SOURCE || MARKS[id] || mine.has(id + '-qp') ? `<div class="qs" data-qs="${id}">${grid(id)}</div>` : ''}${file('qp', 'Question paper')}${file('ms', 'Mark scheme')}${SOURCE || (mine.has(id + '-qp') && mine.has(id + '-ms')) ? `<a href="#/view/${id}/both">Paper and mark scheme together<span>View</span></a>` : ''}<button data-start="${id}">Start timer<span>1 h 50 min</span></button><label>My score<span>${scoreBox(p, 'My score out of 75')} / 75</span></label>
    ${p.qs ? `<details class="sub"><summary>Topics in this paper</summary><ul class="plain">${p.qs.map(([n, k, ts]) => `<li><span>Question ${n}</span><span class="soft">${ts.map(t => topic(t).name).join(', ')}</span></li>`).join('')}</ul></details>` : ''}</div></details>`;
}

/* Back to the last question opened, or the next one if that is marked. Nothing once the paper is finished. */
function goOn() {
  const [id, n] = S.last || [], p = id && paper(id), k = p ? packs[id]?.q || known(id) : [], left_ = k.filter(x => qMark(id, x.q) == null); if (!left_.length) return '';
  const q = left_.find(x => x.q >= n) || left_[0]; return `<a class="btn ${S.timer ? 'alt' : 'gold'} go" href="#/q/${id}/${q.q}"><span>Continue question ${q.q}</span><small>${p.title}, Paper ${p.code.slice(-2)}</small></a>`;
}

/* Each page returns [title, tab, html, header colour, header art] */
const pages = {
  papers() {
    return ['Past papers', 'papers', `${S.timer ? '<a class="btn gold" href="#/timer">Go back to your timer</a>' : ''}${goOn()}
      <h2 class="top">All papers</h2>
      ${years.map(y => `<details class="card year" name="year"${ofYear(y).some(p => p.id === openId) ? ' open' : ''}><summary>${y}</summary>${ofYear(y).map(menu).join('')}</details>`).join('')}
      ${!mine.size ? '' : `<section class="card"><h2>Papers on this device</h2><p class="soft" id="adding" role="status">${mine.size} files added. Only this device can open them.</p>
      <div class="stack"><label class="btn alt">${FOLDER ? 'Choose a folder' : 'Choose files'}<input class="vh" type="file" multiple accept="application/pdf,.pdf" data-add${FOLDER ? ' webkitdirectory' : ''}></label>${mine.size ? '<button class="linkish" data-wipe>Remove these files</button>' : ''}</div></section>`}`];
  },
  /* #/paper/ID is the Papers tab with that paper's menu open */
  paper(id) { const p = paper(id); if (!p || p.own) return pages.missing(); openId = id; return pages.papers(); },
  q(id, n) {
    const p = paper(id); if (!p || p.own || !/^\d{1,2}$/.test(n)) return pages.missing();
    return ['Question ' + n, 'papers', `${back('#/paper/' + id, p.title + ', Paper ' + p.code.slice(-2))}<div class="step" id="steps"></div>
      <div class="qsheet" id="qq" role="region" aria-label="Question ${n}" tabindex="0"><p>Opening…</p></div><button class="linkish" data-big aria-pressed="false">Make it bigger</button><div id="after" hidden><button class="btn gold" data-check>Check mark scheme</button></div>`];
  },
  view(id, k) {
    const p = paper(id); if (!p || p.own || !/^(qp|ms|both)$/.test(k)) return pages.missing();
    const pane = (k, name) => `<section class="pane" data-pane="${k}" aria-label="${name}"><div class="ptop"><strong>${name}</strong><button class="tool" data-pz="-1" aria-label="Zoom out of the ${NAMES[k]}">−</button><button class="tool" data-pz="1" aria-label="Zoom in to the ${NAMES[k]}">+</button><button class="tool" data-get="${k}" aria-label="Download the ${NAMES[k]}">Download</button></div><div class="roll" tabindex="0" role="region" aria-label="${name} pages"><p class="soft" role="status">Opening…</p><div class="pgs"></div></div></section>`;
    return [p.title, 'papers', `${back('#/paper/' + id, p.title + ', Paper ' + p.code.slice(-2))}
      <div class="duo" id="duo" data-side="${k}"><div class="sw" role="group" aria-label="Show">${[['qp', 'Question paper'], ['ms', 'Mark scheme'], ['both', 'Both']].map(([x, n]) => `<button data-side="${x}" aria-pressed="${x === k}">${n}</button>`).join('')}</div>${pane('qp', 'Question paper')}${pane('ms', 'Mark scheme')}</div>`];
  },
  topics() {
    return ['Topics', 'topics', `<button class="btn gold" data-any>Give me a random question</button>
      <ul class="tiles">${TOPICS.map(t => `<li><a href="#/topic/${t.id}" style="--c:${LOOK[t.id][0]}">${art(t.id)}<strong>${t.name}</strong>${pips(t)}</a></li>`).join('')}</ul>`];
  },
  topic(id, n) {
    const t = topic(id); if (!t) return pages.missing();
    const url = k => '#/topic/' + id + '/' + k, on = n === 'graph', tabs = `${back('#/topics', 'Topics')}<div class="seg"><a href="${url(1)}"${on ? '' : ' aria-current="true"'}>Quiz</a><a href="${url('graph')}"${on ? ' aria-current="true"' : ''}>${LABS[id].tab || 'Play with the graph'}</a></div>`;
    if (on) return [t.name, 'topics', `${tabs}<section class="card lab" style="--c:${LOOK[id][0]}"><p>${m(LABS[id].tip)}</p><svg id="lab" viewBox="0 0 ${LW} ${LH}" role="img" aria-label="Interactive graph. Use the sliders below to change it."></svg><div id="say" class="mid" aria-live="polite"></div>
      ${LABS[id].sl.map(([k, label, a, b, st]) => `<label class="slide-in"><span>${label}</span><input type="range" data-lab="${k}" min="${a}" max="${b}" step="${st}"></label>`).join('')}</section>
      <details class="card"><summary>Key facts</summary><ul class="facts math">${t.facts.map(f => `<li>${m(f)}</li>`).join('')}</ul></details>`, LOOK[id][0], art(id)];
    const i = Math.max(0, (parseInt(n, 10) || 1) - 1), q = t.qs[i];
    if (!q) return [t.name, 'topics', `${tabs}<section class="card mid">${pips(t)}<h2>${got(t) === t.qs.length ? 'Topic complete!' : 'You have ' + got(t) + ' of ' + t.qs.length}</h2>
      <div class="stack">${got(t) === t.qs.length ? '<button class="btn" data-any>Try a random question</button>' : `<a class="btn" href="${url(t.qs.findIndex((x, k) => !S.qs[id + k]) + 1)}">Fix the ones you missed</a>`}<a class="btn alt" href="#/paper/${OFFICIAL[0].id}">Try question ${OFFICIAL[0].qs.find(x => x[2].includes(id))[0]} from ${OFFICIAL[0].title}</a></div></section>`, LOOK[id][0], art(id)];
    const opts = CHOICES[id][i], done = picked !== null;
    return [t.name, 'topics', `${tabs}<section class="card slide" style="--c:${LOOK[id][0]}"><p class="line small"><b class="qn">Question ${i + 1} of ${t.qs.length}</b><span class="soft">${q[0]} marks</span></p><p class="math ask">${m(q[1])}</p>
      <div class="opts">${order(id + i).map(o => `<button class="opt math${done && o === 0 ? ' yes' : done && o === picked ? ' no' : ''}" data-opt="${o}"${done ? ' disabled' : ''}><span>${m(opts[o])}</span>${done && o === 0 ? '<b>✓<span class="vh"> right answer</span></b>' : done && o === picked ? '<b>✗<span class="vh"> your answer</span></b>' : ''}</button>`).join('')}</div>
      ${done ? `<div class="ans math" id="ans" tabindex="-1"><p><strong>${picked === 0 ? 'Correct. Here is the working:' : 'Not this time. Here is the working:'}</strong></p>${q[2].split('\n').map(l => `<p>${m(l)}</p>`).join('')}</div><a class="btn" href="${url(i + 2)}">${i + 1 < t.qs.length ? 'Next question' : 'See how you did'}</a>` : ''}</section>`, LOOK[id][0], art(id)];
  },
  progress() {
    const done = allPapers().filter(p => rec(p.id).done), sc = done.filter(p => rec(p.id).score != null);
    const avg = sc.length ? Math.round(sc.reduce((n, p) => n + rec(p.id).score / 75, 0) / sc.length * 100) + '%' : '–';
    const n = Object.keys(S.qs).length, total = TOPICS.reduce((k, t) => k + t.qs.length, 0);
    const row = p => `<li><span>${esc(p.title)}${p.own ? '' : sub(p)}</span><span>${p.own ? `<button class="x" data-del="${p.id}" aria-label="Remove ${esc(p.title)}">✕</button>` : ''}${scoreBox(p, 'Score out of 75 for ' + esc(p.title) + ' ' + esc(p.code))}</span></li>`;
    return ['Progress', 'progress', `${canSave ? '' : '<p class="note">This browser is blocking saved data, so your scores will be lost when you close the app.</p>'}
      <section class="card dash"><svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${n} of ${total} practice questions done"><circle cx="60" cy="60" r="50"/><circle class="v" cx="60" cy="60" r="50" pathLength="100" style="--v:${n / total * 100}"${n ? '' : ' hidden'}/><text x="60" y="62">${n}</text><text class="t" x="60" y="82">of ${total}</text></svg>
      <ul><li><b>${streak()}</b> day streak</li><li><b id="nd">${done.length}</b> paper${done.length === 1 ? '' : 's'} done</li><li><b id="na">${avg}</b> average</li></ul></section>
      <h2>Add a score</h2><p class="soft">Pick a year, then type your mark out of 75.</p>
      ${years.map(y => `<details class="card year"><summary>${y}</summary><ul class="plain">${ofYear(y).map(row).join('')}</ul></details>`).join('')}
      <details class="card year"${S.own.length ? ' open' : ''}><summary>Other papers</summary><ul class="plain">${[...OFFICIAL.filter(p => p.kind === 'Specimen').map(p => Object.assign({}, p, { code: '01' })), ...S.own].map(row).join('')}</ul>
      <form id="own" class="line"><input type="text" name="t" maxlength="60" required aria-label="Name of your paper" placeholder="School mock"><button class="btn">Add</button></form></details>
      <p class="foot"><a href="#/about">About</a><button class="linkish" data-reset>Clear my progress</button></p>`];
  },
  timer() {
    const T = S.timer; if (!T) return ['Timer', 'papers', `${back('#/papers', 'Past papers')}<p>Open a paper to start its timer.</p>`];
    const p = paper(T.id), over = left() <= 0;
    return [p ? esc(p.title) : 'Timer', 'papers', `${back(p ? '#/paper/' + p.id : '#/papers', 'Past papers')}
      <section class="card mid"><div class="dial"><svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="v" id="dial" cx="60" cy="60" r="54" pathLength="100"/></svg><div class="clock" id="clock" role="timer"></div></div><p id="tmsg" class="soft" role="status"></p>
      <div class="stack"><button class="btn" data-finish>I've finished</button>${over ? '' : `<button class="btn alt" data-pause>${T.paused != null ? 'Resume' : 'Pause'}</button>${T.extra ? '' : '<button class="btn alt" data-extra>Add 25% extra time</button>'}`}<button class="linkish" data-cancel>Cancel timer</button></div></section>`];
  },
  about() {
    return ['About', 'progress', `${back('#/progress', 'Progress')}<section class="card text"><p>MathVerse Papers is a free app for Cambridge AS Level Mathematics (9709), Pure Mathematics 1.</p>
      <p>Papers and mark schemes belong to Cambridge and are not part of this app. PDFs you choose stay on your device and are never uploaded. The practice questions here are original.</p>
      <p>MathVerse isn't affiliated with or endorsed by Cambridge University Press &amp; Assessment.</p>
      <p>There are no accounts, ads or tracking. Your scores stay on this device. The lettering loads from Google Fonts.</p></section>
      <section class="card text"><h2>Paper source</h2><p>The web address of a folder of paper PDFs with standard names, like 9709_s24_qp_11.pdf. If papers are in a folder per session, put {year} and {session} in the address, like {year}-{session} for 2024-may-june. Only use one that has permission to share them.</p><form id="src" class="stack"><input type="url" name="u" aria-label="Paper source address" placeholder="https://" value="${esc(savedSource())}"><button class="btn alt">Save</button></form><p id="srcmsg" class="small" role="status">${SOURCE ? 'Papers load from ' + esc(new URL(SOURCE).host) + '.' : 'No source set. You can choose PDFs from your device instead.'}</p></section>
      <section class="card text"><h2>Add it to your home screen</h2><p><strong>iPhone:</strong> in Safari, tap Share, then Add to Home Screen.</p><p><strong>Android:</strong> in Chrome, tap the menu, then Add to Home screen or Install app.</p></section>`];
  },
  missing() { return ['Not found', 'papers', '<p>That page isn\'t here.</p><p><a class="btn" href="#/papers">See past papers</a></p>']; }
};

/* Paper viewer: question paper, mark scheme, or both. Both is side by side on wide screens and one above the other on phones.
   Each side scrolls and zooms on its own. Only the pages near the screen are drawn, so phones don't run out of memory. */
let duo = [];
function drawPane(v) {
  v.box.style.width = v.zoom * 100 + '%'; v.eye?.disconnect(); for (const c of v.box.children) { c.dataset.on = ''; c.job?.cancel(); c.job = null; }
  v.eye = new IntersectionObserver(list => list.forEach(async ({ target: c, isIntersecting: on }) => {
    c.dataset.on = on ? 1 : ''; if (!on) { c.job?.cancel(); c.job = null; c.width = c.height = 0; return; }
    const page = await v.doc.getPage(+c.dataset.n).catch(() => null); if (!page || !c.dataset.on || c.job || !duo.includes(v)) return;
    const vp = page.getViewport({ scale: Math.min(c.clientWidth * Math.min(devicePixelRatio || 1, 2), 2400) / page.getViewport({ scale: 1 }).width });
    c.width = Math.round(vp.width); c.height = Math.round(vp.height); c.job = page.render({ canvasContext: c.getContext('2d'), viewport: vp, intent: 'print' }); c.job.promise.catch(() => {});
  }), { root: v.roll, rootMargin: '500px' });
  for (const c of v.box.children) v.eye.observe(c);
}
function closeBoth() { for (const v of duo) { v.eye?.disconnect(); v.doc.destroy(); } duo = []; }
function openShown() {
  const id = location.hash.split('/')[2], show = $('duo').dataset.side;
  main.querySelectorAll('.pane').forEach(async pane => {
    const k = pane.dataset.pane; if (pane.dataset.open || (show !== 'both' && show !== k)) return; pane.dataset.open = 1;
    const roll = pane.querySelector('.roll'), msg = roll.querySelector('p'), box = roll.querySelector('.pgs'), none = why => { msg.textContent = ''; box.innerHTML = needPdf(id, k, why); pane.querySelectorAll('.tool').forEach(b => { b.hidden = true; }); };
    try {
      const hit = await getPdf(id, k); if (!pane.isConnected) return; if (!hit.blob) { none(hit.why); if (hit.why === 'blocked') popOut(id, k); return; }
      const lib = await import('./pdfjs/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.mjs';
      const doc = await lib.getDocument({ data: await hit.blob.arrayBuffer(), isEvalSupported: false }).promise, list = [];
      for (let n = 1; n <= doc.numPages; n++) { const v = (await doc.getPage(n)).getViewport({ scale: 1 }), c = document.createElement('canvas'); c.dataset.n = n; c.width = c.height = 0; c.style.aspectRatio = v.width + '/' + v.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${n} of ${doc.numPages}`); list.push(c); }
      if (!pane.isConnected) return doc.destroy();
      const start = k === 'ms' ? await firstAnswer(doc, lib.OPS).catch(() => 1) : 1; if (!pane.isConnected) return doc.destroy();
      msg.remove(); box.append(...list); const v = { k, doc, roll, box, zoom: 1, eye: null }; duo.push(v); if (start > 1) roll.scrollTop = list[start - 1].getBoundingClientRect().top - roll.getBoundingClientRect().top - 8; drawPane(v);
    } catch (e) { if (pane.isConnected) msg.textContent = 'This file could not be opened here. Try Download instead.'; }
  });
}
function showSide(x) {
  const at = duo.map(v => v.roll.scrollTop / v.roll.scrollHeight); $('duo').dataset.side = x; main.querySelectorAll('.sw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === x));
  history.replaceState(null, '', location.hash.replace(/\w+$/, x)); duo.forEach((v, i) => { drawPane(v); v.roll.scrollTop = at[i] * v.roll.scrollHeight; }); openShown();
}
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; duo.forEach(drawPane); } });
const left = () => { const T = S.timer; return !T ? 0 : Math.max(0, T.paused != null ? T.paused : T.end - Date.now()); };
function drawLab() {
  const id = location.hash.split('/')[2], l = LABS[id], s = lab(id), [a, b] = l.say(s);
  $('lab').innerHTML = l.draw(l, s); $('say').innerHTML = `<b>${m(a)}</b><p>${m(b)}</p>`;
  main.querySelectorAll('[data-lab]').forEach(e => { e.value = s[e.dataset.lab]; });
}
document.addEventListener('input', e => { const k = e.target.dataset.lab; if (!k) return; const id = location.hash.split('/')[2], s = lab(id); s[k] = +e.target.value; LABS[id].fix?.(s, k); drawLab(); });
let dragging = false;
function dragLab(e, first) {
  const id = location.hash.split('/')[2], l = LABS[id], s = lab(id), box = $('lab').getBoundingClientRect();
  l.drag(s, l.v[0] + (e.clientX - box.left) / box.width * (l.v[1] - l.v[0]), l.v[3] - (e.clientY - box.top) / box.height * (l.v[3] - l.v[2]), first);
  for (const [k, , a, b, st] of l.sl) s[k] = +Math.min(b, Math.max(a, Math.round(s[k] / st) * st)).toFixed(2);
  l.fix?.(s); drawLab();
}
main.addEventListener('pointerdown', e => { const g = e.target.closest('#lab'); if (!g) return; dragging = true; g.setPointerCapture(e.pointerId); dragLab(e, true); });
main.addEventListener('pointermove', e => { if (dragging) dragLab(e, false); });
for (const t of ['pointerup', 'pointercancel']) main.addEventListener(t, () => { dragging = false; });
let ticker, wasRunning = false;
function tick() {
  if (!$('clock') || !S.timer) return;
  const ms = left(), s = Math.ceil(ms / 1000);
  $('clock').textContent = Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const total = (S.timer.extra ? 137.5 : 110) * 6e4; $('dial').style.setProperty('--v', ms / total * 100); $('dial').style.stroke = ms < 6e5 ? '#ff8f6b' : '';
  const msg = ms <= 0 ? "Time's up" : S.timer.paused != null ? 'Paused' : ms < 6e5 ? 'Less than 10 minutes left' : 'Time left';
  if ($('tmsg').textContent !== msg) $('tmsg').textContent = msg;
  if (ms <= 0 && wasRunning) { wasRunning = false; render(false); } else wasRunning = ms > 0;
}
const go = h => { if (location.hash === h) render(); else location.hash = h; };
function pageOf() {
  const [, page = '', id, n] = (location.hash || '#/').split('/');
  return (page === '' ? pages.papers : page !== 'missing' && Object.hasOwn(pages, page) ? pages[page] : pages.missing)(id, n);
}
function render(move = true) {
  const [title, tab, html, colour, pic] = pageOf(), head = document.querySelector('header');
  head.classList.toggle('lit', !!colour); head.style.setProperty('--hc', colour || ''); if (lastPic !== (pic || '')) $('art').innerHTML = lastPic = pic || ''; dragging = false;
  main.innerHTML = html; $('title').innerHTML = title; document.title = $('title').textContent + ' · MathVerse Papers';
  document.querySelectorAll('nav a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if ($('lab')) drawLab();
  closeBoth(); main.classList.toggle('two', !!$('duo')); if ($('duo')) openShown();
  main.classList.toggle('wide', !!$('qq')); if ($('qq')) openQ(); if (openId && main.querySelector('.pp[open]')) fillGrid(openId);
  clearInterval(ticker); if ($('clock')) { tick(); ticker = setInterval(tick, 250); }
  if (move) { scrollTo(0, 0); $('title').focus({ preventScroll: true });
    const row = location.hash.startsWith('#/paper/') && main.querySelector('.pp[open]'); if (row) { row.scrollIntoView({ block: 'center' }); row.firstElementChild.focus({ preventScroll: true }); } }
}
main.addEventListener('toggle', e => { const id = e.target.dataset.paper; if (id && e.target.isConnected) { if (e.target.open) { openId = id; fillGrid(id); } else if (openId === id) openId = null; } }, true);
main.addEventListener('click', e => { const a = e.target.closest('a.sheet'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); render(); } });
addEventListener('hashchange', () => { picked = null; render(); });
document.addEventListener('change', async e => {
  if (e.target.dataset.put) return putFile(e.target);
  if ('add' in e.target.dataset) {
    const n = await addFiles([...e.target.files]).catch(() => -1); if (location.hash.length < 3 || location.hash.startsWith('#/paper')) render(false);
    if ($('adding') && n < 1) $('adding').textContent = n ? 'This device ran out of space, so not every file was added.' : 'No P1 papers found. File names need the session, year and paper number, like 9709_s24_qp_11.pdf.';
    if (n > 0) burst(n + ' files added'); return;
  }
  const id = e.target.dataset.score; if (!id) return;
  if (e.target.value === '') setRec(id, { score: null, done: false });
  else { const n = Math.min(75, Math.max(0, Math.round(+e.target.value) || 0)); e.target.value = n; touchDay(); setRec(id, { score: n, done: true }); burst(n >= 60 ? 'Great score!' : 'Score saved'); }
  const tag = e.target.closest('.pp')?.querySelector('.tag'); if (tag) tag.textContent = scoreTag(id);
  if ($('nd')) { const box = document.createElement('div'); box.innerHTML = pages.progress()[2]; for (const k of ['nd', 'na']) $(k).textContent = box.querySelector('#' + k).textContent; }
});
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id === 'src') { const v = String(new FormData(e.target).get('u') || '').trim(); if (v && !cleanSource(v)) { $('srcmsg').textContent = 'Please use a full address that starts with https://'; return; } setSource(v); render(false); return; }
  const t = String(new FormData(e.target).get('t') || '').trim(); if (!t) return;
  S.own.push({ id: 'own' + Date.now(), title: t, code: '', marks: 75, own: true }); save(); render(false); main.querySelector('#own input').focus();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, T = S.timer;
  if (d.start) {
    if (T && left() > 0) { if (T.id === d.start) return go('#/timer'); if (!confirm('A timer is already running. Start a new one?')) return; }
    S.timer = { id: d.start, end: Date.now() + 110 * 6e4 }; save(); go('#/timer');
  }
  if (d.pz) { const v = duo.find(x => x.k === b.closest('.pane').dataset.pane); if (v) { const at = v.roll.scrollTop / v.roll.scrollHeight; v.zoom = Math.min(3, Math.max(1, v.zoom + d.pz * .5)); drawPane(v); v.roll.scrollTop = at * v.roll.scrollHeight; } }
  if (d.side) showSide(d.side);
  if ('check' in d) showAnswer(b).catch(() => { b.textContent = 'Could not open the mark scheme'; });
  if (d.qmark) setMark(b);
  if ('big' in d) { const on = $('qq').classList.toggle('huge'); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Make it smaller' : 'Make it bigger'; }
  if (d.get) download(location.hash.split('/')[2], d.get);
  if (d.opt && picked === null) {
    const [, , id, n] = location.hash.split('/'), i = Math.max(0, (parseInt(n, 10) || 1) - 1); picked = +d.opt; touchDay();
    if (picked === 0) { S.qs[id + i] = 1; run++; burst(run > 1 ? run + ' in a row!' : CHEER[i % 5]); if (navigator.vibrate) navigator.vibrate(30); } else run = 0;
    save(); render(false); $('ans').focus({ preventScroll: true }); $('ans').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  if ('any' in d) { const all = TOPICS.flatMap(t => t.qs.map((q, i) => [t.id, i])), rest = all.filter(([t, i]) => !S.qs[t + i]), pool = rest.length ? rest : all, [t, i] = pool[Math.floor(Math.random() * pool.length)]; delete orders[t + i]; picked = null; go('#/topic/' + t + '/' + (i + 1)); }
  if ('pause' in d && T) { if (T.paused != null) { T.end = Date.now() + T.paused; delete T.paused; } else T.paused = left(); save(); render(false); main.querySelector('[data-pause]')?.focus(); }
  if ('extra' in d && T) { const x = 27.5 * 6e4; T.extra = true; T.end += x; if (T.paused != null) T.paused += x; save(); render(false); }
  if ('finish' in d && T) { S.timer = null; if (paper(T.id)) setRec(T.id, { done: true }); save(); go('#/paper/' + T.id); }
  if ('cancel' in d && T && confirm('Cancel this timer?')) { S.timer = null; save(); go('#/paper/' + T.id); }
  if (d.del && confirm('Remove this paper and its score?')) { S.own = S.own.filter(p => p.id !== d.del); delete S.papers[d.del]; save(); render(false); }
  if ('wipe' in d && confirm('Remove these papers from the app? The originals on your device stay where they are.')) caches.delete('mvmine').then(() => { mine.clear(); for (const k in packs) delete packs[k]; render(false); });
  if ('reset' in d && confirm('Delete all your scores and progress on this device? This cannot be undone.')) { S = blank(); save(); render(); }
});
sourceFromLink(); render(false);
fetch('papers.json').then(x => x.json()).then(x => { FILENAMES = x; }).catch(() => {}); // standard names are worked out if this can't load
if ('caches' in window) caches.open('mvmine').then(c => c.keys()).then(k => { for (const x of k) mine.add(x.url.split('/').pop().replace('.pdf', '')); if (k.length && /^(#\/(papers?\b.*)?)?$/.test(location.hash)) render(false); }).catch(() => {});
const sp = $('splash');
let seen = false; try { seen = sessionStorage.getItem('sp'); sessionStorage.setItem('sp', 1); } catch (e) {}
if (seen) sp.remove(); else setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 500); }, 1700);
/* A new version loads by itself, but never while someone is in a question, a quiz, a paper or the timer, or is typing or adding files */
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let fresh = false, reg = null;
  const swap = () => { if (!fresh || !/^(#\/(papers?|topics|progress|about)?(\/.*)?)?$/.test(location.hash) || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) || adding) return; fresh = false; if (openId && /^(#\/(papers?.*)?)?$/.test(location.hash)) history.replaceState(null, '', '#/paper/' + openId); location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { fresh = true; swap(); } });
  addEventListener('hashchange', swap); document.addEventListener('focusout', () => setTimeout(swap, 300));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { reg?.update().catch(() => {}); swap(); } });
  navigator.serviceWorker.register('sw.js').then(x => { reg = x; }).catch(() => {});
}
