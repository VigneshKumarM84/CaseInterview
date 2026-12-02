/* Situational judgement practice: the rules, with no DOM, so Node tests load this file directly.
   A scenario has four responses, each with an authored key rating (4 very effective ... 1 counter-productive).
   Two answer formats come from the same data: "most-least" (pick the most and the least effective response) and
   "rate" (rate all four 1 to 4). Answers are always stored against the authored response index, never the display
   position, so reshuffling the display cannot change a result. Everything counted here comes from the key in
   content/sjt.js. That key is written for Case Room, not copied from any employer's. */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' && module.exports ? require('../content/sjt.js') : root.SJT_CONTENT;
  const { COMPETENCIES, STYLES, SCENARIOS } = C;
  const FORMATS = [
    { id: 'most-least', title: 'Most and least effective', short: 'Pick the most effective and the least effective response.', per: 2 },
    { id: 'rate', title: 'Rate every response', short: 'Rate each response from 1 (counter-productive) to 4 (very effective).', per: 4 }
  ];
  const RATING_WORDS = { 4: 'Very effective', 3: 'Fairly effective', 2: 'Fairly ineffective', 1: 'Counter-productive' };
  const SECONDS_EACH = 75, TEST_SIZES = [12, 20], PRACTICE_SIZES = [5, 10], MAX_HISTORY = 50, MAX_PER_RUN = 30, RECENT_RUNS = 10;
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const fin = x => typeof x === 'number' && Number.isFinite(x);
  const str = (v, max = 200) => typeof v === 'string' ? v.slice(0, max) : '';
  const scenarioOf = id => SCENARIOS.find(s => s.id === id) || null;
  const competencyOf = id => COMPETENCIES.find(c => c.id === id) || null;
  const styleOf = id => STYLES.find(s => s.id === id) || null;
  const formatOf = id => FORMATS.find(f => f.id === id) || null;
  const newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const round1 = x => Math.round(x * 10) / 10;

  /* ---------- The key ---------- */
  function keyOf(sc) {
    const r = sc.responses.map(x => x.rating), hi = Math.max(...r), lo = Math.min(...r);
    return { most: r.indexOf(hi), least: r.indexOf(lo), ratings: r };
  }
  /* Checks the whole bank. Returns a list of problems (empty when sound). The tests call this. */
  function validateBank(bank = C) {
    const bad = [], seen = new Set(), comps = new Set(bank.COMPETENCIES.map(c => c.id)), styles = new Set(bank.STYLES.map(s => s.id));
    const text = v => typeof v === 'string' && v.trim().length > 0;
    for (const s of bank.SCENARIOS) {
      const at = `${s && s.id}`;
      if (!s || !text(s.id)) { bad.push('scenario without id'); continue; }
      if (seen.has(s.id)) bad.push(`${at}: duplicate id`); seen.add(s.id);
      if (!comps.has(s.competency)) bad.push(`${at}: unknown competency`);
      if (![1, 2, 3].includes(s.level)) bad.push(`${at}: level`);
      for (const f of ['role', 'situation', 'question', 'principle']) if (!text(s[f])) bad.push(`${at}: empty ${f}`);
      if (text(s.situation)) { const n = s.situation.trim().split(/\s+/).length; if (n < 60 || n > 120) bad.push(`${at}: situation has ${n} words`); }
      if (!Array.isArray(s.responses) || s.responses.length !== 4) { bad.push(`${at}: needs four responses`); continue; }
      for (const r of s.responses) {
        if (!text(r.text) || !text(r.why)) bad.push(`${at}: response text or why empty`);
        if (!Number.isInteger(r.rating) || r.rating < 1 || r.rating > 4) bad.push(`${at}: rating`);
        if (!styles.has(r.style)) bad.push(`${at}: style`);
      }
      const ratings = s.responses.map(r => r.rating);
      if (ratings.filter(x => x === Math.max(...ratings)).length !== 1) bad.push(`${at}: best response is not unique`);
      if (ratings.filter(x => x === Math.min(...ratings)).length !== 1) bad.push(`${at}: worst response is not unique`);
    }
    return bad;
  }

  /* ---------- Seeded building (the same generator as aptitude questions) ---------- */
  function rng(seed) {
    let a = (Number(seed) >>> 0) || 1;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(r, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* A set is a list of { id, order }: order[position] is the authored response index shown at that position. */
  function buildSet({ competencies, levels, count = 5, seed = 1, recent = [] } = {}) {
    const r = rng(seed), want = Array.isArray(competencies) && competencies.length ? competencies.filter(c => competencyOf(c)) : [];
    const chosen = want.length ? [...new Set(want)] : COMPETENCIES.map(c => c.id);
    const lv = Array.isArray(levels) && levels.length ? levels : [1, 2, 3], skip = new Set(recent);
    const pools = shuffle(r, chosen).map(c => {
      const all = shuffle(r, SCENARIOS.filter(s => s.competency === c && lv.includes(s.level)));
      return [...all.filter(s => !skip.has(s.id)), ...all.filter(s => skip.has(s.id))];
    });
    const picked = [];
    while (picked.length < count && pools.some(p => p.length)) for (const p of pools) if (p.length && picked.length < count) picked.push(p.shift());
    return shuffle(r, picked).map(s => ({ id: s.id, order: shuffle(r, [0, 1, 2, 3]) }));
  }
  /* The scenario as shown: responses in display order, each remembering its authored index. */
  function shown(item) {
    const sc = scenarioOf(item.id);
    return sc ? { ...sc, responses: item.order.map(i => ({ ...sc.responses[i], index: i })) } : null;
  }

  /* ---------- Answers and scoring ---------- */
  const isIdx = v => Number.isInteger(v) && v >= 0 && v <= 3;
  const isRating = v => Number.isInteger(v) && v >= 1 && v <= 4;
  /* A stored or live answer, cleaned. Partial answers are kept (an answer in progress); anything malformed is null. */
  function cleanAnswer(format, a) {
    if (!isObj(a)) return null;
    if (format === 'most-least') {
      const most = isIdx(a.most) ? a.most : null, least = isIdx(a.least) ? a.least : null;
      if (most == null && least == null) return null;
      if (most != null && most === least) return { most, least: null };
      return { most, least };
    }
    if (format === 'rate') {
      if (!Array.isArray(a.ratings) || a.ratings.length !== 4) return null;
      const ratings = a.ratings.map(v => isRating(v) ? v : null);
      return ratings.every(v => v == null) ? null : { ratings };
    }
    return null;
  }
  const isComplete = (format, a) => !!a && (format === 'most-least' ? a.most != null && a.least != null : a.ratings.every(v => v != null));
  const maxPoints = format => (formatOf(format) || { per: 0 }).per;

  /* Points for one scenario: most-least gives 1 per matching pick; rate gives 1 for an exact rating, 0.5 for one step. */
  function score(format, sc, answer) {
    const a = cleanAnswer(format, answer), key = keyOf(sc), max = maxPoints(format), parts = [];
    if (!a) return { points: 0, max, parts };
    let points = 0;
    if (format === 'most-least') {
      const m = a.most != null && a.most === key.most, l = a.least != null && a.least === key.least;
      points = (m ? 1 : 0) + (l ? 1 : 0); parts.push(m, l);
    } else {
      a.ratings.forEach((v, i) => { const d = v == null ? 9 : Math.abs(v - key.ratings[i]); const p = d === 0 ? 1 : d === 1 ? 0.5 : 0; points += p; parts.push(p); });
    }
    return { points, max, parts };
  }

  /* ---------- Cleaning stored data ---------- */
  function cleanResult(x) {
    if (!isObj(x) || !formatOf(x.format)) return null;
    const sc = scenarioOf(x.id);
    if (!sc) return null;
    const answer = cleanAnswer(x.format, x.answer), s = score(x.format, sc, answer);
    return { id: sc.id, format: x.format, answer, points: s.points, max: s.max };
  }
  function cleanEntry(h) {
    if (!isObj(h) || !fin(h.at) || !formatOf(h.format) || (h.mode !== 'practice' && h.mode !== 'test') || !Array.isArray(h.results) || !h.results.length || h.results.length > MAX_PER_RUN) return null;
    const results = h.results.map(cleanResult);
    if (results.some(x => !x) || results.some(x => x.format !== h.format)) return null;
    return { id: str(h.id, 40) || 's' + h.at, at: h.at, mode: h.mode, format: h.format, seconds: fin(h.seconds) && h.seconds >= 0 && h.seconds < 86400 ? Math.round(h.seconds) : null, results };
  }
  function cleanHistory(v) { return Array.isArray(v) ? v.map(cleanEntry).filter(Boolean).slice(0, MAX_HISTORY) : []; }
  /* A run in progress. Practice runs have no clock (limit null); test runs carry started and limit in seconds. */
  function cleanRun(v) {
    if (!isObj(v) || !formatOf(v.format) || (v.mode !== 'practice' && v.mode !== 'test') || !Array.isArray(v.items) || !v.items.length || v.items.length > MAX_PER_RUN) return null;
    const ok = it => isObj(it) && scenarioOf(it.id) && Array.isArray(it.order) && it.order.length === 4 && [0, 1, 2, 3].every(i => it.order.includes(i));
    if (!v.items.every(ok) || new Set(v.items.map(i => i.id)).size !== v.items.length) return null;
    const items = v.items.map(it => ({ id: it.id, order: it.order.slice() }));
    const answers = items.map((_, i) => Array.isArray(v.answers) ? cleanAnswer(v.format, v.answers[i]) : null);
    const index = Number.isInteger(v.index) && v.index >= 0 && v.index < items.length ? v.index : 0;
    const checked = items.map((_, i) => v.mode === 'practice' && Array.isArray(v.checked) && v.checked[i] === true && isComplete(v.format, answers[i]));
    const test = v.mode === 'test';
    if (test && !(fin(v.started) && fin(v.limit) && v.limit > 0 && v.limit <= 3600 * 2)) return null;
    return { id: str(v.id, 40) || newId(), mode: v.mode, format: v.format, competencies: Array.isArray(v.competencies) ? v.competencies.filter(c => competencyOf(c)) : [],
      items, index, answers, checked, started: fin(v.started) ? v.started : null, limit: test ? v.limit : null };
  }
  function newRun({ mode, format, competencies, count, seed, recent, now }) {
    const items = buildSet({ competencies, count, seed, recent }), test = mode === 'test';
    return { id: newId(), mode, format, competencies: competencies || [], items, index: 0, answers: items.map(() => null), checked: items.map(() => false), started: now, limit: test ? items.length * SECONDS_EACH : null };
  }
  /* The clock comes from the start time, so a reload cannot reset or pause it. */
  const secondsLeft = (run, now) => run.limit == null || run.started == null ? null : Math.max(0, Math.ceil((run.started + run.limit * 1000 - now) / 1000));
  const timeUp = (run, now) => secondsLeft(run, now) === 0;

  /* A finished run as a history entry. Unanswered or partly answered scenarios score what they earned. */
  function finish(run, now) {
    const results = run.items.map((it, i) => cleanResult({ id: it.id, format: run.format, answer: run.answers[i] }));
    const used = run.started != null ? Math.max(0, Math.round((now - run.started) / 1000)) : null;
    return { id: run.id, at: now, mode: run.mode, format: run.format, seconds: used != null && run.limit != null ? Math.min(used, run.limit) : used, results };
  }

  /* ---------- Summaries ---------- */
  const share = (p, m) => m > 0 ? Math.round(p / m * 100) : null;
  function totals(results) {
    const p = results.reduce((a, r) => a + r.points, 0), m = results.reduce((a, r) => a + r.max, 0);
    return { points: p, max: m, share: share(p, m), scenarios: results.length };
  }
  /* Share of points per competency over the most recent runs (newest first). */
  function summarise(history, runs = RECENT_RUNS) {
    const results = cleanHistory(history).slice(0, runs).flatMap(h => h.results);
    return COMPETENCIES.map(c => { const mine = results.filter(r => scenarioOf(r.id).competency === c.id); return { id: c.id, title: c.title, ...totals(mine) }; });
  }
  function summariseRun(entry) {
    return COMPETENCIES.map(c => { const mine = entry.results.filter(r => scenarioOf(r.id).competency === c.id); return { id: c.id, title: c.title, ...totals(mine) }; }).filter(c => c.scenarios);
  }
  const weakest = rows => rows.filter(r => r.share != null && r.scenarios >= 2).sort((a, b) => a.share - b.share || b.scenarios - a.scenarios)[0] || null;

  /* ---------- Debrief patterns, from counts only ---------- */
  /* A miss is a response the user rated above the key (rate), or picked as "most" when it was not (most-least).
     The style of each such response is counted. Fewer than three misses say nothing, because less is noise. */
  function misses(results) {
    const out = [];
    for (const r of results) {
      const sc = scenarioOf(r.id), a = cleanAnswer(r.format, r.answer);
      if (!sc || !a) continue;
      const key = keyOf(sc);
      if (r.format === 'most-least') { if (a.most != null && a.most !== key.most) out.push({ id: sc.id, style: sc.responses[a.most].style, format: r.format }); }
      else a.ratings.forEach((v, i) => { if (v != null && v > key.ratings[i]) out.push({ id: sc.id, style: sc.responses[i].style, format: r.format }); });
    }
    return out;
  }
  function patterns(results) {
    const list = Array.isArray(results) ? results : [], miss = misses(list);
    if (miss.length < 3) return [];
    const counts = {};
    miss.forEach(m => { counts[m.style] = (counts[m.style] || 0) + 1; });
    const lead = Object.entries(counts).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
    const rated = list.some(r => r.format === 'rate') && !list.some(r => r.format === 'most-least');
    if (!lead.length) return [`You had ${miss.length} misses and they were spread across different kinds of response, so no single habit stands out. Read the reasons for each one instead.`];
    return lead.map(([id, n]) => `In ${n} of your ${miss.length} misses you ${rated ? 'rated too highly' : 'chose'} the response that ${styleOf(id).verb} (${id}).`);
  }

  /* ---------- Download ---------- */
  function answerLine(format, sc, answer) {
    const a = cleanAnswer(format, answer);
    if (!a) return 'Not answered.';
    const label = i => i == null ? 'none' : `${'ABCD'[i]} (${sc.responses[i].rating})`;
    return format === 'most-least' ? `Your most effective: ${label(a.most)}. Your least effective: ${label(a.least)}.` : `Your ratings: ${a.ratings.map((v, i) => `${'ABCD'[i]} ${v == null ? '-' : v}`).join(', ')}.`;
  }
  /* A run (a history entry) as plain text. Responses are lettered in the authored order, with the key rating in brackets. */
  function exportText(entry) {
    const e = cleanEntry(entry);
    if (!e) return '';
    const t = totals(e.results), lines = [];
    lines.push('CASE ROOM: SITUATIONAL JUDGEMENT PRACTICE', '');
    lines.push(`Date: ${new Date(e.at).toISOString().slice(0, 10)}`, `Mode: ${e.mode === 'test' ? 'Timed test' : 'Practice'}`, `Format: ${formatOf(e.format).title}`);
    if (e.seconds != null) lines.push(`Time taken: ${Math.floor(e.seconds / 60)}:${String(e.seconds % 60).padStart(2, '0')}`);
    lines.push(`Overall: ${round1(t.points)} of ${t.max} points (${t.share}%) over ${t.scenarios} scenarios`, '');
    lines.push('By competency');
    summariseRun(e).forEach(c => lines.push(`- ${c.title}: ${round1(c.points)} of ${c.max} (${c.share}%)`));
    const notes = patterns(e.results);
    if (notes.length) { lines.push('', 'Patterns in your misses'); notes.forEach(n => lines.push(`- ${n}`)); }
    lines.push('', 'Review');
    e.results.forEach((r, i) => {
      const sc = scenarioOf(r.id);
      lines.push('', `${i + 1}. ${competencyOf(sc.competency).title} · ${sc.role}`, sc.situation, sc.question);
      sc.responses.forEach((x, k) => lines.push(`  ${'ABCD'[k]}. [${x.rating}, ${RATING_WORDS[x.rating]}] ${x.text}`, `     Why: ${x.why}`));
      lines.push(`  ${answerLine(r.format, sc, r.answer)} Points: ${round1(r.points)} of ${r.max}.`, `  Principle: ${sc.principle}`);
    });
    lines.push('', 'This key was written for Case Room from common guidance. Every employer writes its own. Use the reasons, not the score.');
    return lines.join('\n');
  }

  const api = { COMPETENCIES, STYLES, FORMATS, RATING_WORDS, SECONDS_EACH, TEST_SIZES, PRACTICE_SIZES, MAX_HISTORY, scenarioOf, competencyOf, styleOf, formatOf, keyOf, validateBank, rng, buildSet, shown,
    cleanAnswer, isComplete, maxPoints, score, cleanResult, cleanEntry, cleanHistory, cleanRun, newRun, secondsLeft, timeUp, finish, totals, summarise, summariseRun, weakest, misses, patterns, exportText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SJTLogic = api;
})(this);
