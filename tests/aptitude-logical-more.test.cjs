const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../src/aptitude-questions.js'), R = require('../content/aptitude-reasoning.js');
const { fixture } = require('./dom.cjs');

const NEW = ['critical', 'tfcs', 'cubes', 'machine', 'figures', 'detail'], GENERATED = ['cubes', 'machine', 'figures', 'detail'];
const kindsOf = t => [...new Set(A.LEVEL_IDS.flatMap(l => A.KINDS[t][l]))];
const POSITION = /\b(first|second|third|fourth|last) (option|choice)\b|\boption [A-D]\b/i;

/* ---------- The authored bank ---------- */
const FIXED = {
  'cr-assumption': ['Only assumption I is implicit', 'Only assumption II is implicit', 'Either assumption I or II is implicit', 'Neither assumption I nor II is implicit', 'Both assumptions I and II are implicit'],
  'cr-action': ['Only course of action I follows', 'Only course of action II follows', 'Either course of action I or II follows', 'Neither course of action I nor II follows', 'Both courses of action I and II follow'],
  'cr-cause': ['Statement I is the cause and statement II is its effect', 'Statement II is the cause and statement I is its effect', 'Both statements I and II are independent causes', 'Both statements I and II are effects of independent causes', 'Both statements I and II are effects of some common cause']
};
test('critical reasoning bank: ids, fixed option lists, levels, types and answer positions', () => {
  const items = R.ITEMS; assert(items.length >= 35); assert.equal(new Set(items.map(i => i.id)).size, items.length);
  for (const l of A.LEVEL_IDS) assert(items.filter(i => i.level === l).length >= 6, l);
  const types = ['cr-assumption', 'cr-action', 'cr-cause', 'cr-argument', 'cr-inference'];
  for (const t of types) assert(items.filter(i => i.kind === t).length >= 5, t);
  for (const i of items) {
    assert(types.includes(i.kind), i.id); assert.equal(i.topic, 'critical'); assert(i.prompt && i.explanation.length > 60, i.id);
    if (FIXED[i.kind]) assert.deepEqual(i.options, FIXED[i.kind], i.id); else assert.equal(i.options.length, 4, i.id);
    assert.equal(new Set(i.options).size, i.options.length); assert(Number.isInteger(i.answer) && i.answer >= 0 && i.answer < i.options.length, i.id);
    assert(!POSITION.test(i.explanation + (i.tip || '')), 'no option positions: ' + i.id); assert(!/<|>/.test(i.prompt + i.options.join('') + i.explanation), i.id);
  }
  for (const t of types) { const pos = items.filter(i => i.kind === t).map(i => i.answer), n = pos.length; assert(Math.max(...[0, 1, 2, 3, 4].map(p => pos.filter(x => x === p).length)) <= Math.ceil(n * 0.4), `${t}: answer positions are spread`); assert(new Set(pos).size >= 3, t); }
  assert(items.filter(i => i.kind === 'cr-action' && i.answer === 2).length <= 2 && items.filter(i => i.kind === 'cr-assumption' && i.answer === 2).length === 0, '"Either" is rare');
});
test('true / false / cannot say bank: passages, statements, balance and explanations', () => {
  const P = R.PASSAGES; assert(P.length >= 10); assert.equal(new Set(P.map(p => p.id)).size, P.length);
  for (const l of A.LEVEL_IDS) assert(P.some(p => p.level === l), l);
  const all = [];
  for (const p of P) {
    const w = p.text.split(/\s+/).length; assert(w >= 80 && w <= 150, `${p.id} has ${w} words`); assert(p.questions.length >= 3 && p.questions.length <= 4, p.id);
    for (const q of p.questions) {
      all.push(q); assert.deepEqual(q.options, ['True', 'False', 'Cannot say']); assert([0, 1, 2].includes(q.answer)); assert(q.prompt.includes('Statement:'));
      assert(q.answer === 2 ? /\b(not|never|no |nothing|neither|only)\b/i.test(q.explanation) : /“[^”]+”/.test(q.explanation), 'explanation quotes the passage or says what is missing: ' + q.id);
      assert(!POSITION.test(q.explanation)); }
  }
  assert.equal(new Set(all.map(q => q.id)).size, all.length);
  for (const a of [0, 1, 2]) { const share = all.filter(q => q.answer === a).length / all.length; assert(share >= 0.25 && share <= 0.45, `answer ${a} is ${share}`); }
});
test('authored topics generate through generate() and buildSet(), keeping a passage together; verbal is unchanged', () => {
  for (const t of ['critical', 'tfcs']) for (const l of A.LEVEL_IDS) for (let s = 1; s <= 6; s++) {
    const q = A.generate(t, l, A.rng(s)); assert.equal(q.topic, t); assert.equal(q.section, 'logical'); assert.equal(q.level, l); assert(q.solution[0] && q.shortcut);
    assert.equal(q.options.length, t === 'tfcs' ? 3 : q.options.length); assert.equal(q.options[q.answer], q.display); assert.deepEqual(q, A.generate(t, l, A.rng(s)));
  }
  const set = A.buildSet({ topics: ['tfcs'], level: 'hard', count: 4, seed: 3 }); assert.equal(set.length, 4); assert.equal(new Set(set.map(q => q.passage.id)).size, 1, 'all statements of one passage together'); assert(set.every(q => q.passage.text.length > 300));
  assert.equal(A.generate('critical', 'expert', A.rng(1)).level, 'expert'); assert(R.ITEMS.some(i => i.id === A.generate('critical', 'expert', A.rng(1)).id && i.level === 'expert'));
  const v = A.buildSet({ topics: ['reading'], count: 4, seed: 2 }); assert(v.every(q => q.passage && q.section === 'verbal'));
  const mix = A.buildTest({ sections: ['logical'], perSection: 30, level: 'mixed', seed: 5 }); assert.equal(mix.length, 30);
});

/* ---------- Generated kinds ---------- */
function each(topic, fn, seeds = 40) { for (const level of A.LEVEL_IDS) for (const kind of new Set(A.KINDS[topic][level])) for (let s = 1; s <= seeds; s++) fn(A.generate(topic, level, A.rng(s * 7919 + kind.length), kind), level, kind, s); }
test('every generated kind at every level builds clean, reproducible questions', () => {
  for (const t of NEW) assert(A.topicOf(t) && A.topicOf(t).section === 'logical');
  for (const t of GENERATED) {
    for (const l of A.LEVEL_IDS) assert(A.KINDS[t][l].length >= 1, `${t}/${l}`);
    const core = new Set(['easy', 'medium', 'hard'].flatMap(l => A.KINDS[t][l]));
    for (const l of ['advanced', 'expert']) assert(A.KINDS[t][l].some(k => !core.has(k)), `${t}/${l} has a kind of its own`);
    each(t, (q, level, kind) => {
      const where = `${t}/${level}/${kind}: ${q.prompt}`; assert.equal(q.kind, kind); assert.equal(q.level, level); assert.equal(q.topic, t);
      assert(new Set(q.options).size === q.options.length && q.options.length >= 3 && q.options.length <= 5, where); assert.equal(q.options[q.answer], q.display, where);
      assert(q.solution.length >= 1 && q.solution.every(s => s && !/NaN|undefined|\[object/.test(s)) && q.shortcut, where); assert(!/NaN|undefined|\[object/.test(q.prompt + q.options.join('|')), where);
      assert.deepEqual(A.generate(t, level, A.rng(7), kind), A.generate(t, level, A.rng(7), kind));
    }, 25);
  }
  const ids = new Set(); each('figures', q => ids.add(q.id), 30); assert(ids.size > 100, 'figure questions with the same prompt still get different ids');
  const d = new Set(); each('detail', q => d.add(q.id), 30); assert(d.size > 100);
});

/* Cubes: painted-cube counts by formula. */
test('painted cubes and cuboids match the formulas', () => {
  const e = n => n - 2;
  each('cubes', (q, level, kind) => {
    if (kind === 'cube-paint') { const { n, ask } = q.inputs, want = ask.k === 3 ? 8 : ask.k === 2 ? 12 * e(n) : ask.k === 1 ? 6 * e(n) ** 2 : ask.k === 0 ? e(n) ** 3 : ask.min === 1 ? n ** 3 - e(n) ** 3 : 8 + 12 * e(n); assert.equal(q.display, String(want), q.prompt); }
    if (kind === 'cube-cuboid') { const [a, b, c] = q.inputs.dims, k = q.inputs.k, want = k === 2 ? 4 * (e(a) + e(b) + e(c)) : k === 1 ? 2 * (e(a) * e(b) + e(b) * e(c) + e(a) * e(c)) : e(a) * e(b) * e(c); assert.equal(q.display, String(want), q.prompt); }
    if (kind === 'cube-colours') {
      const { n, paint, ask, text } = q.inputs, OPP = { top: 'bottom', bottom: 'top', front: 'back', back: 'front', left: 'right', right: 'left' }, face = c => Object.keys(paint).find(f => paint[f] === c);
      const names = [...text.matchAll(/\b(red|blue|green|yellow|black|white)\b/g)].map(m => m[1]), adj = (x, y) => OPP[face(x)] !== face(y) && x !== y;
      const want = ask === 'two' || ask === 'opposite' ? (adj(names[0], names[1]) ? n - 2 : 0) : ask === 'three' ? (adj(names[0], names[1]) && adj(names[1], names[2]) && adj(names[0], names[2]) ? 1 : 0) : ask === 'one' ? (n - 2) ** 2 : 4 * (n - 1);
      assert.equal(q.display, String(want), q.prompt);
    }
  }, 60);
});
/* Dice: brute force over every labelling of the six faces, keeping those that agree with every view (a view must be a right-handed corner). */
const FACES = [[0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0]]; // top, bottom, front, back, left, right
const det = (u, v, w) => u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0]);
const allPerms = list => list.length <= 1 ? [list] : list.flatMap((x, i) => allPerms([...list.slice(0, i), ...list.slice(i + 1)]).map(p => [x, ...p]));
test('dice: the opposite face is the one every consistent labelling agrees on', () => {
  let n = 0;
  each('cubes', q => {
    if (q.kind !== 'cube-dice') return; n++;
    const { symbols, views, ask } = q.inputs, labellings = allPerms(symbols);
    const consistent = labellings.filter(lab => views.every(v => { for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) if (lab[a] === v[0] && lab[b] === v[1] && lab[c] === v[2] && det(FACES[a], FACES[b], FACES[c]) === 1) return true; return false; }));
    assert(consistent.length >= 1 && consistent.length <= 720);
    const opp = lab => lab[FACES.findIndex(f => FACES[lab.indexOf(ask)].every((x, i) => f[i] === -x))];
    assert.equal(new Set(consistent.map(opp)).size, 1, 'the answer is unique: ' + q.prompt); assert.equal(q.display, opp(consistent[0]), q.prompt);
    for (const v of views) assert(q.prompt.includes(`${v[0]} on top, ${v[1]} in front and ${v[2]} on the right`));
  }, 70);
  assert(n >= 100, 'checked ' + n);
});
test('dice nets: the folded net puts the right face opposite', () => {
  let n = 0;
  each('cubes', q => {
    if (q.kind !== 'cube-net') return; n++;
    const g = q.inputs.grid, cells = []; g.forEach((row, y) => row.forEach((c, x) => { if (c !== null) cells.push([y, x, c]); })); assert.equal(cells.length, 6);
    const lines = [...g.map((row, y) => row.map((c, x) => [y, x, c])), ...g[0].map((_, x) => g.map((row, y) => [y, x, row[x]]))].filter(l => l.filter(c => c[2] !== null).length === 4);
    assert.equal(lines.length, 1); const belt = lines[0].filter(c => c[2] !== null).map(c => c[2]), rest = cells.map(c => c[2]).filter(c => !belt.includes(c));
    const opp = {}; belt.forEach((c, i) => { opp[c] = belt[(i + 2) % 4]; }); opp[rest[0]] = rest[1]; opp[rest[1]] = rest[0];
    assert.equal(q.display, opp[q.inputs.ask], q.prompt); assert(q.table.rows.flat().includes('·') && q.table.rows.every(r => r.every(c => typeof c === 'string')));
  }, 150);
  assert(n >= 100);
});

/* Input–output: re-simulate with lists (left part, remaining, right part), not positions. */
const lgNum = t => /^\d+$/.test(t);
const SEQ = { asc: () => ['n', 1, 'L'], desc: () => ['n', -1, 'L'], 'asc-r': () => ['n', 1, 'R'], 'desc-r': () => ['n', -1, 'R'], alpha: () => ['w', 1, 'L'], ralpha: () => ['w', -1, 'L'], 'alpha-r': () => ['w', 1, 'R'], 'ralpha-r': () => ['w', -1, 'R'],
  nw: (k, nn) => k <= nn ? ['n', 1, 'L'] : ['w', 1, 'L'], wn: (k, nn, nw) => k <= nw ? ['w', 1, 'L'] : ['n', 1, 'L'], alt: k => k % 2 ? ['n', 1, 'L'] : ['w', 1, 'L'], 'alt-w': k => k % 2 ? ['w', 1, 'L'] : ['n', 1, 'L'],
  ends: k => k % 2 ? ['n', 1, 'L'] : ['w', 1, 'R'], 'ends-w': k => k % 2 ? ['w', 1, 'L'] : ['n', 1, 'R'], 'ends-d': k => k % 2 ? ['n', -1, 'L'] : ['w', -1, 'R'] };
function machine(name, input) {
  const m = /^([a-z-]+?)([+-]\d)?$/.exec(name), base = m[1], d = m[2] ? Number(m[2]) : 0, bump = s => s.map(t => lgNum(t) ? String(Number(t) + d) : t), out = [input];
  if (base === 'swap') { let cur = input; for (let k = 1; k <= 5; k++) { cur = bump(cur.map((t, i) => i === k - 1 ? cur[k] : i === k ? cur[k - 1] : t)); out.push(cur); } return out; }
  let L = [], M = input.slice(), Rt = []; const nn = input.filter(lgNum).length;
  for (let k = 1; k <= 6; k++) {
    const [type, dir, side] = SEQ[base](k, nn, input.length - nn), pool = M.filter(t => lgNum(t) === (type === 'n'));
    if (!pool.length) break;
    const key = t => type === 'n' ? Number(t) : t, best = pool.reduce((b, t) => (key(t) < key(b) ? -dir : dir) === -1 ? t : b); // dir 1: smallest, -1: largest
    const before = [...L, ...M, ...Rt].join(' '); M.splice(M.indexOf(best), 1); if (side === 'L') L.push(best); else Rt.unshift(best);
    const next = [...L, ...M, ...Rt]; if (next.join(' ') === before) break;
    L = L.map(t => bump([t])[0]); M = bump(M); Rt = bump(Rt); out.push([...L, ...M, ...Rt]);
  }
  return out;
}
test('input–output: the shown steps and the answer come from re-simulating the rule', () => {
  let n = 0; const seenAsk = new Set();
  each('machine', q => {
    n++; const { rule, input, shown, ask, step, position } = q.inputs, S = machine(rule, input), T = S.length - 1; seenAsk.add(ask);
    assert(T >= 4, 'at least four steps'); const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    for (let i = 1; i <= shown; i++) assert(q.prompt.includes(`Step ${roman[i - 1]}: ${S[i].join(' ')}`), q.prompt); assert(q.prompt.includes('Input: ' + input.join(' ')));
    const want = ask === 'step' ? S[step].join(' ') : ask === 'last' ? S[T].join(' ') : ask === 'count' ? String(T) : S[step][position - 1];
    assert.equal(q.display, want, `${rule}: ${q.prompt}`); assert(q.options.every(o => o === q.display || o !== want));
    if (ask === 'step' || ask === 'at') assert(step > shown && step <= T);
  }, 40);
  assert(n > 300); assert.deepEqual([...seenAsk].sort(), ['at', 'count', 'last', 'step']);
});

/* Figures: expected frames from the rule's parameters, written out again here. */
const BORDER = [0, 1, 2, 5, 8, 7, 6, 3], md = (x, m) => ((x % m) + m) % m, cell = (shape, pos, rot, fill) => ({ shape, pos, rot: md(rot, 360), fill });
const FILL3 = ['none', 'half', 'solid'];
const RULES = {
  rotate: (p, i) => [cell('arrow', p.pos, p.rot0 + p.step * i, 'none')],
  orbit: (p, i) => [cell('square', 4, 0, 'none'), cell('dot', BORDER[md(p.start + p.speed * i, 8)], 0, 'solid')],
  count: (p, i) => p.path.slice(0, i + 1).map(x => cell(p.shape, x, 0, p.fill)),
  rotfill: (p, i) => [cell(p.shape, p.pos, p.rot0 + p.step * i, i % 2 ? (p.fill0 === 'solid' ? 'none' : 'solid') : p.fill0)],
  speeds: (p, i) => [cell('dot', BORDER[md(p.dotStart + p.dotSpeed * i, 8)], 0, 'solid'), cell('square', BORDER[md(p.squareStart + p.squareSpeed * i, 8)], 0, 'none')],
  three: (p, i) => [cell('triangle', BORDER[md(p.posStart + p.posStep * i, 8)], p.rot0 + p.rotStep * i, FILL3[md(p.fill0 + i, 3)])]
};
const norm = cells => JSON.stringify(cells.map(c => ({ shape: c.shape, pos: c.pos, rot: c.shape === 'arrow' || c.shape === 'triangle' ? c.rot : 0, fill: c.fill })));
const props = (a, b) => { if (a.length !== b.length) return ['count']; const o = []; a.forEach((c, i) => ['shape', 'pos', 'rot', 'fill'].forEach(k => { if (c[k] !== b[i][k]) o.push(i + k); })); return o; };
const ODD = { shape: (c, p) => c.length > 0 && c.every(x => x.shape === p.S), count: (c, p) => c.length === p.K, balance: c => c.filter(x => x.fill === 'solid').length === c.filter(x => x.fill === 'none').length,
  both: c => c.length === 3 && c.filter(x => x.fill === 'solid').length === 1, mirror: c => c.every(x => c.some(y => y.pos === Math.floor(x.pos / 3) * 3 + 2 - (x.pos % 3) && y.shape === x.shape && y.fill === x.fill)) };
test('figures: exactly one answer fits the rule, every distractor breaks one property, odd figures break the rule', () => {
  let series = 0, odd = 0;
  each('figures', q => {
    const f = q.figure, where = q.prompt + ' ' + q.kind; assert(f && f.frames.every(fr => fr.alt && Array.isArray(fr.cells)));
    if (f.kind === 'series') {
      series++; const p = q.inputs, rule = RULES[p.rule]; assert.deepEqual(q.options, ['A', 'B', 'C', 'D']); assert.equal(f.answers.length, 4);
      f.frames.forEach((fr, i) => assert.equal(norm(fr.cells), norm(rule(p, i)), where)); assert.equal(f.frames.length, p.shown);
      const right = rule(p, p.shown), fits = f.answers.map((a, i) => norm(a.cells) === norm(right) ? i : -1).filter(i => i >= 0); assert.deepEqual(fits, [q.answer], where);
      f.answers.forEach((a, i) => { if (i !== q.answer) assert.equal(props(right, a.cells).length, 1, `${where}: distractor ${i} breaks exactly one property`); assert(new Set(a.cells.map(c => c.pos)).size === a.cells.length); });
      assert.equal(new Set(f.answers.map(a => norm(a.cells))).size, 4);
    } else {
      odd++; assert.equal(f.answers, null); assert.equal(f.frames.length, 5); assert.deepEqual(q.options, ['A', 'B', 'C', 'D', 'E']); const { rule, params } = q.inputs;
      const flags = f.frames.map(fr => ODD[rule](fr.cells, params)); assert.equal(flags.filter(x => !x).length, 1, where); assert.equal(flags.indexOf(false), q.answer, where);
    }
    for (const fr of f.frames) assert(new Set(fr.cells.map(c => c.pos)).size === fr.cells.length && fr.cells.every(c => c.pos >= 0 && c.pos <= 8 && c.rot % 45 === 0));
  }, 60);
  assert(series > 200 && odd > 200);
});

/* Attention to detail: recompute from the table. */
function lev(a, b) { let prev = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); prev = cur; } return prev[b.length]; }
test('attention to detail: answers recomputed from the table; no look-alike or hard-to-see changes', () => {
  const sizes = {}; let n = 0;
  each('detail', (q, level) => {
    n++; const rows = q.table.rows.map(r => r.map(c => c.replace(/^\d+\. /, ''))); sizes[level] = rows.length;
    assert.equal(q.table.columns.length, 2); assert(q.table.rows.every((r, i) => r.every(c => typeof c === 'string' && c.startsWith(`${i + 1}. `))));
    const diff = rows.map((r, i) => r[0] !== r[1] ? i + 1 : 0).filter(Boolean), match = rows.map((r, i) => i + 1).filter(i => !diff.includes(i)), k = q.inputs.kind;
    if (k === 'count') assert.equal(q.display, String(diff.length)); else if (k === 'which') { assert.equal(diff.length, 1); assert.equal(q.display, 'Row ' + diff[0]); }
    else if (k === 'match') assert.equal(q.display, match.join(', ')); else { const d = rows.map(r => lev(r[0], r[1])), top = Math.max(...d); assert.equal(d.filter(x => x === top).length, 1); assert.equal(q.display, 'Row ' + (d.indexOf(top) + 1)); }
    for (const [o, c] of rows.filter(r => r[0] !== r[1])) {
      if (o.length === c.length) { for (let i = 0; i < o.length; i++) if (o[i] !== c[i]) { assert(![['O', '0'], ['o', '0'], ['l', '1'], ['I', '1'], ['I', 'l']].some(([x, y]) => (o[i] === x && c[i] === y) || (o[i] === y && c[i] === x)), `look-alike swap in ${o} / ${c}`); } }
      else { const long = o.length > c.length ? o : c, short = o.length > c.length ? c : o; let i = 0; while (long[i] === short[i]) i++; assert(!'IlOo|1ij'.includes(long[i]), `hard-to-see character in ${o} / ${c}`); assert.equal(Math.abs(o.length - c.length), 1); }
    }
  }, 50);
  assert(n > 300); assert(sizes.easy < sizes.hard && sizes.hard <= sizes.expert, JSON.stringify(sizes));
  const counts = l => new Set(Array.from({ length: 30 }, (_, s) => A.generate('detail', l, A.rng(s + 1), 'det-count').table.rows.length)); assert.deepEqual([...counts('easy')], [5]); assert.deepEqual([...counts('hard')], [7]);
});

/* ---------- The page ---------- */
const doc = f => f.w.document, state = f => f.run('Aptitude.state()');
const runWith = qs => ({ mode: 'practice', id: 'p1', origin: 'new', level: 'medium', target: 0, questions: qs, results: qs.map(() => null), index: 0, started: 1, qStarted: 1 });
const resumes = run => { const g = fixture({ url: 'https://case.example/#aptitude', storage: { 'cr-aptitude-run': JSON.stringify(run) } }); try { return !!g.$('aptResume'); } finally { g.dom.window.close(); } };
const plain = x => JSON.parse(JSON.stringify(x));

test('a figure question renders SVG frames with accessible text, letter options and a text download', () => {
  const series = plain(A.generate('figures', 'hard', A.rng(2), 'fig-rotfill')), odd = plain(A.generate('figures', 'expert', A.rng(2), 'fig-odd-mirror'));
  const f = fixture({ url: 'https://case.example/#aptitude', storage: { 'cr-aptitude-run': JSON.stringify(runWith([series, odd])) } }); try {
    f.$('aptResume').click(); let svgs = [...doc(f).querySelectorAll('svg.apt-frame')];
    assert.equal(svgs.filter(s => s.getAttribute('role') === 'img').length, series.figure.frames.length + 4, 'shown frames and four answer figures');
    for (const s of svgs.filter(s => s.getAttribute('role') === 'img')) { assert(s.getAttribute('aria-label').length > 10); assert.equal(s.querySelector('title').textContent, s.getAttribute('aria-label')); assert(/currentColor/.test(s.innerHTML)); assert(!/#[0-9a-f]{3,6}\b/i.test(s.innerHTML)); }
    const hidden = [...doc(f).querySelectorAll('.apt-figure ul.sr-only li')].map(x => x.textContent); assert.equal(hidden.length, series.figure.frames.length + 1 + 4); assert(hidden.some(t => t.startsWith('Answer D: ')));
    assert.deepEqual([...doc(f).querySelectorAll('.apt-letter')].map(x => x.textContent), ['A', 'B', 'C', 'D']); assert(doc(f).querySelector('.apt-frame-missing'), 'the missing figure is marked');
    doc(f).querySelector(`.apt-option[data-opt="${series.answer}"]`).click(); f.$('aptNext').click();
    svgs = [...doc(f).querySelectorAll('svg.apt-frame')]; assert.equal(svgs.length, 5); assert.deepEqual([...doc(f).querySelectorAll('.apt-frame-label')].map(x => x.textContent), ['A', 'B', 'C', 'D', 'E']); assert.equal(doc(f).querySelectorAll('.apt-option').length, 5);
    doc(f).querySelector(`.apt-option[data-opt="${odd.answer}"]`).click(); let blob = ''; f.w.Blob = class { constructor(p) { blob = p.join(''); } }; f.$('aptNext').click(); f.$('aptDownload').click();
    assert(blob.includes('Figure A: ') && blob.includes('Answer A: ') && blob.includes(series.figure.answers[0].alt), blob.slice(0, 500));
    assert.equal(doc(f).querySelectorAll('.apt-figure').length, 2, 'the review shows both figures'); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});
test('a true / false / cannot say set shows the passage and three options', () => {
  const qs = plain(A.buildSet({ topics: ['tfcs'], level: 'medium', count: 4, seed: 1 })), f = fixture({ url: 'https://case.example/#aptitude', storage: { 'cr-aptitude-run': JSON.stringify(runWith(qs)) } }); try {
    f.$('aptResume').click(); assert(doc(f).querySelector('.apt-passage[open]').textContent.includes(qs[0].passage.title)); assert.deepEqual([...doc(f).querySelectorAll('.apt-option')].map(o => o.textContent.slice(1)), ['True', 'False', 'Cannot say']);
    assert.equal(doc(f).querySelectorAll('.apt-letter').length, 3); doc(f).querySelector('.apt-option[data-opt="1"]').click(); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});
test('a detail question shows its table; stored runs with a figure validate and malformed figures are rejected', () => {
  const d = plain(A.generate('detail', 'medium', A.rng(4), 'det-count')); const f = fixture({ url: 'https://case.example/#aptitude', storage: { 'cr-aptitude-run': JSON.stringify(runWith([d])) } }); try {
    f.$('aptResume').click(); assert.equal(doc(f).querySelectorAll('.apt-data tbody tr').length, d.table.rows.length);
  } finally { f.dom.window.close(); }
  const good = plain(A.generate('figures', 'medium', A.rng(3), 'fig-orbit')), odd = plain(A.generate('figures', 'easy', A.rng(3), 'fig-odd-shape')); assert(resumes(runWith([good])), 'series'); assert(resumes(runWith([odd])), 'odd');
  const bad = [['unknown kind', q => { q.figure.kind = 'grid'; }], ['no frames', q => { q.figure.frames = []; }], ['one answer figure', q => { q.figure.answers.pop(); }], ['answers on an odd set', q => { q.figure.answers = q.figure.frames; }, odd],
    ['bad shape', q => { q.figure.frames[0].cells[0].shape = 'hexagon'; }], ['position 9', q => { q.figure.frames[0].cells[0].pos = 9; }], ['rotation 30', q => { q.figure.frames[0].cells[0].rot = 30; }], ['bad fill', q => { q.figure.frames[0].cells[0].fill = 'striped'; }],
    ['two cells in one square', q => { const c = q.figure.frames[1].cells; c.push({ ...c[0] }); }], ['empty description', q => { q.figure.frames[0].alt = ''; }], ['extra key on a cell', q => { q.figure.frames[0].cells[0].colour = 'red'; }],
    ['extra key on the figure', q => { q.figure.note = 'x'; }], ['options are not letters', q => { q.options = ['one', 'two', 'three', 'four']; }], ['figure is a string', q => { q.figure = 'svg'; }]];
  for (const [name, mut, from] of bad) { const q = plain(from || good); mut(q); assert(!resumes(runWith([q])), name + ' is rejected'); }
});
test('the topic list shows the six new logical topics', () => {
  const f = fixture({ url: 'https://case.example/#aptitude' }); try {
    const sec = doc(f).querySelector('[name=aptSection][value=logical]'); sec.checked = true; sec.dispatchEvent(new f.w.Event('change', { bubbles: true }));
    const labels = [...doc(f).querySelectorAll('[name=aptTopic]')].map(x => x.value);
    for (const t of NEW) assert(labels.includes(t), t); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});
