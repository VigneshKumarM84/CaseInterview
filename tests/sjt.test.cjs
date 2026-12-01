/* Situational judgement practice: the bank and the rules (Node, no DOM), then the screens (jsdom, with time faked). */
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../content/sjt.js'), L = require('../src/sjt-logic.js'); const { fixture } = require('./dom.cjs');

const BANK = C.SCENARIOS, byId = id => BANK.find(s => s.id === id);
const best = s => L.keyOf(s).most, worst = s => L.keyOf(s).least;
const words = s => s.trim().split(/\s+/).length;

/* ---------- The bank ---------- */
test('the bank is sound: validateBank finds nothing, and ids and fields are complete', () => {
  assert.deepEqual(L.validateBank(), []);
  assert.equal(new Set(BANK.map(s => s.id)).size, BANK.length);
  for (const s of BANK) {
    assert.equal(s.responses.length, 4, s.id);
    for (const f of ['id', 'competency', 'role', 'situation', 'question', 'principle']) assert.ok(typeof s[f] === 'string' && s[f].trim(), `${s.id} ${f}`);
    const n = words(s.situation); assert.ok(n >= 60 && n <= 120, `${s.id} situation has ${n} words`);
    for (const r of s.responses) {
      assert.ok(Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 4, s.id);
      assert.ok(C.STYLES.some(x => x.id === r.style), `${s.id} style ${r.style}`);
      assert.ok(r.text.trim() && r.why.trim(), s.id);
    }
    assert.ok(C.COMPETENCIES.some(c => c.id === s.competency), s.id);
  }
});
test('every scenario has exactly one best and one worst response', () => {
  for (const s of BANK) {
    const r = s.responses.map(x => x.rating);
    assert.equal(r.filter(x => x === Math.max(...r)).length, 1, `${s.id} best`);
    assert.equal(r.filter(x => x === Math.min(...r)).length, 1, `${s.id} worst`);
    assert.ok(Math.max(...r) > Math.min(...r), s.id);
  }
});
test('validateBank catches a broken scenario', () => {
  const broken = { ...C, SCENARIOS: [{ ...BANK[0], responses: BANK[0].responses.map(r => ({ ...r, rating: 3 })) }, { ...BANK[0] }] };
  const bad = L.validateBank(broken).join('\n');
  assert.match(bad, /best response is not unique/); assert.match(bad, /duplicate id/);
});
test('size and spread: at least 36 scenarios, 6 per competency, 8 per level', () => {
  assert.ok(BANK.length >= 36);
  for (const c of C.COMPETENCIES) assert.ok(BANK.filter(s => s.competency === c.id).length >= 6, c.id);
  for (const lv of [1, 2, 3]) assert.ok(BANK.filter(s => s.level === lv).length >= 8, 'level ' + lv);
  assert.equal(C.COMPETENCIES.length, 6);
});
test('the best answer is not predictable: position, length and style', () => {
  const pos = [0, 0, 0, 0]; let longest = 0; const styles = new Set();
  for (const s of BANK) {
    pos[best(s)]++;
    const len = s.responses.map(r => r.text.length); if (len.indexOf(Math.max(...len)) === best(s)) longest++;
    styles.add(s.responses[best(s)].style);
  }
  pos.forEach((n, i) => assert.ok(n > 0 && n / BANK.length <= 0.35, `position ${i} holds ${n} of ${BANK.length}`));
  assert.ok(longest < BANK.length / 2, `the best answer is the longest in ${longest} of ${BANK.length}`);
  assert.ok(styles.has('direct') && styles.has('escalate') && styles.has('involve'), [...styles].join());
  assert.ok(BANK.filter(s => s.responses[best(s)].style === 'involve').length < BANK.length * 0.7);
});
test('the bank is written in British spelling and plain punctuation', () => {
  const all = JSON.stringify(BANK);
  for (const w of ['organize', 'prioritize', 'color ', 'behavior', 'program ', 'judgment', 'apologize', 'recognize']) assert.ok(!all.includes(w), w);
  assert.doesNotMatch(all, /[—–]/, 'no dashes');
});

/* ---------- Scoring ---------- */
test('most-least: one point for each match with the key', () => {
  const s = byId('own-tracker'), k = L.keyOf(s), other = [0, 1, 2, 3].filter(i => i !== k.most && i !== k.least);
  assert.equal(L.score('most-least', s, { most: k.most, least: k.least }).points, 2);
  assert.equal(L.score('most-least', s, { most: k.most, least: other[0] }).points, 1);
  assert.equal(L.score('most-least', s, { most: other[0], least: k.least }).points, 1);
  assert.equal(L.score('most-least', s, { most: k.least, least: k.most }).points, 0);
  assert.equal(L.score('most-least', s, null).points, 0); assert.equal(L.score('most-least', s, null).max, 2);
  assert.equal(L.score('most-least', s, { most: k.most, least: null }).points, 1, 'a partial answer scores what it earned');
});
test('rate: 1 for exact, 0.5 for one step away, 0 otherwise, out of 4', () => {
  const s = byId('own-tracker'), key = L.keyOf(s).ratings;
  assert.equal(L.score('rate', s, { ratings: key }).points, 4);
  const near = key.map((v, i) => i === 0 ? (v === 4 ? 3 : v + 1) : v);
  assert.equal(L.score('rate', s, { ratings: near }).points, 3.5);
  const far = key.map((v, i) => i === 0 ? (v <= 2 ? v + 2 : v - 2) : v);
  assert.equal(L.score('rate', s, { ratings: far }).points, 3);
  assert.equal(L.score('rate', s, { ratings: key.map(v => v <= 2 ? v + 2 : v - 2) }).points, 0);
  assert.equal(L.score('rate', s, { ratings: [key[0], null, null, null] }).points, 1);
  assert.equal(L.score('rate', s, null).max, 4);
});
test('cleanAnswer keeps partial answers and drops malformed ones', () => {
  assert.deepEqual(L.cleanAnswer('most-least', { most: 2, least: null }), { most: 2, least: null });
  assert.deepEqual(L.cleanAnswer('most-least', { most: 2, least: 2 }), { most: 2, least: null });
  assert.equal(L.cleanAnswer('most-least', { most: 9, least: 'x' }), null);
  assert.equal(L.cleanAnswer('rate', { ratings: [1, 2, 3] }), null);
  assert.deepEqual(L.cleanAnswer('rate', { ratings: [1, 7, 3, 4] }), { ratings: [1, null, 3, 4] });
  assert.equal(L.cleanAnswer('nope', { most: 1 }), null); assert.equal(L.cleanAnswer('rate', 'x'), null);
});

/* ---------- Building sets ---------- */
test('buildSet is reproducible with a seed and differs between seeds', () => {
  const a = L.buildSet({ count: 10, seed: 42 }), b = L.buildSet({ count: 10, seed: 42 }), c = L.buildSet({ count: 10, seed: 43 });
  assert.deepEqual(a, b); assert.notDeepEqual(a, c); assert.equal(a.length, 10); assert.equal(new Set(a.map(x => x.id)).size, 10);
});
test('buildSet balances across the chosen competencies', () => {
  const comp = id => byId(id).competency;
  for (const seed of [1, 2, 3, 4, 5]) {
    const set = L.buildSet({ count: 12, seed }), n = {}; set.forEach(x => { n[comp(x.id)] = (n[comp(x.id)] || 0) + 1; });
    assert.deepEqual(Object.values(n), [2, 2, 2, 2, 2, 2], `seed ${seed}`);
  }
  const two = L.buildSet({ competencies: ['customer', 'learning'], count: 5, seed: 7 }), m = two.map(x => comp(x.id));
  assert.ok(m.every(c => c === 'customer' || c === 'learning')); assert.ok(Math.abs(m.filter(c => c === 'customer').length - m.filter(c => c === 'learning').length) <= 1);
  assert.equal(L.buildSet({ competencies: ['customer'], count: 10, seed: 1 }).length, 7, 'one competency gives at most its seven');
  assert.ok(L.buildSet({ levels: [3], count: 8, seed: 1 }).every(x => byId(x.id).level === 3));
});
test('buildSet avoids recent scenarios while there are others, and falls back when there are not', () => {
  const first = L.buildSet({ count: 12, seed: 5 }).map(x => x.id), next = L.buildSet({ count: 12, seed: 6, recent: first });
  assert.ok(next.every(x => !first.includes(x.id)));
  const all = BANK.map(s => s.id), full = L.buildSet({ count: 12, seed: 6, recent: all });
  assert.equal(full.length, 12, 'when everything is recent it still builds a set');
  const ownRecent = BANK.filter(s => s.competency === 'ownership').slice(0, 5).map(s => s.id);
  const own = L.buildSet({ competencies: ['ownership'], count: 2, seed: 9, recent: ownRecent }).map(x => x.id);
  assert.ok(own.every(id => !ownRecent.includes(id)));
});
test('the response shuffle maps back to the authored index', () => {
  const seen = new Set();
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const item of L.buildSet({ count: 12, seed })) {
    assert.deepEqual([...item.order].sort(), [0, 1, 2, 3]); seen.add(item.order.join());
    const sc = byId(item.id), shown = L.shown(item);
    shown.responses.forEach((r, pos) => { assert.equal(r.index, item.order[pos]); assert.equal(r.text, sc.responses[r.index].text); assert.equal(r.rating, sc.responses[r.index].rating); });
  }
  assert.ok(seen.size > 4, 'orders vary');
  const item = { id: 'own-tracker', order: [3, 2, 1, 0] }, shown = L.shown(item), s = byId('own-tracker');
  const pick = shown.responses.find(r => r.rating === 4).index;
  assert.equal(L.score('most-least', s, { most: pick, least: worst(s) }).points, 2, 'answers are scored against authored indexes');
});

/* ---------- Patterns and summaries ---------- */
function missAs(style, n, fmt = 'most-least') {
  const out = [];
  for (const s of BANK) {
    if (out.length >= n) break;
    const wrong = s.responses.findIndex((r, i) => r.style === style && i !== best(s));
    if (wrong < 0) continue;
    const answer = fmt === 'most-least' ? { most: wrong, least: worst(s) === wrong ? best(s) : worst(s) } : { ratings: s.responses.map((r, i) => i === wrong ? Math.min(4, r.rating + 1) : r.rating) };
    out.push(L.cleanResult({ id: s.id, format: fmt, answer }));
  }
  return out;
}
test('patterns says nothing for fewer than three misses', () => {
  assert.deepEqual(L.patterns([]), []); assert.deepEqual(L.patterns(missAs('defer', 2)), []);
  const perfect = BANK.slice(0, 6).map(s => L.cleanResult({ id: s.id, format: 'most-least', answer: { most: best(s), least: worst(s) } }));
  assert.deepEqual(L.patterns(perfect), []);
  assert.deepEqual(L.patterns('nonsense'), []);
});
test('patterns names the style and the count it rests on', () => {
  const notes = L.patterns(missAs('defer', 3));
  assert.equal(notes.length, 1); assert.match(notes[0], /In 3 of your 3 misses you chose the response that waits or avoids the problem \(defer\)\./);
  const rated = L.patterns(missAs('cut', 4, 'rate')); assert.match(rated[0], /In 4 of your 4 misses you rated too highly the response that cuts a corner or bends a rule \(cut\)\./);
  const mixed = L.patterns([...missAs('defer', 3), ...missAs('cut', 3)]); assert.equal(mixed.length, 2); assert.ok(mixed.every(x => /In 3 of your 6 misses/.test(x)));
  const spread = L.patterns([...missAs('defer', 2), ...missAs('cut', 2), ...missAs('escalate', 1)]);
  assert.equal(spread.length, 1); assert.match(spread[0], /5 misses.*spread/);
});
test('summarise gives a share per competency over recent runs', () => {
  const s = byId('own-tracker'), entry = { id: 'x', at: 1, mode: 'practice', format: 'most-least', seconds: null, results: [{ id: s.id, format: 'most-least', answer: { most: best(s), least: worst(s) } }] };
  const rows = L.summarise([entry]), own = rows.find(r => r.id === 'ownership');
  assert.equal(own.share, 100); assert.equal(own.scenarios, 1); assert.equal(rows.find(r => r.id === 'customer').share, null);
  assert.equal(rows.length, 6);
});
test('exportText states the totals, the reasons and the honest note', () => {
  const set = L.buildSet({ count: 5, seed: 3 }), entry = L.finish({ id: 'r', mode: 'practice', format: 'rate', items: set, answers: set.map(() => null), started: 0, limit: null }, 1_700_000_000_000);
  const text = L.exportText(entry);
  assert.match(text, /CASE ROOM: SITUATIONAL JUDGEMENT PRACTICE/); assert.match(text, /Overall: 0 of 20 points \(0%\) over 5 scenarios/);
  assert.match(text, /Why: /); assert.match(text, /Principle: /); assert.match(text, /Every employer writes its own/);
  assert.equal(L.exportText({ junk: 1 }), '');
});

/* ---------- Cleaning stored data ---------- */
test('cleaning drops corrupt history and keeps good entries', () => {
  const s = byId('own-tracker'), good = { id: 'h1', at: 5, mode: 'test', format: 'rate', seconds: 100, results: [{ id: s.id, format: 'rate', answer: { ratings: [1, 2, 3, 4] }, points: 99, max: 99 }] };
  const out = L.cleanHistory([good, null, 'x', 7, { ...good, at: 'now' }, { ...good, mode: 'quiz' }, { ...good, results: [] }, { ...good, results: [{ id: 'ghost', format: 'rate' }] }, { ...good, format: 'most-least' }, { ...good, id: 'h2' }]);
  assert.equal(out.length, 2); assert.deepEqual(out.map(x => x.id), ['h1', 'h2']);
  assert.ok(out[0].results[0].points <= 4 && out[0].results[0].max === 4, 'points are recomputed, not trusted');
  assert.deepEqual(L.cleanHistory('nope'), []); assert.deepEqual(L.cleanHistory({}), []);
  assert.equal(L.cleanHistory(Array.from({ length: 80 }, (_, i) => ({ ...good, id: 'n' + i }))).length, 50);
});
test('cleaning drops a corrupt run and keeps an answer in progress', () => {
  const run = L.newRun({ mode: 'test', format: 'most-least', count: 12, seed: 3, now: 1000 });
  assert.equal(run.limit, 900); assert.equal(L.newRun({ mode: 'test', format: 'rate', count: 20, seed: 3, now: 1 }).limit, 1500);
  const partial = { ...run, answers: run.answers.map((a, i) => i === 0 ? { most: 1, least: null } : null) };
  assert.deepEqual(L.cleanRun(partial).answers[0], { most: 1, least: null });
  for (const bad of [null, 'x', {}, { ...run, items: [] }, { ...run, items: [{ id: 'ghost', order: [0, 1, 2, 3] }] }, { ...run, items: [{ id: run.items[0].id, order: [0, 0, 1, 2] }] }, { ...run, format: 'x' }, { ...run, mode: 'x' }, { ...run, started: 'now' }, { ...run, limit: -5 }, { ...run, items: [run.items[0], run.items[0]] }])
    assert.equal(L.cleanRun(bad), null, JSON.stringify(bad).slice(0, 60));
  assert.equal(L.cleanRun({ ...run, index: 99 }).index, 0);
  assert.equal(L.cleanRun({ ...run, answers: 'junk' }).answers.every(a => a === null), true);
});
test('the clock comes from the start time', () => {
  const run = L.newRun({ mode: 'test', format: 'rate', count: 12, seed: 1, now: 10_000 });
  assert.equal(L.secondsLeft(run, 10_000), 900); assert.equal(L.secondsLeft(run, 10_000 + 100_500), 800); assert.equal(L.secondsLeft(run, 10_000 + 899_001), 1);
  assert.equal(L.timeUp(run, 10_000 + 899_001), false); assert.equal(L.timeUp(run, 10_000 + 900_000), true); assert.equal(L.timeUp(run, 10_000 + 5_000_000), true);
  assert.equal(L.secondsLeft(L.newRun({ mode: 'practice', format: 'rate', count: 5, seed: 1, now: 1 }), 99), null);
});

/* ---------- The screens ---------- */
const q = (f, s) => f.w.document.querySelector(s), qa = (f, s) => [...f.w.document.querySelectorAll(s)];
const text = f => q(f, '#app').textContent;
const at = (f, ms) => f.run(`Date.now = () => ${ms}`);
const URL_SJT = 'https://case.example/#sjt';
const state = f => JSON.parse(f.run('JSON.stringify(SJTTool.state())'));
const store = (f, k) => JSON.parse(f.w.localStorage.getItem(k));
const click = (f, el) => el.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }));
const clean = (f, label) => { assert.deepEqual(f.errors, [], `${label}: no script errors`); assert.doesNotMatch(text(f), /undefined|NaN|\[object/, label); };
/* Answers the scenario on screen the way the key does (or wrongly when `wrong`). */
function answerScene(f, { wrong = false } = {}) {
  const run = state(f).run, item = run.items[run.index], s = byId(item.id), k = L.keyOf(s);
  const btn = sel => { const b = q(f, sel); assert.ok(b, sel); click(f, b); };
  if (run.format === 'most-least') { btn(`[data-most="${wrong ? k.least : k.most}"]`); btn(`[data-least="${wrong ? k.most : k.least}"]`); }
  else s.responses.forEach((r, i) => btn(`[data-rate="${i}:${wrong ? 5 - r.rating : r.rating}"]`));
}
const T0 = 1_800_000_000_000;

test('the home page renders with the honest note, both modes and no errors', () => {
  const f = fixture({ url: URL_SJT }); try {
    assert.equal(f.run('view'), 'sjt'); assert.equal(state(f).screen, 'home'); assert.equal(f.w.location.hash, '#sjt');
    assert.match(q(f, '.bh-title').textContent, /Judge the situation/); assert.match(text(f), /situational judgement test/);
    assert.match(text(f), /Every employer writes its own key\. This one was written for Case Room from common guidance: own the problem, be honest, keep commitments, involve the right person early, protect the customer\. Use the reasons, not the score\./);
    assert.equal(qa(f, 'input[name="sjtComp"]').length, 6); assert.ok(qa(f, 'input[name="sjtComp"]').every(c => c.checked));
    assert.equal(q(f, 'input[name="sjtFormat"]:checked').value, 'most-least'); assert.equal(q(f, 'input[name="sjtCount"]:checked').value, '5');
    assert.match(text(f), /15:00/); assert.match(text(f), /25:00/);
    assert.equal(q(f, '.bh-resume'), null); assert.equal(q(f, '#sjtClear'), null);
    assert.ok(f.$('sjtStartP') && f.$('sjtStartT')); clean(f, 'home');
  } finally { f.dom.window.close(); }
});
test('a practice scenario can be answered, checked and shows the reasons', () => {
  const f = fixture({ url: URL_SJT }); try {
    f.$('sjtStartP').click(); assert.equal(state(f).screen, 'scene'); assert.equal(f.w.location.hash, '#sjt');
    assert.equal(qa(f, '#sjtList .sjt-resp').length, 4); assert.match(text(f), /1 OF 5/); assert.equal(q(f, '#sjtClock'), null);
    assert.ok(qa(f, '#sjtList button').every(b => b.hasAttribute('aria-pressed')));
    f.$('sjtCheck').click(); assert.match(f.$('flowHint').textContent, /Mark both/); assert.equal(q(f, '.sjt-fb'), null, 'no feedback before an answer');
    const run = state(f).run, s = byId(run.items[0].id), k = L.keyOf(s);
    click(f, q(f, `[data-most="${k.most}"]`)); assert.equal(q(f, `[data-most="${k.most}"]`).getAttribute('aria-pressed'), 'true');
    assert.deepEqual(store(f, 'cr-sjt-run').answers[0], { most: k.most, least: null }, 'a partial answer is kept');
    click(f, q(f, `[data-least="${k.most}"]`)); assert.equal(q(f, `[data-most="${k.most}"]`).getAttribute('aria-pressed'), 'false', 'choosing the same one as least moves it');
    click(f, q(f, `[data-most="${k.most}"]`)); click(f, q(f, `[data-least="${k.least}"]`));
    f.$('sjtCheck').click();
    assert.equal(qa(f, '.sjt-fb').length, 4); for (const r of s.responses) assert.ok(text(f).includes(r.why), 'every reason shown');
    assert.ok(text(f).includes(s.principle)); assert.match(text(f), /You scored 2 of 2/); assert.match(text(f), /Key: 4 · Very effective/);
    assert.match(text(f), /You chose this as the most effective/); assert.ok(qa(f, '#sjtList button').every(b => b.disabled));
    f.$('sjtNext').click(); assert.match(text(f), /2 OF 5/); assert.equal(q(f, '.sjt-fb'), null); clean(f, 'practice');
    answerScene(f, { wrong: true }); f.$('sjtCheck').click(); assert.match(text(f), /You scored 0 of 2/);
  } finally { f.dom.window.close(); }
});
test('rate format: all four must be rated before checking, and near misses score half', () => {
  const f = fixture({ url: URL_SJT }); try {
    q(f, 'input[name="sjtFormat"][value="rate"]').checked = true; q(f, 'input[name="sjtCount"][value="10"]').checked = true;
    f.$('sjtStartP').click(); assert.equal(state(f).run.items.length, 10); assert.equal(qa(f, '[data-rate]').length, 16);
    const s = byId(state(f).run.items[0].id), key = L.keyOf(s).ratings;
    click(f, q(f, `[data-rate="0:${key[0]}"]`)); f.$('sjtCheck').click(); assert.match(f.$('flowHint').textContent, /Rate all four/);
    [1, 2, 3].forEach(i => click(f, q(f, `[data-rate="${i}:${key[i]}"]`)));
    click(f, q(f, `[data-rate="0:${key[0] === 4 ? 3 : key[0] + 1}"]`));
    f.$('sjtCheck').click(); assert.match(text(f), /You scored 3\.5 of 4/); assert.match(text(f), /You rated it/); clean(f, 'rate');
  } finally { f.dom.window.close(); }
});
test('finishing a practice set shows results, patterns, a review, a download and a practice link', () => {
  const f = fixture({ url: URL_SJT }); try {
    let blobs = 0; f.w.URL.createObjectURL = () => { blobs++; return 'blob:test'; }; f.w.HTMLAnchorElement.prototype.click = function () { this.clicked = this.download; (f.w.__dl = f.w.__dl || []).push(this.download); };
    f.$('sjtStartP').click();
    for (let i = 0; i < 5; i++) { answerScene(f, { wrong: true }); f.$('sjtCheck').click(); f.$('sjtNext').click(); }
    assert.equal(state(f).screen, 'results'); assert.equal(state(f).run, null); assert.equal(store(f, 'cr-sjt-run'), null);
    assert.match(q(f, '.bh-title').textContent, /0%/); assert.equal(qa(f, '.sjt-review').length, 5); assert.equal(qa(f, '.sjt-review[open]').length, 5);
    assert.match(text(f), /Patterns in your misses/); assert.match(text(f), /In \d of your \d+ misses you chose the response that|\d+ misses and they were spread/);
    assert.equal(store(f, 'cr-sjt-history').length, 1); assert.equal(store(f, 'cr-sjt-history')[0].results.length, 5);
    f.$('sjtDownload').click(); assert.equal(blobs, 1); assert.match(f.w.__dl[0], /^case-room-sjt-\d{4}-\d{2}-\d{2}\.txt$/);
    f.$('sjtHard').click(); assert.equal(state(f).screen, 'scene'); assert.equal(state(f).run.mode, 'practice'); assert.equal(state(f).run.competencies.length, 1);
    const comp = state(f).run.competencies[0]; assert.ok(state(f).run.items.every(it => byId(it.id).competency === comp));
    clean(f, 'results');
  } finally { f.dom.window.close(); }
});
test('the home page shows recent results, an unfinished run to resume, and deletes history', () => {
  const f = fixture({ url: URL_SJT }); try {
    f.$('sjtStartP').click(); answerScene(f); f.$('sjtCheck').click(); f.$('sjtNext').click();
    f.$('sjtExit').click(); assert.equal(state(f).screen, 'home');
    assert.match(q(f, '.bh-resume').textContent, /Scenario 2 of 5/); f.$('sjtResume').click(); assert.match(text(f), /2 OF 5/);
    f.$('sjtExit').click(); f.$('sjtDiscard').click(); assert.equal(q(f, '.bh-resume'), null); assert.equal(store(f, 'cr-sjt-run'), null);
  } finally { f.dom.window.close(); }
  const s = byId('own-tracker'), entry = { id: 'h1', at: T0, mode: 'practice', format: 'most-least', seconds: null, results: [{ id: s.id, format: 'most-least', answer: { most: best(s), least: worst(s) } }] };
  const g = fixture({ url: URL_SJT, storage: { 'cr-sjt-history': JSON.stringify([entry]) } }); try {
    assert.match(text(g), /Your recent results/); assert.match(q(g, '.sjt-bars').textContent, /Ownership\s*100%/); assert.match(q(g, '.sjt-bars').textContent, /Not tried yet/);
    q(g, '[data-sjt-review="h1"]').click(); assert.equal(state(g).screen, 'results'); assert.match(q(g, '.bh-title').textContent, /100%/);
    g.$('sjtBack').click(); g.$('sjtClear').click(); assert.deepEqual(store(g, 'cr-sjt-history'), []); assert.equal(q(g, '.sjt-bars'), null); clean(g, 'history');
  } finally { g.dom.window.close(); }
});
test('a timed test persists, keeps an answer in progress through a reload, and counts down from the start time', () => {
  const f = fixture({ url: URL_SJT }); let saved;
  try {
    at(f, T0); f.$('sjtStartT').click();
    const run = store(f, 'cr-sjt-run'); assert.equal(run.mode, 'test'); assert.equal(run.items.length, 12); assert.equal(run.limit, 900); assert.equal(run.started, T0);
    assert.equal(state(f).screen, 'scene'); assert.equal(f.$('sjtClock').textContent, '15:00'); assert.equal(f.$('sjtClock').getAttribute('aria-hidden'), 'true');
    assert.equal(f.$('sjtSay').getAttribute('aria-live'), 'polite'); assert.equal(q(f, '#sjtCheck'), null, 'no checking in a test'); assert.equal(q(f, '#sjtExit'), null);
    answerScene(f); f.$('sjtNext').click(); assert.match(text(f), /2 OF 12/); assert.equal(q(f, '.sjt-fb'), null, 'no feedback during the test');
    const item = state(f).run.items[1], s = byId(item.id), k = L.keyOf(s); click(f, q(f, `[data-most="${k.most}"]`));
    at(f, T0 + 100_000); f.run('SJTTool.tick()'); assert.equal(f.$('sjtClock').textContent, '13:20');
    assert.equal(f.$('sjtSay').textContent, '', 'not announced every second');
    at(f, T0 + 600_500); f.run('SJTTool.tick()'); assert.equal(f.$('sjtClock').textContent, '5:00'); assert.equal(f.$('sjtSay').textContent, '5 minutes left');
    saved = { 'cr-sjt-run': f.w.localStorage.getItem('cr-sjt-run') }; clean(f, 'test');
  } finally { f.dom.window.close(); }
  const g = fixture({ url: URL_SJT, storage: saved }); try {
    at(g, T0 + 700_000); g.run('SJTTool.open()');
    assert.equal(state(g).screen, 'scene', 'a reload resumes the test'); assert.match(text(g), /2 OF 12/);
    const s = byId(state(g).run.items[1].id); assert.equal(q(g, `[data-most="${L.keyOf(s).most}"]`).getAttribute('aria-pressed'), 'true', 'the answer in progress is kept');
    assert.equal(g.$('sjtClock').textContent, '3:20'); clean(g, 'resumed test');
  } finally { g.dom.window.close(); }
});
test('a reload after the clock has run out submits the test', () => {
  const f0 = fixture({ url: URL_SJT }); let saved;
  try { at(f0, T0); f0.$('sjtStartT').click(); answerScene(f0); f0.$('sjtNext').click(); answerScene(f0); saved = { 'cr-sjt-run': f0.w.localStorage.getItem('cr-sjt-run') }; } finally { f0.dom.window.close(); }
  const f = fixture({ url: URL_SJT, storage: saved }); try {
    at(f, T0 + 901_000); f.run('SJTTool.open()');
    assert.equal(state(f).screen, 'results'); assert.equal(state(f).run, null); assert.equal(store(f, 'cr-sjt-run'), null);
    assert.match(text(f), /Time ran out, so the test was submitted with 2 of 12 scenarios answered/);
    const h = store(f, 'cr-sjt-history'); assert.equal(h.length, 1); assert.equal(h[0].mode, 'test'); assert.equal(h[0].results.length, 12); assert.equal(h[0].seconds, 900);
    assert.equal(h[0].results.filter(r => r.answer).length, 2); assert.equal(qa(f, '.sjt-review').length, 12); clean(f, 'timed out');
  } finally { f.dom.window.close(); }
});
test('time running out while the test is open submits it, and Finish now ends it early', () => {
  const f = fixture({ url: URL_SJT }); try {
    at(f, T0); f.$('sjtStartT').click(); answerScene(f); at(f, T0 + 900_000); f.run('SJTTool.tick()');
    assert.equal(state(f).screen, 'results'); assert.match(text(f), /Time ran out/); assert.equal(store(f, 'cr-sjt-history').length, 1);
  } finally { f.dom.window.close(); }
  const g = fixture({ url: URL_SJT }); try {
    at(g, T0); g.run(`document.querySelector('input[name="sjtTFormat"][value="rate"]').checked = true; document.querySelector('input[name="sjtTCount"][value="20"]').checked = true`);
    g.$('sjtStartT').click(); assert.equal(g.$('sjtClock').textContent, '25:00'); assert.equal(qa(g, '[data-rate]').length, 16);
    answerScene(g); g.$('sjtNext').click(); answerScene(g); at(g, T0 + 60_000); g.$('sjtFinish').click();
    assert.equal(state(g).screen, 'results'); assert.doesNotMatch(text(g), /Time ran out/);
    const h = store(g, 'cr-sjt-history')[0]; assert.equal(h.format, 'rate'); assert.equal(h.seconds, 60); assert.equal(h.results.length, 20); assert.equal(h.results.filter(r => r.answer).length, 2);
    assert.match(q(g, '.bh-title').textContent, /\d+%/); clean(g, 'finish now');
  } finally { g.dom.window.close(); }
});
test('corrupt stored data is ignored without errors', () => {
  for (const [run, hist] of [['{nope', '[[['], ['"x"', '{"a":1}'], ['{"mode":"test","format":"rate","items":[{"id":"ghost","order":[0,1,2,3]}],"started":1,"limit":900}', '[null,1,{"results":[]}]'], ['null', 'null']]) {
    const f = fixture({ url: URL_SJT, storage: { 'cr-sjt-run': run, 'cr-sjt-history': hist } }); try {
      assert.equal(state(f).screen, 'home'); assert.equal(state(f).run, null); assert.deepEqual(state(f).past, []); assert.equal(q(f, '.bh-resume'), null); clean(f, 'corrupt');
    } finally { f.dom.window.close(); }
  }
});
test('the tool leaves other storage alone and the home route still works', () => {
  const f = fixture({ storage: { 'cr-english-history': '[]' } }); try {
    assert.equal(f.run('view'), 'home'); f.run('SJTTool.open()'); f.$('sjtStartP').click(); answerScene(f); f.$('sjtCheck').click();
    assert.equal(f.w.localStorage.getItem('cr-english-history'), '[]');
    const keys = Object.keys(f.w.localStorage).filter(k => !k.startsWith('cr-sjt')); assert.deepEqual(keys, ['cr-english-history']);
    f.run('home()'); assert.equal(f.run('view'), 'home'); assert.equal(f.w.location.hash, ''); clean(f, 'back home');
  } finally { f.dom.window.close(); }
});
