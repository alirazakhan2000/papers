/* Interactive graphs, one per topic. Every value has a slider, and can also be dragged on the graph.
   v = view [x min, x max, y min, y max]; s = values; sl = sliders [key, label, min, max, step]. */
const LW = 320, LH = 250, f2 = n => String(Math.round(n * 100) / 100).replace('-', '−');
const sign = (n, t = '') => (n < 0 ? ' − ' : ' + ') + f2(Math.abs(n)) + t;
const inside = (p, n) => n === 0 ? 'x' : n > 0 ? `(x − ${f2(n)})` : `(x + ${f2(-n)})`;
const X = (l, x) => (x - l.v[0]) / (l.v[1] - l.v[0]) * LW, Y = (l, y) => LH - (y - l.v[2]) / (l.v[3] - l.v[2]) * LH;
const P = (l, x, y) => X(l, x).toFixed(1) + ' ' + Y(l, y).toFixed(1);
const curve = (l, f, a = l.v[0], b = l.v[1]) => { let d = ''; for (let i = 0; i <= 120; i++) { const x = a + (b - a) * i / 120, y = Math.max(-1e3, Math.min(1e3, f(x))); d += (i ? 'L' : 'M') + P(l, x, y); } return d; };
const line = (l, x1, y1, x2, y2, c = 'l2') => `<path class="${c}" d="M${P(l, x1, y1)}L${P(l, x2, y2)}"/>`;
const knob = (l, x, y) => `<circle class="halo" cx="${X(l, x)}" cy="${Y(l, y)}" r="20"/><circle class="knob" cx="${X(l, x)}" cy="${Y(l, y)}" r="10"/>`;
const axes = l => { let d = ''; for (let x = Math.ceil(l.v[0]); x <= l.v[1]; x++) d += `M${P(l, x, l.v[2])}L${P(l, x, l.v[3])}`; const st = l.v[3] - l.v[2] > 20 ? 2 : 1; for (let y = Math.ceil(l.v[2] / st) * st; y <= l.v[3]; y += st) d += `M${P(l, l.v[0], y)}L${P(l, l.v[1], y)}`; return `<path class="gr" d="${d}"/>` + line(l, l.v[0], 0, l.v[1], 0, 'axl') + line(l, 0, l.v[2], 0, l.v[3], 'axl'); };
const cub = x => x * x * x / 4 - 1.5 * x + 1, dcub = x => .75 * x * x - 1.5, base = x => x * x * x / 2 - 1.5 * x;
const angle = (x, y) => { let a = Math.atan2(y, x); return a < 0 ? a + 2 * Math.PI : a; };

const choose = (n, r) => { let c = 1; for (let i = 1; i <= r; i++) c = c * (n - r + i) / i; return c; };
const axl = l => line(l, l.v[0], 0, l.v[1], 0, 'axl');

const LABS = {
  quadratics: { v: [-6, 6, -5, 6], s: { a: 1, p: 1, q: -2 }, tip: 'Drag the turning point. Can you make the roots disappear?',
    sl: [['a', 'Steepness a', -2, 2, .5], ['p', 'Left or right p', -4, 4, .5], ['q', 'Up or down q', -4, 5, .5]],
    drag(s, x, y) { s.p = x; s.q = y; },
    draw(l, s) { return axes(l) + `<path class="l1" d="${curve(l, x => s.a * (x - s.p) ** 2 + s.q)}"/>` + knob(l, s.p, s.q); },
    say(s) { const r = s.a === 0 ? null : -s.q / s.a, k = s.a === 1 ? '' : s.a === -1 ? '−' : f2(s.a);
      if (s.a === 0) return ['y = ' + f2(s.q), 'With a = 0 it is only a straight line.'];
      return ['y = ' + k + inside('x', s.p) + '^{2}' + (s.q ? sign(s.q) : ''), r > 0 ? `Two real roots: x = ${f2(s.p - Math.sqrt(r))} and x = ${f2(s.p + Math.sqrt(r))}` : r === 0 ? `Equal roots: x = ${f2(s.p)}` : 'No real roots. It never meets the x-axis.']; } },
  functions: { v: [-6, 6, -6, 6], s: { a: 1, h: 2, k: 1 }, tip: 'Drag the graph around. The dashed curve is y = f(x).',
    sl: [['a', 'Stretch', -2, 2, .5], ['h', 'Left or right', -4, 4, .5], ['k', 'Up or down', -4, 4, .5]],
    drag(s, x, y) { s.h = x; s.k = y; },
    draw(l, s) { return axes(l) + `<path class="l3" d="${curve(l, base)}"/><path class="l1" d="${curve(l, x => s.a * base(x - s.h) + s.k)}"/>` + knob(l, s.h, s.k); },
    say(s) { const arg = s.h === 0 ? 'x' : s.h > 0 ? 'x − ' + f2(s.h) : 'x + ' + f2(-s.h), t = [];
      if (s.a < 0) t.push('reflect in the x-axis'); if (Math.abs(s.a) !== 1) t.push(`stretch vertically by factor ${f2(Math.abs(s.a))}`);
      if (s.h) t.push(`move ${f2(Math.abs(s.h))} ${s.h > 0 ? 'right' : 'left'}`); if (s.k) t.push(`move ${f2(Math.abs(s.k))} ${s.k > 0 ? 'up' : 'down'}`);
      const w = t.join(', then ');
      return ['y = ' + (s.a === 1 ? '' : s.a === -1 ? '−' : f2(s.a)) + `f(${arg})` + (s.k ? sign(s.k) : ''), w ? w[0].toUpperCase() + w.slice(1) + '.' : 'No change yet.']; } },
  coordinate: { v: [-8, 8, -6.25, 6.25], s: { t: 53 }, tip: 'Drag the point around the circle x^{2} + y^{2} = 25.',
    sl: [['t', 'Position', 0, 359, 1]],
    drag(s, x, y) { s.t = angle(x, y) * 180 / Math.PI; },
    draw(l, s) { const t = s.t * Math.PI / 180, x = 5 * Math.cos(t), y = 5 * Math.sin(t), dx = -Math.sin(t) * 20, dy = Math.cos(t) * 20; return axes(l) + `<circle class="l1" cx="${X(l, 0)}" cy="${Y(l, 0)}" r="${X(l, 5) - X(l, 0)}"/>` + line(l, 0, 0, x, y, 'l3') + line(l, x - dx, y - dy, x + dx, y + dy) + knob(l, x, y); },
    say(s) { const t = s.t * Math.PI / 180, x = 5 * Math.cos(t), y = 5 * Math.sin(t), g = v => Math.abs(v) < .005;
      return [`Point (${f2(x)}, ${f2(y)})`, g(x) ? 'The radius is vertical, so the tangent is flat: gradient 0.' : g(y) ? 'The radius is flat, so the tangent is vertical.' : `Radius gradient ${f2(y / x)}, tangent gradient ${f2(-x / y)}. They always multiply to −1.`]; } },
  circular: { v: [-6.4, 6.4, -5, 5], s: { r: 4, a: 1 }, tip: 'Drag the corner to open and close the sector.',
    sl: [['a', 'Angle (radians)', .1, 6.2, .1], ['r', 'Radius', 1, 4.8, .1]],
    drag(s, x, y) { s.a = angle(x, y); s.r = Math.hypot(x, y); },
    draw(l, s) { const px = s.r * Math.cos(s.a), py = s.r * Math.sin(s.a), R = X(l, s.r) - X(l, 0); return `<path class="fill" d="M${P(l, 0, 0)}L${P(l, s.r, 0)}A${R} ${R} 0 ${s.a > Math.PI ? 1 : 0} 0 ${P(l, px, py)}Z"/><path class="l2" d="M${P(l, s.r, 0)}A${R} ${R} 0 ${s.a > Math.PI ? 1 : 0} 0 ${P(l, px, py)}"/>` + line(l, 0, 0, s.r, 0, 'l1') + line(l, 0, 0, px, py, 'l1') + knob(l, px, py); },
    say(s) { return [`r = ${f2(s.r)}, θ = ${f2(s.a)} rad`, `Arc rθ = ${f2(s.r * s.a)}. Area [[1|2]]r^{2}θ = ${f2(s.r * s.r * s.a / 2)}.`]; } },
  trigonometry: { v: [-1.6, 1.6, -1.25, 1.25], s: { t: 30 }, tip: 'Drag the point around the circle and watch sin, cos and tan.',
    sl: [['t', 'Angle (degrees)', 0, 360, 1]],
    drag(s, x, y) { s.t = angle(x, y) * 180 / Math.PI; },
    draw(l, s) { const t = s.t * Math.PI / 180, x = Math.cos(t), y = Math.sin(t); return axes(l) + `<circle class="l3 solid" cx="${X(l, 0)}" cy="${Y(l, 0)}" r="${X(l, 1) - X(l, 0)}"/>` + line(l, 0, 0, x, y, 'l1') + line(l, x, 0, x, y, 'l2') + line(l, 0, 0, x, 0, 'l4') + knob(l, x, y); },
    say(s) { const t = s.t * Math.PI / 180, c = Math.cos(t), q = ['All positive here.', 'Only sin is positive here.', 'Only tan is positive here.', 'Only cos is positive here.'];
      return [`θ = ${f2(s.t)}°`, `sin ${f2(Math.sin(t))}, cos ${f2(c)}, tan ${Math.abs(c) < 1e-9 ? 'undefined' : f2(Math.tan(t))}. ${s.t % 90 ? q[Math.floor(s.t / 90)] : 'On an axis.'}`]; } },
  binomial: { v: [-4.2, 4.2, -6.7, .7], s: { n: 4, r: 2 }, tab: 'Pascal’s triangle', tip: 'Drag to any number. Each one is the sum of the two above it.',
    sl: [['n', 'Power n', 0, 6, 1], ['r', 'Position r', 0, 6, 1]],
    drag(s, x, y) { s.n = Math.max(0, Math.min(6, Math.round(-y))); s.r = Math.max(0, Math.min(s.n, x + s.n / 2)); },
    fix(s, key) { if (s.r > s.n) { if (key === 'r') s.n = s.r; else s.r = s.n; } },
    draw(l, s) { let d = ''; for (let n = 0; n < 7; n++) for (let r = 0; r <= n; r++) { const on = n === s.n && r === s.r, up = n === s.n - 1 && (r === s.r || r === s.r - 1), x = X(l, r - n / 2), y = Y(l, -n); d += `<circle class="cell${on ? ' on' : up ? ' up' : ''}" cx="${x}" cy="${y}" r="15"/><text class="num${on ? ' on' : up ? ' up' : ''}" x="${x}" y="${y + 5}">${choose(n, r)}</text>`; } return d; },
    say({ n, r }) { const c = choose(n, r), pw = (v, k) => k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`, t = pw('a', n - r) + pw('b', r);
      return [`^{${n}}C_{${r}} = ${c}`, `${n < 2 ? '(a + b)' + (n ? '' : '^{0}') : `(a + b)^{${n}}`} has the term ${c === 1 && t ? '' : c}${t}.${r > 0 && r < n ? ` ${c} = ${choose(n - 1, r - 1)} + ${choose(n - 1, r)}.` : ''}`]; } },
  apgp: { v: [0, 8, -5, 11], s: { d: .5, r: .7 }, tip: 'Orange bars are the AP and blue bars are the GP. Both start at 4. Drag either dot.',
    sl: [['d', 'AP difference d', -1, 1, .1], ['r', 'GP ratio r', -1.2, 1.2, .1]],
    drag(s, x, y, first) { if (first) s.pick = x > 4 ? 'd' : 'r'; if (s.pick === 'd') s.d = (y - 4) / 7; else s.r = y / 4; },
    draw(l, s) { let d = axl(l); const bar = (c, x, h) => { h = Math.max(-5, Math.min(11, h)); d += `<rect class="${c}" x="${X(l, x)}" y="${Y(l, Math.max(0, h))}" width="${LW * .045}" height="${Math.max(1, Math.abs(Y(l, 0) - Y(l, h)))}" rx="2"/>`; };
      for (let i = 0; i < 8; i++) { bar('barn', i + .12, 4 + s.d * i); bar('bar1', i + .52, 4 * s.r ** i); } return d + knob(l, 1.7, 4 * s.r) + knob(l, 7.3, 4 + 7 * s.d); },
    say(s) { const four = f => [0, 1, 2, 3].map(i => f2(f(i))).join(', ') + ', …'; return ['AP: ' + four(i => 4 + s.d * i), `GP: ${four(i => 4 * s.r ** i)} ${Math.abs(s.r) < 1 ? `Its sum to infinity is 4 ÷ (1 ${s.r < 0 ? '+' : '−'} ${f2(Math.abs(s.r))}) = ${f2(4 / (1 - s.r))}.` : 'It has no sum to infinity, because |r| is not less than 1.'}`]; } },
  differentiation: { v: [-4, 4, -4, 5], s: { x: -2.5 }, tip: 'Slide the point along the curve. Find where the gradient is 0.',
    sl: [['x', 'Position x', -3.2, 3.2, .1]],
    drag(s, x) { s.x = x; },
    draw(l, s) { const m = dcub(s.x), y = cub(s.x); return axes(l) + `<path class="l1" d="${curve(l, cub)}"/>` + line(l, s.x - 8, y - 8 * m, s.x + 8, y + 8 * m) + knob(l, s.x, y); },
    say(s) { const m = dcub(s.x); return [`Gradient = ${f2(m)}`, Math.abs(m) < .1 ? (s.x < 0 ? 'Very nearly flat. This is the maximum point.' : 'Very nearly flat. This is the minimum point.') : m > 0 ? 'The curve is going up, so the gradient is positive.' : 'The curve is going down, so the gradient is negative.']; } },
  integration: { v: [-1, 7, -1, 10], s: { a: 1, b: 4 }, tip: 'Drag either edge to change the area under y = 6x − x^{2}.',
    sl: [['a', 'From', 0, 6, .1], ['b', 'To', 0, 6, .1]],
    drag(s, x, y, first) { if (first) s.pick = Math.abs(x - s.a) < Math.abs(x - s.b) || (s.a === s.b && x < s.a) ? 'a' : 'b'; s[s.pick] = x; },
    fix(s, key) { if (s.a > s.b) { if ((key || s.pick) === 'a') s.a = s.b; else s.b = s.a; } },
    draw(l, s) { const g = x => 6 * x - x * x; return axes(l) + `<path class="fill" d="${curve(l, g, s.a, s.b)}L${P(l, s.b, 0)}L${P(l, s.a, 0)}Z"/><path class="l1" d="${curve(l, g)}"/>` + line(l, s.a, 0, s.a, g(s.a)) + line(l, s.b, 0, s.b, g(s.b)) + knob(l, s.a, 0) + knob(l, s.b, 0); },
    say(s) { const F = x => 3 * x * x - x ** 3 / 3; return [`Area = ${f2(F(s.b) - F(s.a))}`, `From x = ${f2(s.a)} to x = ${f2(s.b)}, using 3x^{2} − [[x^{3}|3]].`]; } }
};
