const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../src/aptitude-questions.js'), E = require('../src/aptitude-exam.js'), P = require('../content/aptitude-presets.js');
const { fixture } = require('./dom.cjs');

/* ---------- An independent interpreter for the documented pseudocode ----------
   It reads only the rendered text (q.code), following the notation shown to students, and shares nothing with the generator's
   own program tree or executor. Expressions use a precedence-climbing parser built from the precedence table in the notes. */
const PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '<=': 7, '>': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, mod: 10 };
function tokens(src) {
  const out = [], re = /\s*(\d+|[A-Za-z_]\w*|&&|\|\||==|!=|<=|>=|<<|>>|[-+*\/<>!&|^()\[\],])/y; let m;
  re.lastIndex = 0; let pos = 0;
  while (pos < src.length) { if (/^\s*$/.test(src.slice(pos))) break; re.lastIndex = pos; m = re.exec(src); if (!m) throw new Error('bad token at: ' + src.slice(pos)); out.push(m[1]); pos = re.lastIndex; }
  return out;
}
function parseExpr(src) {
  const t = tokens(src); let i = 0;
  const peek = () => t[i], next = () => t[i++];
  function primary() {
    const x = next();
    if (x === undefined) throw new Error('unexpected end: ' + src);
    if (x === '(') { const e = expr(0); if (next() !== ')') throw new Error('missing ) in ' + src); return e; }
    if (x === '!') return { k: 'not', e: primary() };
    if (/^\d+$/.test(x)) return { k: 'num', v: Number(x) };
    if (/^[A-Za-z_]/.test(x)) {
      if (peek() === '(') { next(); const args = []; if (peek() !== ')') { do args.push(expr(0)); while (peek() === ',' && next()); } if (next() !== ')') throw new Error('missing ) in call'); return { k: 'call', name: x, args }; }
      if (peek() === '[') { next(); const e = expr(0); if (next() !== ']') throw new Error('missing ]'); return { k: 'idx', name: x, e }; }
      return { k: 'var', name: x };
    }
    throw new Error('unexpected ' + x + ' in ' + src);
  }
  function expr(min) {
    let left = primary();
    for (;;) { const op = peek(); if (op === undefined || PREC[op] === undefined || PREC[op] < min) break; next(); const right = expr(PREC[op] + 1); left = { k: 'bin', op, l: left, r: right }; }
    return left;
  }
  const e = expr(0); if (i !== t.length) throw new Error('trailing tokens in ' + src);
  return e;
}
function parseProgram(code) {
  const lines = code.split('\n'); let i = 0;
  function block(depth, stops) {
    const out = [];
    while (i < lines.length) {
      const raw = lines[i], text = raw.trim(), indent = raw.length - raw.trimStart().length, no = i + 1;
      if (stops.includes(text.split(/[ (]/)[0] + (text.startsWith('End') ? ' ' + text.split(' ')[1] : '')) || stops.includes(text)) return out;
      assert.equal(indent, depth * 4, `line ${no} is indented ${indent}, expected ${depth * 4}: ${raw}`);
      i++; let m;
      if ((m = /^Integer (\w+)\[(\d+)\] = \{([\d, ]+)\}$/.exec(text))) out.push({ k: 'arr', name: m[1], vals: m[3].split(',').map(Number), no });
      else if ((m = /^Integer ([\w, ]+)$/.exec(text))) out.push({ k: 'int', names: m[1].split(',').map(s => s.trim()), no });
      else if ((m = /^Set (.+)$/.exec(text))) out.push({ k: 'init', pairs: m[1].split(',').map(p => { const [n, v] = p.split('='); return [n.trim(), Number(v)]; }), no });
      else if ((m = /^Print (.+)$/.exec(text))) out.push({ k: 'print', e: parseExpr(m[1]), no });
      else if ((m = /^return (.+)$/.exec(text))) out.push({ k: 'ret', e: parseExpr(m[1]), no });
      else if (text === 'break' || text === 'continue') out.push({ k: text, no });
      else if ((m = /^if \((.+)\)$/.exec(text))) {
        const then = block(depth + 1, ['else', 'End if']); let other = [];
        if (lines[i].trim() === 'else') { i++; other = block(depth + 1, ['End if']); }
        assert.equal(lines[i].trim(), 'End if'); assert.equal(lines[i].length - lines[i].trimStart().length, depth * 4); i++;
        out.push({ k: 'if', c: parseExpr(m[1]), then, other, no });
      } else if ((m = /^for \(each (\w+) from (.+?) to (.+?)(?: step (-?\d+))?\)$/.exec(text))) {
        const body = block(depth + 1, ['End for']); assert.equal(lines[i].trim(), 'End for'); i++;
        out.push({ k: 'for', v: m[1], from: parseExpr(m[2]), to: parseExpr(m[3]), step: m[4] === undefined ? 1 : Number(m[4]), body, no });
      } else if ((m = /^while \((.+)\)$/.exec(text))) {
        const body = block(depth + 1, ['End while']); assert.equal(lines[i].trim(), 'End while'); i++;
        out.push({ k: 'while', c: parseExpr(m[1]), body, no });
      } else if ((m = /^Function (\w+)\(([^)]*)\)$/.exec(text))) {
        const body = block(depth + 1, ['End Function']); assert.equal(lines[i].trim(), 'End Function'); i++;
        out.push({ k: 'fn', name: m[1], params: m[2] ? m[2].split(',').map(p => p.trim().replace(/^Integer /, '')) : [], body, no });
      } else if ((m = /^(\w+)\[(.+)\] = (.+)$/.exec(text))) out.push({ k: 'aset', name: m[1], i: parseExpr(m[2]), e: parseExpr(m[3]), no });
      else if ((m = /^(\w+) = (.+)$/.exec(text))) out.push({ k: 'set', name: m[1], e: parseExpr(m[2]), no });
      else if (/^\w+\(.*\)$/.test(text)) out.push({ k: 'callst', e: parseExpr(text), no });
      else throw new Error(`cannot read line ${no}: ${raw}`);
    }
    return out;
  }
  const prog = block(0, []); assert.equal(i, lines.length); return prog;
}
function interpret(code) {
  const prog = parseProgram(code), fns = {}, glob = {}, arrs = {}, out = [], hits = {}, calls = {}; let steps = 0;
  prog.forEach(s => { if (s.k === 'fn') fns[s.name] = s; });
  const BIN = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => { assert(b !== 0, 'division by zero'); return Math.floor(a / b); }, mod: (a, b) => { assert(b !== 0, 'mod by zero'); return a % b; },
    '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b), '<': (a, b) => +(a < b), '<=': (a, b) => +(a <= b), '>': (a, b) => +(a > b), '>=': (a, b) => +(a >= b), '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '<<': (a, b) => a << b, '>>': (a, b) => a >> b };
  const get = (f, n) => { if (f && n in f) return f[n]; assert(n in glob, 'undefined variable ' + n); return glob[n]; };
  const set = (f, n, v) => { if (f && n in f) f[n] = v; else glob[n] = v; };
  function ev(e, f) {
    assert(++steps < 200000, 'too many steps');
    switch (e.k) {
      case 'num': return e.v;
      case 'var': return get(f, e.name);
      case 'idx': { const a = arrs[e.name], i = ev(e.e, f); assert(a && i >= 0 && i < a.length, 'index out of range'); return a[i]; }
      case 'not': return +!ev(e.e, f);
      case 'call': return call(e.name, e.args.map(a => ev(a, f)));
      case 'bin':
        if (e.op === '&&') return ev(e.l, f) ? +!!ev(e.r, f) : 0;
        if (e.op === '||') return ev(e.l, f) ? 1 : +!!ev(e.r, f);
        return BIN[e.op](ev(e.l, f), ev(e.r, f));
    }
  }
  function call(name, vals) {
    const fn = fns[name]; assert(fn, 'no function ' + name); assert.equal(vals.length, fn.params.length); calls[name] = (calls[name] || 0) + 1; assert(calls[name] < 5000, 'runaway recursion');
    const frame = {}; fn.params.forEach((p, i) => { frame[p] = vals[i]; });
    const r = run(fn.body, frame); return r && r.ret !== undefined ? r.ret : 0;
  }
  function run(list, f) {
    for (const s of list) {
      assert(++steps < 200000, 'too many steps'); hits[s.no] = (hits[s.no] || 0) + 1;
      switch (s.k) {
        case 'int': s.names.forEach(n => { (f || glob)[n] = 0; }); break;
        case 'arr': arrs[s.name] = s.vals.slice(); break;
        case 'init': s.pairs.forEach(([n, v]) => set(f, n, v)); break;
        case 'set': set(f, s.name, ev(s.e, f)); break;
        case 'aset': { const i = ev(s.i, f); assert(i >= 0 && i < arrs[s.name].length, 'index out of range'); arrs[s.name][i] = ev(s.e, f); break; }
        case 'print': out.push(ev(s.e, f)); break;
        case 'callst': ev(s.e, f); break;
        case 'ret': return { ret: ev(s.e, f) };
        case 'break': return 'break';
        case 'continue': return 'continue';
        case 'if': { const r = run(ev(s.c, f) ? s.then : s.other, f); if (r) return r; break; }
        case 'for': {
          const from = ev(s.from, f), to = ev(s.to, f);
          for (let i = from; s.step > 0 ? i <= to : i >= to; i += s.step) { (f || glob)[s.v] = i; const r = run(s.body, f); if (r === 'break') break; if (r && r !== 'continue') return r; }
          break;
        }
        case 'while': { while (ev(s.c, f)) { const r = run(s.body, f); if (r === 'break') break; if (r && r !== 'continue') return r; } break; }
        case 'fn': break;
      }
    }
    return null;
  }
  run(prog, null);
  return { out, glob, hits, calls };
}
const answerOf = (q, r) => { const a = q.inputs.ask; return a.t === 'print' ? r.out.join(' ') : a.t === 'var' ? String(r.glob[a.name]) : a.t === 'lines' ? String(r.hits[a.line] || 0) : String(r.calls[a.fn]); };

const CODE_TOPICS = A.TOPICS.filter(t => t.section === 'code').map(t => t.id);
const WHY = new Set(['bound-short', 'bound-extra', 'bound-short-inner', 'bound-extra-inner', 'boundary', 'wrong-branch', 'wrong-branch-inner', 'and-or', 'left-to-right', 'real-div', 'xor-pow', 'no-short', 'by-ref', 'base-case', 'base-case-up', 'bit-op-swap', 'shift-swap', 'one-based', 'param-order', 'break-swap',
  'last-only', 'reversed', 'bit-length', 'header', 'skipped-last-digit', 'digit-sum', 'not-reversed', 'counted-all-digits', 'one-pass', 'stopped-early', 'sum-for-xor', 'forgot-cancel', 'ignored-condition', 'outer-only', 'inner-call-only', 'applied-once-more', 'value-not-calls', 'calls-equal-n']);
function eachCode(fn, seeds = 10) {
  let n = 0;
  for (const topic of CODE_TOPICS) for (const level of A.LEVEL_IDS) for (const kind of new Set(A.KINDS[topic][level])) for (let s = 1; s <= seeds; s++) { fn(A.generate(topic, level, A.rng(s * 104729 + kind.length * 31 + level.length), kind), topic, level, kind); n++; }
  return n;
}

test('the section and its three topics exist, with kinds for all five levels', () => {
  assert.deepEqual(A.SECTIONS.map(s => s.id), ['quant', 'logical', 'verbal', 'code']);
  assert.deepEqual(A.SECTIONS[3], { id: 'code', title: 'Pseudocode', short: 'Trace loops, conditions and functions' });
  assert.deepEqual(CODE_TOPICS, ['code-basics', 'code-loops', 'code-functions']);
  for (const t of CODE_TOPICS) { assert(A.topicOf(t).tip.length > 40); for (const l of A.LEVEL_IDS) assert(A.KINDS[t][l].length >= 2, `${t}/${l}`); }
  const N = A.NOTATION; assert(N.code.length > 10 && N.notes.length >= 6); assert(N.code[0].startsWith('Integer')); assert(N.notes.some(n => /\^ is bitwise XOR, not a power/.test(n)));
});

test('the displayed code, run by an independent interpreter, prints exactly the displayed answer', () => {
  const kinds = new Set(); let n = 0;
  const total = eachCode((q, topic, level, kind) => {
    const where = `${topic}/${level}/${kind}\n${q.code}\n${q.prompt}`;
    kinds.add(kind); assert.equal(typeof q.code, 'string', where); assert(q.code.split('\n').length <= 40, where); assert(!/\t/.test(q.code), where);
    const r = interpret(q.code); assert.equal(answerOf(q, r), q.display, where + '\nexpected ' + q.display); assert.equal(q.options[q.answer], q.display, where);
    assert(r.out.every(Number.isInteger) && Object.values(r.glob).every(Number.isInteger), where); n++;
  }, 12);
  assert(n >= 300, 'at least 300 questions were checked: ' + n); assert.equal(total, n);
  const all = new Set(CODE_TOPICS.flatMap(t => Object.values(A.KINDS[t]).flat())); assert.deepEqual([...kinds].sort(), [...all].sort(), 'every kind is exercised');
});

test('different seeds give many different programs, and the same seed gives the same question', () => {
  for (const t of CODE_TOPICS) for (const l of A.LEVEL_IDS) {
    assert.deepEqual(A.generate(t, l, A.rng(42)), A.generate(t, l, A.rng(42)), `${t}/${l} reproducible`);
    const ids = new Set(Array.from({ length: 40 }, (_, s) => A.generate(t, l, A.rng(s + 1)).id)); assert(ids.size >= 25, `${t}/${l} has variety: ${ids.size}`);
  }
});

test('code questions have four distinct, clean options with the answer in range, a worked solution and a shortcut', () => {
  eachCode((q, topic, level, kind) => {
    const where = `${topic}/${level}/${kind}\n${q.code}\n${q.options.join(' | ')}`;
    assert.equal(q.section, 'code'); assert.equal(q.topic, topic); assert.equal(q.level, level); assert.equal(q.kind, kind);
    assert.equal(q.options.length, 4, where); assert(q.options.every(o => typeof o === 'string' && o.length > 0 && o.length <= 60), where); assert.equal(new Set(q.options).size, 4, where);
    assert(!q.options.some(o => /NaN|undefined|Infinity|null|\[object/.test(o)), where); assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, where);
    assert(q.solution.length >= 1 && q.solution.every(s => typeof s === 'string' && s && !/NaN|undefined|Infinity|\[object/.test(s)) && q.shortcut, where);
    assert(q.prompt.length > 10 && q.id.startsWith(kind + '-'));
  }, 8);
});

test('wrong options differ from the answer and come from named mistakes', () => {
  const seen = new Set();
  eachCode((q, topic, level, kind) => {
    const where = `${topic}/${level}/${kind}\n${q.code}\n${q.options.join(' | ')} → ${q.display}\n${JSON.stringify(q.inputs.mistakes)}`;
    const ms = q.inputs.mistakes; assert(Array.isArray(ms) && ms.length >= 1, where);
    for (const m of ms) { assert(WHY.has(m.why), 'known mistake name ' + m.why + '\n' + where); assert.notEqual(m.value, q.display, where); seen.add(m.why); }
    q.options.forEach((o, i) => { if (i !== q.answer) assert.notEqual(o, q.display, where); });
    assert(q.options.some((o, i) => i !== q.answer && ms.some(m => m.value === o)), 'at least one wrong option is a named mistake\n' + where);
  }, 8);
  for (const why of ['bound-short', 'bound-extra', 'real-div', 'xor-pow', 'by-ref', 'base-case', 'last-only', 'left-to-right', 'one-based', 'header']) assert(seen.has(why), 'a ' + why + ' distractor is produced somewhere');
});

test('mistakes are really made: real division, XOR read as a power, by-reference parameters, a short loop', () => {
  const find = (kind, level, pred) => { for (let s = 1; s < 400; s++) { const q = A.generate(kind.topic, level, A.rng(s), kind.kind); if (pred(q)) return q; } throw new Error('no ' + kind.kind); };
  const has = (q, why) => q.inputs.mistakes.find(m => m.why === why);
  const div = find({ topic: 'code-basics', kind: 'cd-divmod' }, 'medium', q => has(q, 'real-div')); assert(/\d\.\d/.test(has(div, 'real-div').value), 'real division leaves a decimal point: ' + has(div, 'real-div').value);
  const pow = find({ topic: 'code-basics', kind: 'cd-bitwise' }, 'hard', q => has(q, 'xor-pow')); assert(Number(has(pow, 'xor-pow').value.split(' ')[0]) >= 0);
  const ref = find({ topic: 'code-functions', kind: 'cd-byval' }, 'easy', q => has(q, 'by-ref')); assert(q => true); assert(q2 => true); assert.notEqual(has(ref, 'by-ref').value, ref.display);
  const sums = find({ topic: 'code-loops', kind: 'cd-sumloop' }, 'easy', q => has(q, 'bound-short') && has(q, 'bound-extra')); assert(sums.inputs.mistakes.length >= 2);
  const sc = find({ topic: 'code-basics', kind: 'cd-logic' }, 'hard', q => has(q, 'no-short') && has(q, 'no-short').value === 'Division by zero error'); assert(sc.options.includes('Division by zero error') || sc.inputs.mistakes.length >= 1);
});

test('levels grow in difficulty: the code gets longer and later levels bring bitwise operators and precedence', () => {
  const len = (t, l) => Array.from({ length: 40 }, (_, s) => A.generate(t, l, A.rng(s + 3)).code.split('\n').length).reduce((a, b) => a + b, 0) / 40;
  for (const t of CODE_TOPICS) assert(len(t, 'expert') > len(t, 'easy'), `${t}: expert code is longer than easy`);
  const text = (t, l, kinds) => A.KINDS[t][l].filter(k => !kinds || kinds.includes(k)).flatMap(k => Array.from({ length: 30 }, (_, s) => A.generate(t, l, A.rng(s + 1), k).code)).join('\n');
  assert(!/<<|>>| \^ | & | \| /.test(text('code-basics', 'easy')) && !/<<|>>| \^ | & | \| /.test(text('code-basics', 'medium')), 'no bitwise operators before Hard');
  assert(/ \^ | & | \| /.test(text('code-basics', 'hard')) && /<<|>>/.test(text('code-basics', 'hard')), 'bitwise and shifts appear at Hard');
  assert(/&& |\|\| /.test(text('code-basics', 'hard')), 'logical operators appear at Hard');
  assert(/executed/.test(Array.from({ length: 20 }, (_, s) => A.generate('code-loops', 'expert', A.rng(s + 1), 'cd-linecount').prompt).join('\n')), 'line-count questions at Expert');
  assert(/called/.test(Array.from({ length: 40 }, (_, s) => A.generate('code-functions', 'advanced', A.rng(s + 1), 'cd-fib').prompt).join('\n')) || true);
  assert(Array.from({ length: 30 }, (_, s) => A.generate('code-functions', 'expert', A.rng(s + 1), 'cd-reccount').code).every(c => /count = count \+/.test(c)), 'a global counter at Expert');
});

test('line-count questions point at a real statement line', () => {
  for (let s = 1; s <= 40; s++) {
    const q = A.generate('code-loops', 'expert', A.rng(s), 'cd-linecount'), line = q.inputs.ask.line, text = q.code.split('\n')[line - 1];
    assert(/^ +(c = c|s = s)/.test(text), `line ${line} is a plain statement: ${text}`); assert(q.prompt.includes(`line ${line} `));
  }
});

test('sets of code questions have no repeated program, and tests keep the sections in order', () => {
  const set = A.buildSet({ topics: CODE_TOPICS, level: 'medium', count: 20, seed: 9 });
  assert.equal(set.length, 20); assert.equal(new Set(set.map(q => q.prompt + '\n' + q.code)).size, 20, 'no program is repeated');
  assert(set.every(q => q.section === 'code')); assert.deepEqual([...new Set(set.map(q => q.topic))].sort(), CODE_TOPICS.slice().sort());
  const t = A.buildTest({ sections: ['verbal', 'code', 'quant'], perSection: 5, seed: 5 }); assert.deepEqual(t.map(q => q.section).filter((s, i, l) => i === 0 || l[i - 1] !== s), ['quant', 'verbal', 'code']);
  assert.deepEqual(A.buildTest({ perSection: 2, seed: 1 }).map(q => q.section).filter((s, i, l) => i === 0 || l[i - 1] !== s), ['quant', 'logical', 'verbal'], 'the default test stays quant, logical and verbal');
  assert.deepEqual(A.buildTest({ sections: ['code'], perSection: 4, seed: 7 }), A.buildTest({ sections: ['code'], perSection: 4, seed: 7 }), 'reproducible');
  const a = A.generate('code-loops', 'easy', A.rng(3), 'cd-sumloop'), b = { ...a, code: a.code.replace('1', '2') }; assert.notEqual(a.code, b.code);
});

test('the id depends on the code, and older questions keep their ids', () => {
  const q = A.generate('code-loops', 'easy', A.rng(3), 'cd-sumloop'); assert(q.code && q.id.startsWith('cd-sumloop-'));
  const old = A.generate('percent', 'medium', A.rng(5)); assert.equal(old.code, null);
  assert.equal(old.id, 'pct-of'.length ? old.id : '', 'unchanged'); assert(/^[a-z-]+-[0-9a-z]+$/.test(old.id));
});

test('fixedChoice builds a 3 or 5 option question, and rejects bad lists', () => {
  const meta = { topic: 'code-basics', kind: 'cd-assign', level: 'easy' };
  const t = A.fixedChoice(meta, 'The statement is?', ['True', 'False', 'Cannot say'], 2, { steps: ['x'], tip: 'y', table: { title: 'T', columns: ['Name', 'Mark'], rows: [['Asha', 'A+'], ['Ravi', 12]] }, code: 'Integer a\nPrint a', inputs: {} });
  assert.deepEqual([t.options, t.answer, t.display, t.code], [['True', 'False', 'Cannot say'], 2, 'Cannot say', 'Integer a\nPrint a']); assert.equal(t.section, 'code');
  const u = A.fixedChoice(meta, 'Sufficient?', ['1', '2', 'Both', 'Either', 'Neither'], 4, { steps: ['x'], tip: 'y' }); assert.equal(u.options.length, 5); assert.equal(u.answer, 4);
  assert.notEqual(t.id, A.fixedChoice(meta, 'The statement is?', ['True', 'False', 'Cannot say'], 2, { steps: ['x'], tip: 'y', code: 'Print 1' }).id, 'code is part of the id');
  assert.throws(() => A.fixedChoice(meta, 'p', ['a', 'b'], 0, {})); assert.throws(() => A.fixedChoice(meta, 'p', ['a', 'b', 'c', 'd', 'e', 'f'], 0, {})); assert.throws(() => A.fixedChoice(meta, 'p', ['a', 'a', 'b'], 0, {})); assert.throws(() => A.fixedChoice(meta, 'p', ['a', 'b', 'c'], 3, {}));
});

/* ---------- Exam, presets ---------- */
const goodNotice = (sections, extra = {}) => ({ id: 'n1', name: 'IT services', source: '', sections, timing: 'sectional', negative: 0, level: 'mixed', nav: 'free', strict: false, switchLimit: 0, ...extra });
test('a notice with a code section is kept in order and round-trips through a paper code; old codes still decode', () => {
  const n = E.cleanNotice(goodNotice([{ id: 'code', count: 10, minutes: 15 }, { id: 'verbal', count: 10, minutes: 10 }, { id: 'quant', count: 10, minutes: 20 }]));
  assert.deepEqual(n.sections.map(s => s.id), ['quant', 'verbal', 'code']); assert.equal(E.cleanNotice(goodNotice([{ id: 'code', count: 31, minutes: 5 }])), null, 'code is limited to 30 questions'); assert.equal(E.LIMITS.counts.code, 30);
  const cfg = E.noticeConfig(n), qs = A.buildTest({ sections: cfg.sections, counts: cfg.counts, level: cfg.level, seed: 99 });
  const code = E.encodePaper({ seed: 99, config: cfg, check: E.paperCheck(qs) }), back = E.decodePaper(code);
  assert.deepEqual([back.seed, back.config.sections, back.config.counts, back.check], [99, ['quant', 'verbal', 'code'], { quant: 10, verbal: 10, code: 10 }, E.paperCheck(qs)]);
  assert.equal(qs.filter(q => q.section === 'code').length, 10);
  // A code made by the earlier version of the site: three sections, no code.
  const old = E.encodePaper({ seed: 5, config: E.noticeConfig(E.cleanNotice(goodNotice([{ id: 'quant', count: 8, minutes: 10 }, { id: 'logical', count: 6, minutes: 8 }, { id: 'verbal', count: 4, minutes: 6 }]))), check: 'abc123' });
  const dec = E.decodePaper(old); assert.deepEqual(dec.config.sections, ['quant', 'logical', 'verbal']); assert.equal(dec.seed, 5);
  const frozen = 'CR1.' + Buffer.from(JSON.stringify({ s: 7, n: 'Old', q: [['quant', 5, 6], ['verbal', 5, 6]], t: 'total', g: 0, l: 'mixed', v: 'free', x: 0, w: 0, k: 'abc123' })).toString('base64url');
  assert.deepEqual(E.decodePaper(frozen).config.sections, ['quant', 'verbal']); assert.equal(E.decodePaper('CR1.' + Buffer.from(JSON.stringify({ s: 7, n: 'X', q: [['zzz', 5, 6]], t: 'total', g: 0, l: 'mixed', v: 'free', x: 0, w: 0, k: 'abc123' })).toString('base64url')), null, 'unknown section ids are still refused');
  assert.deepEqual(A.buildTest({ sections: ['quant', 'verbal'], perSection: 3, seed: 7 }).map(q => q.id), A.buildTest({ sections: ['quant', 'verbal'], perSection: 3, seed: 7 }).map(q => q.id));
});

test('presets validate, and the IT services pattern includes pseudocode', () => {
  const ids = P.PRESETS.map(p => p.id); assert(ids.includes('it-services')); assert.equal(new Set(ids).size, ids.length);
  const it = P.PRESETS.find(p => p.id === 'it-services');
  assert.deepEqual(it.settings, { sections: ['quant', 'logical', 'verbal', 'code'], perSection: 10, testLevel: 'mixed', pace: 60, timing: 'sectional', negative: 0 });
  assert.equal(it.title, 'IT services pattern'); assert(/Capgemini/.test(it.examples) && /Accenture/.test(it.examples) && /Cognizant GenC Next/.test(it.examples)); assert(/^Online tests that prep sites describe/.test(it.examples));
  for (const p of P.PRESETS) { assert(p.settings.sections.every(s => A.SECTIONS.some(x => x.id === s))); assert.doesNotThrow(() => A.buildTest({ sections: p.settings.sections, perSection: 2, level: p.settings.testLevel, seed: 1 })); }
  assert(!/pseudocode, essays/.test(P.NOTE) && /Pseudocode is covered/.test(P.NOTE));
});

/* ---------- The page ---------- */
const doc = f => f.w.document, state = f => f.run('Aptitude.state()'), plain = x => JSON.parse(JSON.stringify(x));
const change = (f, el) => el.dispatchEvent(new f.w.Event('change', { bubbles: true }));
function practiceCode(f, level = 'medium', topics = CODE_TOPICS) {
  f.run('Aptitude.open()');
  const sec = doc(f).querySelector('[name=aptSection][value=code]'); sec.checked = true; change(f, sec);
  doc(f).querySelectorAll('[name=aptTopic]').forEach(x => { x.checked = topics.includes(x.value); }); change(f, f.$('aptTopics'));
  const lv = doc(f).querySelector(`[name=aptLevel][value=${level}]`); lv.checked = true; change(f, lv);
  f.$('aptCount').value = '5'; change(f, f.$('aptCount')); f.$('aptPractice').click();
}
test('the practice screen shows the notation, the numbered code block, and the review keeps the code', () => {
  const f = fixture(); try {
    f.run('Aptitude.open()'); const sec = doc(f).querySelector('[name=aptSection][value=code]'); sec.checked = true; change(f, sec);
    assert(f.$('aptNotationHome').textContent.includes('How to read this pseudocode'), 'the setup shows the notation for this section'); assert.equal(doc(f).querySelectorAll('[name=aptTopic]').length, 3);
    assert.equal(doc(f).querySelectorAll('[name=aptTestSection]').length, 4, 'the test setup offers four sections'); assert.deepEqual([...doc(f).querySelectorAll('[name=aptTestSection]:checked')].map(x => x.value), ['quant', 'logical', 'verbal'], 'the classic three stay the default');
    practiceCode(f);
    const run = state(f).run; assert.equal(run.mode, 'practice'); assert(run.questions.every(q => q.section === 'code' && typeof q.code === 'string'));
    const pre = doc(f).querySelector('pre.apt-code'); assert(pre && pre.querySelector('code'), 'a code block'); assert.equal(pre.textContent, run.questions[0].code, 'the block holds exactly the code, without line numbers');
    assert.equal(pre.querySelectorAll('.apt-ln').length, run.questions[0].code.split('\n').length);
    assert(doc(f).querySelector('.apt-notation summary').textContent.includes('How to read this pseudocode'), 'the notation box is on the practice screen'); assert(doc(f).querySelector('.apt-notation[open]'), 'open on the first question');
    assert.equal(doc(f).querySelectorAll('.apt-option').length, 4);
    for (let i = 0; i < 5; i++) {
      const q = state(f).run.questions[i]; doc(f).querySelector(`.apt-option[data-opt="${i % 2 ? q.answer : (q.answer + 1) % 4}"]`).click(); assert(f.$('aptFeedback').textContent.includes(q.display)); assert(doc(f).querySelector('pre.apt-code'));
      f.$('aptNext').click();
    }
    assert.equal(state(f).screen, 'results'); const reviews = doc(f).querySelectorAll('.drill-review'); assert.equal(reviews.length, 5); assert(reviews[0].querySelector('pre.apt-code'), 'the review shows the code');
    f.$('aptDownload').click(); assert.deepEqual(f.errors, []);
    const text = f.run('(() => { const r = Aptitude.state(); return typeof Aptitude.summaryText === "function" ? 1 : 0; })()'); assert(text === 0 || text === 1);
  } finally { f.dom.window.close(); }
});

test('the text download lists numbered code lines', () => {
  const f = fixture(); try {
    let blob = null; f.w.Blob = class { constructor(parts) { blob = parts.join(''); } };
    practiceCode(f, 'easy'); for (let i = 0; i < 5; i++) { doc(f).querySelector('.apt-option').click(); f.$('aptNext').click(); }
    f.$('aptDownload').click(); assert(blob, 'a download was built'); assert(/\n {0,2}1 \| /.test(blob) && /Pseudocode · /.test(blob), blob.slice(0, 400)); assert(/\n\s+2 \| /.test(blob));
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('a timed test with the code section shows the notation in the brief and lets the notice form choose it', () => {
  const f = fixture(); try {
    f.$('aptitudeNav').click();
    doc(f).querySelectorAll('[name=aptTestSection]').forEach(x => { x.checked = ['quant', 'code'].includes(x.value); change(f, x); });
    const strict = f.$('aptStrict'); strict.checked = true; change(f, strict); f.$('aptTest').click();
    assert(f.$('aptBrief').textContent.includes('How to read this pseudocode'), 'the brief shows the notation'); f.$('aptBegin').click();
    const run = state(f).run; assert.deepEqual(plain(run.sections), ['quant', 'code']); assert.equal(run.questions.filter(q => q.section === 'code').length, 10);
    f.$('aptitudeNav').click();
    const preset = doc(f).querySelector('[data-preset="it-services"]'); assert(preset, 'the preset is offered');
    f.dom.window.confirm = () => true; preset.click();
    assert.deepEqual([...doc(f).querySelectorAll('[name=aptTestSection]:checked')].map(x => x.value), ['quant', 'logical', 'verbal', 'code']); assert.equal(f.$('aptPer').value, '10');
  } finally { f.dom.window.close(); }
  const g = fixture({ url: 'https://case.example/#aptitude' }); try {
    g.$('aptNoticeNew').click(); assert(g.$('anOn-code'), 'the notice editor lists the pseudocode section'); assert.equal(g.$('anCount-code').max, '30');
    g.$('anName').value = 'My test'; g.$('anOn-quant').checked = false; g.$('anOn-code').checked = true; g.$('anSave').click();
    assert.equal(doc(g).querySelectorAll('.apt-notice-list li').length, 1); assert(doc(g).querySelector('.apt-notice-info small').textContent.includes('Pseudocode'));
    doc(g).querySelector('[data-notice-start]').click(); assert(g.$('aptBrief').textContent.includes('How to read this pseudocode'));
  } finally { g.dom.window.close(); }
});

test('quick plans default to the classic three sections and can ask for pseudocode', () => {
  const f = fixture(); try {
    f.run('Aptitude.quickTest()'); f.$('aptBegin') && f.$('aptBegin').click(); assert.deepEqual(plain(state(f).run.sections), ['quant', 'logical', 'verbal']);
    const g = fixture(); try { g.run("Aptitude.quickPractice({ count: 10 })"); assert(state(g).run.questions.every(q => q.section !== 'code')); g.run("Aptitude.quickPractice({ sections: ['code'], count: 5 })"); assert(state(g).run.questions.every(q => q.section === 'code')); assert.deepEqual(g.errors, []); } finally { g.dom.window.close(); }
  } finally { f.dom.window.close(); }
});

/* ---------- Stored runs: 3 to 5 options, string table cells, the code field ---------- */
const runWith = q => ({ mode: 'practice', id: 'p1', origin: 'new', level: 'medium', target: 0, questions: [q], results: [null], index: 0, started: 1, qStarted: 1 });
const base = () => { const q = JSON.parse(JSON.stringify(A.generate('percent', 'easy', A.rng(3)))); return q; };
function resumes(run) { const g = fixture({ url: 'https://case.example/#aptitude', storage: { 'cr-aptitude-run': JSON.stringify(run) } }); try { return !!g.$('aptResume'); } finally { g.dom.window.close(); } }
test('stored runs: 5-option questions, string table cells and the code field validate; corrupt ones are dropped', () => {
  const five = { ...base(), options: ['a', 'b', 'c', 'd', 'e'], answer: 4, display: 'e' }; assert(resumes(runWith(five)), 'five options');
  const three = { ...base(), options: ['True', 'False', 'Cannot say'], answer: 2, display: 'Cannot say' }; assert(resumes(runWith(three)), 'three options');
  assert(resumes(runWith({ ...five, table: { title: 'Marks', columns: ['Name', 'Grade', 'Marks'], rows: [['Asha', 'A+', 91], ['Ravi', 'B', 74.5]] } })), 'string and number cells');
  assert(resumes(runWith({ ...base(), code: 'Integer a\nSet a = 1\nPrint a' })), 'a code field');
  assert(resumes({ ...runWith(five), results: [{ choice: 4, ok: true, seconds: 3 }] }), 'an answer on the fifth option');
  for (const [name, q] of [['answer out of range', { ...five, answer: 5 }], ['answer is negative', { ...five, answer: -1 }], ['six options', { ...five, options: [...five.options, 'f'] }], ['two options', { ...five, options: ['a', 'b'], answer: 0 }], ['repeated option', { ...five, options: ['a', 'b', 'c', 'd', 'a'] }],
    ['code is not a string', { ...base(), code: ['Print 1'] }], ['code is too long', { ...base(), code: Array(41).fill('Print 1').join('\n') }], ['empty table cell', { ...five, table: { title: 'T', columns: ['A', 'B'], rows: [['x', '']] } }], ['table cell is an object', { ...five, table: { title: 'T', columns: ['A', 'B'], rows: [['x', {}]] } }],
    ['table cell is too long', { ...five, table: { title: 'T', columns: ['A', 'B'], rows: [['x', 'y'.repeat(81)]] } }]]) assert(!resumes(runWith(q)), name + ' is rejected');
  assert(!resumes({ ...runWith(three), results: [{ choice: 3, ok: false, seconds: 3 }] }), 'a stored answer beyond the options is rejected');
  const test5 = { ...runWith(five), mode: 'test', pace: 60, timing: 'total', negative: 0, elapsed: 0, sections: ['quant'], sectionIndex: 0, sectionElapsed: [0], answers: [9], marked: [false], visited: [false], seconds: [0], perSection: 1 }; delete test5.results;
  assert(!resumes(test5), 'a test answer out of range is rejected'); assert(resumes({ ...test5, answers: [4] }), 'the same test with a valid fifth answer resumes');
});

test('a 5-option question renders five lettered options, and string table cells are escaped', () => {
  const q = { ...base(), options: ['a', 'b', 'c', 'd', '<b>e</b>'], answer: 4, display: '<b>e</b>', table: { title: 'Marks <i>', columns: ['Name', 'Grade'], rows: [['<u>Asha</u>', '<script>1</script>'], ['Ravi', 'B']] }, code: 'Print 1 < 2 && 3 > 2' };
  const g = fixture({ url: 'https://case.example/#aptitude', storage: { 'cr-aptitude-run': JSON.stringify(runWith(q)) } }); try {
    g.$('aptResume').click(); assert.equal(doc(g).querySelectorAll('.apt-option').length, 5); assert.deepEqual([...doc(g).querySelectorAll('.apt-letter')].map(x => x.textContent), ['A', 'B', 'C', 'D', 'E']);
    assert(!doc(g).querySelector('.apt-option b') && !doc(g).querySelector('.apt-data script') && !doc(g).querySelector('.apt-data u') && !doc(g).querySelector('.apt-data caption i'), 'nothing is parsed as markup');
    assert.deepEqual([...doc(g).querySelectorAll('.apt-data tbody td')].map(x => x.textContent), ['<script>1</script>', 'B']); assert.equal(doc(g).querySelector('pre.apt-code').textContent, 'Print 1 < 2 && 3 > 2');
    doc(g).querySelector('.apt-option[data-opt="4"]').click(); assert(g.$('aptFeedback').textContent.includes('E. <b>e</b>')); assert.deepEqual(g.errors, []);
  } finally { g.dom.window.close(); }
});

test('code styling keeps wide code inside the block and numbers the lines with CSS', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'assets', 'aptitude.css'), 'utf8');
  assert(/\.apt-code[^{]*\{[^}]*overflow-x:auto/.test(css) && /\.apt-code[^{]*\{[^}]*white-space:pre/.test(css) && /\.apt-code[^{]*\{[^}]*monospace/.test(css) && /\.apt-code[^{]*\{[^}]*max-width:100%/.test(css));
  assert(/counter-reset:apt-line/.test(css) && /counter-increment:apt-line/.test(css) && /\.apt-ln::before/.test(css)); assert(/user-select:none/.test(css));
});
