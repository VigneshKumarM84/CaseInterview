const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../src/aptitude-questions.js');

/* Ages, clocks & calendars, area & volume, equations & inequalities, and data sufficiency.
   Every answer is re-derived here from the question's `inputs` alone, with its own arithmetic (dates through Date, clock times through the
   angle of each hand, quadratics through the formula, inequalities and data sufficiency by brute force), never through the generator's code. */
const TOPICS = ['ages', 'clocks', 'mensuration', 'algebra', 'ds'];
const FIVE = new Set(['alg-compare', 'ds-linear', 'ds-ages', 'ds-money', 'ds-rank', 'ds-parity', 'ds-mixture', 'ds-speed', 'ds-remainder', 'ds-order']);
const DS_OPTIONS = ['Statement I alone is sufficient, but II alone is not', 'Statement II alone is sufficient, but I alone is not', 'Either statement alone is sufficient', 'Both statements together are needed', 'The statements together are not sufficient'];
const CMP_OPTIONS = ['x > y', 'x < y', 'x ≥ y', 'x ≤ y', 'x = y or the relationship cannot be established'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const NOISE = /NaN|undefined|Infinity|null|\[object|\d\.\d{3,}|e[+-]\d/;
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const rnd = x => Math.round(x * 100) / 100;
const PI = 22 / 7;

function each(fn, { seeds = 40, topics = TOPICS } = {}) {
  for (const topic of topics) for (const level of A.LEVEL_IDS) for (const kind of new Set(A.KINDS[topic][level])) for (let s = 1; s <= seeds; s++) fn(A.generate(topic, level, A.rng(s * 6151 + kind.length * 37 + level.length), kind), topic, level, kind, s);
}
const where = (q, s) => `${q.topic}/${q.level}/${q.kind} seed ${s}: ${q.prompt}\n${q.options.join(' | ')}`;

/* ---- helpers that turn a displayed answer back into a number ---- */
function shown(display) {
  let m;
  if ((m = display.match(/^(\d+) h (\d+) min$/))) return Number(m[1]) * 60 + Number(m[2]);
  if ((m = display.match(/^([\d,.]+) hours?$/))) return Number(m[1].replace(/,/g, '')) * 60;
  if ((m = display.match(/^([\d,.]+) minutes$/))) return Number(m[1].replace(/,/g, ''));
  if (display === 'No change') return 0;
  const n = Number(display.replace(/,/g, '').match(/-?\d+(\.\d+)?/)[0]);
  return /% decrease/.test(display) ? -n : n;
}
const mixed = (n, d) => { const g = gcd(n, d); n /= g; d /= g; const w = Math.floor(n / d), r = n - w * d; return r === 0 ? String(w) : w === 0 ? `${r}/${d}` : `${w} ${r}/${d}`; };
const clock12 = min => { min = ((min % 1440) + 1440) % 1440; const h = Math.floor(min / 60); return `${h % 12 || 12}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const weekday = (y, m, d) => DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
const isLeap = y => new Date(Date.UTC(y, 1, 29)).getUTCDate() === 29;

/* ---- independent solvers: each returns a number (compared after rounding to 2 dp) or the exact displayed text ---- */
const reverse = n => Number(String(n).split('').reverse().join(''));
const hands = (h, mi) => { const a = Math.abs((h % 12) * 30 + mi * 0.5 - mi * 6) % 360; return a > 180 ? 360 - a : a; };
/* Which of the 660 elevenths of a minute after h o'clock puts the minute hand `want` degrees ahead of the hour hand? Angles are kept in 1/22 degree. */
function whenHands(type, h) {
  const wants = { coincide: [0], opposite: [180], right: [90, 270] }[type];
  for (let N = 1; N < 660; N++) {
    const gap22 = 12 * N - (660 * (h % 12) + N);            // 22 × (minute hand − hour hand) at N/11 minutes
    if (wants.some(w => (((gap22 - 22 * w) % 7920) + 7920) % 7920 === 0)) return N;
  }
  return null;
}
const countHands = (type, a, b) => { let c = 0; for (const g of { coincide: [0], opposite: [180], right: [90, 270] }[type]) c += Math.ceil((5.5 * b - g) / 360 - 1e-9) - Math.ceil((5.5 * a - g) / 360 - 1e-9); return c; };
const pcts = shape => ({ rect: c => (1 + c[0] / 100) * (1 + c[1] / 100), circle: c => (1 + c[0] / 100) ** 2, square: c => (1 + c[0] / 100) ** 2, cube: c => (1 + c[0] / 100) ** 3, cylinder: c => (1 + c[0] / 100) ** 2 * (1 + c[2] / 100), cuboid: c => c.reduce((p, x) => p * (1 + x / 100), 1) })[shape];
const vol = (s, d) => s === 'sphere' ? 4 / 3 * Math.PI * d[0] ** 3 : s === 'cylinder' ? Math.PI * d[0] ** 2 * d[1] : Math.PI * d[0] ** 2 * d[1] / 3;
const rootsOf = (a, b, c) => { const D = b * b - 4 * a * c; assert(D >= 0 && Number.isInteger(Math.sqrt(D)) , 'real rational roots'); return [(-b + Math.sqrt(D)) / (2 * a), (-b - Math.sqrt(D)) / (2 * a)]; };
const holdsOp = (op, v, c) => op === '<' ? v < c : op === '≤' ? v <= c : op === '>' ? v > c : v >= c;

const SOLVE = {
  'age-sum-ratio': i => i.S * (i.ask === 'older' ? i.p : i.q) / (i.p + i.q),
  'age-diff-times': i => i.ask === 'younger' ? i.d / (i.k - 1) : i.k * i.d / (i.k - 1),
  'age-ratio-years': i => { for (let x = 1; x < 120; x++) if ((i.a * x + i.dir * i.n) * i.d === (i.b * x + i.dir * i.n) * i.c) return (i.ask === 'younger' ? i.a : i.b) * x; },
  'age-sum-years': i => { for (let y = 1; y < i.S; y++) if (i.S - y + i.n === i.k * (y + i.n)) return i.ask === 'A' ? i.S - y : y; },
  'age-ago-future': i => { const found = []; for (let s = i.x + 1; s < 100; s++) for (let f = s + 1; f < 150; f++) if (f - i.x === i.k * (s - i.x) && f + i.y === i.m * (s + i.y)) found.push([f, s]); assert.equal(found.length, 1); return found[0][i.ask === 'father' ? 0 : 1]; },
  'age-three': i => {
    const sols = [];
    for (let b = 1; b < 120; b++) {
      let a, c;
      if (i.t === 1) { a = b + i.d; c = b * i.q / i.p; if (!Number.isInteger(c) || a + b + c !== i.T) continue; }
      else if (i.t === 2) { a = 2 * b; c = b + i.d; if (a + b + c !== 3 * i.avg) continue; }
      else { a = b * i.p / i.q; c = b - i.rr; if (!Number.isInteger(a) || c < 1 || a + b + c + 3 * i.n !== i.T) continue; }
      sols.push({ A: a, B: b, C: c });
    }
    assert.equal(sols.length, 1); return sols[0][i.ask];
  },
  'age-family': i => i.v === 'youngest' ? (i.n * i.a - i.y) / (i.n - 1) - i.y : i.v === 'leaves' ? i.n * i.a - (i.n - 1) * i.b : i.v === 'husband' ? 3 * (i.avg1 + i.n1) - 2 * (i.avg2 + i.n2) : (i.n * (i.a + i.t) + i.t) / (i.n + 1),
  'age-digits': i => { const f = []; for (let a = 10; a < 100; a++) { const s = reverse(a); if (s >= 10 && String(a)[1] !== '0' && a - s === i.D && a + i.n === i.m * (s + i.n)) f.push(a); } assert.equal(f.length, 1); return f[0]; },
  'clk-angle': i => hands(i.h, i.m),
  'clk-days-after': i => DAYS[new Date(Date.UTC(i.y, i.mo - 1, i.d + (i.back ? -i.N : i.N))).getUTCDay()],
  'clk-odd-days': i => {
    if (i.t === 'century') return ((Date.UTC(1601 + 100 * i.c, 0, 1) - Date.UTC(1601, 0, 1)) / 864e5) % 7;
    if (i.t === 'years') return (i.x + 2 * i.y) % 7;
    return ((Date.UTC(i.y2, 11, 31) - Date.UTC(i.y1, 0, 1)) / 864e5 + 1) % 7;
  },
  'clk-when': i => `${mixed(whenHands(i.type, i.h), 11)} minutes past ${i.h}`,
  'clk-date-dow': i => weekday(i.y, i.mo, i.d),
  'clk-gain-loss': i => { const T = i.start + (i.shown - i.start) * 60 * i.b / (60 * i.b + (i.gain ? i.a : -i.a)); assert(Number.isInteger(T)); return clock12(T); },
  'clk-same-calendar': i => { for (let y = i.Y + 1; y < 2100; y++) if (isLeap(y) === isLeap(i.Y) && weekday(y, 1, 1) === weekday(i.Y, 1, 1)) return String(y); },
  'clk-times-day': i => countHands(i.type, i.a, i.b),
  'clk-mirror': i => { const t = ((12 * 60 - (i.h * 60 + i.m)) % 720 + 720) % 720; return `${Math.floor(t / 60) || 12}:${String(t % 60).padStart(2, '0')}`; },
  'clk-dow-century': i => weekday(i.O, i.mo, i.d),
  'mens-rect': i => i.t === 'area' ? i.l * i.w : i.t === 'perimeter' ? 2 * (i.l + i.w) : 2 * (i.l + i.A / i.l),
  'mens-square': i => i.t === 'p2a' ? i.s * i.s : i.t === 'a2p' ? 4 * i.s : (i.L + i.W) / 2,
  'mens-circle': i => i.t === 'area' ? PI * i.rad ** 2 : i.t === 'circ' ? 2 * PI * i.rad : i.t === 'c2a' ? PI * (i.C / (2 * PI)) ** 2 : i.dist * 100 / (2 * PI * i.rad),
  'mens-cuboid': i => ({ volume: () => i.l * i.b * i.h, height: () => i.V / (i.l * i.b), litres: () => i.L * i.B * i.H * 1000, tsa: () => 2 * (i.l * i.b + i.b * i.h + i.h * i.l), cubes: () => Math.round(i.a / i.s) * Math.round(i.c / i.s) * Math.round(i.d / i.s) })[i.t](),
  'mens-path': i => { const a = i.t === 'outside' ? (i.L + 2 * i.w) * (i.W + 2 * i.w) - i.L * i.W : i.t === 'inside' ? i.L * i.W - (i.L - 2 * i.w) * (i.W - 2 * i.w) : i.L * i.w + i.W * i.w - i.w * i.w; return i.rate ? a * i.rate : a; },
  'mens-solid': i => {
    const r = i.rad, h = i.h, l = Math.sqrt(r * r + (h || 0) * (h || 0));
    return { cylinder: { volume: PI * r * r * h, 'curved surface area': 2 * PI * r * h, 'total surface area': 2 * PI * r * (r + h) }, cone: { volume: PI * r * r * h / 3, 'curved surface area': PI * r * l, 'total surface area': PI * r * (l + r) },
      sphere: { volume: 4 / 3 * PI * r ** 3, 'surface area': 4 * PI * r * r }, hemisphere: { volume: 2 / 3 * PI * r ** 3, 'curved surface area': 2 * PI * r * r, 'total surface area': 3 * PI * r * r } }[i.shape][i.ask];
  },
  'mens-recast': i => vol(i.big[0], i.big[1]) / vol(i.small[0], i.small[1]),
  'mens-percent': i => (pcts(i.shape)(i.ch) - 1) * 100,
  'mens-tank': i => { const V = i.cyl ? PI * i.rad ** 2 * i.h : i.l * i.b * i.H; return V * 1000 * (1 - i.part) / i.Rm; },
  'mens-cost': i => {
    if (i.v === 'room') return (2 * (i.l + i.b) * i.h - (2 + 1.5 * i.k) + (i.withCeiling ? i.l * i.b : 0)) * i.rate;
    if (i.v === 'fence') return ((i.threeSides ? i.l + 2 * i.b : 2 * (i.l + i.b)) - i.gate) * i.rows * i.rate;
    const R = i.rad + i.w; return i.fence ? 2 * PI * R * i.rate : PI * (R * R - i.rad * i.rad) * i.rate;
  },
  'mens-sector': i => { const r = i.l * i.theta / 360, h = Math.sqrt(i.l * i.l - r * r); return { radius: r, height: h, volume: PI * r * r * h / 3, 'curved surface': PI * r * i.l }[i.ask]; },
  'mens-composite': i => {
    const r = i.rad, h = i.h, l = Math.sqrt(r * r + h * h);
    return i.kind === 'cylinder' ? (i.ask === 'volume' ? PI * r * r * h + 2 / 3 * PI * r ** 3 : 2 * PI * r * h + PI * r * r + 2 * PI * r * r) : (i.ask === 'volume' ? PI * r * r * h / 3 + 2 / 3 * PI * r ** 3 : PI * r * l + 2 * PI * r * r);
  },
  'alg-linear-word': i => (i.b2 - i.b1) / (i.a1 - i.a2) + i.off,
  'alg-pens': i => { const f = []; for (let p = 1; p < 100; p++) for (let q = 1; q < 100; q++) if (i.a1 * p + i.b1 * q === i.C1 && i.a2 * p + i.b2 * q === i.C2) f.push(i.ask[0] * p + i.ask[1] * q); assert.equal(f.length, 1); return f[0]; },
  'alg-roots': i => {
    const [p, q] = rootsOf(i.a, i.b, i.c);
    switch (i.ask) { case 'sum': return p + q; case 'product': return p * q; case 'sumsq': return p * p + q * q; case 'diffsq': return (p - q) ** 2; case 'cubes': return p ** 3 + q ** 3;
      case 'recip': { let n = p + q, d = p * q; if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); n /= g; d /= g; return (d === 1 ? String(n) : `${n}/${d}`).replace('-', '−'); } }
  },
  'alg-compare': i => {
    const [X, Y] = i.eqs.map(e => rootsOf(e.a, e.b, e.c)), cmp = [];
    for (const x of X) for (const y of Y) cmp.push(Math.abs(x - y) < 1e-9 ? 0 : x > y ? 1 : -1);
    const eq = cmp.some(c => c === 0);
    if (cmp.every(c => c === 0)) return CMP_OPTIONS[4];
    if (cmp.every(c => c > 0)) return CMP_OPTIONS[0]; if (cmp.every(c => c < 0)) return CMP_OPTIONS[1];
    if (eq && cmp.every(c => c >= 0)) return CMP_OPTIONS[2]; if (eq && cmp.every(c => c <= 0)) return CMP_OPTIONS[3];
    return CMP_OPTIONS[4];
  },
  'alg-inequality': i => { let n = 0; for (let x = -400; x <= 400; x++) if (i.conds.every(c => c.k === 'lin' ? holdsOp(c.op, c.a * x + c.b, c.c) : c.k === 'abs' ? holdsOp(c.op, Math.abs(x - c.p), c.c) : c.k === 'quad' ? holdsOp(c.op, x * x - c.s * x + c.pr, 0) : holdsOp(c.op, x * x, c.c))) n++; return n; },
  'alg-three': i => { const f = []; for (let x = 1; x <= 40; x++) for (let y = 1; y <= 40; y++) for (let z = 1; z <= 40; z++) if (i.eqs.every(([p, q, r, s]) => p * x + q * y + r * z === s)) f.push(i.ask[0] * x + i.ask[1] * y + i.ask[2] * z); assert.equal(f.length, 1); return f[0]; },
  'alg-root-cond': i => {
    const found = [];
    for (let k = -3000; k <= 3000; k++) {
      if (i.v === 'ratio' || i.v === 'diff') { const D = i.S * i.S - 4 * k; if (D < 0 || !Number.isInteger(Math.sqrt(D))) continue; const p = (i.S + Math.sqrt(D)) / 2, q = (i.S - Math.sqrt(D)) / 2; if (i.v === 'ratio' ? (p === i.m * q || q === i.m * p) && p !== q : Math.abs(p - q) === i.D) found.push(k); }
      else if (i.v === 'root') { if (i.a * i.a - k * i.a + i.P === 0) found.push(k); }
      else if (i.b * i.b - 4 * i.a * k === 0) found.push(k);
    }
    assert.equal(found.length, 1); return found[0];
  }
};

test('the five topics are in the Quantitative section with a kind for every level', () => {
  assert.deepEqual(TOPICS.map(t => A.topicOf(t).title), ['Ages', 'Clocks & calendars', 'Area & volume', 'Equations & inequalities', 'Data sufficiency']);
  const ids = A.TOPICS.map(t => t.id); assert.equal(new Set(ids).size, ids.length, 'topic ids are unique');
  for (const t of TOPICS) {
    assert.equal(A.topicOf(t).section, 'quant'); assert(A.topicOf(t).tip.length > 30);
    for (const l of A.LEVEL_IDS) assert(A.KINDS[t][l].length >= 1, `${t}/${l}`);
    const core = new Set(['easy', 'medium', 'hard'].flatMap(l => A.KINDS[t][l]));
    for (const l of ['advanced', 'expert']) assert(A.KINDS[t][l].some(k => !core.has(k)), `${t}/${l} has a kind of its own`);
  }
  assert.deepEqual(A.KINDS.ds.easy, ['ds-linear']); assert(A.KINDS.algebra.hard.includes('alg-compare'));
  for (const k of ['age-sum-ratio', 'clk-angle', 'mens-rect', 'alg-linear-word', 'ds-linear']) assert(A.KINDS[TOPICS[['age', 'clk', 'mens', 'alg', 'ds'].indexOf(k.split('-')[0])]].easy.includes(k));
  const all = new Set(TOPICS.flatMap(t => Object.values(A.KINDS[t]).flat()));
  for (const k of all) assert(SOLVE[k] || k.startsWith('ds-'), 'a re-derivation exists for ' + k);
});

test('every kind at every level generates valid, reproducible questions with worked solutions and tips', () => {
  let n = 0;
  each((q, topic, level, kind, s) => {
    n++; const w = where(q, s), want = FIVE.has(kind) ? 5 : 4;
    assert.equal(q.topic, topic); assert.equal(q.kind, kind); assert.equal(q.level, level); assert.equal(q.section, 'quant');
    assert.equal(q.options.length, want, w); assert.equal(new Set(q.options).size, want, 'distinct options: ' + w);
    assert(q.options.every(o => typeof o === 'string' && o.length && !NOISE.test(o)), 'clean options: ' + w);
    assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < want && q.options[q.answer] === q.display, w);
    assert(!NOISE.test(q.prompt), 'clean prompt: ' + w); assert(q.prompt.length > 20 && !/ ,|\s{3,}/.test(q.prompt), w);
    assert(Array.isArray(q.solution) && q.solution.length >= 1 && q.solution.every(x => typeof x === 'string' && x.length && !/NaN|undefined|Infinity|\[object/.test(x)), 'solution: ' + w);
    assert(typeof q.shortcut === 'string' && q.shortcut.length > 20 && !/NaN|undefined/.test(q.shortcut), 'tip: ' + w);
    assert(q.inputs && Object.keys(q.inputs).length >= 1, 'inputs: ' + w);
    assert(!q.options.some(o => o.length > 80), 'options stay short: ' + w);
    assert.deepEqual(q, A.generate(topic, level, A.rng(s * 6151 + kind.length * 37 + level.length), kind), 'reproducible: ' + w);
  });
  assert(n >= 39 * 40, 'swept ' + n);
});

test('every answer matches an independent re-derivation from the question inputs', () => {
  let checked = 0;
  each((q, topic, level, kind, s) => {
    if (kind.startsWith('ds-')) return;
    const w = where(q, s), want = SOLVE[kind](q.inputs); checked++;
    assert(want !== undefined, 'solver found an answer: ' + w);
    if (typeof want === 'number') {
      assert(Number.isFinite(want), w);
      assert(Math.abs(shown(q.display) - rnd(want)) < 1e-9 + 1e-9 * Math.abs(want), `${w}\nshown ${q.display}, re-derived ${want}`);
      assert(Math.abs(q.value - want) < 1e-6 * Math.max(1, Math.abs(want)) || q.value === null, `${w}\nvalue ${q.value} vs ${want}`);
    } else assert.equal(q.display, want, w);
  }, { seeds: 60 });
  assert(checked > 39 * 55 - 400, 'checked ' + checked);
});

test('answers that are not whole numbers are exact or clean to 2 decimal places', () => {
  let nonInt = 0;
  each((q, t, l, kind, s) => {
    if (!['mens-solid', 'mens-sector', 'mens-composite', 'mens-circle', 'clk-angle', 'mens-percent'].includes(kind)) return;
    const want = SOLVE[kind](q.inputs); if (typeof want !== 'number' || Math.abs(want - Math.round(want)) < 1e-6) return; nonInt++;
    assert(Math.abs(rnd(want) - want) < 0.0051 + 1e-9, where(q, s)); assert(/\.\d\d?\b|decimal/.test(q.display + q.prompt), 'rounded answers say so or show 1–2 dp: ' + where(q, s));
  }, { seeds: 80 });
  assert(nonInt > 20, 'non-integer answers occur: ' + nonInt);
});

test('mensuration: π = 22/7 questions use radii that are multiples of 7, and units appear in the options', () => {
  let circles = 0;
  each((q, t, l, kind, s) => {
    if (t !== 'mensuration') return;
    const i = q.inputs;
    if (/π = 22\/7/.test(q.prompt)) { circles++; if (i.rad !== undefined) assert(i.rad % 7 === 0, 'radius is a multiple of 7: ' + where(q, s)); }
    if (/3\.14/.test(q.solution.join(' '))) assert.fail('the worked solution uses 22/7, never 3.14: ' + where(q, s));
    const counting = /How many/.test(q.prompt);
    if (!counting && kind !== 'mens-percent') assert(q.options.every(o => /[a-zA-Z²³₹°]/.test(o)), 'units are shown: ' + where(q, s));
  });
  assert(circles > 30, 'covers many π = 22/7 questions: ' + circles);
});

test('the slant-height trap: cone questions give the vertical height and the right answer uses Pythagoras', () => {
  let cones = 0;
  for (let s = 1; s <= 120; s++) for (const lv of ['hard']) {
    const q = A.generate('mensuration', lv, A.rng(s * 31 + 5), 'mens-solid');
    if (q.inputs.shape !== 'cone' || q.inputs.ask === 'volume') continue; cones++;
    const { rad, h } = q.inputs, l = Math.sqrt(rad * rad + h * h); assert(Number.isInteger(l), 'the slant height is a whole number');
    const trap = (q.inputs.ask === 'curved surface area' ? PI * rad * h : PI * rad * (h + rad)); assert(q.options.some(o => Math.abs(shown(o) - rnd(trap)) < 0.011), 'the wrong-height option is offered');
  }
  assert(cones > 3, 'cone surface questions occur: ' + cones);
});

test('clocks: hands, coincidence times, mirror times and counts are derived from the hands themselves', () => {
  let when = 0, angles = new Set(), counts = { coincide: new Set(), opposite: new Set(), right: new Set() };
  for (let s = 1; s <= 150; s++) {
    const w = A.generate('clocks', 'hard', A.rng(s * 5 + 1), 'clk-when'); when++;
    const N = whenHands(w.inputs.type, w.inputs.h), m = N / 11; // minute-hand angle 6m, hour-hand angle 30h + m/2
    const h = w.inputs.h % 12, gap = ((6 * m - (30 * h + m / 2)) % 360 + 360) % 360;
    assert(w.inputs.type === 'coincide' ? Math.abs(gap) < 1e-9 || Math.abs(gap - 360) < 1e-9 : w.inputs.type === 'opposite' ? Math.abs(gap - 180) < 1e-9 : Math.abs(gap - 90) < 1e-9 || Math.abs(gap - 270) < 1e-9, `${w.prompt}: hands ${gap}°`);
    assert(m > 0 && m < 60, 'the time lies inside the hour');
    assert(w.options.some(o => /\d.*minutes past/.test(o)) && w.options.every(o => new RegExp(`past ${w.inputs.h}$`).test(o)), w.options.join('|'));
    const a = A.generate('clocks', 'easy', A.rng(s), 'clk-angle'); angles.add(a.display);
    const c = A.generate('clocks', 'expert', A.rng(s * 3), 'clk-times-day'); counts[c.inputs.type].add(`${c.inputs.a}-${c.inputs.b}:${c.display}`);
  }
  assert(angles.size > 15, 'many different angles'); for (const t of ['coincide', 'opposite', 'right']) assert(counts[t].size >= 4, t);
  // whole-day and 12-hour facts (the forgetting-the-double-count trap)
  const day = { coincide: 22, opposite: 22, right: 44 }, half = { coincide: 11, opposite: 11, right: 22 }; let seenDay = 0, seenHalf = 0;
  for (let s = 1; s <= 300; s++) { const q = A.generate('clocks', 'expert', A.rng(s * 17 + 3), 'clk-times-day'), i = q.inputs; if (i.a === 0 && i.b === 1440) { seenDay++; assert.equal(shown(q.display), day[i.type], q.prompt); } if (i.a === 0 && i.b === 720) { seenHalf++; assert.equal(shown(q.display), half[i.type], q.prompt); } }
  assert(seenDay > 5 && seenHalf > 5, `day ${seenDay} half ${seenHalf}`);
  for (let h = 1; h <= 11; h++) for (let m = 1; m < 12; m++) { const q = A.generate('clocks', 'expert', A.rng(h * 100 + m), 'clk-mirror'); const { h: hh, m: mm } = q.inputs; const mirrorAngle = (360 - ((hh % 12) * 30 + mm / 2)) % 360, [rh, rm] = q.display.split(':').map(Number); assert(Math.abs((rh % 12) * 30 + rm / 2 - mirrorAngle) < 1e-9 && Math.abs(rm * 6 - (360 - mm * 6) % 360) < 1e-9, `${hh}:${mm} → ${q.display}`); }
});

test('calendars: every day-of-week answer matches Date.UTC, with dates in 1901–2099', () => {
  const kinds = { 'clk-days-after': 'medium', 'clk-date-dow': 'hard', 'clk-dow-century': 'expert', 'clk-same-calendar': 'advanced' }; let n = 0, events = 0;
  for (const [kind, level] of Object.entries(kinds)) for (let s = 1; s <= 250; s++) {
    const q = A.generate('clocks', level, A.rng(s * 977 + 11), kind), i = q.inputs; n++;
    if (kind === 'clk-date-dow') {
      assert(i.y >= 1901 && i.y <= 2099, `year ${i.y}`); assert.equal(q.display, DAYS[new Date(Date.UTC(i.y, i.mo - 1, i.d)).getUTCDay()]); if (/independent|republic|World Cup|Moon|reforms/.test(q.prompt)) events++;
      const odd = q.solution.join(' '); assert(/odd day/.test(odd) && /Total = /.test(odd), 'the odd-days method is shown');
    } else if (kind === 'clk-dow-century') {
      assert(i.K >= 1901 && i.K <= 2099 && i.O >= 1901 && i.O <= 2099, 'both years in range'); assert.equal(q.display, weekday(i.O, i.mo, i.d));
      const dayName = q.prompt.match(/is a (\w+day)\./)[1]; assert.equal(dayName, weekday(i.K, i.mo, i.d), 'the given weekday is right');
    } else if (kind === 'clk-days-after') { assert(i.y >= 2010 && i.y <= 2040); assert.equal(q.prompt.match(/is a (\w+day)\./)[1], weekday(i.y, i.mo, i.d), 'the given weekday is right'); }
    else { assert(i.Y >= 1901 && Number(q.display) <= 2099); assert.equal(isLeap(Number(q.display)), isLeap(i.Y)); assert.equal(weekday(Number(q.display), 1, 1), weekday(i.Y, 1, 1)); for (let y = i.Y + 1; y < Number(q.display); y++) assert(!(isLeap(y) === isLeap(i.Y) && weekday(y, 1, 1) === weekday(i.Y, 1, 1)), 'no earlier match'); }
  }
  assert(n === 1000 && events > 10, `events ${events}`);
  // well-known days
  assert.equal(weekday(1947, 8, 15), 'Friday'); assert.equal(weekday(1950, 1, 26), 'Thursday'); assert.equal(weekday(2000, 1, 1), 'Saturday');
  // the century year 2000 is a leap year, so 100 years spanning it is 6 odd days (not 5)
  let spans = 0; for (let s = 1; s <= 400; s++) { const q = A.generate('clocks', 'expert', A.rng(s * 41 + 2), 'clk-dow-century'), i = q.inputs; if (Math.abs(i.O - i.K) === 100) { spans++; const sgn = i.O > i.K ? 1 : -1; assert.equal(weekday(i.O, i.mo, i.d), DAYS[(DAYS.indexOf(weekday(i.K, i.mo, i.d)) + sgn * 6 + 7) % 7]); } }
  assert(spans > 10, 'century spans occur: ' + spans);
});

test('odd-day questions: centuries, ordinary and leap years', () => {
  const got = {}; for (let s = 1; s <= 400; s++) { const q = A.generate('clocks', 'medium', A.rng(s * 7 + 1), 'clk-odd-days'); if (q.inputs.t === 'century') got[q.inputs.c] = shown(q.display); }
  assert.deepEqual(got, { 1: 5, 2: 3, 3: 1, 4: 0 });
});

test('algebra: quadratic comparison uses the five fixed options and decides by comparing every pair of roots', () => {
  const seen = [0, 0, 0, 0, 0]; let total = 0, fractions = 0, prompts = new Set();
  for (const level of ['hard', 'advanced']) for (let s = 1; s <= 400; s++) {
    const q = A.generate('algebra', level, A.rng(s * 211 + 9), 'alg-compare'), w = where(q, s); total++;
    assert.deepEqual(q.options, CMP_OPTIONS, w); assert.match(q.prompt, /^I\. .+ = 0\nII\. .+ = 0\nCompare x and y\.$/, w);
    const [e1, e2] = q.prompt.split('\n'); assert(/x/.test(e1) && /y/.test(e2) && !/y/.test(e1) && !/x/.test(e2.replace(/Compare x and y/, '')), w);
    seen[q.answer]++; assert.equal(q.options[q.answer], SOLVE['alg-compare'](q.inputs), w); prompts.add(q.prompt);
    for (const e of q.inputs.eqs) { assert(e.a >= 1 && e.a <= 6); if (rootsOf(e.a, e.b, e.c).some(r => !Number.isInteger(r))) fractions++; }
    assert(q.solution.length >= 4 && /Compare every x with every y/.test(q.solution.join(' ')), w);
  }
  assert(seen.every(c => c >= 25), 'all five answers occur: ' + seen); assert(prompts.size >= 390, 'varied equations: ' + prompts.size); assert(fractions > 20, 'simple fractional roots appear: ' + fractions);
  // the rules, spelled out
  const eq = (a, b, c) => ({ a, b, c }), pick = (X, Y) => { const q = SOLVE['alg-compare']({ eqs: [X, Y] }); return CMP_OPTIONS.indexOf(q); };
  assert.equal(pick(eq(1, -7, 12), eq(1, -9, 20)), 3, 'x∈{3,4}, y∈{4,5}: every pair has x ≤ y and 4 = 4 → x ≤ y');
});

test('quadratic comparison rule examples', () => {
  const pick = (X, Y) => CMP_OPTIONS.indexOf(SOLVE['alg-compare']({ eqs: [{ a: 1, b: -(X[0] + X[1]), c: X[0] * X[1] }, { a: 1, b: -(Y[0] + Y[1]), c: Y[0] * Y[1] }] }));
  assert.equal(pick([3, 4], [1, 2]), 0, 'every x above every y'); assert.equal(pick([1, 2], [3, 4]), 1, 'every x below every y');
  assert.equal(pick([4, 5], [2, 4]), 2, 'x ≥ y: all pairs ≥, one equal'); assert.equal(pick([2, 3], [3, 5]), 3, 'x ≤ y: all pairs ≤, one equal');
  assert.equal(pick([3, 6], [4, 5]), 4, 'overlap: cannot be established'); assert.equal(pick([4, 4], [4, 4]), 4, 'identical single roots');
  assert.equal(pick([2, 5], [2, 5]), 4, 'the same two roots: 2 = 2, 2 < 5, 5 > 2');
});

test('algebra: the other kinds solve what their prompts say', () => {
  const levels = { 'alg-linear-word': 'easy', 'alg-pens': 'medium', 'alg-roots': 'hard', 'alg-inequality': 'advanced', 'alg-three': 'expert', 'alg-root-cond': 'expert' }; const kinds = {};
  for (const [kind, level] of Object.entries(levels)) for (let s = 1; s <= 120; s++) { const q = A.generate('algebra', level, A.rng(s * 83 + 3), kind); kinds[kind] = (kinds[kind] || new Set()).add(q.inputs.t || q.inputs.v || q.inputs.ask); }
  assert(kinds['alg-linear-word'].size === 4 && kinds['alg-inequality'].size === 1 && kinds['alg-roots'].size >= 3 && kinds['alg-root-cond'].size === 4, JSON.stringify([...Object.entries(kinds)].map(([k, v]) => [k, [...v]])));
  // inequalities: the bounds are never counted wrongly by a strict sign
  for (let s = 1; s <= 200; s++) { const q = A.generate('algebra', 'advanced', A.rng(s * 19 + 1), 'alg-inequality'), n = shown(q.display); assert(n >= 3 && n <= 16, q.prompt); assert(q.options.every(o => Number.isInteger(Number(o)) && Number(o) > 0), q.options.join()); }
});

test('data sufficiency: canonical option order, solution that explains each statement, and tip', () => {
  each((q, t, l, kind, s) => {
    assert.deepEqual(q.options, DS_OPTIONS, where(q, s)); assert.match(q.prompt, /\nI\. .+\nII\. .+$/, where(q, s));
    const sol = q.solution.join('\n'); assert(/Statement I alone/.test(sol) && /Statement II alone/.test(sol) && /^So: /m.test(sol), sol);
    assert(/I alone, then II alone, then both/.test(q.shortcut) && /never solve/.test(q.shortcut), q.shortcut);
    assert.notEqual(q.prompt.match(/\nI\. (.+)\nII\. (.+)$/)[1], q.prompt.match(/\nI\. (.+)\nII\. (.+)$/)[2], 'two different statements');
  }, { topics: ['ds'], seeds: 25 });
});

/* ---- data sufficiency re-derived by brute force from the inputs alone ---- */
function worldsOf(d) {
  if (d.kind === 'grid') { let ws = [{}]; for (const [name, [lo, hi, step]] of Object.entries(d.vars)) { const next = []; for (const w of ws) for (let v = lo; v <= hi; v += step) next.push({ ...w, [name]: v }); ws = next; } return ws; }
  if (d.kind === 'row') { const ws = []; for (let N = d.lo; N <= d.hi; N++) for (let a = 1; a <= N; a++) for (let b = 1; b <= N; b++) if (a !== b) ws.push({ N, a, b }); return ws; }
  const out = [], p = d.people.slice();
  (function go(i, used, seat) { if (i === p.length) { out.push(Object.fromEntries(p.map((n, k) => [n, seat[k]]))); return; } for (let s = 1; s <= p.length; s++) if (!used.has(s)) { used.add(s); seat[i] = s; go(i + 1, used, seat); used.delete(s); } })(0, new Set(), []);
  return out;
}
const expr = (e, w) => { let t = e.c || 0; for (const [coef, vars] of e.t) { let p = coef; for (const v of vars) p *= w[v]; t += p; } return t; };
function truth(s, w) {
  const x = s.e ? expr(s.e, w) : null;
  switch (s.k) {
    case 'eq': return (s.abs ? Math.abs(x) : x) === s.v;
    case 'gt': return x > s.v; case 'lt': return x < s.v;
    case 'mod': return ((x % s.m) + s.m) % s.m === s.r;
    case 'in': return s.vals.indexOf(x) >= 0; case 'notin': return s.vals.indexOf(x) < 0;
    case 'range': return w[s.who] >= s.lo && w[s.who] <= s.hi && w[s.who] % s.m === 0;
    case 'prime': { const n = w[s.who]; if (n < 2) return false; for (let d = 2; d < n; d++) if (n % d === 0) return false; return true; }
    case 'square': return [...Array(12).keys()].some(r => r * r === w[s.who]);
  }
  throw new Error('statement kind ' + s.k);
}
function answerOf(q, w) {
  if (q.q === 'val') { let x = expr(q.e, w); if (q.div) x /= q.div; if (q.mod) x = ((x % q.mod) + q.mod) % q.mod; return 'v' + Number(x.toFixed(6)); }
  if (q.q === 'is') return truth(q.s, w) ? 'yes' : 'no';
  return Object.keys(w).filter(n => w[n] === q.pos)[0];
}
function sufficiency(inputs) {
  const ws = worldsOf(inputs.dom), [s1, s2] = inputs.statements, one = new Set(), two = new Set(), both = new Set(), all = new Set();
  for (const w of ws) { const a = answerOf(inputs.q, w), t1 = truth(s1, w), t2 = truth(s2, w); all.add(a); if (t1) one.add(a); if (t2) two.add(a); if (t1 && t2) both.add(a); }
  assert(both.size >= 1, 'the statements are consistent: some world satisfies both');
  const i = one.size === 1, ii = two.size === 1, b = both.size === 1;
  return i && ii ? 2 : i ? 0 : ii ? 1 : b ? 3 : 4;
}

test('data sufficiency: the answer is decided by brute force over every possible world, in all templates and levels', () => {
  const counts = [0, 0, 0, 0, 0], byTemplate = {}; let total = 0;
  for (const [level, kinds] of Object.entries({ easy: ['ds-linear'], medium: ['ds-ages', 'ds-money'], hard: ['ds-rank', 'ds-parity'], advanced: ['ds-mixture', 'ds-speed'], expert: ['ds-remainder', 'ds-order'] }))
    for (const kind of kinds) for (let s = 1; s <= 45; s++) {
      const q = A.generate('ds', level, A.rng(s * 4099 + 17), kind), want = sufficiency(q.inputs); total++;
      assert.equal(q.answer, want, `${where(q, s)}\nbrute force says: ${DS_OPTIONS[want]}`); counts[q.answer]++; (byTemplate[q.inputs.template] = byTemplate[q.inputs.template] || [0, 0, 0, 0, 0])[q.answer]++;
      assert(q.inputs.statements.length === 2 && q.inputs.dom && q.inputs.q && q.inputs.template, 'inputs carry the whole situation');
    }
  assert(total >= 400, 'at least 200 questions checked: ' + total); assert(counts.every(c => c >= 2), 'every answer is reached at least twice: ' + counts);
  assert(counts.every(c => c >= 25), 'and reasonably often: ' + counts);
  assert.equal(Object.keys(byTemplate).length, 10, 'every template: ' + Object.keys(byTemplate)); for (const [t, c] of Object.entries(byTemplate)) assert(c.filter(x => x > 0).length >= 3, `${t} reaches at least three different answers: ${c}`);
});

test('data sufficiency: hand-built cases for each of the five answers', () => {
  const dom = { kind: 'grid', vars: { x: [1, 10, 1], y: [1, 10, 1] } }, X = { t: [[1, ['x']]], c: 0 }, Y = { t: [[1, ['y']]], c: 0 }, q = { q: 'val', e: X };
  const st = (k, e, v) => ({ k, e, v }), eq = (e, v) => st('eq', e, v);
  const sum = eq({ t: [[1, ['x']], [1, ['y']]], c: 0 }, 11), diff = eq({ t: [[1, ['x']], [-1, ['y']]], c: 0 }, 3), five = eq(X, 7), square = eq({ t: [[1, ['x', 'x']]], c: 0 }, 49);
  assert.equal(sufficiency({ dom, q, statements: [five, sum] }), 0, 'I alone fixes x'); assert.equal(sufficiency({ dom, q, statements: [sum, five] }), 1);
  assert.equal(sufficiency({ dom, q, statements: [five, square] }), 2, 'either alone'); assert.equal(sufficiency({ dom, q, statements: [sum, diff] }), 3, 'x + y = 11 and x − y = 3 give x = 7');
  assert.equal(sufficiency({ dom, q, statements: [sum, st('gt', X, 3)] }), 4, 'together not sufficient');
  // "either" must not be mistaken for "both": two statements that each alone give the same single answer
  assert.equal(sufficiency({ dom, q: { q: 'is', s: st('gt', X, 5) }, statements: [eq(X, 8), eq(X, 8)] }), 2);
});

test('sets and tests drawn from the new topics build, keep five options where needed and stay reproducible', () => {
  for (const level of ['easy', 'medium', 'hard', 'advanced', 'expert', 'mixed', 'mixed-high']) {
    const set = A.buildSet({ topics: TOPICS, level, count: 20, seed: 12 }); assert.equal(set.length, 20); assert.deepEqual(set, A.buildSet({ topics: TOPICS, level, count: 20, seed: 12 }));
    assert.equal(new Set(set.map(q => q.topic)).size, 5, level); for (const q of set) assert(q.options.length === (FIVE.has(q.kind) ? 5 : 4), q.kind);
  }
  const quant = A.buildTest({ sections: ['quant'], perSection: 30, level: 'mixed', seed: 8 }); assert.equal(new Set(quant.map(q => q.topic)).size, A.TOPICS.filter(t => t.section === 'quant').length);
  assert.equal(new Set(A.buildSet({ topics: ['ds', 'algebra'], level: 'hard', count: 20, seed: 4 }).map(q => q.id)).size, 20, 'no repeats in a set');
});

test('generating these topics is fast enough for a live test', () => {
  const t0 = Date.now(); for (const topic of TOPICS) for (const level of A.LEVEL_IDS) for (let s = 0; s < 6; s++) A.generate(topic, level, A.rng(s + 77));
  assert(Date.now() - t0 < 4000, `30 questions took ${Date.now() - t0} ms`);
});
