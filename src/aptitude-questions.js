/* Case Room aptitude practice: question generators for campus placement aptitude tests. No DOM access, so
   Node tests load this file directly. Every question is multiple choice with distinct options (four by default; a
   builder can use fixedChoice for 3 to 5), exactly one correct; wrong options come from common mistakes. Each carries
   its inputs, a worked solution and a shortcut. A question may also carry a `table` (cells are numbers or short
   strings), a `chart`, a `passage` or `code` (pseudocode text, up to 40 lines). Quantitative, logical and pseudocode
   questions are generated from a seed; verbal questions come from the authored bank in content/aptitude-verbal.js
   (window.APTITUDE_VERBAL in the browser). */
(function (root) {
  'use strict';
  const LEVELS = [
    { id: 'easy', title: 'Easy', note: 'One step, friendly numbers' },
    { id: 'medium', title: 'Medium', note: 'Typical placement test' },
    { id: 'hard', title: 'Hard', note: 'More steps, more traps' },
    { id: 'advanced', title: 'Advanced', note: 'Two concepts in one question' },
    { id: 'expert', title: 'Expert', note: 'Multi-step, few shortcuts' }
  ];
  const LEVEL_IDS = LEVELS.map(l => l.id);
  /* "Mixed" draws each question's level from a band: the usual test spread, or the top of the range. */
  const MIXES = { mixed: ['easy', 'medium', 'hard'], 'mixed-high': ['hard', 'advanced', 'expert'] };
  const SECTIONS = [
    { id: 'quant', title: 'Quantitative', short: 'Arithmetic, number system, data' },
    { id: 'logical', title: 'Logical', short: 'Series, puzzles, deductions' },
    { id: 'verbal', title: 'Verbal', short: 'Vocabulary, grammar, reading' },
    { id: 'code', title: 'Pseudocode', short: 'Trace loops, conditions and functions' }
  ];
  const TOPICS = [
    { id: 'percent', section: 'quant', title: 'Percentages', tip: 'Turn every percentage change into a multiplier: +20% is ×1.2, −20% is ×0.8. Successive changes multiply; they never simply add.' },
    { id: 'profit', section: 'quant', title: 'Profit & loss', tip: 'Profit and loss percentages are always on cost price; discounts are always on marked price.' },
    { id: 'interest', section: 'quant', title: 'Simple & compound interest', tip: 'Simple interest grows by the same amount each year; compound interest grows by the same multiplier.' },
    { id: 'ratio', section: 'quant', title: 'Ratio & proportion', tip: 'Write each ratio as parts, find the value of one part, then scale.' },
    { id: 'average', section: 'quant', title: 'Averages & mixtures', tip: 'Work with totals: total = average × count. For mixtures, use the alligation cross.' },
    { id: 'work', section: 'quant', title: 'Time & work', tip: 'Convert days into work per day (1/a), add rates, then invert.' },
    { id: 'pipes', section: 'quant', title: 'Pipes & cisterns', tip: 'Filling pipes add rate, outlets and leaks subtract it. Take the LCM of the times as the tank size.' },
    { id: 'speed', section: 'quant', title: 'Time, speed & distance', tip: 'km/h × 5/18 = m/s. Opposite directions add speeds; same direction subtracts them.' },
    { id: 'number', section: 'quant', title: 'Number system', tip: 'Learn the divisibility rules and the last-digit cycles of 2, 3, 7 and 8 (length 4).' },
    { id: 'pnc', section: 'quant', title: 'Permutations & combinations', tip: 'Order matters → arrange (n!). Order does not matter → choose (nCr). “And” multiplies, “or” adds.' },
    { id: 'probability', section: 'quant', title: 'Probability', tip: 'Count equally likely outcomes. For “or”, subtract the overlap; for “without replacement”, reduce the total.' },
    { id: 'di', section: 'quant', title: 'Data interpretation', tip: 'Read the title, units and years first. Percentage change divides by the earlier value.' },
    { id: 'ages', section: 'quant', title: 'Ages', tip: 'Give each person a letter (or a ratio part), turn every clue into an equation, and remember that “n years ago” or “after n years” changes everyone’s age by the same n.' },
    { id: 'clocks', section: 'quant', title: 'Clocks & calendars', tip: 'The minute hand moves 6° a minute and the hour hand 0.5°. For dates, count odd days: 1 for an ordinary year, 2 for a leap year, then take the remainder after dividing by 7.' },
    { id: 'mensuration', section: 'quant', title: 'Area & volume', tip: 'Write the formula first, check every length is in the same unit, and use π = 22/7 when the radius is a multiple of 7. Percentage changes in area and volume multiply.' },
    { id: 'algebra', section: 'quant', title: 'Equations & inequalities', tip: 'Turn the words into equations, eliminate one unknown at a time, and for quadratics use sum of roots = −b/a and product = c/a. Reverse an inequality when you multiply or divide by a negative.' },
    { id: 'ds', section: 'quant', title: 'Data sufficiency', tip: 'Test statement I alone, then II alone, then both. You only have to decide whether a single answer is forced, never find it.' },
    { id: 'series', section: 'logical', title: 'Number & letter series', tip: 'Write the differences under the terms. If they do not settle, try ratios, squares or two interleaved series.' },
    { id: 'coding', section: 'logical', title: 'Coding–decoding', tip: 'Write letter positions (A = 1 … Z = 26) above the word and its code; the rule usually appears as a constant gap.' },
    { id: 'blood', section: 'logical', title: 'Blood relations', tip: 'Draw a family tree: generations in rows, + for male, − for female, = for married couples.' },
    { id: 'direction', section: 'logical', title: 'Direction sense', tip: 'Draw each leg on rough paper with north up. Right turns go clockwise; distance is the straight line back to the start.' },
    { id: 'seating', section: 'logical', title: 'Seating & ordering', tip: 'Place the fixed clues first (ends, exact positions), then pairs that sit together, then the “not” clues.' },
    { id: 'syllogism', section: 'logical', title: 'Syllogisms', tip: 'A conclusion follows only if it is true in every possible Venn diagram, not just the obvious one.' },
    { id: 'odd', section: 'logical', title: 'Odd one out', tip: 'Test one property at a time: prime, square, multiple, or the gaps between letters.' },
    { id: 'critical', section: 'logical', title: 'Critical reasoning', tip: 'An assumption is taken for granted, a course of action must be practical and address the problem, and an inference must follow from the statement alone. Judge each on the statement, not on what you know.' },
    { id: 'tfcs', section: 'logical', title: 'True, False or Cannot say', tip: 'Judge each statement only on the passage. “Cannot say” means the passage neither supports nor contradicts it. Watch for some/all, plausible-but-unstated claims, reversed causes and time-frame shifts.' },
    { id: 'cubes', section: 'logical', title: 'Cubes & dice', tip: 'For a painted n × n × n cube: corners 8, edges 12(n − 2), faces 6(n − 2)², hidden (n − 2)³. For dice, faces seen together in one view are never opposite.' },
    { id: 'machine', section: 'logical', title: 'Input–output', tip: 'Compare the input with step 1, then step 1 with step 2, and name what moved. Test the rule on the next step before you trust it.' },
    { id: 'figures', section: 'logical', title: 'Non-verbal reasoning', tip: 'Track one property at a time: position, rotation, fill, shape, count. Write down how each changes from frame to frame, then apply it once more.' },
    { id: 'detail', section: 'logical', title: 'Attention to detail', tip: 'Compare in the same order every time: first the length, then the digits, then the letters. Check the last characters of each record twice.' },
    { id: 'vocab', section: 'verbal', title: 'Synonyms & antonyms', tip: 'Predict the meaning before reading the options, then rule out the opposite and the look-alike word.' },
    { id: 'fill-blank', section: 'verbal', title: 'Fill in the blank', tip: 'Find the subject of the verb and the time signal in the sentence before you choose.' },
    { id: 'error', section: 'verbal', title: 'Error spotting', tip: 'Check agreement, tense, prepositions and redundant words (“return back”, “discuss about”) in that order.' },
    { id: 'para-jumble', section: 'verbal', title: 'Sentence ordering', tip: 'Find the opening sentence (no pronoun or connector pointing back), then link pairs by pronouns and time words.' },
    { id: 'reading', section: 'verbal', title: 'Reading comprehension', tip: 'Read the questions first, then the passage. Choose what the passage says, not what is true in general.' },
    { id: 'code-basics', section: 'code', title: 'Operators & conditions', tip: 'Trace with a small table: one column per variable, one row per line. Remember that / drops the remainder, mod keeps it, ^ is XOR here, and && or || stop as soon as the answer is known.' },
    { id: 'code-loops', section: 'code', title: 'Loops', tip: 'Write one row per pass with the loop variable and every variable that changes. Check the last value the loop runs for and exactly when it stops.' },
    { id: 'code-functions', section: 'code', title: 'Functions, recursion & arrays', tip: 'A function gets copies of its arguments, so changing a parameter never changes the caller’s variable. For recursion, write the calls going down, then fill in the values coming back up.' }
  ];
  const TOPIC_IDS = TOPICS.map(t => t.id);
  const topicOf = id => TOPICS.find(t => t.id === id);
  const VERBAL = TOPICS.filter(t => t.section === 'verbal').map(t => t.id);

  /* ---------- Helpers ---------- */
  function rng(seed) {
    let a = (Number(seed) >>> 0) || 1;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  function shuffle(r, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const round = (x, dp = 2) => { const f = 10 ** dp, v = Math.round((x + Math.sign(x) * 1e-9) * f) / f; return Object.is(v, -0) ? 0 : v; };
  const NF = {};
  function fmt(n, dp = 2) { return Number.isFinite(n) ? (NF[dp] || (NF[dp] = new Intl.NumberFormat('en-IN', { maximumFractionDigits: dp }))).format(round(n, dp)) : String(n); }
  const rupees = n => '₹' + fmt(n);
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  const fact = n => n <= 1 ? 1 : n * fact(n - 1);
  const nCr = (n, k) => k < 0 || k > n ? 0 : Math.round(fact(n) / (fact(k) * fact(n - k)));
  function modpow(b, e, m) { let x = 1; b %= m; while (e > 0) { if (e & 1) x = x * b % m; b = b * b % m; e >>= 1; } return x; }
  const ratio = (a, b) => { const g = gcd(a, b) || 1; return `${a / g} : ${b / g}`; };
  function frac(n, d) { const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? String(n) : `${n}/${d}`; }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const L = i => String.fromCharCode(65 + ((i % 26) + 26) % 26);
  const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const plural = (n, one, many) => n === 1 ? one : many;
  const units = (v, one) => `${fmt(v)} ${round(v) === 1 ? one : one + 's'}`;
  const prob = (n, d) => n > 0 && n < d ? frac(n, d) : null;
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

  const MEN = ['Aarav', 'Rohit', 'Kabir', 'Vikram', 'Arjun', 'Imran', 'Rahul', 'Sanjay', 'Naveen', 'Farhan', 'Gautam', 'Harish', 'Manoj', 'Pranav', 'Suresh', 'Tarun'];
  const WOMEN = ['Ananya', 'Priya', 'Meera', 'Kavya', 'Deepa', 'Fatima', 'Lakshmi', 'Nisha', 'Pooja', 'Ritu', 'Sneha', 'Tanvi', 'Divya', 'Geeta', 'Isha', 'Shalini'];

  /* Assembles `count` options (4 unless a builder asks for 3 or 5): the right one first, then mistakes, then fillers, skipping duplicates. */
  function options(r, right, wrong, filler, fixed, count = 4) {
    const list = [right], seen = new Set([right]);
    const add = s => { if (list.length < count && typeof s === 'string' && s && !/NaN|undefined|Infinity|null/.test(s) && !seen.has(s)) { seen.add(s); list.push(s); } };
    wrong.forEach(add);
    for (let k = 1; list.length < count && k <= 120; k++) add(filler(k));
    if (list.length < count) throw new Error(`Could not build ${count} distinct options for ${right}`);
    const shown = fixed ? fixed : shuffle(r, list);
    return { options: shown, answer: shown.indexOf(right), display: right };
  }
  function make(meta, prompt, built, o) {
    return {
      id: meta.kind + '-' + hash(prompt + (o.code ? '|' + o.code : '') + (o.idExtra ? '|' + o.idExtra : '') + '|' + built.options.join('|')), section: topicOf(meta.topic).section, topic: meta.topic, kind: meta.kind, level: meta.level,
      prompt, options: built.options, answer: built.answer, display: built.display, value: o.value ?? null, inputs: o.inputs || {},
      solution: o.steps, shortcut: o.tip, chart: o.chart || null, table: o.table || null, passage: o.passage || null, code: o.code || null, figure: o.figure || null
    };
  }
  /* A question whose answer is a number. `wrong` holds the values a typical mistake produces. */
  function numeric(r, meta, prompt, value, o) {
    const show = o.show || (v => fmt(v)), ok = o.ok || (v => Number.isFinite(v) && (value <= 0 || v > 0));
    const step = o.step || (Math.abs(value) >= 1 ? Math.max(1, Math.round(Math.abs(value) * 0.1)) : 0.05);
    const fill = k => { const v = value + step * Math.ceil(k / 2) * (k % 2 ? 1 : -1); return ok(v) ? show(v) : null; };
    const built = options(r, show(value), (o.wrong || []).filter(v => v != null && ok(v)).map(show), o.fill || fill, undefined, o.count);
    return make(meta, prompt, built, { ...o, value });
  }
  /* A question whose answer is a word, ratio, fraction or code. */
  function textual(r, meta, prompt, right, wrong, filler, o) { return make(meta, prompt, options(r, right, wrong, filler, o.fixed, o.count), o); }
  /* A question with a fixed option list of 3 to 5 choices in a set order (True / False / Cannot say, or the five data-sufficiency choices).
     `list` holds the option strings, `answerIndex` points at the right one. `o` is as for make(): steps, tip, inputs, and optionally table, chart, passage or code. */
  function fixedChoice(meta, prompt, list, answerIndex, o) {
    if (!Array.isArray(list) || list.length < 3 || list.length > 5 || list.some(x => typeof x !== 'string' || !x) || new Set(list).size !== list.length) throw new Error('A fixed choice needs 3 to 5 distinct, non-empty options.');
    if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= list.length) throw new Error('The answer index is outside the option list.');
    return make(meta, prompt, { options: list.slice(), answer: answerIndex, display: list[answerIndex] }, o);
  }

  /* ---------- Quantitative ---------- */
  const B = {};

  B['pct-of'] = (r, m) => {
    const p = pick(r, { easy: [5, 10, 20, 25, 50], medium: [8, 12, 15, 35, 45, 16], hard: [12.5, 37.5, 62.5, 17.5, 6.25] }[m.level]);
    const base = m.level === 'hard' ? 80 * int(r, 5, 60) : 20 * int(r, 5, m.level === 'easy' ? 50 : 150), ans = p * base / 100;
    return numeric(r, m, `What is ${fmt(p)}% of ${fmt(base)}?`, ans, { inputs: { p, base }, wrong: [p * base / 10, (100 - p) * base / 100, p * base / 1000, ans + base / 100],
      steps: [`${fmt(p)}% of ${fmt(base)} = ${fmt(p)} ÷ 100 × ${fmt(base)}`, `= ${fmt(ans)}`],
      tip: p === 12.5 || p === 37.5 || p === 62.5 ? `${fmt(p)}% = ${p / 12.5}/8, so take ${fmt(base)} ÷ 8 = ${fmt(base / 8)} and multiply by ${p / 12.5}.` : `Build it from 10% (${fmt(base / 10)}) and 1% (${fmt(base / 100)}).` });
  };
  B['pct-successive'] = (r, m) => {
    const what = pick(r, ['the price of a scooter', 'the rent of a flat', 'the price of onions', 'a mobile data plan']);
    const a = 5 * int(r, 2, m.level === 'easy' ? 6 : 10), b = m.level === 'easy' ? a : 5 * int(r, 2, 10), sa = m.level === 'hard' && r() < 0.5 ? -1 : 1, sb = -sa;
    const A = sa * a, Bv = sb * b, net = ((1 + A / 100) * (1 + Bv / 100) - 1) * 100;
    const show = v => v > 0 ? `${fmt(v)}% increase` : v < 0 ? `${fmt(-v)}% decrease` : 'No change';
    return numeric(r, m, `${cap(what)} is ${A > 0 ? 'raised' : 'cut'} by ${a}% and then ${Bv > 0 ? 'raised' : 'cut'} by ${b}%. What is the overall change?`, net, {
      inputs: { a: A, b: Bv }, show, ok: Number.isFinite, step: 0.5, wrong: [A + Bv, -net, A + Bv + A * Bv / 100 * -1 + (A + Bv === 0 ? 1 : 0)],
      steps: [`Multipliers: ${fmt(1 + A / 100)} × ${fmt(1 + Bv / 100)} = ${fmt(1 + net / 100, 4)}`, `${fmt(1 + net / 100, 4)} is ${net < 0 ? 'below' : 'above'} 1 by ${fmt(Math.abs(net) / 100, 4)} → ${show(net)}`],
      tip: `Net % change = a + b + ab/100 = ${A} + (${Bv}) + (${A} × ${Bv})/100 = ${fmt(net)}%. Equal rises and cuts always leave a loss.` });
  };
  B['pct-reverse'] = (r, m) => {
    const p = pick(r, m.level === 'easy' ? [10, 20, 25] : [8, 12.5, 15, 20, 25, 12]), up = m.level === 'easy' || r() < 0.5;
    const before = 1000 * int(r, 12, 90), after = before * (up ? 1 + p / 100 : 1 - p / 100), show = v => rupees(Math.round(v));
    const prompt = up ? `After a ${fmt(p)}% raise, Kavya’s monthly salary is ₹${fmt(after)}. What was it before the raise?` : `After a ${fmt(p)}% discount, a phone costs ₹${fmt(after)}. What was the price before the discount?`;
    return numeric(r, m, prompt, before, { inputs: { p, after, up }, show, step: 500, wrong: [after * (up ? 1 - p / 100 : 1 + p / 100), after / (up ? 1 - p / 100 : 1 + p / 100), up ? after - p * 100 : after + p * 100],
      steps: [`New = original × ${fmt(up ? 1 + p / 100 : 1 - p / 100, 3)}`, `Original = ₹${fmt(after)} ÷ ${fmt(up ? 1 + p / 100 : 1 - p / 100, 3)} = ₹${fmt(before)}`],
      tip: `Do not ${up ? 'subtract' : 'add'} ${fmt(p)}% of the new figure: the ${fmt(p)}% was taken on the old one. Divide by the multiplier instead.` });
  };
  B['pct-compound'] = (r, m) => {
    const n = m.level === 'hard' ? pick(r, [2, 3]) : 2, p = n === 3 ? pick(r, [10, 20]) : pick(r, [5, 8, 10, 12, 15, 20]);
    const P = n === 3 ? 1000 * int(r, 20, 400) : 10000 * int(r, 2, 60), ans = P * (1 + p / 100) ** n, show = v => fmt(Math.round(v));
    return numeric(r, m, `A town has ${fmt(P)} people. Its population grows by ${p}% every year. What will it be after ${n} years?`, ans, {
      inputs: { P, p, n }, show, wrong: [P * (1 + n * p / 100), P * (1 + p / 100) ** (n - 1), P * (1 + p / 100) ** n - P],
      steps: [`Population = ${fmt(P)} × (1 + ${p}/100)^${n}`, `= ${fmt(P)} × ${fmt((1 + p / 100) ** n, 4)} = ${fmt(Math.round(ans))}`],
      tip: `Growth compounds: ${p}% for ${n} years is ×${fmt((1 + p / 100) ** n, 4)}, more than the ${n * p}% you get by adding.` });
  };

  B['pl-percent'] = (r, m) => {
    const CP = 100 * int(r, 2, 80), g = (m.level === 'easy' ? 1 : pick(r, [1, -1])) * pick(r, [5, 8, 10, 12, 15, 20, 25, 30, 40]), SP = CP * (1 + g / 100);
    const item = pick(r, ['a bicycle', 'a mixer-grinder', 'a school bag', 'a ceiling fan', 'a pair of shoes']), show = v => v >= 0 ? `${fmt(v)}% profit` : `${fmt(-v)}% loss`;
    return numeric(r, m, `A trader buys ${item} for ₹${fmt(CP)} and sells it for ₹${fmt(SP)}. What is the profit or loss percentage?`, g, {
      inputs: { CP, SP }, show, ok: Number.isFinite, wrong: [(SP - CP) / SP * 100, -g, (SP - CP) / 100],
      steps: [`${g > 0 ? 'Profit' : 'Loss'} = ₹${fmt(Math.abs(SP - CP))}`, `${g > 0 ? 'Profit' : 'Loss'} % = ${fmt(Math.abs(SP - CP))} ÷ ${fmt(CP)} × 100 = ${fmt(Math.abs(g))}%`],
      tip: 'Profit and loss percentages are measured on the cost price, never on the selling price.' });
  };
  B['pl-markup'] = (r, m) => {
    const mk = pick(r, [20, 25, 30, 40, 50, 60]), d = pick(r, [10, 15, 20, 25, 30]), net = (1 + mk / 100) * (1 - d / 100) * 100 - 100;
    const show = v => v > 0 ? `${fmt(v)}% profit` : v < 0 ? `${fmt(-v)}% loss` : 'No profit, no loss';
    return numeric(r, m, `A shopkeeper marks a television ${mk}% above its cost price and then gives a ${d}% discount on the marked price. What is the profit or loss percentage?`, net, {
      inputs: { m: mk, d }, show, ok: Number.isFinite, step: 1, wrong: [mk - d, mk - d + mk * d / 100, -net],
      steps: [`Take cost = 100. Marked price = ${100 + mk}`, `Selling price = ${100 + mk} × ${fmt(1 - d / 100)} = ${fmt(100 + net)}`, `So ${show(net).toLowerCase()} on cost.`],
      tip: `Markup m then discount d gives m − d − md/100 = ${mk} − ${d} − ${fmt(mk * d / 100)} = ${fmt(net)}%. The discount is on the bigger marked price.` });
  };
  B['pl-cp'] = (r, m) => {
    const CP = 100 * int(r, 5, 100), p = pick(r, [5, 10, 12, 15, 20, 25]), loss = r() < 0.6, SP = CP * (loss ? 1 - p / 100 : 1 + p / 100);
    return numeric(r, m, `Selling a sofa for ₹${fmt(SP)} gives a ${loss ? 'loss' : 'profit'} of ${p}%. What was its cost price?`, CP, {
      inputs: { SP, p, loss }, show: v => rupees(Math.round(v)), step: 100, wrong: [SP * (loss ? 1 + p / 100 : 1 - p / 100), loss ? SP + p * 10 : SP - p * 10, SP],
      steps: [`SP = CP × ${fmt(loss ? 1 - p / 100 : 1 + p / 100)}`, `CP = ${fmt(SP)} ÷ ${fmt(loss ? 1 - p / 100 : 1 + p / 100)} = ₹${fmt(CP)}`],
      tip: `The ${p}% is a share of the cost price, so divide by ${fmt(loss ? 1 - p / 100 : 1 + p / 100)}; adding ${p}% of the selling price undershoots.` });
  };
  B['pl-target'] = (r, m) => {
    const CP = 100 * int(r, 5, 100), p1 = pick(r, [5, 10, 15, 20]), p2 = pick(r, [10, 15, 20, 25]), SP = CP * (1 - p1 / 100), ans = CP * (1 + p2 / 100);
    return numeric(r, m, `A laptop sold for ₹${fmt(SP)} makes a loss of ${p1}%. At what price should it be sold to make a profit of ${p2}%?`, ans, {
      inputs: { SP, p1, p2 }, show: v => rupees(Math.round(v)), step: 100, wrong: [SP * (1 + (p1 + p2) / 100), SP * (1 + p2 / 100), CP],
      steps: [`Cost price = ${fmt(SP)} ÷ ${fmt(1 - p1 / 100)} = ₹${fmt(CP)}`, `New price = ${fmt(CP)} × ${fmt(1 + p2 / 100)} = ₹${fmt(ans)}`],
      tip: `Skip the cost price: new price = old price × (100 + ${p2}) ÷ (100 − ${p1}).` });
  };
  B['pl-weight'] = (r, m) => {
    const w = pick(r, [800, 900, 950, 960, 750, 875, 920]), ans = (1000 - w) / w * 100;
    return numeric(r, m, `A grocer claims to sell rice at cost price but uses a ${w} g weight in place of 1 kg. What is his gain percentage?`, ans, {
      inputs: { w }, show: v => fmt(v) + '%', step: 1, wrong: [(1000 - w) / 10, 1000 / w * 100, (1000 - w) / (1000 + w) * 100],
      steps: [`He gains ${1000 - w} g on every ${w} g he actually gives`, `Gain % = ${1000 - w} ÷ ${w} × 100 = ${fmt(ans)}%`],
      tip: 'Gain % = error ÷ (true value − error) × 100. The base is what the customer actually receives.' });
  };

  B['si'] = (r, m) => {
    const P = 1000 * int(r, 2, 50), R = pick(r, [4, 5, 6, 8, 10, 12]), T = int(r, 2, 5), ask = m.level === 'easy' ? 'si' : pick(r, ['si', 'amount']);
    const si = P * R * T / 100, ans = ask === 'si' ? si : P + si, ci = P * ((1 + R / 100) ** T - 1);
    return numeric(r, m, `Ravi deposits ₹${fmt(P)} at ${R}% simple interest per annum. What ${ask === 'si' ? 'interest does he earn' : 'amount does he get back'} after ${T} years?`, ans, {
      inputs: { P, R, T, ask }, show: rupees, step: 100, wrong: [ask === 'si' ? P + si : si, ask === 'si' ? ci : P + ci, ask === 'si' ? P * R / 100 : P + P * R / 100],
      steps: [`SI = P × R × T ÷ 100 = ${fmt(P)} × ${R} × ${T} ÷ 100 = ₹${fmt(si)}`, ...(ask === 'amount' ? [`Amount = ${fmt(P)} + ${fmt(si)} = ₹${fmt(P + si)}`] : [])],
      tip: `One year's interest is ${R}% of ${fmt(P)} = ₹${fmt(P * R / 100)}; simple interest repeats it every year.` });
  };
  B['si-rate'] = (r, m) => {
    const P = 1000 * int(r, 2, 40), R = pick(r, [4, 5, 6, 7.5, 8, 10, 12.5]), T = pick(r, [2, 3, 4, 5, 8]), A = P + P * R * T / 100;
    return numeric(r, m, `A sum of ₹${fmt(P)} becomes ₹${fmt(A)} in ${T} years at simple interest. What is the rate of interest per annum?`, R, {
      inputs: { P, T, A }, show: v => fmt(v) + '%', step: 1, wrong: [(A - P) * 100 / P, A * 100 / (P * T), (A - P) * 100 / (A * T)],
      steps: [`Interest = ${fmt(A)} − ${fmt(P)} = ₹${fmt(A - P)}`, `R = 100 × ${fmt(A - P)} ÷ (${fmt(P)} × ${T}) = ${fmt(R)}%`],
      tip: 'Total interest as a % of the principal, divided by the number of years, gives the yearly rate.' });
  };
  B['ci'] = (r, m) => {
    const half = m.level === 'hard' && r() < 0.5, R = half ? pick(r, [10, 20]) : pick(r, [5, 10, 20]), T = half ? pick(r, [1, 1.5]) : pick(r, [2, 3]), k = half ? 2 : 1;
    const P = (R / k === 5 ? 8000 * int(r, 1, 10) : 1000 * int(r, 5, 60)), ans = P * ((1 + R / (100 * k)) ** (T * k) - 1);
    return numeric(r, m, `Find the compound interest on ₹${fmt(P)} at ${R}% per annum for ${fmt(T)} year${T === 1 ? '' : 's'}, compounded ${half ? 'half-yearly' : 'annually'}.`, ans, {
      inputs: { P, R, T, k }, show: rupees, step: 50, wrong: [P * R * T / 100, P * (1 + R / (100 * k)) ** (T * k), half ? P * ((1 + R / 100) ** T - 1) : P * ((1 + R / 100) ** (T - 1) - 1)],
      steps: [half ? `Half-yearly: rate ${R / 2}% per period, ${T * 2} periods` : `${T} years at ${R}%`, `Amount = ${fmt(P)} × ${fmt(1 + R / (100 * k))}^${T * k} = ₹${fmt(P + ans)}`, `CI = ${fmt(P + ans)} − ${fmt(P)} = ₹${fmt(ans)}`],
      tip: half ? 'Half-yearly compounding: halve the rate and double the number of periods.' : 'Compound interest = amount − principal. Simple interest underestimates it because it ignores interest on interest.' });
  };
  B['ci-si-diff'] = (r, m) => {
    const P = 2500 * int(r, 2, 40), R = pick(r, [4, 5, 6, 8, 10, 12, 15, 20]), ans = P * (R / 100) ** 2;
    return numeric(r, m, `What is the difference between compound interest and simple interest on ₹${fmt(P)} for 2 years at ${R}% per annum?`, ans, {
      inputs: { P, R }, show: rupees, step: 5, wrong: [P * R / 100, 2 * ans, P * R * R / 100],
      steps: [`For 2 years, CI − SI = interest on the first year's interest`, `= P × (R/100)² = ${fmt(P)} × ${fmt(R / 100)}² = ₹${fmt(ans)}`],
      tip: 'Two-year CI − SI = P(R/100)². For three years it is P(R/100)²(3 + R/100).' });
  };

  B['ratio-share'] = (r, m) => {
    const names = shuffle(r, ['Asha', 'Bilal', 'Chetan', 'Divya']).slice(0, 3);
    let parts; do parts = [int(r, 1, 7), int(r, 1, 7), int(r, 1, 7)]; while (parts[0] === parts[1] && parts[1] === parts[2]);
    const sum = parts[0] + parts[1] + parts[2], N = sum * 100 * int(r, 1, 20), who = int(r, 0, 2), ans = N * parts[who] / sum;
    return numeric(r, m, `₹${fmt(N)} is divided among ${names.join(', ').replace(/, ([^,]*)$/, ' and $1')} in the ratio ${parts.join(' : ')}. How much does ${names[who]} get?`, ans, {
      inputs: { N, parts, who }, show: rupees, step: 100, wrong: [N / 3, N * parts[who] / (sum - parts[who]), N * parts[(who + 1) % 3] / sum, N * parts[(who + 2) % 3] / sum],
      steps: [`Total parts = ${parts.join(' + ')} = ${sum}`, `One part = ${fmt(N)} ÷ ${sum} = ₹${fmt(N / sum)}`, `${names[who]} gets ${parts[who]} parts = ₹${fmt(ans)}`],
      tip: 'Find the value of one part first; every share is then a multiple of it.' });
  };
  B['ratio-chain'] = (r, m) => {
    let p, q, s, t; do { p = int(r, 1, 9); q = int(r, 1, 9); s = int(r, 1, 9); t = int(r, 1, 9); } while (gcd(p, q) > 1 || gcd(s, t) > 1 || p === q || s === t || q === s);
    return textual(r, m, `If A : B = ${p} : ${q} and B : C = ${s} : ${t}, what is A : C?`, ratio(p * s, q * t), [ratio(p, t), ratio(p * t, q * s), ratio(p + s, q + t)],
      k => ratio(p * s + k, q * t), { inputs: { p, q, s, t },
        steps: [`Make B the same in both: A : B = ${p * s} : ${q * s} and B : C = ${q * s} : ${q * t}`, `So A : C = ${p * s} : ${q * t} = ${ratio(p * s, q * t)}`],
        tip: 'A : C = (A/B) × (B/C): multiply the first terms and the last terms.' });
  };
  B['ratio-age'] = (r, m) => {
    for (;;) {
      const [a, b] = pick(r, [[1, 3], [2, 5], [1, 4], [3, 8], [2, 7], [3, 10], [1, 2], [2, 9]]), k = int(r, 3, 12), n = pick(r, [3, 4, 5, 6, 8, 10, 12]);
      const x = a * k + n, y = b * k + n, g = gcd(x, y), c = x / g, d = y / g;
      if (c > 20 || d > 30 || c * b === d * a || b * k > 75) continue;
      return numeric(r, m, `The ages of Meera and her mother are in the ratio ${a} : ${b}. After ${n} years the ratio will be ${c} : ${d}. How old is Meera now?`, a * k, {
        inputs: { a, b, c, d, n }, show: v => units(v, 'year'), step: 2, wrong: [b * k, a * k + n, a * k - n],
        steps: [`Let the ages be ${a}x and ${b}x. Then (${a}x + ${n}) : (${b}x + ${n}) = ${c} : ${d}`, `${d}(${a}x + ${n}) = ${c}(${b}x + ${n}) → ${d * a - c * b}x = ${n * (c - d)} → x = ${k}`, `Meera is ${a} × ${k} = ${a * k} years old`],
        tip: 'Test the options: the right one makes both ratios work. That is often faster than algebra.' });
    }
  };
  B['prop-direct'] = (r, m) => {
    const u = 5 * int(r, 1, 30), n1 = int(r, 3, 12); let n2; do n2 = int(r, 2, 20); while (n2 === n1);
    const cost = u * n1;
    return numeric(r, m, `If ${n1} notebooks cost ₹${fmt(cost)}, how much do ${n2} notebooks cost?`, u * n2, { inputs: { n1, cost, n2 }, show: rupees, step: u,
      wrong: [cost + (n2 - n1), cost * n1 / n2, u * (n2 + 1)],
      steps: [`One notebook costs ₹${fmt(cost)} ÷ ${n1} = ₹${fmt(u)}`, `${n2} notebooks cost ${n2} × ${fmt(u)} = ₹${fmt(u * n2)}`], tip: 'Unitary method: find the cost of one, then multiply.' });
  };
  B['prop-inverse'] = (r, m) => {
    for (;;) {
      const d2 = int(r, 4, 20), w2 = int(r, 4, 30), total = w2 * d2, divs = []; for (let w = 3; w <= 40; w++) if (w !== w2 && total % w === 0 && total / w <= 60 && total / w >= 2 && total / w !== d2) divs.push(w);
      if (!divs.length) continue;
      const w1 = pick(r, divs), d1 = total / w1;
      return numeric(r, m, `${w1} workers can build a wall in ${d1} days. How many days will ${w2} workers take, working at the same rate?`, d2, { inputs: { w1, d1, w2 }, show: v => units(v, 'day'), step: 1,
        wrong: [d1 * w2 / w1, d1 - (w2 - w1), d1 + (w2 - w1)],
        steps: [`Total work = ${w1} × ${d1} = ${total} worker-days`, `Days = ${total} ÷ ${w2} = ${d2}`], tip: 'More workers, fewer days: workers × days stays constant.' });
    }
  };

  B['avg-add'] = (r, m) => {
    const n = int(r, 5, 12), A = int(r, 40, 80), dlt = pick(r, [1, 2, 3, -1, -2]), Bv = A + dlt, x = (n + 1) * Bv - n * A;
    return numeric(r, m, `The average mark of ${n} students in a test is ${A}. When one more student joins, the average becomes ${Bv}. What did the new student score?`, x, {
      inputs: { n, A, B: Bv }, step: 2, wrong: [Bv, Bv + dlt, (n + 1) * Bv - n * Bv + n * dlt + dlt * 2],
      steps: [`Old total = ${n} × ${A} = ${n * A}`, `New total = ${n + 1} × ${Bv} = ${(n + 1) * Bv}`, `New score = ${(n + 1) * Bv} − ${n * A} = ${x}`],
      tip: `New score = new average + (number before × change) = ${Bv} + ${n} × (${dlt}) = ${x}.` });
  };
  B['avg-replace'] = (r, m) => {
    const n = int(r, 4, 12), d = pick(r, [0.5, 1, 1.5, 2, 2.5, 3]), w = int(r, 45, 70), ans = w + n * d;
    return numeric(r, m, `The average weight of ${n} people increases by ${fmt(d)} kg when one of them, weighing ${w} kg, is replaced by a new person. What does the new person weigh?`, ans, {
      inputs: { n, d, w }, show: v => `${fmt(v)} kg`, step: 1, wrong: [w + d, w - n * d, w + (n - 1) * d],
      steps: [`The total rises by ${n} × ${fmt(d)} = ${fmt(n * d)} kg`, `New person = ${w} + ${fmt(n * d)} = ${fmt(ans)} kg`], tip: 'Replacing one member shifts the total by (count × change in average).' });
  };
  function allig(r) {
    for (;;) { const a = int(r, 20, 60), b = a + int(r, 8, 40), mid = int(r, a + 2, b - 2); if (mid - a !== b - mid) return { a, b, mid }; }
  }
  B['alligation'] = (r, m) => {
    const { a, b, mid } = allig(r);
    return textual(r, m, `In what ratio must rice at ₹${a}/kg be mixed with rice at ₹${b}/kg so that the mixture costs ₹${mid}/kg?`, ratio(b - mid, mid - a),
      [ratio(mid - a, b - mid), ratio(a, b), ratio(b - a, mid - a)], k => ratio(b - mid + k, mid - a), { inputs: { a, b, m: mid },
        steps: [`Cheaper : dearer = (dearer − mean) : (mean − cheaper)`, `= (${b} − ${mid}) : (${mid} − ${a}) = ${ratio(b - mid, mid - a)}`],
        tip: 'Alligation cross: each ingredient’s share is the distance of the OTHER price from the mean. Swapping them is the usual slip.' });
  };
  B['alligation-qty'] = (r, m) => {
    let a, b, mid, Q, ans; do { ({ a, b, mid } = allig(r)); const unit = (mid - a) / gcd(mid - a, b - mid); Q = unit * int(r, 1, Math.max(1, Math.floor(60 / unit))); ans = Q * (b - mid) / (mid - a); } while (ans > 120 || ans < 2 || Q < 4);
    return numeric(r, m, `How many kg of tea at ₹${a}/kg must be mixed with ${Q} kg of tea at ₹${b}/kg to get a blend worth ₹${mid}/kg?`, ans, {
      inputs: { a, b, m: mid, Q }, show: v => `${fmt(v)} kg`, step: Math.max(1, Math.round(ans / 5)), wrong: [Q * (mid - a) / (b - mid), Q, Q * (b - a) / (mid - a)],
      steps: [`Ratio cheaper : dearer = (${b} − ${mid}) : (${mid} − ${a}) = ${ratio(b - mid, mid - a)}`, `Cheaper = ${Q} × ${b - mid} ÷ ${mid - a} = ${fmt(ans)} kg`],
      tip: 'Get the alligation ratio first, then scale it to the quantity you know.' });
  };

  const together = (...d) => 1 / d.reduce((s, x) => s + 1 / x, 0);
  function cleanPairs(lo, hi, test) { const out = []; for (let a = lo; a <= hi; a++) for (let b = a + 1; b <= hi; b++) if (test(a, b)) out.push([a, b]); return out; }
  const isClean = x => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;
  const PAIRS = { easy: cleanPairs(3, 40, (a, b) => Number.isInteger(a * b / (a + b))), medium: cleanPairs(4, 60, (a, b) => isClean(a * b / (a + b))) };
  const TRIPLES = (() => { const out = []; for (let a = 4; a <= 40; a++) for (let b = a + 1; b <= 50; b++) for (let c = b + 1; c <= 60; c++) { const t = together(a, b, c); if (Math.abs(t - Math.round(t)) < 1e-9) out.push([a, b, c]); } return out; })();
  B['work-together'] = (r, m) => {
    const [a, b] = shuffle(r, pick(r, PAIRS[m.level === 'easy' ? 'easy' : 'medium'])), ans = together(a, b);
    return numeric(r, m, `Anil can finish a project in ${a} days and Bala can finish it in ${b} days. How long will they take working together?`, ans, {
      inputs: { days: [a, b] }, show: v => units(v, 'day'), step: 1, wrong: [(a + b) / 2, a + b, Math.abs(a - b)],
      steps: [`Per day: 1/${a} + 1/${b} = ${a + b}/${a * b}`, `Time = ${a * b}/${a + b} = ${fmt(ans)} days`], tip: 'For two workers, time together = ab ÷ (a + b). It is always less than the faster one alone.' });
  };
  B['work-three'] = (r, m) => {
    const d = shuffle(r, pick(r, TRIPLES)), ans = together(...d), L3 = d.reduce(lcm);
    return numeric(r, m, `A, B and C can do a job alone in ${d[0]}, ${d[1]} and ${d[2]} days respectively. How many days will they take working together?`, ans, {
      inputs: { days: d }, show: v => units(v, 'day'), step: 1, wrong: [(d[0] + d[1] + d[2]) / 3, together(d[0], d[1]), Math.min(...d) / 3],
      steps: [`Take the job as ${L3} units (LCM). Rates: ${d.map(x => L3 / x).join(' + ')} = ${d.reduce((s, x) => s + L3 / x, 0)} units a day`, `Time = ${L3} ÷ ${d.reduce((s, x) => s + L3 / x, 0)} = ${fmt(ans)} days`],
      tip: 'Choose the LCM of the days as the total work so every rate is a whole number.' });
  };
  B['work-leave'] = (r, m) => {
    for (;;) {
      const a = int(r, 6, 30), b = int(r, 8, 40), k = int(r, 1, 8), rest = 1 - k / a - k / b;
      if (a === b || rest <= 0.15 || !isClean(rest * b) || !isClean(k + rest * b)) continue;
      const ans = k + rest * b;
      return numeric(r, m, `A can finish a job in ${a} days and B in ${b} days. They work together for ${k} day${k > 1 ? 's' : ''}, then A leaves. In how many days in all is the job finished?`, ans, {
        inputs: { a, b, k }, show: v => units(v, 'day'), step: 1, wrong: [rest * b, together(a, b), b],
        steps: [`Together they do ${k} × (1/${a} + 1/${b}) = ${fmt(1 - rest, 4)} of the job`, `B does the remaining ${fmt(rest, 4)} in ${fmt(rest)} × ${b} = ${fmt(rest * b)} days`, `Total = ${k} + ${fmt(rest * b)} = ${fmt(ans)} days`],
        tip: 'Count the days already worked: the question asks for the total, not just B’s share.' });
    }
  };
  B['work-wages'] = (r, m) => {
    const [a, b] = shuffle(r, pick(r, PAIRS.easy)), W = (a + b) / gcd(a, b) * 50 * int(r, 1, 12), ans = W * b / (a + b);
    return numeric(r, m, `Ajay can do a job in ${a} days and Bina in ${b} days. Together they finish it and are paid ₹${fmt(W)}. What is Ajay’s fair share?`, ans, {
      inputs: { a, b, W }, show: rupees, step: 50, wrong: [W * a / (a + b), W / 2, W * a / b],
      steps: [`Wages follow work done per day: 1/${a} : 1/${b} = ${b} : ${a}`, `Ajay gets ${fmt(W)} × ${b}/${a + b} = ₹${fmt(ans)}`], tip: 'Pay is in the ratio of efficiency, which is the inverse of the days taken.' });
  };
  B['work-efficiency'] = (r, m) => {
    const p = pick(r, [2, 3, 1.5]), d = (p === 2 ? 2 : 3) * int(r, 2, 10), ans = d * (p + 1) / p;
    return numeric(r, m, `A is ${p === 1.5 ? '1.5' : p} times as efficient as B. Together they finish a job in ${d} days. How long would A take alone?`, ans, {
      inputs: { p, d }, show: v => units(v, 'day'), step: 1, wrong: [d * (p + 1), d * p, 2 * d],
      steps: [`If B does 1 unit a day, A does ${p}; together ${p + 1} units a day`, `Job = ${fmt(p + 1)} × ${d} = ${fmt((p + 1) * d)} units`, `A alone = ${fmt((p + 1) * d)} ÷ ${p} = ${fmt(ans)} days`],
      tip: 'Turn efficiency into units of work per day; the total job size is then easy to find.' });
  };

  const NET = cleanPairs(2, 40, (a, b) => Number.isInteger(a * b / (b - a)) && a * b / (b - a) <= 120);
  const LEAKS = (() => { const out = []; for (let a = 2; a <= 20; a++) for (let x = 1; x <= 10; x++) if (Number.isInteger(a * (a + x) / x) && a * (a + x) / x <= 150) out.push([a, x]); return out; })();
  const THREE = (() => { const out = []; for (let a = 2; a <= 30; a++) for (let b = a + 1; b <= 30; b++) for (let c = 2; c <= 40; c++) { const t = 1 / (1 / a + 1 / b - 1 / c); if (c !== a && c !== b && t > 0 && t <= 60 && Math.abs(t - Math.round(t)) < 1e-9) out.push([a, b, c]); } return out; })();
  B['pipes-net'] = (r, m) => {
    const [a, b] = pick(r, NET), ans = a * b / (b - a);
    return numeric(r, m, `Pipe A can fill a tank in ${a} hours and pipe B can empty the full tank in ${b} hours. If both are opened together on an empty tank, how long will it take to fill?`, ans, {
      inputs: { fill: [a], empty: [b] }, show: v => units(v, 'hour'), step: 2, wrong: [a * b / (a + b), b - a, (a + b) / 2],
      steps: [`Net rate = 1/${a} − 1/${b} = ${b - a}/${a * b} of the tank per hour`, `Time = ${a * b}/${b - a} = ${fmt(ans)} hours`], tip: 'An outlet subtracts its rate. Adding it as if it were a second inlet is the classic mistake.' });
  };
  B['pipes-three'] = (r, m) => {
    const [a, b, c] = pick(r, THREE), ans = 1 / (1 / a + 1 / b - 1 / c), L3 = [a, b, c].reduce(lcm);
    return numeric(r, m, `Pipes A and B fill a tank in ${a} and ${b} hours respectively, while pipe C empties it in ${c} hours. If all three are opened on an empty tank, how long will it take to fill?`, ans, {
      inputs: { fill: [a, b], empty: [c] }, show: v => units(v, 'hour'), step: 1, wrong: [1 / (1 / a + 1 / b + 1 / c), a * b / (a + b), (a + b + c) / 3],
      steps: [`Tank = ${L3} units. A fills ${L3 / a}, B fills ${L3 / b}, C empties ${L3 / c} units an hour`, `Net = ${L3 / a + L3 / b - L3 / c} units an hour → ${L3} ÷ ${L3 / a + L3 / b - L3 / c} = ${fmt(ans)} hours`],
      tip: 'Use the LCM of the times as the tank size; subtract the outlet’s units.' });
  };
  B['pipes-leak'] = (r, m) => {
    const [a, x] = pick(r, LEAKS), ans = a * (a + x) / x;
    return numeric(r, m, `A pipe can fill a tank in ${a} hours. Because of a leak at the bottom, it takes ${a + x} hours. How long would the leak take to empty the full tank?`, ans, {
      inputs: { a, x }, show: v => units(v, 'hour'), step: 2, wrong: [x, a + x, a * x],
      steps: [`Leak rate = 1/${a} − 1/${a + x} = ${x}/${a * (a + x)} per hour`, `Leak alone = ${a * (a + x)}/${x} = ${fmt(ans)} hours`], tip: 'Leak time = (a × b) ÷ (b − a), where a and b are the filling times without and with the leak.' });
  };

  B['train-pole'] = (r, m) => {
    const S = 18 * int(r, 2, 6), v = S * 5 / 18, t = int(r, 6, 20), Lm = v * t;
    return numeric(r, m, `A train ${fmt(Lm)} m long runs at ${S} km/h. How long does it take to cross a signal pole?`, t, {
      inputs: { L: Lm, S }, show: v2 => units(v2, 'second'), step: 2, wrong: [Lm / S, Lm / (S * 18 / 5), Lm / v / 2],
      steps: [`${S} km/h = ${S} × 5/18 = ${fmt(v)} m/s`, `Time = ${fmt(Lm)} ÷ ${fmt(v)} = ${t} seconds`], tip: 'To cross a pole the train covers only its own length. Convert km/h to m/s with × 5/18.' });
  };
  B['train-platform'] = (r, m) => {
    const S = 18 * int(r, 2, 6), v = S * 5 / 18, t = int(r, 12, 40), Lm = 10 * int(r, 10, Math.floor(v * t / 10) - 5), P = v * t - Lm;
    return numeric(r, m, `A ${fmt(Lm)} m long train travelling at ${S} km/h crosses a platform ${fmt(P)} m long. How long does it take?`, t, {
      inputs: { L: Lm, P, S }, show: v2 => units(v2, 'second'), step: 3, wrong: [Lm / v, P / v, (Lm + P) / S],
      steps: [`Distance = train + platform = ${fmt(Lm)} + ${fmt(P)} = ${fmt(Lm + P)} m`, `Speed = ${fmt(v)} m/s, so time = ${fmt(Lm + P)} ÷ ${fmt(v)} = ${t} s`], tip: 'Crossing a platform or bridge means covering both lengths.' });
  };
  B['train-cross'] = (r, m) => {
    const same = m.level === 'hard' && r() < 0.6, rel = 18 * int(r, 1, same ? 3 : 7);
    let S1, S2; if (same) { S2 = 6 * int(r, 5, 12); S1 = S2 + rel; } else { S1 = int(r, Math.ceil(rel * 0.35), Math.floor(rel * 0.65)); S2 = rel - S1; }
    const v = rel * 5 / 18, t = int(r, 6, 30), total = v * t, L1 = 10 * int(r, 5, Math.max(6, Math.floor(total / 10) - 5)), L2 = total - L1;
    if (L2 < 40) return B['train-cross'](r, m);
    const other = (same ? S1 + S2 : Math.abs(S1 - S2)) * 5 / 18;
    return numeric(r, m, `Two trains, ${fmt(L1)} m and ${fmt(L2)} m long, run on parallel tracks at ${S1} km/h and ${S2} km/h in ${same ? 'the same direction' : 'opposite directions'}. How long do they take to cross each other completely?`, t, {
      inputs: { L1, L2, S1, S2, same }, show: v2 => units(v2, 'second'), step: 2, wrong: [other > 0 ? total / other : null, L1 / v, (L1 + L2) / rel],
      steps: [`Relative speed = ${S1} ${same ? '−' : '+'} ${S2} = ${rel} km/h = ${fmt(v)} m/s`, `Distance = ${fmt(L1)} + ${fmt(L2)} = ${fmt(total)} m`, `Time = ${fmt(total)} ÷ ${fmt(v)} = ${t} s`],
      tip: 'Opposite directions: add the speeds. Same direction: subtract them. The distance is the sum of both lengths.' });
  };
  B['boat'] = (r, m) => {
    for (;;) {
      const b = int(r, 6, 20), s = int(r, 1, b - 2), up = b - s, down = b + s, base = lcm(up, down);
      if (base > 120) continue;
      const D = base * int(r, 1, Math.max(1, Math.floor(120 / base))), ans = D / down + D / up;
      return numeric(r, m, `A boat goes at ${b} km/h in still water and the river flows at ${s} km/h. How long will it take to go ${D} km upstream and come back?`, ans, {
        inputs: { b, s, D }, show: v => units(v, 'hour'), step: 1, wrong: [2 * D / b, D / up, 2 * D / down],
        steps: [`Downstream speed = ${b} + ${s} = ${down} km/h; upstream = ${b} − ${s} = ${up} km/h`, `Time = ${D}/${down} + ${D}/${up} = ${fmt(D / down)} + ${fmt(D / up)} = ${fmt(ans)} hours`],
        tip: 'Never use the still-water speed for a river trip: the current helps one way and slows you the other.' });
    }
  };
  const AVG = cleanPairs(4, 18, (a, b) => Number.isInteger(2 * 5 * a * 5 * b / (5 * a + 5 * b)) && 2 * a * b % (a + b) === 0 && a !== b).map(([a, b]) => [5 * a, 5 * b]);
  B['avg-speed'] = (r, m) => {
    const [x, y] = shuffle(r, pick(r, AVG)), ans = 2 * x * y / (x + y);
    return numeric(r, m, `Sana drives from Pune to Nashik at ${x} km/h and returns by the same road at ${y} km/h. What is her average speed for the round trip?`, ans, {
      inputs: { x, y }, show: v => `${fmt(v)} km/h`, step: 2, wrong: [(x + y) / 2, Math.abs(x - y), x * y / (x + y)],
      steps: [`Average speed = total distance ÷ total time = 2xy ÷ (x + y)`, `= 2 × ${x} × ${y} ÷ ${x + y} = ${fmt(ans)} km/h`], tip: 'Equal distances at two speeds: use the harmonic mean 2xy/(x + y), which is below the simple average.' });
  };

  B['lcm-bells'] = (r, m) => {
    let list, L; do { list = shuffle(r, [4, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30]).slice(0, 3).sort((a, b) => a - b); L = list.reduce(lcm); } while (L > 720 || L === list[0] * list[1] * list[2]);
    return numeric(r, m, `Three bells ring at intervals of ${list[0]}, ${list[1]} and ${list[2]} seconds. They ring together at 9:00 am. After how many seconds will they next ring together?`, L, {
      inputs: { list }, show: v => units(v, 'second'), step: list[0], wrong: [list[0] * list[1] * list[2], list.reduce(gcd), L / 2, list[0] + list[1] + list[2]],
      steps: [`LCM(${list.join(', ')})`, `= ${L}`], tip: '“Together again” is an LCM question; “largest equal pieces” is an HCF question.' });
  };
  B['hcf-lcm'] = (r, m) => {
    let h, x, y; do { h = int(r, 2, 15); x = int(r, 2, 12); y = int(r, 2, 12); } while (gcd(x, y) !== 1 || x === y);
    const a = h * x, b = h * y, Lv = h * x * y;
    return numeric(r, m, `The HCF of two numbers is ${h} and their LCM is ${Lv}. If one number is ${a}, what is the other?`, b, {
      inputs: { h, L: Lv, a }, step: h, wrong: [Lv / a, Lv / h, a * h / Lv * 10, Lv - a],
      steps: [`HCF × LCM = product of the two numbers`, `Other = ${h} × ${Lv} ÷ ${a} = ${b}`], tip: 'For two numbers, HCF × LCM = their product (not true for three numbers).' });
  };
  const NEAR = { 3: [1, 2], 4: [2, 6], 5: [1, 2], 6: [2, 3, 4], 8: [4, 2, 12], 9: [3, 6], 11: [1, 10, 2], 12: [6, 4, 8, 3], 7: [1, 2, 3], 13: [1, 2, 3] };
  B['divisible'] = (r, m) => {
    const d = pick(r, { easy: [3, 4, 9, 5], medium: [8, 11, 12, 6], hard: [7, 11, 12, 13, 8] }[m.level]), c = d * int(r, Math.ceil(1000 / d), Math.floor((m.level === 'easy' ? 9999 : 99999) / d));
    const wrong = []; for (const j of [...NEAR[d], ...Array.from({ length: 2 * d }, (_, i) => i + 1)]) for (const s of [1, -1]) { const v = c + s * j; if (v % d !== 0 && v > 0) wrong.push(String(v)); }
    return textual(r, m, `Which of these numbers is divisible by ${d}?`, String(c), shuffle(r, wrong.slice(0, 6)), k => String(c + d * 3 + k * (k % d ? 1 : 0) || c + 1), {
      inputs: { d }, steps: [`${c} = ${d} × ${c / d}`, `The other options leave a remainder when divided by ${d}.`],
      tip: { 3: 'Divisible by 3 if the digit sum is.', 9: 'Divisible by 9 if the digit sum is.', 4: 'Check only the last two digits.', 8: 'Check only the last three digits.', 5: 'Last digit 0 or 5.', 6: 'Even and divisible by 3.', 11: 'Alternate digit sum difference must be 0 or a multiple of 11.', 12: 'Must pass both the 3 and 4 tests.', 7: 'Double the last digit and subtract it from the rest; repeat.', 13: 'Add 4 × the last digit to the rest; repeat.' }[d] });
  };
  B['remainder-power'] = (r, m) => {
    let b, d; do { b = int(r, 2, 9); d = pick(r, [5, 7, 9, 11, 13]); } while (gcd(b, d) !== 1);
    const n = int(r, 20, 99), ans = modpow(b, n, d);
    let cycle = 1; while (modpow(b, cycle, d) !== 1) cycle++;
    return textual(r, m, `What is the remainder when ${b}^${n} is divided by ${d}?`, String(ans), [String(modpow(b, n % d, d)), String(b % d), String(n % d), String(d - ans)], k => String((ans + k) % d), {
      inputs: { b, n, d }, value: ans,
      steps: [`Powers of ${b} mod ${d} repeat every ${cycle}: ${Array.from({ length: cycle }, (_, i) => modpow(b, i + 1, d)).join(', ')}`, `${n} = ${cycle} × ${Math.floor(n / cycle)} + ${n % cycle}, so the remainder = ${b}^${n % cycle || cycle} mod ${d} = ${ans}`],
      tip: 'Find the cycle of remainders, then use the exponent modulo the cycle length (not modulo the divisor).' });
  };
  B['unit-digit'] = (r, m) => {
    const a = pick(r, [2, 3, 7, 8, 12, 13, 17, 18, 22, 23, 27, 4, 9, 14, 19]), n = int(r, 21, 299), ans = modpow(a, n, 10);
    return textual(r, m, `What is the unit digit of ${a}^${n}?`, String(ans), [String(modpow(a, n % 10, 10)), String((a * n) % 10), String(a % 10)], k => String((ans + k) % 10), {
      inputs: { a, n }, value: ans, steps: [`Only the last digit ${a % 10} matters; its powers end in ${[1, 2, 3, 4].map(i => modpow(a % 10, i, 10)).join(', ')} (cycle of 4)`, `${n} mod 4 = ${n % 4}, so the unit digit is ${ans}`],
      tip: 'Unit digits repeat every 4 powers. Use the exponent mod 4 (a remainder of 0 means the 4th term).' });
  };
  B['remainder-divisor'] = (r, m) => {
    const d2 = pick(r, [5, 6, 7, 8, 9, 12]), d1 = d2 * int(r, 3, 9), rem = int(r, d2 + 1, d1 - 1), ans = rem % d2;
    return textual(r, m, `A number leaves a remainder of ${rem} when divided by ${d1}. What remainder does it leave when divided by ${d2}?`, String(ans), [String(rem), String(d2 - ans), String((ans + 1) % d2)], k => String((ans + k) % d2), {
      inputs: { d1, rem, d2 }, value: ans, steps: [`The number is ${d1}k + ${rem}, and ${d1} is a multiple of ${d2}`, `So the remainder is ${rem} mod ${d2} = ${ans}`], tip: 'If the first divisor is a multiple of the second, just divide the first remainder by the second divisor.' });
  };

  const WORDS = { easy: ['DELHI', 'PUNE', 'AGRA', 'INDIA', 'GOA', 'MANGO', 'ASSAM'], medium: ['KERALA', 'MUMBAI', 'BANANA', 'SIKKIM', 'NAGPUR', 'PATNA', 'RANCHI'], hard: ['KOLKATA', 'GUJARAT', 'BENGALI', 'MANIPUR', 'TRIPURA', 'MADURAI'] };
  const multiset = w => { const c = {}; for (const ch of w) c[ch] = (c[ch] || 0) + 1; return Object.values(c); };
  B['pnc-word'] = (r, m) => {
    const word = pick(r, WORDS[m.level]), n = word.length, reps = multiset(word).filter(x => x > 1), ans = fact(n) / reps.reduce((p, x) => p * fact(x), 1);
    return numeric(r, m, `In how many different ways can the letters of the word ${word} be arranged?`, ans, {
      inputs: { word }, step: Math.max(1, Math.round(ans / 4)), wrong: [fact(n), reps.length ? fact(n) / 2 : fact(n) / 2, fact(n - 1), reps.length ? ans / 2 : n * n],
      steps: [`${n} letters${reps.length ? ' with repeats: ' + Object.entries(word.split('').reduce((c, ch) => (c[ch] = (c[ch] || 0) + 1, c), {})).filter(e => e[1] > 1).map(([ch, k]) => `${ch} × ${k}`).join(', ') : ', all different'}`, `${n}!${reps.length ? ' ÷ ' + reps.map(x => x + '!').join(' × ') : ''} = ${fmt(ans)}`],
      tip: 'Divide n! by k! for every letter that repeats k times, because swapping identical letters gives the same word.' });
  };
  const VOWELS = ['MANGO', 'NAGPUR', 'RANCHI', 'DELHI', 'BHOPAL', 'SURAT', 'JAIPUR', 'INDORE', 'MYSORE', 'SHIMLA'];
  B['pnc-vowels'] = (r, m) => {
    const word = pick(r, VOWELS), v = [...word].filter(c => 'AEIOU'.includes(c)).length, c = word.length - v, ans = fact(c + 1) * fact(v);
    return numeric(r, m, `In how many ways can the letters of ${word} be arranged so that the vowels always stay together?`, ans, {
      inputs: { word }, step: Math.max(1, Math.round(ans / 4)), wrong: [fact(c + 1), fact(word.length), fact(c) * fact(v)],
      steps: [`Tie the ${v} vowels into one block: ${c} consonants + 1 block = ${c + 1} units → ${c + 1}! = ${fact(c + 1)}`, `The vowels can be ordered inside the block in ${v}! = ${fact(v)} ways`, `Total = ${fact(c + 1)} × ${fact(v)} = ${fmt(ans)}`],
      tip: 'Treat the group as one unit, then multiply by the arrangements inside the group.' });
  };
  B['pnc-committee'] = (r, m) => {
    const M = int(r, 4, 8), W = int(r, 3, 7), a = int(r, 1, Math.min(3, M - 1)), b = int(r, 1, Math.min(3, W - 1)), ans = nCr(M, a) * nCr(W, b);
    return numeric(r, m, `A committee of ${a} ${plural(a, 'man', 'men')} and ${b} ${plural(b, 'woman', 'women')} is to be chosen from ${M} men and ${W} women. In how many ways can this be done?`, ans, {
      inputs: { M, W, a, b }, step: Math.max(1, Math.round(ans / 5)), wrong: [nCr(M, a) + nCr(W, b), nCr(M + W, a + b), fact(a) * fact(b) * ans],
      steps: [`Men: ${M}C${a} = ${nCr(M, a)}; women: ${W}C${b} = ${nCr(W, b)}`, `Both choices happen together, so multiply: ${nCr(M, a)} × ${nCr(W, b)} = ${fmt(ans)}`], tip: '“And” multiplies; “or” adds. A committee has no order, so use combinations.' });
  };
  B['pnc-atleast'] = (r, m) => {
    const M = int(r, 4, 7), W = int(r, 2, 5), k = int(r, 3, 4), ans = nCr(M + W, k) - nCr(M, k);
    return numeric(r, m, `A team of ${k} is to be picked from ${M} men and ${W} women. In how many ways can it be picked so that it has at least one woman?`, ans, {
      inputs: { M, W, k }, step: Math.max(1, Math.round(ans / 5)), wrong: [W * nCr(M + W - 1, k - 1), nCr(M + W, k), nCr(M, k)],
      steps: [`All teams: ${M + W}C${k} = ${nCr(M + W, k)}`, `Teams with no woman: ${M}C${k} = ${nCr(M, k)}`, `At least one woman = ${nCr(M + W, k)} − ${nCr(M, k)} = ${ans}`],
      tip: '“At least one” = total − none. Picking one woman first and then “any others” counts some teams twice.' });
  };
  B['pnc-handshake'] = (r, m) => {
    const n = int(r, 5, 30), ctx = r() < 0.5, ans = n * (n - 1) / 2;
    return numeric(r, m, ctx ? `At a placement orientation, each of ${n} students shakes hands once with every other student. How many handshakes take place?` : `In a college league, each of ${n} teams plays every other team once. How many matches are played?`, ans, {
      inputs: { n }, step: Math.max(1, n - 1), wrong: [n * (n - 1), n * (n + 1) / 2, n - 1],
      steps: [`Each pair meets once: ${n}C2`, `= ${n} × ${n - 1} ÷ 2 = ${ans}`], tip: 'n(n − 1) counts every pair twice (A–B and B–A); halve it.' });
  };
  B['pnc-circle'] = (r, m) => {
    const n = int(r, 4, 8), ans = fact(n - 1);
    return numeric(r, m, `In how many ways can ${n} friends sit around a round table?`, ans, {
      inputs: { n }, step: Math.max(1, Math.round(ans / 5)), wrong: [fact(n), fact(n - 1) / 2, n],
      steps: [`Fix one person to remove identical rotations`, `Arrange the other ${n - 1}: ${n - 1}! = ${fmt(ans)}`], tip: 'Circular arrangements: (n − 1)!. Halve it only when clockwise and anticlockwise are the same (garlands, necklaces).' });
  };
  B['pnc-together'] = (r, m) => {
    const n = int(r, 4, 7), ans = 2 * fact(n - 1);
    return numeric(r, m, `In how many ways can ${n} people stand in a queue if two particular friends must always stand next to each other?`, ans, {
      inputs: { n }, step: Math.max(1, Math.round(ans / 5)), wrong: [fact(n - 1), fact(n) - 2 * fact(n - 1), fact(n)],
      steps: [`Treat the two friends as one unit: ${n - 1} units → ${n - 1}! = ${fact(n - 1)}`, `The friends can swap places: × 2 = ${fmt(ans)}`], tip: 'Do not forget the arrangements inside the tied group.' });
  };

  const PRIMES = new Set([2, 3, 5, 7, 11]);
  function diceCount(ev, s) { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const t = a + b; if (ev === 'sum' ? t === s : ev === 'atleast' ? t >= s : ev === 'double' ? a === b : PRIMES.has(t)) c++; } return c; }
  B['prob-dice'] = (r, m) => {
    const ev = pick(r, m.level === 'easy' ? ['sum', 'double'] : ['sum', 'atleast', 'prime']), s = ev === 'sum' ? int(r, 3, 11) : ev === 'atleast' ? int(r, 8, 11) : 0, c = diceCount(ev, s);
    const text = { sum: `the total is ${s}`, atleast: `the total is at least ${s}`, double: 'both dice show the same number', prime: 'the total is a prime number' }[ev];
    return textual(r, m, `Two fair dice are rolled. What is the probability that ${text}?`, frac(c, 36), [ev === 'sum' ? frac(1, 11) : prob(c + 1, 36), prob(36 - c, 36), prob(c, 12), frac(1, 6)], k => prob(c + k, 36 + k), {
      inputs: { ev, s }, steps: [`There are 6 × 6 = 36 equally likely outcomes`, `${c} of them have ${text}`, `Probability = ${c}/36 = ${frac(c, 36)}`],
      tip: 'Totals are not equally likely: 7 can happen 6 ways, 2 only 1 way. Count outcomes out of 36.' });
  };
  const CARD = { face: c => c.r >= 11, 'king-or-heart': c => c.r === 13 || c.s === 'H', 'black-or-ace': c => c.s === 'S' || c.s === 'C' || c.r === 1, 'heart-or-face': c => c.s === 'H' || c.r >= 11, 'red-king': c => c.r === 13 && (c.s === 'H' || c.s === 'D'), 'not-club': c => c.s !== 'C', 'queen-or-king': c => c.r === 12 || c.r === 13 };
  const CARD_TEXT = { face: 'a face card (jack, queen or king)', 'king-or-heart': 'a king or a heart', 'black-or-ace': 'a black card or an ace', 'heart-or-face': 'a heart or a face card', 'red-king': 'a red king', 'not-club': 'not a club', 'queen-or-king': 'a queen or a king' };
  const NAIVE = { 'king-or-heart': 17, 'black-or-ace': 30, 'heart-or-face': 25 };
  B['prob-cards'] = (r, m) => {
    const ev = pick(r, Object.keys(CARD)), deck = []; for (const s of 'SHDC') for (let k = 1; k <= 13; k++) deck.push({ s, r: k });
    const c = deck.filter(CARD[ev]).length;
    return textual(r, m, `A card is drawn at random from a well-shuffled pack of 52. What is the probability that it is ${CARD_TEXT[ev]}?`, frac(c, 52), [NAIVE[ev] ? frac(NAIVE[ev], 52) : prob(c, 13), prob(52 - c, 52), prob(c, 26), prob(c + 4, 52)], k => prob(c + k, 52 + k), {
      inputs: { ev }, steps: [`Favourable cards: ${c}${NAIVE[ev] ? ` (${NAIVE[ev]} if you count the overlap twice, minus ${NAIVE[ev] - c} counted twice)` : ''}`, `Probability = ${c}/52 = ${frac(c, 52)}`],
      tip: 'P(A or B) = P(A) + P(B) − P(both). The cards in both groups must be counted once.' });
  };
  B['prob-balls'] = (r, m) => {
    const red = int(r, 2, 7), green = int(r, 1, 6), blue = int(r, 2, 6), n = red + green + blue, pairs = n * (n - 1) / 2;
    if (m.level === 'easy') return textual(r, m, `A bag has ${red} red, ${green} green and ${blue} blue balls. One ball is drawn at random. What is the probability that it is red or blue?`, frac(red + blue, n), [frac(red, n), frac(green, n), frac(red * blue, n * n)], k => prob(red + blue + k, n + k + 1), {
      inputs: { red, green, blue, draw: 'red-or-blue' }, steps: [`Red or blue = ${red} + ${blue} = ${red + blue} balls out of ${n}`, `Probability = ${frac(red + blue, n)}`], tip: '“Or” for one draw: add the favourable balls. Or subtract the rest: 1 − P(green).' });
    if (m.level === 'medium') return textual(r, m, `A bag has ${red} red, ${green} green and ${blue} blue balls. Two balls are drawn together. What is the probability that both are red?`, frac(red * (red - 1) / 2, pairs), [frac(red * red, n * n), frac(red, n), prob(red * (red - 1), pairs)], k => prob(red * (red - 1) / 2 + k, pairs), {
      inputs: { red, green, blue, draw: 'both-red' }, steps: [`Ways to pick 2 red: ${red}C2 = ${red * (red - 1) / 2}; any 2 balls: ${n}C2 = ${pairs}`, `Probability = ${red * (red - 1) / 2}/${pairs} = ${frac(red * (red - 1) / 2, pairs)}`], tip: 'Drawn together = without replacement: the second draw has one ball fewer.' });
    return textual(r, m, `A bag has ${red} red, ${green} green and ${blue} blue balls. Two balls are drawn together. What is the probability that one is red and the other blue?`, frac(red * blue, pairs), [frac(red * blue, n * (n - 1)), prob(2 * red * blue, n * n), frac(red + blue, n)], k => prob(red * blue + k, pairs), {
      inputs: { red, green, blue, draw: 'red-and-blue' }, steps: [`Red-blue pairs: ${red} × ${blue} = ${red * blue}; all pairs: ${n}C2 = ${pairs}`, `Probability = ${red * blue}/${pairs} = ${frac(red * blue, pairs)}`], tip: 'Counting ordered draws (red then blue) needs × 2 for blue then red; counting pairs does not.' });
  };
  B['prob-coins'] = (r, m) => {
    const n = int(r, 2, 4), atLeast = r() < 0.4, k = int(r, 1, n - 1), c = atLeast ? 2 ** n - 1 : nCr(n, k);
    return textual(r, m, `${n === 2 ? 'Two' : n === 3 ? 'Three' : 'Four'} fair coins are tossed. What is the probability of getting ${atLeast ? 'at least one head' : `exactly ${k} head${k > 1 ? 's' : ''}`}?`, frac(c, 2 ** n), [atLeast ? frac(n, 2 ** n) : frac(k, n), atLeast ? frac(n, n + 1) : frac(1, n + 1), frac(1, 2 ** n), '1/2'], j => frac(j, 2 ** (n + 1)), {
      inputs: { n, k, atLeast }, steps: [`${2 ** n} equally likely outcomes`, atLeast ? `Only one (all tails) has no head, so ${2 ** n - 1} have at least one` : `${n}C${k} = ${c} outcomes have exactly ${k} head${k > 1 ? 's' : ''}`, `Probability = ${frac(c, 2 ** n)}`],
      tip: atLeast ? 'At least one = 1 − P(none).' : 'Exactly k heads in n tosses = nCk ÷ 2ⁿ.' });
  };

  const REGIONS = ['North', 'South', 'East', 'West'], YEARS = [2021, 2022, 2023, 2024];
  function salesTable(r) {
    const cols = shuffle(r, REGIONS).slice(0, 3);
    return { title: 'Annapurna Foods — sales by region (₹ crore)', columns: ['Year', ...cols], rows: YEARS.map(y => [y, ...cols.map(() => 5 * int(r, 12, 80))]) };
  }
  B['di-growth'] = (r, m) => {
    const table = salesTable(r), col = int(r, 1, 3), y1 = m.level === 'hard' ? int(r, 0, 1) : int(r, 0, 2), y2 = m.level === 'hard' ? y1 + 2 : y1 + 1;
    let g; do g = 5 * int(r, -4, 12); while (!g);
    const v1 = 20 * int(r, 4, 15), v2 = v1 * (1 + g / 100); table.rows[y1][col] = v1; table.rows[y2][col] = v2;
    const other = col === 1 ? 2 : 1, o1 = table.rows[y1][other], o2 = table.rows[y2][other], show = v => v > 0 ? `${fmt(v)}% increase` : v < 0 ? `${fmt(-v)}% decrease` : 'No change', name = table.columns[col];
    return numeric(r, m, `Using the table, by what percentage did ${name} region sales change from ${YEARS[y1]} to ${YEARS[y2]}?`, g, {
      inputs: { table, col, y1, y2 }, table, show, ok: Number.isFinite, step: 2.5, wrong: [(v2 - v1) / v2 * 100, v2 - v1, (o2 - o1) / o1 * 100],
      steps: [`${name}: ₹${fmt(v1)} crore → ₹${fmt(v2)} crore, a change of ${fmt(v2 - v1)}`, `${fmt(v2 - v1)} ÷ ${fmt(v1)} × 100 = ${fmt(g)}%`],
      tip: 'Percentage change divides by the earlier year. Read the right row and column before calculating.' });
  };
  B['di-average'] = (r, m) => {
    const table = salesTable(r), col = int(r, 1, 3), vals = table.rows.map(row => row[col]), sum = vals.reduce((s, x) => s + x, 0), ans = sum / 4, name = table.columns[col];
    const other = table.rows.map(row => row[col === 1 ? 2 : 1]).reduce((s, x) => s + x, 0) / 4;
    return numeric(r, m, `Using the table, what were ${name} region’s average annual sales from ${YEARS[0]} to ${YEARS[3]}?`, ans, {
      inputs: { table, col }, table, show: v => `₹${fmt(v)} crore`, step: 5, wrong: [sum / 3, (vals[0] + vals[3]) / 2, other],
      steps: [`Total = ${vals.join(' + ')} = ${sum}`, `Average = ${sum} ÷ 4 = ${fmt(ans)}`], tip: 'Count the years carefully: 2021 to 2024 inclusive is four years.' });
  };
  function barChart(r) {
    const labels = shuffle(r, ['Asha Motors', 'Bharat Cycles', 'Chola Wheels', 'Deccan Auto']), T = pick(r, [200, 250, 400, 500]);
    let v2; do { v2 = [0, 0, 0].map(() => 5 * int(r, 4, Math.floor(T * 0.4 / 5))); v2.push(T - v2[0] - v2[1] - v2[2]); } while (v2[3] < 20 || v2[3] > T * 0.45);
    const series = labels.map((label, i) => ({ label, values: [Math.max(10, v2[i] + 5 * int(r, -6, 6)), v2[i]] }));
    return { title: 'Two-wheeler sales (thousand units)', years: [2023, 2024], series };
  }
  B['di-share'] = (r, m) => {
    const chart = barChart(r), i = int(r, 0, 3), s = chart.series[i], T = chart.series.reduce((t, x) => t + x.values[1], 0), T1 = chart.series.reduce((t, x) => t + x.values[0], 0), ans = s.values[1] / T * 100;
    return numeric(r, m, `Using the chart, what share of 2024 sales did ${s.label} have?`, ans, {
      inputs: { chart, label: s.label }, chart, show: v => fmt(v) + '%', step: 2.5, wrong: [s.values[1] / (T - s.values[1]) * 100, s.values[0] / T1 * 100, chart.series[(i + 1) % 4].values[1] / T * 100],
      steps: [`2024 total = ${chart.series.map(x => x.values[1]).join(' + ')} = ${T}`, `${s.label}: ${s.values[1]} ÷ ${T} × 100 = ${fmt(ans)}%`], tip: 'Share is part ÷ whole. Dividing by “everyone else” instead of the total is a frequent slip.' });
  };
  B['di-change'] = (r, m) => {
    let chart; do chart = barChart(r); while (!chart.series.some(s => s.values[1] < s.values[0]) || !chart.series.some(s => s.values[1] > s.values[0]));
    const sum = j => chart.series.reduce((t, x) => t + x.values[j], 0), ans = sum(1) - sum(0), ups = chart.series.reduce((t, x) => t + Math.max(0, x.values[1] - x.values[0]), 0);
    const show = v => v > 0 ? `Up ${fmt(v)} thousand` : v < 0 ? `Down ${fmt(-v)} thousand` : 'No change';
    return numeric(r, m, 'Using the chart, by how much did total sales of the four companies change from 2023 to 2024?', ans, {
      inputs: { chart }, chart, show, ok: Number.isFinite, step: 5, wrong: [ups, -ans, chart.series[0].values[1] - chart.series[0].values[0]],
      steps: [`2023 total = ${sum(0)}; 2024 total = ${sum(1)}`, `Change = ${sum(1)} − ${sum(0)} = ${ans} thousand units`], tip: 'Some bars fall while others rise. Add the signed changes, or subtract the totals.' });
  };

  /* ---------- Logical ---------- */
  function seriesTerm(rule, p, i) {
    switch (rule) {
      case 'arith': return p.a + i * p.d;
      case 'geom': return p.a * p.r ** i;
      case 'diff': return p.a + i * p.d + p.c * i * (i - 1) / 2;
      case 'square': return (p.k + i) ** 2 + p.e;
      case 'cube': return (p.k + i) ** 3 + p.e;
      case 'muladd': { let t = p.a; for (let j = 0; j < i; j++) t = t * p.m + p.c; return t; }
      case 'alt': return i % 2 ? p.b + (i - 1) / 2 * p.d2 : p.a + i / 2 * p.d1;
      case 'muladd2': { let t = p.a; for (let j = 0; j < i; j++) t = j % 2 ? t + p.c : t * p.m; return t; }
      case 'primediff': { let t = p.a; for (let j = 0; j < i; j++) t += SERIES_PRIMES[p.s + j]; return t; }
      case 'fib': { let x = p.a, y = p.b; for (let j = 0; j < i; j++) [x, y] = [y, x + y]; return x; }
      case 'geomdiff': return p.a + p.d * (p.r ** i - 1) / (p.r - 1);
      case 'ncube': return (p.k + i) ** 3 + p.s * (p.k + i);
      case 'mulinc': { let t = p.a; for (let j = 0; j < i; j++) t *= p.k + j; return t; }
    }
  }
  const SERIES_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41];
  const seriesParams = (r, rule) => ({ arith: () => ({ a: int(r, 2, 40), d: pick(r, [3, 4, 6, 7, 9, 11, -3, -4]) }), geom: () => ({ a: int(r, 1, 5), r: pick(r, [2, 3]) }), diff: () => ({ a: int(r, 2, 20), d: int(r, 1, 5), c: int(r, 1, 3) }),
    square: () => ({ k: int(r, 2, 9), e: pick(r, [-1, 1, 2, 3]) }), cube: () => ({ k: int(r, 1, 5), e: pick(r, [-1, 1, 2]) }), muladd: () => ({ a: int(r, 1, 6), m: pick(r, [2, 3]), c: pick(r, [-1, 1, 2, 3]) }),
    alt: () => ({ a: int(r, 1, 20), d1: pick(r, [2, 3, 5]), b: int(r, 30, 60), d2: pick(r, [-2, -3, -4, 4]) }), muladd2: () => ({ a: int(r, 2, 9), m: pick(r, [2, 3]), c: pick(r, [1, 2, 3, 4, -1, -2]) }),
    primediff: () => ({ a: int(r, 2, 30), s: int(r, 0, 4) }), fib: () => ({ a: int(r, 1, 6), b: int(r, 2, 9) }), geomdiff: () => ({ a: int(r, 1, 20), d: int(r, 1, 4), r: pick(r, [2, 3]) }),
    ncube: () => ({ k: int(r, 1, 5), s: pick(r, [1, -1]) }), mulinc: () => ({ a: int(r, 1, 5), k: pick(r, [1, 2]) }) }[rule]());
  /* One line that states the rule; `terms` are the true terms (at least five). */
  function seriesRule(rule, p, terms) {
    const diffs = terms.slice(1).map((x, i) => x - terms[i]).join(', ');
    return { arith: `Add ${p.d} each time`, geom: `Multiply by ${p.r} each time`, diff: `The differences grow by ${p.c} each time: ${diffs}`,
      square: `Terms are n² ${p.e < 0 ? '−' : '+'} ${Math.abs(p.e)} for n = ${p.k}, ${p.k + 1}, …`, cube: `Terms are n³ ${p.e < 0 ? '−' : '+'} ${Math.abs(p.e)} for n = ${p.k}, ${p.k + 1}, …`,
      muladd: `Each term = previous × ${p.m} ${p.c < 0 ? '−' : '+'} ${Math.abs(p.c)}`, alt: `Two series alternate: ${p.a}, ${p.a + p.d1}, … (step ${p.d1}) and ${p.b}, ${p.b + p.d2}, … (step ${p.d2})`,
      muladd2: `Alternately multiply by ${p.m} and ${p.c < 0 ? 'subtract' : 'add'} ${Math.abs(p.c)}`, primediff: `The differences are consecutive primes: ${diffs}`,
      fib: 'Each term is the sum of the two before it', geomdiff: `The differences ${diffs} are multiplied by ${p.r} each time`,
      ncube: `Terms are n³ ${p.s < 0 ? '−' : '+'} n for n = ${p.k}, ${p.k + 1}, …`, mulinc: `Multiply by ${p.k}, ${p.k + 1}, ${p.k + 2}, … in turn` }[rule];
  }
  B['series-number'] = (r, m) => {
    const rule = pick(r, { easy: ['arith', 'geom', 'diff'], medium: ['diff', 'square', 'geom', 'muladd'], hard: ['muladd', 'alt', 'cube', 'square'],
      advanced: ['muladd2', 'primediff', 'fib', 'alt', 'geomdiff'], expert: ['geomdiff', 'ncube', 'mulinc', 'muladd2', 'primediff'] }[m.level]);
    const p = seriesParams(r, rule);
    const n = ['alt', 'muladd2', 'fib'].includes(rule) ? 6 : 5, shown = Array.from({ length: n }, (_, i) => seriesTerm(rule, p, i)), ans = seriesTerm(rule, p, n);
    const lastDiff = shown[n - 1] - shown[n - 2];
    const wrong = [seriesTerm(rule, p, n + 1), shown[n - 1] + lastDiff, ans + 1, ans - 1, rule === 'square' || rule === 'cube' ? ans - p.e : ans + (rule === 'alt' ? p.d1 : 2)];
    return textual(r, m, `What comes next in the series?  ${shown.join(', ')}, ?`, String(ans), wrong.map(String), k => String(ans + k * (k % 2 ? 1 : -1) * 2), {
      inputs: { rule, p, shown }, value: ans, steps: [seriesRule(rule, p, [...shown, ans]), `So the next term is ${ans}`], tip: 'Write the differences under the series; if they also change, look at their differences or try ratios.' });
  };
  B['series-wrong'] = (r, m) => {
    for (;;) {
      const rule = pick(r, m.level === 'expert' ? ['geomdiff', 'muladd', 'primediff', 'square', 'diff'] : ['diff', 'geom', 'square', 'arith', 'muladd']), p = seriesParams(r, rule);
      const terms = Array.from({ length: 7 }, (_, i) => seriesTerm(rule, p, i)), bad = int(r, 1, 5), shown = terms.slice();
      shown[bad] += pick(r, [1, 2, 3, -1, -2, -3]) * (Math.abs(terms[bad]) >= 100 ? pick(r, [1, 10]) : 1);
      if (new Set(shown).size < 7 || shown[bad] <= 0) continue;
      const others = shuffle(r, shown.filter((_, i) => i !== bad)).map(String);
      return textual(r, m, `Find the wrong number in the series:  ${shown.join(', ')}`, String(shown[bad]), others, k => String(shown[bad] + k * 2 + 1), {
        inputs: { rule, p, shown }, value: shown[bad], steps: [seriesRule(rule, p, terms), `The ${ordinal(bad + 1)} term should be ${terms[bad]}, not ${shown[bad]}`],
        tip: 'Find the rule from the first three or four terms, then test every term against it. The odd term is usually off by only a little.' });
    }
  };
  B['series-letter'] = (r, m) => {
    if (m.level === 'easy' || (m.level === 'medium' && r() < 0.5)) {
      const grow = m.level !== 'easy', k = int(r, 1, 3), steps = Array.from({ length: 5 }, (_, i) => grow ? k + i : k + 1), total = steps.reduce((s, x) => s + x, 0), start = int(r, 0, 25 - total);
      const letters = [start]; steps.forEach(s => letters.push(letters[letters.length - 1] + s));
      const shown = letters.slice(0, 5).map(L), ans = L(letters[5]), last = letters[4];
      return textual(r, m, `What comes next?  ${shown.join(', ')}, ?`, ans, [L(last + steps[3]), L(letters[5] + 1), L(letters[5] - 1)], j => L(letters[5] + j + 1), {
        inputs: { rule: 'skip', start, steps }, steps: [`Letter positions: ${letters.slice(0, 5).map(x => x + 1).join(', ')}`, `Gaps: ${steps.slice(0, 4).join(', ')} → next gap ${steps[4]}`, `${last + 1} + ${steps[4]} = ${letters[5] + 1} = ${ans}`],
        tip: 'Convert letters to positions (A = 1 … Z = 26) and look at the gaps. EJOTY marks 5, 10, 15, 20, 25.' });
    }
    const k1 = int(r, 1, 3), k2 = int(r, 1, 3), s1 = int(r, 0, 25 - 5 * k1), s2 = int(r, 5 * k2, 25), n = 4;
    const pair = i => L(s1 + i * k1) + L(s2 - i * k2), shown = Array.from({ length: n }, (_, i) => pair(i)), ans = pair(n);
    return textual(r, m, `What comes next?  ${shown.join(', ')}, ?`, ans, [L(s1 + n * k1) + L(s2 - n * k2 + 1), L(s1 + n * k1 + 1) + L(s2 - n * k2), L(s2 - n * k2) + L(s1 + n * k1), pair(n + 1)], j => L(s1 + n * k1 + j) + L(s2 - n * k2 - j), {
      inputs: { rule: 'pairs', s1, k1, s2, k2, n }, steps: [`First letters move forward ${k1}: ${shown.map(x => x[0]).join(', ')} → ${ans[0]}`, `Second letters move back ${k2}: ${shown.map(x => x[1]).join(', ')} → ${ans[1]}`],
      tip: 'Treat each letter position in the group as its own series.' });
  };
  const CODE_WORDS = ['MANGO', 'TIGER', 'LOTUS', 'RIVER', 'CHALK', 'PLANT', 'BRICK', 'CLOUD', 'DREAM', 'FLAME', 'GRAPE', 'HOUSE', 'LEMON', 'MONEY', 'NORTH', 'OCEAN', 'PEARL', 'TRAIN', 'WATER', 'SOLAR', 'CHAIR', 'BREAD', 'STONE', 'QUEEN'];
  const codeIdx = w => [...w].map(c => c.charCodeAt(0) - 65);
  function encode(word, rule) {
    let x = codeIdx(word); if (rule.rev) x = x.reverse();
    return x.map(c => L(rule.mirror ? 25 - c : c + rule.k)).join('');
  }
  const CODE_RULES = [...Array.from({ length: 25 }, (_, i) => ({ k: i + 1 })), { mirror: true, k: 0 }, ...Array.from({ length: 26 }, (_, i) => ({ k: i, rev: true }))];
  B['code-shift'] = (r, m) => {
    for (;;) {
      const [ex, target] = shuffle(r, CODE_WORDS).slice(0, 2), rule = { easy: () => ({ k: pick(r, [1, 2, 3, -1, -2]) }), medium: () => pick(r, [{ mirror: true, k: 0 }, { k: pick(r, [3, 4, -3, 5]) }]), hard: () => ({ k: pick(r, [1, 2, -1, -2, 3]), rev: true }) }[m.level]();
      const exCode = encode(ex, rule), fits = new Set(CODE_RULES.filter(x => encode(ex, x) === exCode).map(x => encode(target, x)));
      if (fits.size !== 1) continue;
      const ans = encode(target, rule), k = rule.k || 0;
      const wrong = [encode(target, { ...rule, k: -k || 1 }), encode(target, { ...rule, k: k + 1 }), rule.rev ? encode(target, { k }) : ans.split('').reverse().join(''), encode(target, { ...rule, k: k - 1 })].filter(w => w !== target);
      const explain = rule.mirror ? 'Each letter is replaced by its opposite (A↔Z, B↔Y, …): position p becomes 27 − p' : `${rule.rev ? 'The word is reversed, then each' : 'Each'} letter moves ${Math.abs(k)} place${Math.abs(k) === 1 ? '' : 's'} ${k >= 0 ? 'forward' : 'back'}${k === 0 ? '' : ''}`;
      return textual(r, m, `In a certain code, ${ex} is written as ${exCode}. How is ${target} written in that code?`, ans, wrong, j => L(codeIdx(ans)[0] + j) + ans.slice(1), {
        inputs: { ex, exCode, target, rule }, steps: [`${ex} → ${exCode}: ${explain}${rule.rev && k === 0 ? ' (no shift)' : ''}`, `Apply the same rule to ${target}: ${ans}`], tip: 'Compare the first letter of the word with the first and the last letter of the code: that shows whether the word was reversed.' });
    }
  };
  B['code-sum'] = (r, m) => {
    for (;;) {
      const [ex, target] = shuffle(r, ['CAT', 'DOG', 'COW', 'HEN', 'BAT', 'RAT', 'PEN', 'INK', 'SUN', 'MAP', 'TEA', 'BUS', 'CAR', 'JAM', 'LID', 'FAN']).slice(0, 2), rev = m.level !== 'easy' && r() < 0.5;
      const val = (w, rv) => codeIdx(w).reduce((s, c) => s + (rv ? 26 - c : c + 1), 0), exV = val(ex, rev);
      if (exV === val(ex, !rev)) continue;
      const ans = val(target, rev);
      return textual(r, m, `If ${ex} = ${exV}, then ${target} = ?`, String(ans), [String(val(target, !rev)), String(ans + 1), String(ans - target.length)], j => String(ans + j + 1), {
        inputs: { ex, exV, target, rev }, value: ans, steps: [`${ex}: ${codeIdx(ex).map(c => rev ? 26 - c : c + 1).join(' + ')} = ${exV} (${rev ? 'reverse positions, Z = 1 … A = 26' : 'positions A = 1 … Z = 26'})`, `${target}: ${codeIdx(target).map(c => rev ? 26 - c : c + 1).join(' + ')} = ${ans}`],
        tip: 'Try the sum of letter positions first, then reverse positions (27 − p). Check against the example before answering.' });
    }
  };

  /* Blood relations: a three-generation family is built first; the statements walk a path through it. */
  function family(r) {
    const men = shuffle(r, MEN), women = shuffle(r, WOMEN), people = [];
    const add = (g, parents = []) => { const p = { name: (g === 'm' ? men : women).pop(), g, parents, spouse: null }; people.push(p); return p; };
    const gp = add('m'), gm = add('f'); gp.spouse = gm.name; gm.spouse = gp.name;
    for (let i = 0, n = int(r, 2, 3); i < n; i++) {
      const c = add(r() < 0.5 ? 'm' : 'f', [gp.name, gm.name]), s = add(c.g === 'm' ? 'f' : 'm'); c.spouse = s.name; s.spouse = c.name;
      const par = c.g === 'm' ? [c.name, s.name] : [s.name, c.name];
      for (let j = 0, k = int(r, 1, 2); j < k; j++) add(r() < 0.5 ? 'm' : 'f', par);
    }
    return people;
  }
  function relationOf(people, y, x) {
    const P = n => people.find(p => p.name === n), Y = P(y), X = P(x), par = p => p.parents.map(P);
    const sib = (a, b) => a !== b && a.parents.length && a.parents[0] === b.parents[0];
    const spouseOf = p => p.spouse ? P(p.spouse) : null, g = Y.g === 'm';
    if (X.spouse === y) return g ? 'husband' : 'wife';
    if (X.parents.includes(y)) return g ? 'father' : 'mother';
    if (Y.parents.includes(x)) return g ? 'son' : 'daughter';
    if (sib(X, Y)) return g ? 'brother' : 'sister';
    if (par(X).some(p => p.parents.includes(y))) return g ? 'grandfather' : 'grandmother';
    if (par(Y).some(p => p.parents.includes(x))) return g ? 'grandson' : 'granddaughter';
    if (par(X).some(p => sib(p, Y) || (spouseOf(Y) && sib(p, spouseOf(Y))))) return g ? 'uncle' : 'aunt';
    if (par(Y).some(p => sib(p, X) || (spouseOf(X) && sib(p, spouseOf(X))))) return g ? 'nephew' : 'niece';
    if (par(X).some(px => par(Y).some(py => sib(px, py)))) return 'cousin';
    if (spouseOf(X) && spouseOf(X).parents.includes(y)) return g ? 'father-in-law' : 'mother-in-law';
    if (people.some(c => c.parents.includes(x) && c.spouse === y)) return g ? 'son-in-law' : 'daughter-in-law';
    if ((spouseOf(X) && sib(spouseOf(X), Y)) || people.some(s => sib(s, X) && s.spouse === y)) return g ? 'brother-in-law' : 'sister-in-law';
    return null;
  }
  const NEAR_REL = { father: ['grandfather', 'uncle', 'father-in-law', 'brother'], mother: ['grandmother', 'aunt', 'mother-in-law', 'sister'], son: ['nephew', 'grandson', 'brother', 'son-in-law'], daughter: ['niece', 'granddaughter', 'sister', 'daughter-in-law'],
    brother: ['cousin', 'brother-in-law', 'nephew', 'uncle'], sister: ['cousin', 'sister-in-law', 'niece', 'aunt'], husband: ['brother-in-law', 'father-in-law', 'brother', 'son-in-law'], wife: ['sister-in-law', 'mother-in-law', 'sister', 'daughter-in-law'],
    grandfather: ['father', 'uncle', 'father-in-law', 'brother'], grandmother: ['mother', 'aunt', 'mother-in-law', 'sister'], grandson: ['son', 'nephew', 'brother', 'cousin'], granddaughter: ['daughter', 'niece', 'sister', 'cousin'],
    uncle: ['father', 'cousin', 'brother-in-law', 'grandfather'], aunt: ['mother', 'cousin', 'sister-in-law', 'grandmother'], nephew: ['son', 'cousin', 'grandson', 'brother'], niece: ['daughter', 'cousin', 'granddaughter', 'sister'],
    cousin: ['brother', 'nephew', 'uncle', 'brother-in-law'], 'father-in-law': ['father', 'uncle', 'grandfather', 'brother-in-law'], 'mother-in-law': ['mother', 'aunt', 'grandmother', 'sister-in-law'],
    'son-in-law': ['son', 'nephew', 'brother-in-law', 'husband'], 'daughter-in-law': ['daughter', 'niece', 'sister-in-law', 'wife'], 'brother-in-law': ['brother', 'cousin', 'husband', 'uncle'], 'sister-in-law': ['sister', 'cousin', 'wife', 'aunt'] };
  function edges(people, a) {
    const A = people.find(p => p.name === a), out = [];
    for (const b of people) {
      if (b === A) continue;
      if (b.parents.includes(a)) out.push([b.name, A.g === 'm' ? 'father' : 'mother']);
      else if (A.parents.includes(b.name)) out.push([b.name, A.g === 'm' ? 'son' : 'daughter']);
      else if (A.spouse === b.name) out.push([b.name, A.g === 'm' ? 'husband' : 'wife']);
      else if (A.parents.length && A.parents[0] === b.parents[0]) out.push([b.name, A.g === 'm' ? 'brother' : 'sister']);
    }
    return out;
  }
  function path(people, from, to) {
    const prev = { [from]: null }, queue = [from];
    while (queue.length) { const a = queue.shift(); if (a === to) break; for (const [b, rel] of edges(people, a)) if (!(b in prev)) { prev[b] = [a, rel]; queue.push(b); } }
    if (!(to in prev)) return null;
    const steps = []; for (let n = to; prev[n]; n = prev[n][0]) steps.unshift({ a: prev[n][0], rel: prev[n][1], b: n });
    return steps;
  }
  B['blood'] = (r, m) => {
    const want = { easy: 2, medium: 3, hard: 4 }[m.level];
    for (let tries = 0; ; tries++) {
      const people = family(r), y = pick(r, people).name, x = pick(r, people).name;
      if (x === y) continue;
      const steps = path(people, y, x), rel = steps && relationOf(people, y, x);
      if (!steps || !rel || steps.length !== (tries > 400 ? Math.max(2, want - 1) : want)) continue;
      const statements = steps.map(s => `${s.a} is ${s.b}’s ${s.rel}.`);
      return textual(r, m, `${statements.join(' ')} How is ${y} related to ${x}?`, cap(rel), NEAR_REL[rel].map(cap), j => cap(Object.keys(NEAR_REL)[j % 24]), {
        inputs: { people, y, x, steps }, steps: [...steps.map(s => `${s.a} → ${s.rel} of → ${s.b}`), `Put on one family tree, ${y} is ${x}’s ${rel}.`],
        tip: 'Draw each statement as you read it; mark gender as soon as a word like “brother” or “mother” reveals it.' });
    }
  };

  const DIR8 = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
  const TRIPLE = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [9, 12], [12, 9], [8, 15], [15, 8]];
  function compass(dx, dy) { const ns = dy > 0 ? 'North' : dy < 0 ? 'South' : '', ew = dx > 0 ? 'East' : dx < 0 ? 'West' : ''; return ns && ew ? `${ns}-${ew}` : ns || ew; }
  B['dir-distance'] = (r, m) => {
    const [X0, Y0] = pick(r, TRIPLE), sx = pick(r, [1, -1]), sy = pick(r, [1, -1]), X = sx * X0, Y = sy * Y0, name = pick(r, [...MEN, ...WOMEN]), she = WOMEN.includes(name) ? 'she' : 'he';
    const h1 = sy > 0 ? 0 : 2, h2 = sx > 0 ? 1 : 3, e = int(r, 2, 6), f = int(r, 2, 6);
    const legs = m.level === 'easy' ? [[h1, Y0], [h2, X0]] : m.level === 'medium' ? [[h1, Y0 + e], [h2, X0], [(h1 + 2) % 4, e]] : [[h1, Y0 + e], [h2, X0 + f], [(h1 + 2) % 4, e], [(h2 + 2) % 4, f]];
    const NAMES4 = ['north', 'east', 'south', 'west'], words = [`${name} walks ${legs[0][1]} km ${NAMES4[legs[0][0]]}`];
    const turns = [null];
    for (let i = 1; i < legs.length; i++) { const t = (legs[i][0] - legs[i - 1][0] + 4) % 4 === 1 ? 'right' : 'left'; turns.push(t); words.push(`turns ${t} and walks ${legs[i][1]} km`); }
    const d = Math.hypot(X, Y), dir = compass(X, Y), total = legs.reduce((s, l) => s + l[1], 0);
    return textual(r, m, `${words.join(', then ')}. How far and in which direction is ${she} from the starting point?`, `${d} km ${dir}`, [`${total} km ${dir}`, `${d} km ${compass(-X, Y)}`, `${X0 + Y0} km ${dir}`, `${d} km ${compass(X, -Y)}`], j => `${d + j} km ${dir}`, {
      inputs: { start: legs[0][0], first: legs[0][1], legs: legs.slice(1).map((l, i) => ({ turn: turns[i + 1], km: l[1] })) },
      steps: [`Net movement: ${Math.abs(Y)} km ${Y > 0 ? 'north' : 'south'} and ${Math.abs(X)} km ${X > 0 ? 'east' : 'west'}`, `Distance = √(${Math.abs(Y)}² + ${Math.abs(X)}²) = ${d} km, towards the ${dir}`],
      tip: 'Cancel opposite legs first (north against south, east against west), then use Pythagoras on what is left.' });
  };
  B['dir-facing'] = (r, m) => {
    const start = 2 * int(r, 0, 3), opts = { easy: [90, -90], medium: [90, -90, 180], hard: [45, -45, 135, -135, 90, -90] }[m.level], n = m.level === 'easy' ? int(r, 2, 3) : int(r, 3, 4);
    const turns = Array.from({ length: n }, () => pick(r, opts)), end = (start + turns.reduce((s, t) => s + t / 45, 0) % 8 + 16) % 8, mirror = (start - turns.reduce((s, t) => s + t / 45, 0) % 8 + 16) % 8;
    const word = t => t === 90 ? 'turns right' : t === -90 ? 'turns left' : t === 180 ? 'turns around' : `turns ${Math.abs(t)}° ${t > 0 ? 'clockwise' : 'anticlockwise'}`, name = pick(r, WOMEN);
    return textual(r, m, `${name} is facing ${DIR8[start]}. She ${turns.map(word).join(', then ')}. Which direction is she facing now?`, DIR8[end], [DIR8[mirror], DIR8[(end + 4) % 8], DIR8[start], DIR8[(end + 2) % 8]], j => DIR8[(end + j) % 8], {
      inputs: { start, turns }, steps: [`Count clockwise in 45° steps: ${turns.map(t => (t > 0 ? '+' : '') + t + '°').join(' ')} = ${turns.reduce((s, t) => s + t, 0)}°`, `${DIR8[start]} turned ${turns.reduce((s, t) => s + t, 0)}° → ${DIR8[end]}`],
      tip: 'Right = clockwise = +90°, left = −90°. Add all the turns first, then rotate once.' });
  };

  /* Seating: build an arrangement, then add true clues until a brute-force search leaves exactly one. */
  const PERMS = {};
  function perms(n) {
    if (PERMS[n]) return PERMS[n];
    const out = [], a = Array.from({ length: n }, (_, i) => i);
    (function go(k) { if (k === n) { out.push(a.slice()); return; } for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; } })(0);
    return (PERMS[n] = out);
  }
  function holds(c, p, n) {
    switch (c.t) {
      case 'end': return p[c.a] === 0 || p[c.a] === n - 1;
      case 'not-end': return p[c.a] !== 0 && p[c.a] !== n - 1;
      case 'left': return p[c.a] === p[c.b] - 1;
      case 'right': return p[c.a] === p[c.b] + 1;
      case 'second-right': return p[c.a] === p[c.b] + 2;
      case 'gap': return Math.abs(p[c.a] - p[c.b]) === c.k + 1;
      case 'between': return Math.abs(p[c.b] - p[c.c]) === 2 && p[c.a] * 2 === p[c.b] + p[c.c];
      case 'position': return p[c.a] === c.p - 1;
      case 'not-next': return Math.abs(p[c.a] - p[c.b]) !== 1;
    }
  }
  const SEAT_NAMES = ['Aarav', 'Bhavna', 'Chirag', 'Diya', 'Eshan', 'Farah', 'Gaurav', 'Harini', 'Imran', 'Jaya', 'Kunal', 'Lavanya', 'Manav', 'Nisha', 'Omkar', 'Pooja', 'Rohan', 'Sneha', 'Tanvi', 'Varun'];
  function clueText(c, N) {
    const a = N[c.a], b = N[c.b], k = c.k;
    return { end: `${a} sits at one of the ends.`, 'not-end': `${a} does not sit at either end.`, left: `${a} sits immediately to the left of ${b}.`, right: `${a} sits immediately to the right of ${b}.`,
      'second-right': `${a} sits second to the right of ${b}.`, gap: `Exactly ${k} ${k === 1 ? 'person sits' : 'people sit'} between ${a} and ${b}.`, between: `${a} sits between ${b} and ${N[c.c]}, next to both.`,
      position: `${a} sits ${ordinal(c.p)} from the left end.`, 'not-next': `${a} does not sit next to ${b}.` }[c.t];
  }
  B['seating'] = (r, m) => {
    const n = { easy: 5, medium: 6, hard: 7 }[m.level], names = shuffle(r, SEAT_NAMES).slice(0, n).sort(), order = shuffle(r, names.map((_, i) => i)), P = [];
    order.forEach((person, pos) => { P[person] = pos; });
    const pool = [];
    for (let a = 0; a < n; a++) {
      pool.push(P[a] === 0 || P[a] === n - 1 ? { t: 'end', a } : { t: 'not-end', a }, { t: 'position', a, p: P[a] + 1 });
      for (let b = 0; b < n; b++) {
        if (a === b) continue;
        if (P[a] === P[b] - 1) pool.push({ t: 'left', a, b }); if (P[a] === P[b] + 1) pool.push({ t: 'right', a, b }); if (P[a] === P[b] + 2) pool.push({ t: 'second-right', a, b });
        if (a < b && Math.abs(P[a] - P[b]) > 1) pool.push({ t: 'gap', a, b, k: Math.abs(P[a] - P[b]) - 1 }, { t: 'not-next', a, b });
        for (let c = b + 1; c < n; c++) if (c !== a && Math.abs(P[b] - P[c]) === 2 && P[a] * 2 === P[b] + P[c]) pool.push({ t: 'between', a, b, c });
      }
    }
    const late = m.level === 'easy' ? [] : ['position', 'end'], ordered = shuffle(r, pool).sort((x, y) => late.includes(x.t) - late.includes(y.t));
    let cands = perms(n), clues = [];
    for (const c of ordered) { const next = cands.filter(p => holds(c, p, n)); if (next.length < cands.length) { clues.push(c); cands = next; } if (cands.length === 1) break; }
    for (const c of shuffle(r, clues)) { const rest = clues.filter(x => x !== c); if (perms(n).filter(p => rest.every(x => holds(x, p, n))).length === 1) clues = rest; }
    clues = shuffle(r, clues);
    const at = i => order[i], given = (t, a, b) => clues.some(c => c.t === t && c.a === a && c.b === b);
    const asks = shuffle(r, [
      ...(n % 2 ? [{ t: 'middle' }] : []), { t: 'end', side: 'left' }, { t: 'end', side: 'right' },
      ...order.slice(0, n - 1).map((b, i) => ({ t: 'right-of', b, i })), ...order.slice(1).map((b, i) => ({ t: 'left-of', b, i: i + 1 })), { t: 'nth', p: int(r, 2, n - 1) }
    ]).filter(q => !(q.t === 'right-of' && (given('left', q.b, at(q.i + 1)) || given('right', at(q.i + 1), q.b))) && !(q.t === 'left-of' && (given('right', q.b, at(q.i - 1)) || given('left', at(q.i - 1), q.b))));
    const q = asks.find(x => !clues.some(c => c.t === 'position' && ((x.t === 'middle' && c.p === (n + 1) / 2) || (x.t === 'end' && c.p === (x.side === 'left' ? 1 : n)) || (x.t === 'nth' && c.p === n - x.p + 1)))) || asks[0];
    let ans, wrong, question;
    if (q.t === 'middle') { const i = (n - 1) / 2; ans = at(i); wrong = [at(i - 1), at(i + 1)]; question = 'Who sits in the middle of the row?'; }
    else if (q.t === 'end') { const i = q.side === 'left' ? 0 : n - 1; ans = at(i); wrong = [at(n - 1 - i), at(q.side === 'left' ? 1 : n - 2)]; question = `Who sits at the extreme ${q.side} end?`; }
    else if (q.t === 'right-of') { ans = at(q.i + 1); wrong = [q.i > 0 ? at(q.i - 1) : at(q.i + 2), q.i + 2 < n ? at(q.i + 2) : null].filter(x => x != null); question = `Who sits immediately to the right of ${names[q.b]}?`; }
    else if (q.t === 'left-of') { ans = at(q.i - 1); wrong = [q.i < n - 1 ? at(q.i + 1) : at(q.i - 2), q.i >= 2 ? at(q.i - 2) : null].filter(x => x != null); question = `Who sits immediately to the left of ${names[q.b]}?`; }
    else { ans = at(n - q.p); wrong = [at(q.p - 1), at(n - q.p - 1 >= 0 ? n - q.p - 1 : n - q.p + 1)]; question = `Who sits ${ordinal(q.p)} from the right end?`; }
    const words = ['', '', '', '', '', 'Five', 'Six', 'Seven'];
    const prompt = `${words[n]} friends — ${names.join(', ')} — sit in a row facing north.\n${clues.map(c => '• ' + clueText(c, names)).join('\n')}\n${question}`;
    const subject = q.t === 'right-of' || q.t === 'left-of' ? names[q.b] : null; // the person the question is about is never an option
    return textual(r, m, prompt, names[ans], wrong.map(i => names[i]).filter(x => x !== subject), j => { const x = names[order[j % n]]; return x === subject ? null : x; }, {
      inputs: { names, clues, ask: q }, steps: [`Start with the most fixed clues and test the rest. Only one order works (left to right): ${order.map(i => names[i]).join(', ')}.`, `So the answer is ${names[ans]}.`],
      tip: 'Facing north, their right is your right as you look at the row from behind. Place exact positions and ends first.' });
  };

  /* Syllogisms: validity is decided by checking every Venn diagram consistent with the statements. */
  const MODELS = {};
  function models(k) {
    if (MODELS[k]) return MODELS[k];
    const regions = (1 << k) - 1, out = [];
    for (let mask = 1; mask < (1 << regions); mask++) {
      const occ = []; for (let i = 0; i < regions; i++) if (mask & (1 << i)) occ.push(i + 1);
      let all = true; for (let t = 0; t < k && all; t++) all = occ.some(x => x & (1 << t));
      if (all) out.push(occ);
    }
    return (MODELS[k] = out);
  }
  function truth(s, occ) {
    const A = 1 << s.a, Bm = 1 << s.b;
    if (s.t === 'A') return occ.every(x => !(x & A) || (x & Bm));
    if (s.t === 'E') return occ.every(x => !((x & A) && (x & Bm)));
    if (s.t === 'I') return occ.some(x => (x & A) && (x & Bm));
    return occ.some(x => (x & A) && !(x & Bm));
  }
  const SYL_TERMS = [['doctors', 'singers', 'teachers', 'writers'], ['pens', 'pencils', 'erasers', 'markers'], ['mangoes', 'apples', 'bananas', 'grapes'], ['cars', 'buses', 'trucks', 'bikes'], ['books', 'files', 'folders', 'notebooks'], ['rivers', 'lakes', 'ponds', 'wells'], ['chairs', 'tables', 'desks', 'stools']];
  const sentence = (s, T) => ({ A: `All ${T[s.a]} are ${T[s.b]}.`, E: `No ${T[s.a]} are ${T[s.b]}.`, I: `Some ${T[s.a]} are ${T[s.b]}.`, O: `Some ${T[s.a]} are not ${T[s.b]}.` })[s.t];
  const SYL_OPTIONS = ['Only conclusion I follows', 'Only conclusion II follows', 'Both I and II follow', 'Neither I nor II follows'];
  const clash = (x, y) => (x.a === y.a && x.b === y.b && [x.t, y.t].sort().join('') === 'AO') || ([x.t, y.t].sort().join('') === 'EI' && ((x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a)));
  B['syllogism'] = (r, m) => {
    for (;;) {
      const k = m.level === 'hard' ? 4 : 3, T = shuffle(r, pick(r, SYL_TERMS)).slice(0, k), types = m.level === 'easy' ? ['A', 'A', 'I', 'E'] : ['A', 'I', 'E', 'O'];
      const premises = []; for (let i = 0; i < k - 1; i++) { const t = pick(r, types), flip = (t === 'I' || t === 'E') && r() < 0.5; premises.push({ t, a: flip ? i + 1 : i, b: flip ? i : i + 1 }); }
      const live = models(k).filter(o => premises.every(s => truth(s, o)));
      if (!live.length) continue;
      const cands = []; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) if (a !== b) for (const t of 'AEIO') if (!premises.some(p => p.t === t && p.a === a && p.b === b)) cands.push({ t, a, b, ok: live.every(o => truth({ t, a, b }, o)) });
      const good = shuffle(r, cands.filter(c => c.ok)), bad = shuffle(r, cands.filter(c => !c.ok)), want = pick(r, [0, 1, 2, 3]);
      const pair = [[good, bad], [bad, good], [good, good], [bad, bad]][want], c1 = pair[0][0], c2 = c1 && pair[1].find(c => c !== c1 && !clash(c, c1));
      if (!c1 || !c2) continue;
      const answer = c1.ok && c2.ok ? 2 : c1.ok ? 0 : c2.ok ? 1 : 3, why = c => c.ok ? `“${sentence(c, T).slice(0, -1)}” is true in every diagram that fits the statements, so it follows.`
        : `“${sentence(c, T).slice(0, -1)}” does not follow: a valid diagram exists where ${({ A: `some ${T[c.a]} are not ${T[c.b]}`, E: `some ${T[c.a]} are ${T[c.b]}`, I: `no ${T[c.a]} are ${T[c.b]}`, O: `all ${T[c.a]} are ${T[c.b]}` })[c.t]}.`;
      const prompt = `Statements: ${premises.map(s => sentence(s, T)).join(' ')}\nConclusions:\nI. ${sentence(c1, T)}\nII. ${sentence(c2, T)}\nWhich conclusion(s) follow from the statements?`;
      return make(m, prompt, { options: SYL_OPTIONS.slice(), answer, display: SYL_OPTIONS[answer] }, {
        inputs: { k, terms: T, premises, conclusions: [{ t: c1.t, a: c1.a, b: c1.b }, { t: c2.t, a: c2.a, b: c2.b }] }, steps: [`I: ${why(c1)}`, `II: ${why(c2)}`],
        tip: '“Some A are B” can be reversed to “Some B are A”. “All A are B” cannot be reversed, and neither can “Some A are not B”. Two “some” premises never give a definite conclusion.' });
    }
  };

  const ODD_PRIMES = [23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139];
  const LOOKS_PRIME = [51, 57, 87, 91, 119, 133, 143, 161, 187, 203, 209, 217, 221, 247, 253];
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  B['odd-number'] = (r, m) => {
    const kind = pick(r, { easy: ['square', 'multiple'], medium: ['prime', 'square', 'multiple'], hard: ['prime', 'cube', 'multiple'] }[m.level]);
    let members, odd, prop, factorText, k = 0;
    if (kind === 'prime') { members = shuffle(r, ODD_PRIMES).slice(0, 3); odd = pick(r, LOOKS_PRIME); prop = 'prime'; const f = [...Array(odd).keys()].find(i => i > 1 && odd % i === 0); factorText = `${odd} = ${f} × ${odd / f}`; }
    else if (kind === 'square') { const roots = shuffle(r, Array.from({ length: 17 }, (_, i) => i + 4)).slice(0, 4); members = roots.slice(0, 3).map(x => x * x); odd = roots[3] ** 2 + pick(r, [1, -1, 2]); prop = 'a perfect square'; factorText = `${odd} lies between ${Math.floor(Math.sqrt(odd))}² and ${Math.ceil(Math.sqrt(odd))}²`; }
    else if (kind === 'cube') { const roots = shuffle(r, [2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4); members = roots.slice(0, 3).map(x => x ** 3); odd = roots[3] ** 3 + pick(r, [1, -1]); prop = 'a perfect cube'; factorText = `${odd} is not a cube (${roots[3]}³ = ${roots[3] ** 3})`; }
    else { k = pick(r, m.level === 'easy' ? [6, 7, 9] : [7, 11, 13, 17]); const mult = shuffle(r, Array.from({ length: 14 }, (_, i) => i + 3)).slice(0, 4); members = mult.slice(0, 3).map(x => x * k); odd = mult[3] * k + pick(r, [1, -1, 2]); prop = `a multiple of ${k}`; factorText = `${odd} ÷ ${k} leaves remainder ${((odd % k) + k) % k}`; }
    const shown = shuffle(r, [...members, odd].map(String));
    return make(m, 'Which number is the odd one out?', { options: shown, answer: shown.indexOf(String(odd)), display: String(odd) }, {
      inputs: { kind, k, nums: shown.map(Number) }, steps: [`${members.join(', ')} are each ${prop}.`, `${factorText}, so ${odd} is the odd one out.`],
      tip: kind === 'prime' ? 'Numbers like 51, 91 and 221 look prime but are 3 × 17, 7 × 13 and 13 × 17. Test divisors up to the square root.' : 'Look for one property that three numbers share; check the fourth against it.' });
  };
  B['odd-letters'] = (r, m) => {
    const [s1, s2] = m.level === 'hard' ? pick(r, [[1, 2], [2, 1], [2, 3], [3, 2], [1, 3]]) : m.level === 'medium' ? (x => [x, x])(pick(r, [2, 3])) : (x => [x, x])(pick(r, [1, 2]));
    const starts = shuffle(r, Array.from({ length: 26 - s1 - s2 }, (_, i) => i)).slice(0, 4), grp = (x, d = 0) => L(x) + L(x + s1) + L(x + s1 + s2 + d);
    const oddAt = int(r, 0, 3), oddStart = starts[oddAt], d = oddStart + s1 + s2 + 1 <= 25 ? 1 : -1;
    const groups = starts.map((x, i) => i === oddAt ? grp(x, d) : grp(x));
    return make(m, 'Which letter group is the odd one out?', { options: groups, answer: oddAt, display: groups[oddAt] }, {
      inputs: { s1, s2, groups }, steps: [`In the others, the gaps are +${s1} and +${s2} (e.g. ${groups[(oddAt + 1) % 4]}).`, `${groups[oddAt]} has gaps +${s1} and +${s2 + d}, so it is the odd one out.`],
      tip: 'Write the alphabet positions and compare the gaps, not the letters.' });
  };

  /* ---------- Advanced and Expert: questions that combine two or more ideas ---------- */
  const clean2 = x => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9;
  const andList = list => list.length < 2 ? String(list[0]) : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  const signedPct = v => v > 0 ? `${fmt(v)}% increase` : v < 0 ? `${fmt(-v)}% decrease` : 'No change';

  B['pct-expense'] = (r, m) => {
    const up = r() < 0.6, p = pick(r, up ? [10, 20, 25, 30, 40, 50, 60] : [10, 20, 25, 30, 40, 50]), k = up ? 100 + p : 100 - p, ans = p / k * 100;
    const item = pick(r, ['petrol', 'cooking gas', 'sugar', 'cooking oil']);
    const prompt = up ? `The price of ${item} rises by ${p}%. By what percentage must a family cut its consumption so that its spending on ${item} stays the same?`
      : `The price of ${item} falls by ${p}%. By what percentage can a family increase its consumption without spending any more on ${item}?`;
    return numeric(r, m, prompt, ans, { inputs: { p, up }, show: v => fmt(v) + '%', step: 1, wrong: [p, p / (up ? 100 - p : 100 + p) * 100, p * k / 100],
      steps: [`Spending = price × consumption, so consumption must be multiplied by 100 ÷ ${k}`, `Change = ${p} ÷ ${k} × 100 = ${fmt(ans)}%`],
      tip: `A ${p}% ${up ? 'rise' : 'fall'} in price is offset by a change of ${p}/(100 ${up ? '+' : '−'} ${p}) in quantity, not by ${p}%.` });
  };
  B['pct-exam'] = (r, m) => {
    const M = 100 * int(r, 2, 12), pass = 5 * int(r, 6, 10), a = pass - 5 * int(r, 1, 4), b = pass + 5 * int(r, 1, 4), x = M * (pass - a) / 100, y = M * (b - pass) / 100;
    return numeric(r, m, `A student who scores ${a}% of the maximum marks fails by ${x} marks. Another student who scores ${b}% gets ${y} marks more than the pass mark. What are the maximum marks?`, M, {
      inputs: { a, x, b, y }, step: 100, wrong: [(x + y) * 100 / (a + b), (x + y) * 100 / b, M * pass / 100],
      steps: [`From ${a}% to ${b}% is ${b - a}% of the maximum, and that gap is ${x} + ${y} = ${x + y} marks`, `Maximum = ${x + y} ÷ ${b - a} × 100 = ${M}`, `Check: pass mark = ${a}% of ${M} + ${x} = ${M * pass / 100}`],
      tip: 'Both students are measured against the same pass mark, so the difference in their percentages equals the marks between them.' });
  };
  B['pct-voters'] = (r, m) => {
    for (;;) {
      const a = pick(r, [10, 15, 20, 25, 30]), b = pick(r, [5, 10, 20, 25]), w = pick(r, [52, 55, 60, 65, 70]), N = 500 * int(r, 20, 400);
      const cast = N * (100 - a) / 100, valid = cast * (100 - b) / 100, M = valid * (2 * w - 100) / 100;
      if (![cast, valid, valid * w / 100, M].every(Number.isInteger)) continue;
      return numeric(r, m, `In an election between two candidates, ${a}% of the voters on the list did not vote and ${b}% of the votes cast were invalid. The winner got ${w}% of the valid votes and won by ${fmt(M)} votes. How many voters were on the list?`, N, {
        inputs: { a, b, w, M }, wrong: [valid, cast, N * (100 - b) / 100],
        steps: [`The margin is ${w}% − ${100 - w}% = ${2 * w - 100}% of the valid votes, so valid votes = ${fmt(M)} ÷ ${fmt((2 * w - 100) / 100)} = ${fmt(valid)}`, `Votes cast = ${fmt(valid)} ÷ ${fmt((100 - b) / 100)} = ${fmt(cast)}`, `Voters on the list = ${fmt(cast)} ÷ ${fmt((100 - a) / 100)} = ${fmt(N)}`],
        tip: 'Work backwards one base at a time: margin → valid votes → votes cast → voters on the list.' });
    }
  };

  B['pl-free'] = (r, m) => {
    const x = int(r, 2, 5), y = int(r, 1, Math.min(2, x - 1)), p = pick(r, [10, 20, 25, 50]), mp = (100 + p) * (x + y) / x, ans = mp - 100;
    return numeric(r, m, `A shop runs a “buy ${x}, get ${y} free” offer on soap and still makes a profit of ${p}%. How far above the cost price has it marked the soap?`, ans, {
      inputs: { x, y, p }, show: v => fmt(v) + '%', step: 2.5, wrong: [p + y / x * 100, p + y / (x + y) * 100, (100 + p) * x / (x + y) - 100],
      steps: [`Take cost = ₹100 a bar. The customer takes ${x + y} bars (cost ₹${100 * (x + y)}) but pays for ${x}`, `For ${p}% profit: ${x} × marked price = ${100 * (x + y)} × ${fmt(1 + p / 100)} = ${fmt((100 + p) * (x + y))}`, `Marked price = ₹${fmt(mp)}, which is ${fmt(ans)}% above cost`],
      tip: `“Buy ${x}, get ${y} free” is a discount of ${y}/${x + y} on the marked price. Mark up so that what is left still covers cost plus profit.` });
  };
  B['pl-two-items'] = (r, m) => {
    const a = pick(r, [10, 20, 25, 50]), b = pick(r, [10, 20, 25]), Lq = lcm((100 + a) / gcd(100 + a, 100), (100 - b) / gcd(100 - b, 100));
    const S = Lq * int(r, Math.ceil(2000 / Lq), Math.max(Math.ceil(2000 / Lq), Math.floor(60000 / Lq))), C1 = S * 100 / (100 + a), C2 = S * 100 / (100 - b), ans = 2 * S - C1 - C2;
    const show = v => v > 0 ? `Profit of ₹${fmt(v)}` : v < 0 ? `Loss of ₹${fmt(-v)}` : 'No profit, no loss';
    return numeric(r, m, `A dealer sells two phones for ₹${fmt(S)} each. He gains ${a}% on one and loses ${b}% on the other. What is his overall profit or loss?`, ans, {
      inputs: { S, a, b }, show, ok: Number.isFinite, step: Math.max(10, Math.round(Math.abs(ans) / 40) * 10), wrong: [0, -ans, S * (a - b) / 100, S * (a - b) / 50],
      steps: [`Cost of the first = ${fmt(S)} ÷ ${fmt(1 + a / 100)} = ₹${fmt(C1)}; cost of the second = ${fmt(S)} ÷ ${fmt(1 - b / 100)} = ₹${fmt(C2)}`, `Total cost ₹${fmt(C1 + C2)} against sales of ₹${fmt(2 * S)}: ${show(ans).toLowerCase()}`],
      tip: 'The two percentages are on different cost prices, so they do not cancel. Equal gain and loss % on equal selling prices always leaves a loss.' });
  };
  B['pl-dishonest'] = (r, m) => {
    const a = pick(r, [5, 10, 20, 25]), b = pick(r, [5, 10, 20]), ans = (100 + a) / (100 - b) * 100 - 100;
    return numeric(r, m, `A trader says he buys and sells rice at cost price. But when buying he takes ${a}% more than the weight he pays for, and when selling he gives ${b}% less than the weight the customer pays for. What is his gain percentage?`, ans, {
      inputs: { a, b }, show: v => fmt(v) + '%', step: 2, wrong: [a + b, a + b + a * b / 100, b / (100 - b) * 100],
      steps: [`Paying for 100 g he gets ${100 + a} g. Each customer pays for 100 g but gets only ${100 - b} g`, `So ${100 + a} g brings in the price of ${fmt((100 + a) / (100 - b) * 100)} g: gain = ${fmt(ans)}%`],
      tip: 'Compare what he receives with what he hands over: gain % = (100 + a) ÷ (100 − b) × 100 − 100. Adding the two cheats undercounts.' });
  };

  const CI_BASE = { 5: 8000, 10: 1000, 20: 1000, 25: 640 };
  B['ci-two-amounts'] = (r, m) => {
    const R = pick(r, [5, 10, 20, 25]), P = CI_BASE[R] * int(r, 1, R === 5 ? 6 : 40), A2 = P * (100 + R) ** 2 / 1e4, A3 = P * (100 + R) ** 3 / 1e6, ask = m.level === 'expert' ? pick(r, ['P', 'R']) : 'P';
    return numeric(r, m, `A sum lent at compound interest (compounded annually) amounts to ₹${fmt(A2)} in 2 years and to ₹${fmt(A3)} in 3 years. What is the ${ask === 'P' ? 'sum' : 'rate of interest per annum'}?`, ask === 'P' ? P : R, {
      inputs: { A2, A3, ask }, show: ask === 'P' ? rupees : v => fmt(v) + '%', step: ask === 'P' ? Math.max(100, P / 10) : 2.5,
      wrong: ask === 'P' ? [A2 - 2 * (A3 - A2), A2 * 100 / (100 + R), A2 - (A3 - A2)] : [(A3 - A2) / A3 * 100, (A3 - A2) / P * 100, R / 2],
      steps: [`The third year's interest, ₹${fmt(A3 - A2)}, is earned on ₹${fmt(A2)}, so R = ${fmt(A3 - A2)} ÷ ${fmt(A2)} × 100 = ${R}%`, ...(ask === 'P' ? [`Sum = ${fmt(A2)} ÷ ${fmt(1 + R / 100)}² = ₹${fmt(P)}`] : [])],
      tip: 'Consecutive compound amounts grow by the same factor (1 + R/100); their difference is one year’s interest on the earlier amount.' });
  };
  const INSTALMENT = { 5: 4100, 10: 2100, 20: 1100 };
  B['ci-instalment'] = (r, m) => {
    const R = pick(r, [5, 10, 20]), base = INSTALMENT[R], P = base * int(r, Math.ceil(5000 / base), Math.floor(200000 / base)), f = 1 + R / 100, ans = P * (100 + R) ** 2 / (100 * (200 + R));
    return numeric(r, m, `Kiran borrows ₹${fmt(P)} at ${R}% per annum compound interest and repays it in two equal annual instalments, the first at the end of the first year. How much is each instalment?`, ans, {
      inputs: { P, R }, show: rupees, step: Math.max(100, Math.round(ans / 200) * 10), wrong: [P * (100 + R) ** 2 / 2e4, P * (100 + 2 * R) / 200, P * (100 + R) / 200],
      steps: [`An instalment x paid after one year is worth x ÷ ${fmt(f)} today; after two years, x ÷ ${fmt(f)}²`, `x ÷ ${fmt(f)} + x ÷ ${fmt(f * f, 4)} = ${fmt(P)}, so x = ${fmt(P)} × ${fmt(f * f, 4)} ÷ ${fmt(1 + f)} = ₹${fmt(ans)}`],
      tip: 'With equal instalments, the loan equals the sum of the instalments’ present values. Halving the final amount overcharges.' });
  };
  const DIFF3 = { 5: 8000, 10: 1000, 20: 1000 };
  B['ci-si-diff3'] = (r, m) => {
    const R = pick(r, [5, 10, 20]), P = DIFF3[R] * int(r, 1, R === 5 ? 10 : 40), ci = P * ((100 + R) ** 3 - 1e6) / 1e6, si = 3 * P * R / 100, ans = ci - si;
    return numeric(r, m, `What is the difference between the compound interest and the simple interest on ₹${fmt(P)} at ${R}% per annum for 3 years?`, ans, {
      inputs: { P, R }, show: rupees, step: Math.max(1, Math.round(ans / 10)), wrong: [P * R * R / 1e4, 3 * P * R * R / 1e4, ci],
      steps: [`CI = ${fmt(P)} × (${fmt(1 + R / 100)}³ − 1) = ₹${fmt(ci)}; SI = ${fmt(P)} × ${R} × 3 ÷ 100 = ₹${fmt(si)}`, `Difference = ₹${fmt(ans)}`],
      tip: 'For 3 years, CI − SI = P(R/100)²(3 + R/100). The two-year shortcut P(R/100)² is not enough.' });
  };

  const COINS = [['₹1', 100], ['50 paise', 50], ['25 paise', 25]];
  B['ratio-coins'] = (r, m) => {
    let parts; do parts = [int(r, 1, 6), int(r, 1, 6), int(r, 1, 8)]; while (parts[0] === parts[1] && parts[1] === parts[2]);
    const k = 4 * int(r, 2, 15), per = parts[0] * 100 + parts[1] * 50 + parts[2] * 25, T = k * per / 100, ask = int(r, 0, 2), ans = parts[ask] * k, all = parts[0] + parts[1] + parts[2];
    return numeric(r, m, `A bag contains ₹1, 50 paise and 25 paise coins in the ratio ${parts.join(' : ')}. Their total value is ₹${fmt(T)}. How many ${COINS[ask][0]} coins are there?`, ans, {
      inputs: { parts, T, ask }, show: v => units(v, 'coin'), step: parts[ask] * 4, wrong: [Math.round(T * parts[ask] / all), k, Math.round(T * 100 / COINS[ask][1] * parts[ask] / all)],
      steps: [`One set of ${parts.join(', ')} coins is worth ${parts[0]} × ₹1 + ${parts[1]} × ₹0.50 + ${parts[2]} × ₹0.25 = ₹${fmt(per / 100)}`, `Number of sets = ${fmt(T)} ÷ ${fmt(per / 100)} = ${k}`, `${COINS[ask][0]} coins = ${parts[ask]} × ${k} = ${ans}`],
      tip: 'The ratio is of the number of coins, not their value. Work out what one set of the ratio is worth first.' });
  };
  B['ratio-partnership'] = (r, m) => {
    for (;;) {
      const X = 10000 * int(r, 2, 9), Y = 10000 * int(r, 2, 9), join = int(r, 2, 8), wd = r() < 0.5 ? int(r, 3, 9) : null;
      const aCap = wd == null ? X * 12 : X * wd + X / 2 * (12 - wd), bCap = Y * (12 - join), g = gcd(aCap, bCap), ra = aCap / g, rb = bCap / g;
      if (ra + rb > 60) continue;
      const P = (ra + rb) * 1000 * int(r, 1, Math.max(1, Math.floor(600 / (ra + rb)))), ans = P * rb / (ra + rb);
      return numeric(r, m, `Asha starts a business with ₹${fmt(X)}. ${cap(String(join))} months later, Bilal joins with ₹${fmt(Y)}.${wd == null ? '' : ` ${wd} months after the start, Asha withdraws half of her capital.`} At the end of the year the profit is ₹${fmt(P)}. What is Bilal’s share?`, ans, {
        inputs: { X, Y, join, wd, P }, show: rupees, step: Math.max(1000, Math.round(P / 20000) * 1000), wrong: [P * Y / (X + Y), P * ra / (ra + rb), P * Y * (12 - join) / (X * 12 + Y * (12 - join)), P / 2],
        steps: [`Asha: ${wd == null ? `${fmt(X)} × 12` : `${fmt(X)} × ${wd} + ${fmt(X / 2)} × ${12 - wd}`} = ${fmt(aCap)} rupee-months`, `Bilal: ${fmt(Y)} × ${12 - join} = ${fmt(bCap)} rupee-months`, `Ratio ${ra} : ${rb}, so Bilal gets ${fmt(P)} × ${rb}/${ra + rb} = ₹${fmt(ans)}`],
        tip: 'Profit is shared in the ratio of capital × time. Track every change in capital month by month.' });
    }
  };

  B['avg-wrong'] = (r, m) => {
    for (;;) {
      const n = pick(r, [10, 20, 25, 50]), A = int(r, 30, 80), count = m.level === 'expert' ? 2 : 1;
      const pairs = Array.from({ length: count }, () => { const t = int(r, 1, 9), u = int(r, 1, 9); return r() < 0.6 ? [10 * t + u, 10 * u + t] : [int(r, 10, 99), int(r, 10, 99)]; });
      const fix = pairs.reduce((s, [x, y]) => s + x - y, 0);
      if (!fix || pairs.some(([x, y]) => x === y)) continue;
      const ans = A + fix / n, said = pairs.map(([x, y]) => `${x} as ${y}`);
      return numeric(r, m, `The average of ${n} numbers was worked out as ${A}. It was later found that ${count === 1 ? `one number, ${pairs[0][0]}, had been copied as ${pairs[0][1]}` : `two numbers had been copied wrongly: ${andList(said)}`}. What is the correct average?`, ans, {
        inputs: { n, A, pairs }, step: 0.5, wrong: [A - fix / n, A + fix, A + fix / (n - 1)],
        steps: [`Wrong total = ${n} × ${A} = ${n * A}`, `Correct total = ${n * A} ${fix > 0 ? '+' : '−'} ${Math.abs(fix)} = ${n * A + fix}`, `Correct average = ${n * A + fix} ÷ ${n} = ${fmt(ans)}`],
        tip: 'Fix the total, not the average: the average moves by (true value − copied value) ÷ n.' });
    }
  };
  B['mix-replace'] = (r, m) => {
    const k = pick(r, [2, 3]), q = pick(r, k === 3 ? [10, 20] : [10, 20, 25]), V = 10 * int(r, 2, 10) * (q === 25 ? 2 : 1), x = V * q / 100, ans = V * ((V - x) / V) ** k;
    return numeric(r, m, `A container holds ${V} litres of pure milk. ${cap(String(x))} litres are taken out and replaced with water. This is done ${k === 2 ? 'twice' : 'three times'} in all. How much milk is now in the container?`, ans, {
      inputs: { V, x, k }, show: v => `${fmt(v)} litres`, step: 1, wrong: [V - k * x, V * ((V - x) / V) ** (k - 1), V - ans],
      steps: [`Each round keeps ${V - x}/${V} of the milk that is there`, `Milk left = ${V} × (${V - x}/${V})^${k} = ${fmt(ans)} litres`],
      tip: 'Repeated replacement: final = initial × (1 − x/V)ⁿ. Subtracting x each time ignores that later draws are partly water.' });
  };
  B['mix-vessels'] = (r, m) => {
    for (;;) {
      const [a, b, c, d] = [int(r, 1, 7), int(r, 1, 7), int(r, 1, 7), int(r, 1, 7)], p = int(r, 1, 5), q = int(r, 1, 5);
      if (gcd(a, b) > 1 || gcd(c, d) > 1 || gcd(p, q) > 1 || a * d === b * c || a + b === c + d) continue;
      const milk = p * a * (c + d) + q * c * (a + b), water = p * b * (c + d) + q * d * (a + b);
      return textual(r, m, `Vessel A holds milk and water in the ratio ${a} : ${b}, and vessel B holds them in the ratio ${c} : ${d}. If the contents are mixed in the ratio ${p} : ${q} by volume, what is the ratio of milk to water in the mixture?`, ratio(milk, water),
        [ratio(a + c, b + d), ratio(p * a + q * c, p * b + q * d), ratio(water, milk)], k => ratio(milk + k, water), { inputs: { a, b, c, d, p, q },
          steps: [`Milk is ${a}/${a + b} of A and ${c}/${c + d} of B`, `Milk = ${p} × ${a}/${a + b} + ${q} × ${c}/${c + d}; water = ${p} × ${b}/${a + b} + ${q} × ${d}/${c + d}`, `Multiply through by ${(a + b) * (c + d)}: ${milk} : ${water} = ${ratio(milk, water)}`],
          tip: 'Turn each vessel into fractions of milk before mixing. Ratios with different totals cannot simply be added.' });
    }
  };

  B['work-mdh'] = (r, m) => {
    for (;;) {
      const u = pick(r, [1, 2, 3]), m1 = int(r, 6, 30), h1 = int(r, 5, 10), d1 = int(r, 6, 30), m2 = int(r, 6, 40), h2 = int(r, 5, 10), d2 = int(r, 4, 40);
      if (m1 === m2 || (h1 === h2 && d1 === d2)) continue;
      const W1 = m1 * h1 * d1 * u, W2 = m2 * h2 * d2 * u;
      return numeric(r, m, `${m1} workers, working ${h1} hours a day, lay ${fmt(W1)} metres of pipeline in ${d1} days. How many days will ${m2} workers, working ${h2} hours a day, take to lay ${fmt(W2)} metres?`, d2, {
        inputs: { m1, h1, d1, W1, m2, h2, W2 }, show: v => units(v, 'day'), step: 2, wrong: [d1 * m1 * W2 / (W1 * m2), d1 * m2 * h2 * W2 / (W1 * m1 * h1), d1 * W2 / W1],
        steps: [`Work per worker-hour = ${fmt(W1)} ÷ (${m1} × ${h1} × ${d1}) = ${u} m`, `Days = ${fmt(W2)} ÷ (${m2} × ${h2} × ${u}) = ${d2}`],
        tip: 'M₁H₁D₁ ÷ W₁ = M₂H₂D₂ ÷ W₂: everything that does the work on top, the work itself below.' });
    }
  };
  B['work-alternate'] = (r, m) => {
    for (;;) {
      const n = m.level === 'expert' && r() < 0.6 ? 3 : 2, days = Array.from({ length: n }, () => int(r, 4, 24));
      if (new Set(days).size < n) continue;
      const Lw = days.reduce(lcm), rate = days.map(d => Lw / d);
      if (Lw > 2000) continue;
      let left = Lw, t = 0; while (left > rate[t % n]) { left -= rate[t % n]; t++; }
      const ans = t + left / rate[t % n], who = ['Anil', 'Bala', 'Charu'].slice(0, n);
      if (!clean2(ans) || ans > 60) continue;
      return numeric(r, m, `Anil can finish a job in ${days[0]} days, Bala in ${days[1]} days${n === 3 ? ` and Charu in ${days[2]} days` : ''}. ${n === 3 ? 'They work one day each in turn: Anil, then Bala, then Charu, and so on.' : 'They work on alternate days, starting with Anil.'} In how many days is the job finished?`, ans, {
        inputs: { days }, show: v => units(v, 'day'), step: 1, wrong: [together(...days), n * together(...days), days.reduce((s, x) => s + x, 0) / n],
        steps: [`Take the job as ${Lw} units: ${who.map((w, j) => `${w} does ${rate[j]}`).join(', ')} units a day`, `After ${t} full days, ${Lw - left} units are done and ${left} remain`, `On day ${t + 1}, ${who[t % n]} needs ${left}/${rate[t % n]} of a day, so the total is ${fmt(ans)} days`],
        tip: 'Use the LCM as the total work, add up whole cycles, then finish day by day. The last day is often a fraction, and who works it matters.' });
    }
  };
  B['work-men-women'] = (r, m) => {
    for (;;) {
      const M = int(r, 1, 5), W = int(r, 1, 5), m1 = int(r, 1, 8), w1 = int(r, 1, 8), m2 = int(r, 1, 8), w2 = int(r, 1, 8);
      if (M === W || m1 * w2 === m2 * w1) continue;
      const r1 = m1 * M + w1 * W, r2 = m2 * M + w2 * W, who = pick(r, ['men', 'women']), k = int(r, 2, 10), rk = k * (who === 'men' ? M : W);
      const J = [r1, r2, rk].reduce(lcm), d1 = J / r1, d2 = J / r2, ans = J / rk;
      if (d1 > 40 || d2 > 40 || ans > 80 || d1 === d2) continue;
      const crew = (a, b) => `${a} ${plural(a, 'man', 'men')} and ${b} ${plural(b, 'woman', 'women')}`;
      return numeric(r, m, `${crew(m1, w1)} can finish a job in ${d1} days, while ${crew(m2, w2)} can finish it in ${d2} days. How many days will ${k} ${who} alone take?`, ans, {
        inputs: { m1, w1, d1, m2, w2, d2, k, who }, show: v => units(v, 'day'), step: 2, wrong: [J / (k * (who === 'men' ? W : M)), d1 * (m1 + w1) / k, (d1 + d2) / 2],
        steps: [`Let a man do x and a woman y of the job a day: ${m1}x + ${w1}y = 1/${d1} and ${m2}x + ${w2}y = 1/${d2}`, `Solving: x = 1/${J / M} and y = 1/${J / W} (in a ${J}-unit job, a man does ${M} units a day and a woman ${W})`, `${k} ${who} do ${rk} units a day, so they take ${J} ÷ ${rk} = ${fmt(ans)} days`],
        tip: 'Two crews give two equations. Choose the LCM of the days as the job size so the rates come out as whole units.' });
    }
  };
  B['pipes-close'] = (r, m) => {
    for (;;) {
      const a = int(r, 6, 30), b = int(r, 6, 30), T = int(r, 2, a - 1), x = b * (a - T) / a;
      if (a === b || x <= 0 || x >= T || !clean2(x)) continue;
      return numeric(r, m, `Pipes A and B can fill a tank in ${a} hours and ${b} hours respectively. Both are opened together. After how many hours should pipe B be closed so that the tank is full in exactly ${T} hours?`, x, {
        inputs: { a, b, T }, show: v => units(v, 'hour'), step: 1, wrong: [T - x, a * b / (a + b), b * T / a],
        steps: [`Pipe A runs all ${T} hours and fills ${T}/${a} of the tank`, `B must fill the other ${a - T}/${a}, which takes ${b} × ${a - T}/${a} = ${fmt(x)} hours`],
        tip: 'Start with the pipe that runs throughout; the other pipe only has to cover what is left.' });
    }
  };
  B['pipes-capacity'] = (r, m) => {
    for (;;) {
      const l = int(r, 4, 12), e = int(r, l + 1, 30), F = int(r, 2, 12), C = 60 * F * l * e / (e - l);
      if (!Number.isInteger(C) || C > 20000) continue;
      return numeric(r, m, `A leak at the bottom of a tank can empty it in ${l} hours. An inlet pipe that fills ${F} litres a minute is opened, and the full tank now empties in ${e} hours. What is the capacity of the tank?`, C, {
        inputs: { F, l, e }, show: v => `${fmt(v)} litres`, wrong: [60 * F * l * e / (e + l), F * l * e / (e - l), 60 * F * l],
        steps: [`The inlet adds ${F} × 60 = ${60 * F} litres an hour. Leak − inlet = net: C/${l} − ${60 * F} = C/${e}`, `C × (1/${l} − 1/${e}) = ${60 * F}, so C = ${60 * F} × ${l} × ${e} ÷ ${e - l} = ${fmt(C)} litres`],
        tip: 'Put every rate in the same units (litres an hour) before writing leak − inlet = net.' });
    }
  };
  B['speed-late'] = (r, m) => {
    for (;;) {
      const v1 = pick(r, [3, 4, 5, 6, 8, 10, 12]), v2 = pick(r, [4, 5, 6, 8, 10, 12, 15]), t1 = int(r, 3, 20), t2 = int(r, 3, 20);
      if (v2 <= v1) continue;
      const D = v1 * v2 * (t1 + t2) / (60 * (v2 - v1));
      if (D > 30 || !clean2(D)) continue;
      return numeric(r, m, `Walking at ${v1} km/h, ${pick(r, WOMEN)} reaches college ${t1} minutes late. Walking at ${v2} km/h, she reaches ${t2} minutes early. How far is the college from her home?`, D, {
        inputs: { v1, v2, t1, t2 }, show: v => `${fmt(v)} km`, step: 0.5, wrong: [v1 * v2 * Math.abs(t1 - t2) / (60 * (v2 - v1)), (t1 + t2) * (v1 + v2) / 120, 2 * D],
        steps: [`The two journey times differ by ${t1} + ${t2} = ${t1 + t2} minutes = ${t1 + t2}/60 h`, `D/${v1} − D/${v2} = ${t1 + t2}/60, so D = ${v1} × ${v2} × ${t1 + t2} ÷ (60 × ${v2 - v1}) = ${fmt(D)} km`],
        tip: 'Late by t₁ and early by t₂ means the two times differ by t₁ + t₂. Distance = product of speeds × time difference ÷ difference of speeds.' });
    }
  };
  B['boat-find'] = (r, m) => {
    const b = int(r, 6, 20), s = int(r, 1, b - 3), t1 = int(r, 2, 6), t2 = int(r, 2, 6), d1 = (b + s) * t1, d2 = (b - s) * t2, ask = pick(r, ['stream', 'boat']);
    return numeric(r, m, `A boat goes ${d1} km downstream in ${t1} hours and ${d2} km upstream in ${t2} hours. What is the speed of ${ask === 'stream' ? 'the stream' : 'the boat in still water'}?`, ask === 'stream' ? s : b, {
      inputs: { d1, t1, d2, t2, ask }, show: v => `${fmt(v)} km/h`, step: 1, wrong: [ask === 'stream' ? b : s, ask === 'stream' ? 2 * s : b + s, (d1 + d2) / (t1 + t2)],
      steps: [`Downstream speed = ${d1} ÷ ${t1} = ${b + s} km/h; upstream = ${d2} ÷ ${t2} = ${b - s} km/h`, ask === 'stream' ? `Stream = (${b + s} − ${b - s}) ÷ 2 = ${s} km/h` : `Boat = (${b + s} + ${b - s}) ÷ 2 = ${b} km/h`],
      tip: 'Boat = (down + up) ÷ 2 and stream = (down − up) ÷ 2. Dividing total distance by total time gives neither.' });
  };
  B['speed-circle'] = (r, m) => {
    for (;;) {
      const L = pick(r, [200, 240, 300, 360, 400, 600]), u = int(r, 2, 10), v = int(r, 2, 10), same = r() < 0.5, ask = pick(r, ['start', 'any']);
      if (u === v || L % u || L % v) continue;
      const rel = same ? Math.abs(u - v) : u + v, lap = lcm(L / u, L / v), ans = ask === 'any' ? L / rel : lap;
      if (!Number.isInteger(ans) || ans > 3600) continue;
      return numeric(r, m, `Two runners start together from the same point on a circular track ${L} m long. They run at ${u} m/s and ${v} m/s in ${same ? 'the same direction' : 'opposite directions'}. After how many seconds will they first meet again ${ask === 'start' ? 'at the starting point' : 'anywhere on the track'}?`, ans, {
        inputs: { L, u, v, same, ask }, show: v2 => units(v2, 'second'), wrong: [ask === 'any' ? lap : L / rel, L / (same ? u + v : Math.abs(u - v)), (L / u) * (L / v)],
        steps: ask === 'any' ? [`Relative speed = ${u} ${same ? '−' : '+'} ${v} = ${rel} m/s`, `They meet when the gap between them is one full lap: ${L} ÷ ${rel} = ${ans} s`]
          : [`Lap times: ${L} ÷ ${u} = ${L / u} s and ${L} ÷ ${v} = ${L / v} s`, `Both are back at the start together after LCM(${L / u}, ${L / v}) = ${ans} s`],
        tip: 'Meeting anywhere uses relative speed; meeting at the start uses the LCM of the lap times, whatever the directions.' });
    }
  };

  B['number-zeros'] = (r, m) => {
    const exp = m.level === 'expert', p = exp ? pick(r, [2, 3, 7]) : 5, n = exp ? int(r, 30, 120) : int(r, 25, 150), terms = [];
    for (let q = p; q <= n; q *= p) terms.push(Math.floor(n / q));
    const ans = terms.reduce((s, x) => s + x, 0);
    return numeric(r, m, exp ? `If ${p}^k divides ${n}! (= 1 × 2 × 3 × … × ${n}) exactly, what is the largest possible value of k?` : `How many zeros are there at the end of ${n}! (= 1 × 2 × 3 × … × ${n})?`, ans, {
      inputs: { n, p }, step: 1, wrong: [terms[0], ans + 1, ans - 1, Math.floor(n / (2 * p))],
      steps: [`Count the factors of ${p}: ${terms.map((t, i) => `⌊${n} ÷ ${p ** (i + 1)}⌋ = ${t}`).join(', ')}`, `Total = ${terms.join(' + ')} = ${ans}`],
      tip: p === 5 ? 'Each trailing zero needs a 10 = 2 × 5, and 5s are scarcer than 2s. Multiples of 25 give two 5s, multiples of 125 three.' : `Legendre’s rule: add ⌊n/${p}⌋ + ⌊n/${p}²⌋ + … until the power of ${p} exceeds n.` });
  };
  B['number-factors'] = (r, m) => {
    for (;;) {
      const e = [int(r, 1, 5), int(r, 0, 3), int(r, 0, 2), m.level === 'expert' ? int(r, 0, 1) : 0], N = 2 ** e[0] * 3 ** e[1] * 5 ** e[2] * 7 ** e[3];
      if (N > 50000 || N < 60) continue;
      const ask = m.level === 'expert' ? pick(r, ['all', 'even', 'odd']) : 'all', odd = (e[1] + 1) * (e[2] + 1) * (e[3] + 1), all = (e[0] + 1) * odd, ans = ask === 'all' ? all : ask === 'odd' ? odd : all - odd;
      const form = [2, 3, 5, 7].map((p, i) => e[i] ? (e[i] > 1 ? `${p}^${e[i]}` : String(p)) : null).filter(Boolean).join(' × ');
      return numeric(r, m, `How many ${ask === 'all' ? '' : ask + ' '}factors does ${fmt(N)} have? (Count 1 and the number itself where they qualify.)`, ans, {
        inputs: { N, ask }, step: 1, wrong: [ask === 'all' ? e.reduce((s, x) => s + x, 0) + 1 : all, ask === 'all' ? e.filter(x => x).reduce((s, x) => s * x, 1) : ask === 'odd' ? all - odd : odd, ans + 2],
        steps: [`${fmt(N)} = ${form}`, ask === 'all' ? `Factors = ${e.filter(x => x).map(x => `(${x} + 1)`).join(' × ')} = ${all}` : ask === 'odd' ? `Odd factors use no 2: ${[e[1], e[2], e[3]].filter(x => x).map(x => `(${x} + 1)`).join(' × ') || '1'} = ${odd}` : `Even factors = all − odd = ${all} − ${odd} = ${ans}`],
        tip: 'If N = pᵃ × qᵇ × …, it has (a + 1)(b + 1)… factors. Odd factors ignore the power of 2; even factors are the rest.' });
    }
  };
  const CRT_DIVS = [4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24];
  B['number-crt'] = (r, m) => {
    for (;;) {
      const divs = shuffle(r, CRT_DIVS).slice(0, 3).sort((a, b) => a - b), Lc = divs.reduce(lcm), ask = pick(r, ['diff', 'small4', 'large4']);
      if (Lc > 720 || Lc === divs[2]) continue;
      if (ask === 'diff') {
        const k = int(r, 1, divs[0] - 1), rems = divs.map(d => d - k), ans = Lc - k;
        return numeric(r, m, `What is the smallest positive number that leaves remainders ${andList(rems)} when divided by ${andList(divs)} respectively?`, ans, {
          inputs: { divs, rems, ask }, step: Math.max(1, Math.round(Lc / 10)), wrong: [Lc + k, divs[0] * divs[1] * divs[2] - k, 2 * Lc - k],
          steps: [`Each remainder is ${k} less than its divisor (${divs.map((d, i) => `${d} − ${rems[i]}`).join(', ')} all equal ${k})`, `So the number is a multiple of LCM(${divs.join(', ')}) = ${Lc}, minus ${k}: ${Lc} − ${k} = ${ans}`],
          tip: 'When divisor − remainder is the same each time, the answer is LCM − that gap. When the remainder itself is the same, it is LCM × k + remainder.' });
      }
      const rem = int(r, 1, divs[0] - 1), large = ask === 'large4', ans = large ? Math.floor((9999 - rem) / Lc) * Lc + rem : Math.ceil((1000 - rem) / Lc) * Lc + rem;
      return numeric(r, m, `What is the ${large ? 'largest' : 'smallest'} four-digit number that leaves a remainder of ${rem} when divided by each of ${andList(divs)}?`, ans, {
        inputs: { divs, rem, ask }, step: Math.max(1, Math.round(Lc / 4)), wrong: [large ? ans - Lc : ans + Lc, ans - rem, large ? Math.floor(9999 / Lc) * Lc - rem : Math.ceil(1000 / Lc) * Lc - rem],
        steps: [`LCM(${divs.join(', ')}) = ${Lc}`, large ? `The largest multiple of ${Lc} that stays four-digit after adding ${rem} is ${ans - rem}` : `The smallest multiple of ${Lc} that is four-digit after adding ${rem} is ${ans - rem}`, `Answer = ${ans - rem} + ${rem} = ${ans}`],
        tip: 'Same remainder r for every divisor: the number is (a multiple of the LCM) + r. Check the answer still has four digits.' });
    }
  };

  const nPr = (n, k) => fact(n) / fact(n - k);
  B['pnc-not-together'] = (r, m) => {
    if (m.level === 'expert') {
      const b = int(r, 3, 5), g = int(r, 2, Math.min(4, 8 - b)), gaps = nPr(b + 1, g), ans = fact(b) * gaps;
      return numeric(r, m, `In how many ways can ${b} boys and ${g} girls stand in a row so that no two girls stand next to each other?`, ans, {
        inputs: { b, g, mode: 'girls' }, step: Math.max(1, Math.round(ans / 5)), wrong: [fact(b + g) - fact(b + 1) * fact(g), fact(b) * fact(g), fact(b) * nCr(b + 1, g)],
        steps: [`Arrange the boys first: ${b}! = ${fact(b)}. That leaves ${b + 1} gaps, counting both ends`, `Put the ${g} girls in different gaps, in order: ${b + 1}P${g} = ${gaps}`, `Total = ${fact(b)} × ${gaps} = ${fmt(ans)}`],
        tip: 'Gap method: arrange everyone else, then drop the people who must be separated into the gaps between them.' });
    }
    const n = int(r, 5, 8), ans = fact(n) - 2 * fact(n - 1);
    return numeric(r, m, `In how many ways can ${n} people stand in a queue if two particular friends must never stand next to each other?`, ans, {
      inputs: { n, mode: 'pair' }, step: Math.max(1, Math.round(ans / 5)), wrong: [2 * fact(n - 1), fact(n) - fact(n - 1), fact(n - 2) * (n - 1)],
      steps: [`All arrangements: ${n}! = ${fmt(fact(n))}`, `With the two friends together: 2 × ${n - 1}! = ${fmt(2 * fact(n - 1))}`, `Never together = ${fmt(fact(n))} − ${fmt(2 * fact(n - 1))} = ${fmt(ans)}`],
      tip: '“Never together” = total − together. Count “together” by tying the pair into one unit, and remember the × 2.' });
  };
  B['pnc-digits'] = (r, m) => {
    for (;;) {
      const zero = r() < 0.6, n = int(r, 5, 7), k = m.level === 'expert' ? 4 : int(r, 3, 4), digits = (zero ? [0] : []).concat(shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, zero ? n - 1 : n)).sort((a, b) => a - b);
      const ask = pick(r, m.level === 'expert' ? ['even', 'div5', 'odd'] : ['any', 'even', 'div5']), fits = l => ({ any: true, even: l % 2 === 0, odd: l % 2 === 1, div5: l % 5 === 0 })[ask];
      const ends = digits.filter(fits), cases = ask === 'any' ? [] : ends.map(l => { const first = n - 1 - (zero && l !== 0 ? 1 : 0); return { l, first, c: first * nPr(n - 2, k - 2) }; });
      const ans = ask === 'any' ? (n - (zero ? 1 : 0)) * nPr(n - 1, k - 1) : cases.reduce((s, x) => s + x.c, 0);
      if (!ans) continue;
      const what = { any: 'numbers', even: 'even numbers', odd: 'odd numbers', div5: 'numbers divisible by 5' }[ask];
      return numeric(r, m, `How many ${k}-digit ${what} can be formed from the digits ${digits.join(', ')} if no digit may be repeated?`, ans, {
        inputs: { digits, k, ask }, step: Math.max(1, Math.round(ans / 6)), wrong: [nPr(n, k), ends.length * nPr(n - 1, k - 1), ask === 'any' ? (n - 1) * nPr(n - 1, k - 1) + 1 : ans + nPr(n - 2, k - 2)],
        steps: ask === 'any' ? [`First digit: ${n - (zero ? 1 : 0)} choices${zero ? ' (anything but 0)' : ''}`, `The other ${k - 1} places from the remaining ${n - 1} digits: ${n - 1}P${k - 1} = ${nPr(n - 1, k - 1)}`, `Total = ${fmt(ans)}`]
          : [`Fix the last digit first: it must be ${andList(ends).replace(/ and /, ' or ')}`, ...cases.map(x => `Last digit ${x.l}: first digit ${x.first} ways × middle ${n - 2}P${k - 2} = ${x.c}`), `Total = ${fmt(ans)}`],
        tip: 'Fill the restricted places first: the last digit (even, odd, 5) and the first digit (no 0). Treat “last digit 0” as a separate case.' });
    }
  };
  B['pnc-distribute'] = (r, m) => {
    const k = int(r, 3, 5), n = int(r, k + 2, 14), atLeast = r() < 0.6, ans = atLeast ? nCr(n - 1, k - 1) : nCr(n + k - 1, k - 1);
    return numeric(r, m, `In how many ways can ${n} identical chocolates be shared among ${k} children ${atLeast ? 'so that every child gets at least one' : 'if some children may get none'}?`, ans, {
      inputs: { n, k, atLeast }, step: Math.max(1, Math.round(ans / 6)), wrong: [atLeast ? nCr(n + k - 1, k - 1) : nCr(n - 1, k - 1), nCr(n, k), nCr(n - 1, k)],
      steps: atLeast ? [`Line up the ${n} chocolates: there are ${n - 1} gaps between them`, `Choose ${k - 1} gaps for dividers: ${n - 1}C${k - 1} = ${fmt(ans)}`] : [`Arrange ${n} chocolates and ${k - 1} dividers in a row: ${n + k - 1} objects`, `Choose where the dividers go: ${n + k - 1}C${k - 1} = ${fmt(ans)}`],
      tip: 'Stars and bars: n identical items into k groups is (n − 1)C(k − 1) if no group is empty, and (n + k − 1)C(k − 1) if groups may be empty.' });
  };

  const bags = r => { const r1 = int(r, 1, 6), b1 = int(r, 1, 6), r2 = int(r, 1, 6), b2 = int(r, 1, 6); return { r1, b1, r2, b2, n1: r1 + b1, n2: r2 + b2, text: `Bag I has ${r1} red and ${b1} blue ${plural(b1, 'ball', 'balls')}; bag II has ${r2} red and ${b2} blue ${plural(b2, 'ball', 'balls')}. One bag is chosen at random and a ball is drawn from it.` }; };
  B['prob-two-bags'] = (r, m) => {
    const { r1, b1, r2, b2, n1, n2, text } = bags(r), num = r1 * n2 + r2 * n1, den = 2 * n1 * n2;
    return textual(r, m, `${text} What is the probability that the ball is red?`, frac(num, den), [frac(r1 + r2, n1 + n2), frac(r1 * r2, n1 * n2), frac(r1 + r2, 2 * (n1 + n2))], k => prob(num + k, den + k), {
      inputs: { r1, b1, r2, b2 }, steps: [`P(red) = ½ × ${r1}/${n1} + ½ × ${r2}/${n2}`, `= ${num}/${den} = ${frac(num, den)}`],
      tip: 'Weight each bag’s chance of red by the chance of picking that bag. Pooling all the balls is right only when the bags are the same size.' });
  };
  B['prob-bayes'] = (r, m) => {
    const { r1, b1, r2, b2, n1, n2, text } = bags(r), num = r1 * n2, den = r1 * n2 + r2 * n1;
    return textual(r, m, `${text} The ball turns out to be red. What is the probability that it came from bag I?`, frac(num, den), [frac(r1, r1 + r2), frac(r1, n1), frac(den, 2 * n1 * n2)], k => prob(num + k, den + k), {
      inputs: { r1, b1, r2, b2 }, steps: [`P(bag I and red) = ½ × ${r1}/${n1}; P(red) = ½ × ${r1}/${n1} + ½ × ${r2}/${n2}`, `P(bag I given red) = ${r1 * n2} ÷ (${r1 * n2} + ${r2 * n1}) = ${frac(num, den)}`],
      tip: 'Bayes: of all the ways of drawing red, what share go through bag I? The ½ for choosing a bag cancels.' });
  };
  const SOLVE_P = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [1, 5], [4, 5], [1, 6], [5, 6]];
  B['prob-solve'] = (r, m) => {
    const n = m.level === 'expert' ? 3 : 2, ps = shuffle(r, SOLVE_P).slice(0, n), ask = pick(r, ['solved', 'exactly-one']), names = ['A', 'B', 'C'].slice(0, n), D = ps.reduce((s, [, d]) => s * d, 1);
    const none = ps.reduce((s, [a, d]) => s * (d - a), 1), one = ps.reduce((s, _, i) => s + ps.reduce((t, [a, d], j) => t * (j === i ? a : d - a), 1), 0), num = ask === 'solved' ? D - none : one;
    const sumN = ps.reduce((s, [a, d]) => s + a * D / d, 0), allN = ps.reduce((s, [a]) => s * a, 1);
    return textual(r, m, `The probabilities that ${andList(names)} can solve a problem are ${andList(ps.map(([a, d]) => `${a}/${d}`))} respectively. If ${n === 2 ? 'both' : 'all three'} try it independently, what is the probability that ${ask === 'solved' ? 'the problem is solved' : 'exactly one of them solves it'}?`, frac(num, D),
      [ask === 'solved' ? prob(sumN, D) : frac(D - none, D), frac(allN, D), frac(none, D), ask === 'solved' ? frac(one, D) : prob(sumN, D)], k => prob(num + k, D), {
        inputs: { ps, ask }, steps: ask === 'solved' ? [`P(nobody solves it) = ${ps.map(([a, d]) => `${d - a}/${d}`).join(' × ')} = ${frac(none, D)}`, `P(solved) = 1 − ${frac(none, D)} = ${frac(num, D)}`]
          : [`Exactly one: ${names.map((x, i) => ps.map(([a, d], j) => j === i ? `${a}/${d}` : `${d - a}/${d}`).join(' × ')).join(' + ')}`, `= ${frac(num, D)}`],
        tip: '“At least one” = 1 − P(none). For “exactly one”, add the cases where one succeeds and every other person fails.' });
  };
  const TWO_CARDS = { kings: ['both are kings', 6, '4C2 = 6'], 'king-queen': ['one is a king and the other a queen', 16, '4 × 4 = 16'], 'same-suit': ['both are of the same suit', 312, '4 × 13C2 = 4 × 78 = 312'],
    red: ['both are red', 325, '26C2 = 325'], face: ['both are face cards', 66, '12C2 = 66'], colours: ['one is red and the other black', 676, '26 × 26 = 676'] };
  B['prob-two-cards'] = (r, m) => {
    const ask = pick(r, Object.keys(TWO_CARDS)), [text, fav, how] = TWO_CARDS[ask];
    return textual(r, m, `Two cards are drawn together from a well-shuffled pack of 52. What is the probability that ${text}?`, frac(fav, 1326), [prob(fav, 2652), prob(2 * fav, 2704), prob(2 * fav, 1326)], k => prob(fav + k, 1326), {
      inputs: { ask }, steps: [`Ways to choose 2 cards: 52C2 = 1326`, `Favourable: ${how}`, `Probability = ${fav}/1326 = ${frac(fav, 1326)}`],
      tip: 'Drawn together means without replacement: count pairs with nCr. For ordered draws, multiply step by step, e.g. 4/52 × 3/51.' });
  };

  const fullTable = r => ({ title: 'Annapurna Foods — sales by region (₹ crore)', columns: ['Year', ...REGIONS], rows: YEARS.map(y => [y, ...REGIONS.map(() => 5 * int(r, 12, 80))]) });
  B['di-max-growth'] = (r, m) => {
    for (;;) {
      const table = fullTable(r), y1 = int(r, 0, 2), y2 = int(r, y1 + 1, 3), from = i => table.rows[y1][i + 1], to = i => table.rows[y2][i + 1];
      const g = REGIONS.map((_, i) => to(i) / from(i) - 1), abs = REGIONS.map((_, i) => to(i) - from(i)), best = g.indexOf(Math.max(...g)), most = abs.indexOf(Math.max(...abs)), top = g.slice().sort((a, b) => b - a);
      if (top[0] - top[1] < 0.03 || top[0] <= 0 || most === best) continue;
      return make(m, `Using the table, which region had the highest percentage growth in sales from ${YEARS[y1]} to ${YEARS[y2]}?`, { options: REGIONS.slice(), answer: best, display: REGIONS[best] }, {
        inputs: { table, y1, y2 }, table, steps: [REGIONS.map((x, i) => `${x}: ${from(i)} → ${to(i)} (${g[i] >= 0 ? '+' : '−'}${fmt(Math.abs(g[i]) * 100)}%)`).join('; '), `${REGIONS[best]} grew fastest in percentage terms. ${REGIONS[most]} added the most crore, which is the trap.`],
        tip: 'The biggest jump in crore is not always the highest percentage growth: divide each change by its own starting value.' });
    }
  };
  B['di-share-change'] = (r, m) => {
    for (;;) {
      const chart = barChart(r), s = chart.series[int(r, 0, 3)], T0 = chart.series.reduce((t, x) => t + x.values[0], 0), T1 = chart.series.reduce((t, x) => t + x.values[1], 0), sh0 = s.values[0] / T0 * 100, sh1 = s.values[1] / T1 * 100, ans = sh1 - sh0;
      if (Math.abs(ans) < 0.5) continue;
      const show = v => v > 0 ? `Up ${fmt(v)} percentage points` : v < 0 ? `Down ${fmt(-v)} percentage points` : 'No change';
      return numeric(r, m, `Using the chart, by how many percentage points did ${s.label}’s share of total sales change from 2023 to 2024?`, ans, {
        inputs: { chart, label: s.label }, chart, show, ok: Number.isFinite, step: 1, wrong: [(s.values[1] / s.values[0] - 1) * 100, -ans, sh1],
        steps: [`2023: ${s.values[0]} of ${T0} = ${fmt(sh0)}%; 2024: ${s.values[1]} of ${T1} = ${fmt(sh1)}%`, `Change = ${fmt(sh1)} − ${fmt(sh0)} = ${fmt(ans)} percentage points`],
        tip: 'A share can fall while sales rise, if the total rose faster. Percentage points compare two percentages directly.' });
    }
  };
  B['di-required'] = (r, m) => {
    const table = salesTable(r), col = int(r, 1, 3), name = table.columns[col]; let g; do g = 5 * int(r, -4, 12); while (!g);
    table.rows[3][col] = 20 * int(r, 4, 15);
    const vals = table.rows.map(row => row[col]), sum4 = vals.reduce((s, x) => s + x, 0), last = vals[3], need = last * (100 + g) / 100, Y = (sum4 + need) / 5;
    return numeric(r, m, `Using the table, by what percentage must ${name} region’s sales change from 2024 to 2025 for its average annual sales over 2021–2025 to be ₹${fmt(Y)} crore?`, g, {
      inputs: { table, col, Y }, table, show: signedPct, ok: Number.isFinite, step: 2.5, wrong: [(Y / last - 1) * 100, (need - last) / need * 100, (need - sum4 / 4) / (sum4 / 4) * 100],
      steps: [`A five-year average of ${fmt(Y)} needs a total of 5 × ${fmt(Y)} = ${fmt(5 * Y)}`, `2025 sales = ${fmt(5 * Y)} − (${vals.join(' + ')}) = ${fmt(need)}`, `Change from ${last}: ${fmt(need - last)} ÷ ${last} × 100 = ${fmt(g)}%`],
      tip: 'Turn the target average into a total, subtract what is already there, then compare the gap with the latest year.' });
  };

  /* Logical: higher levels add new formats rather than only bigger versions of the old ones. */
  const OPS = ['+', '−', '×', '÷'], JS_OP = { '+': '+', '−': '-', '×': '*', '÷': '/' };
  function evalOps(nums, ops) { // BODMAS; null if a division is not exact
    const vals = [nums[0]], signs = [];
    for (let i = 0; i < ops.length; i++) {
      const o = ops[i], x = nums[i + 1], last = vals.length - 1;
      if (o === '×') vals[last] *= x; else if (o === '÷') { if (vals[last] % x) return null; vals[last] /= x; } else { signs.push(o); vals.push(x); }
    }
    return vals.reduce((s, v, i) => i === 0 ? v : signs[i - 1] === '+' ? s + v : s - v, 0);
  }
  B['code-ops'] = (r, m) => {
    for (;;) {
      let perm; do perm = shuffle(r, OPS); while (perm.some((o, i) => o === OPS[i]));
      const map = Object.fromEntries(OPS.map((o, i) => [o, perm[i]])), k = m.level === 'expert' ? 5 : 4, shownOps = Array.from({ length: k }, () => pick(r, OPS));
      if (new Set(shownOps).size < 3) continue;
      const real = shownOps.map(o => map[o]), nums = real.reduce((list, o) => [...list, o === '÷' ? pick(r, [2, 3, 4, 5, 6]) : int(r, 2, 20)], [int(r, 6, 40)]), ans = evalOps(nums, real);
      if (ans == null || ans < 0 || ans > 999) continue;
      const expr = ops => nums.map((x, i) => i ? `${ops[i - 1]} ${x}` : String(x)).join(' '), asIs = evalOps(nums, shownOps), ltr = real.reduce((s, o, i) => ({ '+': s + nums[i + 1], '−': s - nums[i + 1], '×': s * nums[i + 1], '÷': s / nums[i + 1] })[o], nums[0]);
      return numeric(r, m, `If ${OPS.map(o => `‘${o}’ means ‘${map[o]}’`).join(', ')}, what is the value of\n${expr(shownOps)} ?`, ans, {
        inputs: { nums, shownOps, map }, ok: Number.isFinite, step: Math.max(1, Math.round(Math.abs(ans) / 8)), wrong: [asIs, ltr, ans + nums[k], ans - nums[0]],
        steps: [`Replace the symbols: ${expr(real)}`, `× and ÷ first, then + and − from left to right: ${ans}`],
        tip: 'Rewrite the whole expression with the real signs before calculating anything, then apply BODMAS.' });
    }
  };
  const CODE_POOL = ['tea', 'is', 'hot', 'very', 'sweet', 'cold', 'milk', 'fresh', 'good', 'food'], SYLLABLES = ['ka', 'pa', 'ta', 'ri', 'mo', 'zu', 'ne', 'lo', 'si', 'du', 've', 'xo'];
  B['code-words'] = (r, m) => {
    for (;;) {
      const words = shuffle(r, CODE_POOL).slice(0, 6), syl = shuffle(r, SYLLABLES), code = Object.fromEntries(words.map((w, i) => [w, syl[i]]));
      const sents = Array.from({ length: 4 }, () => shuffle(r, words).slice(0, 3)), known = {};
      if (new Set(sents.map(s => s.slice().sort().join())).size < 4) continue;
      for (let changed = true; changed;) {
        changed = false;
        for (const w of words) {
          if (known[w]) continue;
          const has = sents.filter(s => s.includes(w)); if (!has.length) continue;
          let cand = has[0].map(x => code[x]);
          for (const s of has.slice(1)) cand = cand.filter(c => s.some(x => code[x] === c));
          for (const s of sents.filter(s => !s.includes(w))) cand = cand.filter(c => !s.some(x => code[x] === c));
          cand = cand.filter(c => !Object.values(known).includes(c));
          if (cand.length === 1) { known[w] = cand[0]; changed = true; }
        }
      }
      const targets = Object.keys(known).filter(w => sents.filter(s => s.includes(w)).length >= 2);
      if (!targets.length) continue;
      const target = pick(r, targets), ans = known[target], shown = sents.map(s => ({ words: s, codes: shuffle(r, s.map(x => code[x])) }));
      const near = shuffle(r, [...new Set(sents.filter(s => s.includes(target)).flat().map(x => code[x]))].filter(c => c !== ans)), all = Object.values(code);
      return textual(r, m, `In a certain code language:\n${shown.map(s => `‘${s.words.join(' ')}’ is written as ‘${s.codes.join(' ')}’`).join('\n')}\nWhat is the code for ‘${target}’?`, ans, near, j => all[j % 6], {
        inputs: { sentences: shown, target }, steps: [`‘${target}’ appears in ${andList(sents.filter(s => s.includes(target)).map(s => `‘${s.join(' ')}’`))}; compare their codes`, `The only code they share that is not taken by another word is ‘${ans}’`],
        tip: 'Two sentences that share exactly one word share exactly one code. Fix the easy words first, then eliminate.' });
    }
  };
  const REL_SYMS = ['+', '−', '×', '÷', '@', '#', '$', '%'], REL_WORDS = ['father', 'mother', 'son', 'daughter', 'brother', 'sister', 'husband', 'wife'];
  B['blood-coded'] = (r, m) => {
    const want = m.level === 'expert' ? 4 : 3;
    for (let tries = 0; ; tries++) {
      const people = family(r), y = pick(r, people).name, x = pick(r, people).name;
      if (x === y) continue;
      const steps = path(people, y, x), rel = steps && relationOf(people, y, x);
      if (!steps || !rel || steps.length !== (tries > 400 ? want - 1 : want)) continue;
      const used = [...new Set(steps.map(s => s.rel))], shownRels = shuffle(r, [...used, ...shuffle(r, REL_WORDS.filter(w => !used.includes(w))).slice(0, Math.max(1, 4 - used.length))]);
      const syms = shuffle(r, REL_SYMS), sym = Object.fromEntries(shownRels.map((w, i) => [w, syms[i]])), expr = steps.reduce((s, st) => `${s} ${sym[st.rel]} ${st.b}`, steps[0].a);
      return textual(r, m, `${shownRels.map(w => `‘P ${sym[w]} Q’ means P is the ${w} of Q.`).join('\n')}\nIf ${expr}, how is ${y} related to ${x}?`, cap(rel), NEAR_REL[rel].map(cap), j => cap(Object.keys(NEAR_REL)[j % 24]), {
        inputs: { people, y, x, steps, sym }, steps: [...steps.map(s => `${s.a} ${sym[s.rel]} ${s.b}: ${s.a} is ${s.b}’s ${s.rel}`), `Put on one family tree, ${y} is ${x}’s ${rel}.`],
        tip: 'Decode one symbol at a time and draw it at once. The relation word tells you the gender of the person on the left.' });
    }
  };
  B['dir-shadow'] = (r, m) => {
    const morning = r() < 0.5, shadow = morning ? 6 : 2, side = pick(r, ['left', 'right', 'front', 'behind']), facing = { left: (shadow + 2) % 8, right: (shadow + 6) % 8, front: shadow, behind: (shadow + 4) % 8 }[side];
    const turn = m.level === 'expert' ? pick(r, [2, -2, 4]) : 0, end = (facing + turn + 8) % 8, name = pick(r, MEN);
    const where = { left: 'to his left', right: 'to his right', front: 'straight in front of him', behind: 'directly behind him' }[side], turnText = turn === 4 ? 'turns around' : turn > 0 ? 'turns right' : 'turns left';
    return textual(r, m, `${morning ? 'One morning, an hour after sunrise' : 'One evening, an hour before sunset'}, ${name} stands in an open field. His shadow falls ${where}.${turn ? ` He then ${turnText}.` : ''} Which direction is he facing${turn ? ' now' : ''}?`,
      DIR8[end], [DIR8[(end + 4) % 8], DIR8[(end + 2) % 8], DIR8[(end + 6) % 8]], j => DIR8[(end + j) % 8], {
        inputs: { morning, side, turn }, steps: [`The sun is in the ${morning ? 'east' : 'west'}, so shadows point ${DIR8[shadow].toLowerCase()}`, `The shadow falls ${where}, so he faces ${DIR8[facing]}`, ...(turn ? [`He ${turnText}: now he faces ${DIR8[end]}`] : [])],
        tip: 'Morning sun in the east throws shadows west; evening sun in the west throws them east. Then place the shadow relative to the way he faces.' });
  };
  B['dir-points'] = (r, m) => {
    const AX = ['north', 'east', 'south', 'west'], labels = ['P', 'Q', 'R', 'S', 'T'];
    for (;;) {
      const pos = { P: [0, 0] }, facts = [];
      for (let i = 1; i < 5; i++) { const q = labels[int(r, 0, i - 1)], d = int(r, 0, 3), km = int(r, 2, 9); pos[labels[i]] = [pos[q][0] + [0, 1, 0, -1][d] * km, pos[q][1] + [1, 0, -1, 0][d] * km]; facts.push({ p: labels[i], q, d, km }); }
      if (new Set(Object.values(pos).map(String)).size < 5) continue;
      const [a, b] = shuffle(r, labels).slice(0, 2), dx = pos[a][0] - pos[b][0], dy = pos[a][1] - pos[b][1];
      if (!dx || !dy || facts.some(f => (f.p === a && f.q === b) || (f.p === b && f.q === a))) continue;
      const ans = compass(dx, dy), part = (v, plus, minus) => `${Math.abs(v)} km ${v > 0 ? plus : minus}`;
      return textual(r, m, `${shuffle(r, facts).map(f => `${f.p} is ${f.km} km ${AX[f.d]} of ${f.q}.`).join(' ')}\nIn which direction is ${a} from ${b}?`, ans, [compass(-dx, -dy), compass(dx, -dy), compass(-dx, dy)], j => DIR8[j % 8], {
        inputs: { facts, a, b }, steps: [`Put P at (0, 0) with east as +x and north as +y: ${labels.map(l => `${l} (${pos[l].join(', ')})`).join(', ')}`, `${a} is ${part(dx, 'east', 'west')} and ${part(dy, 'north', 'south')} of ${b}, so it lies to the ${ans}`],
        tip: 'Give every point coordinates from one origin, then compare the two you need. North-east here means “north and east of”, not exactly 45°.' });
    }
  };

  /* Circular seating, facing the centre. Seats run clockwise as seen from above; facing the centre, a person's left is the next seat clockwise. */
  function circleHolds(c, p, n) {
    const d = (x, y) => ((p[x] - p[y]) % n + n) % n; // clockwise seats from y to x
    switch (c.t) {
      case 'left': return d(c.a, c.b) === 1;
      case 'right': return d(c.a, c.b) === n - 1;
      case 'second-left': return d(c.a, c.b) === 2;
      case 'second-right': return d(c.a, c.b) === n - 2;
      case 'opposite': return d(c.a, c.b) === n / 2;
      case 'not-next': return d(c.a, c.b) !== 1 && d(c.a, c.b) !== n - 1;
      case 'between': return (d(c.a, c.b) === 1 && d(c.c, c.a) === 1) || (d(c.a, c.c) === 1 && d(c.b, c.a) === 1);
    }
  }
  const CIRCLE = {};
  const circlePerms = n => CIRCLE[n] || (CIRCLE[n] = perms(n - 1).map(q => [0, ...q.map(x => x + 1)])); // person 0 fixed in seat 0
  function circleText(c, N) {
    const a = N[c.a], b = N[c.b];
    return { left: `${a} sits immediately to the left of ${b}.`, right: `${a} sits immediately to the right of ${b}.`, 'second-left': `${a} sits second to the left of ${b}.`, 'second-right': `${a} sits second to the right of ${b}.`,
      opposite: `${a} sits directly opposite ${b}.`, 'not-next': `${a} is not an immediate neighbour of ${b}.`, between: `${a} sits between ${b} and ${N[c.c]}.` }[c.t];
  }
  /* Adds true clues until exactly one candidate is left, then drops any clue that is not needed. */
  function uniqueClues(r, pool, all, holds) {
    let cands = all, clues = [];
    for (const c of pool) { const next = cands.filter(p => holds(c, p)); if (next.length < cands.length) { clues.push(c); cands = next; } if (cands.length === 1) break; }
    for (const c of shuffle(r, clues)) { const rest = clues.filter(x => x !== c); if (all.filter(p => rest.every(x => holds(x, p))).length === 1) clues = rest; }
    return shuffle(r, clues);
  }
  B['seating-circle'] = (r, m) => {
    const n = m.level === 'expert' ? 8 : 6, names = shuffle(r, SEAT_NAMES).slice(0, n).sort(), P = [0, ...shuffle(r, Array.from({ length: n - 1 }, (_, i) => i + 1))], at = [];
    P.forEach((seat, person) => { at[seat] = person; });
    const d = (x, y) => ((P[x] - P[y]) % n + n) % n, pool = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      if (a === b) continue;
      const t = { 1: 'left', [n - 1]: 'right', 2: 'second-left', [n - 2]: 'second-right', [n / 2]: 'opposite' }[d(a, b)];
      if (t && !(t === 'opposite' && a > b)) pool.push({ t, a, b });
      if (a < b && d(a, b) !== 1 && d(a, b) !== n - 1) pool.push({ t: 'not-next', a, b });
      if (d(a, b) === 1) pool.push({ t: 'between', a, b, c: at[(P[a] + 1) % n] });
    }
    const clues = uniqueClues(r, shuffle(r, pool), circlePerms(n), (c, p) => circleHolds(c, p, n));
    const given = (t, a, b) => clues.some(c => c.t === t && ((c.a === a && c.b === b) || (t === 'opposite' && c.a === b && c.b === a)));
    const seatOf = (x, k) => at[((P[x] + k) % n + n) % n];
    const asks = shuffle(r, names.map((_, x) => [{ t: 'left-of', x, k: 1 }, { t: 'right-of', x, k: -1 }, { t: 'second-right-of', x, k: -2 }, { t: 'opposite-of', x, k: n / 2 }]).flat())
      .filter(q => { const y = seatOf(q.x, q.k); return !({ 'left-of': given('left', y, q.x) || given('right', q.x, y), 'right-of': given('right', y, q.x) || given('left', q.x, y), 'second-right-of': given('second-right', y, q.x) || given('second-left', q.x, y), 'opposite-of': given('opposite', y, q.x) })[q.t]; });
    const q = asks[0] || { t: 'left-of', x: 0, k: 1 }, ans = seatOf(q.x, q.k), wrong = [seatOf(q.x, -q.k), seatOf(q.x, q.k + 1), seatOf(q.x, q.k - 1), seatOf(q.x, q.k + 2)].filter(y => y !== q.x);
    const question = { 'left-of': `Who sits immediately to the left of ${names[q.x]}?`, 'right-of': `Who sits immediately to the right of ${names[q.x]}?`, 'second-right-of': `Who sits second to the right of ${names[q.x]}?`, 'opposite-of': `Who sits directly opposite ${names[q.x]}?` }[q.t];
    const prompt = `${{ 6: 'Six', 8: 'Eight' }[n]} friends — ${names.join(', ')} — sit around a circular table, evenly spaced and facing the centre.\n${clues.map(c => '• ' + circleText(c, names)).join('\n')}\n${question}`;
    return textual(r, m, prompt, names[ans], wrong.map(i => names[i]), j => at[j % n] === q.x ? null : names[at[j % n]], { // never offer the person the question is about
      inputs: { names, clues, ask: q, n }, steps: [`Facing the centre, each person’s left is the next seat clockwise (seen from above). Fix ${names[0]} and work round: clockwise from ${names[0]} the order is ${at.map(i => names[i]).join(', ')}.`, `So the answer is ${names[ans]}.`],
      tip: 'Draw the circle and fix one person first. Facing the centre, left is clockwise; if they faced outwards, left and right would swap.' });
  };

  /* Floor puzzle: five people on five floors, each with a different subject. Clues can name a person or “the one who likes …”. */
  const SUBJECTS = ['Maths', 'Physics', 'Chemistry', 'Biology', 'History', 'Economics', 'English'];
  const FLOOR_ALL = (() => { const out = []; for (const F of perms(5)) for (const S of perms(5)) { const by = []; S.forEach((s, p) => { by[s] = p; }); out.push({ F, S, by }); } return out; })();
  const entFloor = (e, c) => c.F[e.k === 'p' ? e.i : c.by[e.i]] + 1; // floors 1 (lowest) to 5 (top)
  const samePerson = (a, b, c) => (a.k === 'p' ? a.i : c.by[a.i]) === (b.k === 'p' ? b.i : c.by[b.i]);
  function floorHolds(cl, c) {
    switch (cl.t) {
      case 'floor': return entFloor(cl.a, c) === cl.f;
      case 'above': return entFloor(cl.a, c) - entFloor(cl.b, c) === cl.k;
      case 'gap': return Math.abs(entFloor(cl.a, c) - entFloor(cl.b, c)) === 2;
      case 'even': return entFloor(cl.a, c) % 2 === 0;
      case 'odd': return entFloor(cl.a, c) % 2 === 1;
      case 'likes': return c.S[cl.p] === cl.s;
      case 'not-likes': return c.S[cl.p] !== cl.s;
    }
  }
  B['floors'] = (r, m) => {
    const names = shuffle(r, SEAT_NAMES).slice(0, 5).sort(), subs = shuffle(r, SUBJECTS).slice(0, 5).sort(), truth = FLOOR_ALL[int(r, 0, FLOOR_ALL.length - 1)];
    const ents = [...names.map((_, i) => ({ k: 'p', i })), ...subs.map((_, i) => ({ k: 's', i }))], pool = [];
    for (const a of ents) {
      const fa = entFloor(a, truth);
      pool.push({ t: 'floor', a, f: fa }, { t: fa % 2 ? 'odd' : 'even', a });
      for (const b of ents) {
        if (a === b || samePerson(a, b, truth)) { continue; }
        const diff = fa - entFloor(b, truth);
        if (diff > 0 && diff <= 3) pool.push({ t: 'above', a, b, k: diff });
        if (Math.abs(diff) === 2 && a.k <= b.k) pool.push({ t: 'gap', a, b });
      }
    }
    for (let p = 0; p < 5; p++) for (let s = 0; s < 5; s++) pool.push(truth.S[p] === s ? { t: 'likes', p, s } : { t: 'not-likes', p, s });
    const direct = ['floor', 'likes'], ordered = shuffle(r, pool).sort((x, y) => direct.includes(x.t) - direct.includes(y.t));
    const clues = uniqueClues(r, ordered, FLOOR_ALL, floorHolds), onFloor = f => truth.F.indexOf(f - 1);
    const stated = (f) => clues.some(c => c.t === 'floor' && c.f === f && c.a.k === 'p');
    const asks = shuffle(r, [{ t: 'top' }, { t: 'bottom' }, ...names.map((_, p) => ({ t: 'subject', p })), ...subs.map((_, s) => ({ t: 'who', s }))])
      .filter(q => !(q.t === 'subject' && clues.some(c => c.t === 'likes' && c.p === q.p)) && !(q.t === 'who' && clues.some(c => c.t === 'likes' && c.s === q.s)) && !(q.t === 'top' && stated(5)) && !(q.t === 'bottom' && stated(1)));
    const q = asks[0] || { t: 'top' };
    let ans, wrong, question;
    if (q.t === 'top' || q.t === 'bottom') { const p = onFloor(q.t === 'top' ? 5 : 1); ans = names[p]; wrong = names.filter((_, i) => i !== p); question = `Who lives on the ${q.t === 'top' ? 'top floor' : 'lowest floor'}?`; }
    else if (q.t === 'subject') { ans = subs[truth.S[q.p]]; wrong = subs.filter(s => s !== ans); question = `Which subject does ${names[q.p]} like?`; }
    else { ans = names[truth.by[q.s]]; wrong = names.filter(x => x !== ans); question = `Who likes ${subs[q.s]}?`; }
    const E = (e, start) => e.k === 'p' ? names[e.i] : `${start ? 'The' : 'the'} one who likes ${subs[e.i]}`;
    const text = c => ({ floor: () => `${E(c.a, true)} lives on floor ${c.f}.`, above: () => `${E(c.a, true)} lives ${['', 'immediately', 'two floors', 'three floors'][c.k]} above ${E(c.b)}.`,
      gap: () => `Exactly one person lives between ${E(c.a)} and ${E(c.b)}.`, even: () => `${E(c.a, true)} lives on an even-numbered floor.`, odd: () => `${E(c.a, true)} lives on an odd-numbered floor.`,
      likes: () => `${names[c.p]} likes ${subs[c.s]}.`, 'not-likes': () => `${names[c.p]} does not like ${subs[c.s]}.` })[c.t]();
    const prompt = `Five friends — ${names.join(', ')} — live in a five-storey building, one on each floor. Floor 1 is the lowest and floor 5 the top. Each likes a different subject: ${subs.join(', ')}.\n${clues.map(c => '• ' + text(c)).join('\n')}\n${question}`;
    const order = [5, 4, 3, 2, 1].map(f => { const p = onFloor(f); return `floor ${f}: ${names[p]} (${subs[truth.S[p]]})`; });
    return textual(r, m, prompt, ans, shuffle(r, wrong), j => wrong[j % wrong.length], {
      inputs: { names, subs, clues, ask: q }, steps: [`Start with clues that fix a floor or link two people, then use the “not” clues. Only one arrangement fits: ${order.join('; ')}.`, `So the answer is ${ans}.`],
      tip: 'Draw a table with floors as rows and two columns (person, subject). Fill certainties first and keep a list of what each clue rules out.' });
  };

  /* Syllogisms with “is a possibility” conclusions, as used in bank and higher campus tests. */
  const POSSIBLE = { pA: 'A', pI: 'I' };
  const sentenceAny = (s, T) => s.t === 'pA' ? `All ${T[s.a]} being ${T[s.b]} is a possibility.` : s.t === 'pI' ? `Some ${T[s.a]} being ${T[s.b]} is a possibility.` : sentence(s, T);
  B['syllogism-possible'] = (r, m) => {
    for (;;) {
      const k = m.level === 'expert' ? 4 : 3, T = shuffle(r, pick(r, SYL_TERMS)).slice(0, k), premises = [];
      for (let i = 0; i < k - 1; i++) { const t = pick(r, ['A', 'I', 'E', 'O', 'A']), flip = (t === 'I' || t === 'E') && r() < 0.5; premises.push({ t, a: flip ? i + 1 : i, b: flip ? i : i + 1 }); }
      const live = models(k).filter(o => premises.every(s => truth(s, o)));
      if (!live.length) continue;
      const cands = [];
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
        if (a === b) continue;
        for (const t of 'AEIO') if (!premises.some(p => p.t === t && p.a === a && p.b === b)) cands.push({ t, a, b, ok: live.every(o => truth({ t, a, b }, o)) });
        for (const t of ['pA', 'pI']) { const base = { t: POSSIBLE[t], a, b }, some = live.some(o => truth(base, o)), every = live.every(o => truth(base, o)); if (!every) cands.push({ t, a, b, ok: some }); }
      }
      const poss = shuffle(r, cands.filter(c => c.t[0] === 'p')), want = pick(r, [0, 1, 2, 3]), first = poss.find(c => c.ok === (want === 0 || want === 2));
      if (!first) continue;
      const second = shuffle(r, cands).find(c => c !== first && c.ok === (want === 1 || want === 2) && !((c.a === first.a && c.b === first.b) || (c.a === first.b && c.b === first.a)));
      if (!second) continue;
      const [c1, c2] = r() < 0.5 ? [first, second] : [second, first], answer = c1.ok && c2.ok ? 2 : c1.ok ? 0 : c2.ok ? 1 : 3;
      const why = c => c.t[0] === 'p' ? (c.ok ? `“${sentenceAny(c, T).slice(0, -1)}” follows: at least one diagram that fits the statements allows it.` : `“${sentenceAny(c, T).slice(0, -1)}” does not follow: the statements rule it out in every diagram.`)
        : c.ok ? `“${sentence(c, T).slice(0, -1)}” follows: it is true in every diagram that fits the statements.` : `“${sentence(c, T).slice(0, -1)}” does not follow: some valid diagram makes it false.`;
      const prompt = `Statements: ${premises.map(s => sentence(s, T)).join(' ')}\nConclusions:\nI. ${sentenceAny(c1, T)}\nII. ${sentenceAny(c2, T)}\nWhich conclusion(s) follow from the statements?`;
      return make(m, prompt, { options: SYL_OPTIONS.slice(), answer, display: SYL_OPTIONS[answer] }, {
        inputs: { k, terms: T, premises, conclusions: [c1, c2].map(c => ({ t: c.t, a: c.a, b: c.b })) }, steps: [`I: ${why(c1)}`, `II: ${why(c2)}`],
        tip: 'A definite conclusion must hold in every diagram. A “possibility” only needs one diagram that allows it, and fails only if the statements forbid it.' });
    }
  };
  const PAIR_RULES = { square: n => n * n, cube: n => n ** 3, sqplus: n => n * n + 1, twice1: n => 2 * n + 1, nnp1: n => n * (n + 1), cubeminus: n => n ** 3 - n, sqminus: n => n * n - 1, cubeplus: n => n ** 3 + 1, tri: n => n * (n + 1) / 2 };
  const PAIR_TEXT = { square: 'the second number is the square of the first', cube: 'the second number is the cube of the first', sqplus: 'the second number is the first squared, plus 1', twice1: 'the second number is twice the first, plus 1',
    nnp1: 'the second number is n × (n + 1)', cubeminus: 'the second number is n³ − n', sqminus: 'the second number is n² − 1', cubeplus: 'the second number is n³ + 1', tri: 'the second number is 1 + 2 + … + n' };
  B['odd-pairs'] = (r, m) => {
    for (;;) {
      const rule = pick(r, m.level === 'expert' ? ['cubeminus', 'sqminus', 'cubeplus', 'nnp1', 'tri'] : ['square', 'cube', 'sqplus', 'twice1', 'nnp1']), f = PAIR_RULES[rule];
      const ns = shuffle(r, Array.from({ length: 10 }, (_, i) => i + 3)).slice(0, 4), oddAt = int(r, 0, 3), pairs = ns.map((x, i) => [x, i === oddAt ? f(x) + pick(r, [1, -1, 2, -2]) : f(x)]);
      if (Object.keys(PAIR_RULES).some(k => k !== rule && pairs.filter(([a, b]) => PAIR_RULES[k](a) === b).length >= 3)) continue;
      const shown = pairs.map(([a, b]) => `${a} : ${b}`);
      return make(m, 'Which pair is the odd one out?', { options: shown, answer: oddAt, display: shown[oddAt] }, {
        inputs: { rule, pairs }, steps: [`In the other pairs, ${PAIR_TEXT[rule]} (for example ${shown[(oddAt + 1) % 4]}).`, `${shown[oddAt]} breaks the rule: it would need ${f(ns[oddAt])}.`],
        tip: 'Test simple relations first (double, square, cube), then square ± 1, n(n + 1) and n³ ± n.' });
    }
  };

  /* ---------- Logical (more): critical reasoning, true/false/cannot say, cubes and dice, input–output, figures, attention to detail ---------- */
  /* Critical reasoning and true/false/cannot say are authored (content/aptitude-reasoning.js, routed by AUTHORED above). */
  /* -- Cubes and dice -- */
  /* Counts the unit cubes of an a × b × c block, painted on every face, for which pred(list of painted faces) holds. A face is recorded by its colour. */
  function lgCubes(dims, pred, colours) {
    const [a, b, c] = dims; let count = 0;
    for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) {
      const f = [], add = (on, face) => { if (on) f.push(colours ? colours[face] : face); };
      add(x === 0, 'left'); add(x === a - 1, 'right'); add(y === 0, 'front'); add(y === b - 1, 'back'); add(z === 0, 'bottom'); add(z === c - 1, 'top');
      if (pred(f)) count++;
    }
    return count;
  }
  const lgPositive = (list, not) => list.filter(v => Number.isInteger(v) && v > 0 && v !== not).map(String);
  const lgFaces = n => ({ 3: 'three faces', 2: 'exactly two faces', 1: 'exactly one face', 0: 'no face' }[n]);
  B['cube-paint'] = (r, m) => {
    const easy = m.level === 'easy', n = easy ? int(r, 3, 4) : int(r, 5, 8), e = n - 2, colour = pick(r, ['red', 'blue', 'green', 'yellow', 'black']);
    const ask = pick(r, easy ? [{ k: 3 }, { k: 2 }, { k: 1 }, { k: 0 }] : [{ k: 2 }, { k: 1 }, { k: 0 }, { min: 1 }, { min: 2 }]);
    const pred = ask.k != null ? f => f.length === ask.k : f => f.length >= ask.min, ans = lgCubes([n, n, n], pred);
    const phrase = ask.k != null ? lgFaces(ask.k) + ' painted' : `at least ${ask.min === 1 ? 'one face' : 'two faces'} painted`;
    const wrong = ask.k === 3 ? [12, 6, 4, 8 * e] : ask.k === 2 ? [12 * (n - 1), 12 * n, 12 * e + 8, 6 * e] : ask.k === 1 ? [6 * (n - 1) ** 2, 6 * n * n, 6 * e, 6 * e * e + 12 * e]
      : ask.k === 0 ? [(n - 1) ** 3, e * e, n ** 3 - 6 * e * e, 6 * e * e] : ask.min === 1 ? [n ** 3 - (n - 1) ** 3, 6 * n * n, n ** 3 - 6 * e * e, 6 * (n - 1) ** 2] : [12 * e, 8 + 12 * (n - 1), 8 + 12 * n, 6 * e * e + 8];
    const part = { 3: '8 corners', 2: `12 edges × ${e} = ${12 * e}`, 1: `6 faces × ${e}² = ${6 * e * e}`, 0: `${e}³ = ${e ** 3}` };
    const steps = [`Cut into ${n}³ = ${n ** 3} cubes. The 8 corner cubes have 3 painted faces, each of the 12 edges has ${n} − 2 = ${e} cubes with 2, each of the 6 faces has ${e}² = ${e * e} cubes with 1, and the ${e}³ = ${e ** 3} cubes inside have none.`,
      ask.k != null ? `Cubes with ${ask.k === 3 ? 'three painted faces' : ask.k === 0 ? 'no painted face' : ask.k + ' painted face' + (ask.k > 1 ? 's' : '')}: ${part[ask.k]}.` : ask.min === 1 ? `At least one painted face: ${n ** 3} − ${e ** 3} = ${ans}.` : `At least two painted faces: 8 + 12 × ${e} = ${ans}.`, `So the answer is ${ans}.`];
    return textual(r, m, `A solid cube of side ${n} cm is painted ${colour} on all six faces and then cut into 1 cm cubes. How many of the small cubes have ${phrase}?`, String(ans), lgPositive(wrong, ans),
      k => String(ans + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.max(1, e)), { inputs: { n, ask }, value: ans, steps, tip: 'For a painted n-cube: corners 8, edge cubes 12(n − 2), face cubes 6(n − 2)², hidden cubes (n − 2)³. Always take 2 off n before multiplying.' });
  };
  B['cube-cuboid'] = (r, m) => {
    const dims = shuffle(r, [3, 4, 5, 6, 7]).slice(0, 3).sort((x, y) => x - y), [a, b, c] = dims, ea = a - 2, eb = b - 2, ec = c - 2, colour = pick(r, ['red', 'blue', 'green', 'yellow']);
    const k = pick(r, [2, 1, 0]), ans = lgCubes(dims, f => f.length === k);
    const exact = { 2: 4 * (ea + eb + ec), 1: 2 * (ea * eb + eb * ec + ea * ec), 0: ea * eb * ec }[k];
    const wrong = { 2: [12 * ea, 4 * (a + b + c - 3), 2 * (ea + eb + ec), 4 * (a + b + c)], 1: [ea * eb + eb * ec + ea * ec, 2 * ((a - 1) * (b - 1) + (b - 1) * (c - 1) + (a - 1) * (c - 1)), 2 * (a * b + b * c + a * c) - 8 * ea, 6 * ea * eb],
      0: [(a - 1) * (b - 1) * (c - 1), ea * eb + eb * ec + ea * ec, a * b * c - 2 * (a * b + b * c + a * c), ea * eb * c] }[k];
    return textual(r, m, `A solid cuboid measuring ${a} cm × ${b} cm × ${c} cm is painted ${colour} on all its faces and cut into 1 cm cubes. How many of the small cubes have ${k === 0 ? 'no painted face' : k === 1 ? 'exactly one face painted' : 'exactly two faces painted'}?`, String(ans), lgPositive(wrong, ans),
      j => String(ans + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 2), { inputs: { dims, k }, value: ans, steps: [`Take 2 off each side for the cubes that are not on the outer layer of that side: ${ea}, ${eb}, ${ec}.`,
        k === 2 ? `Each group of 4 parallel edges gives (side − 2) cubes with two painted faces: 4 × (${ea} + ${eb} + ${ec}) = ${exact}.` : k === 1 ? `Each pair of opposite faces gives 2 × (the product of its two reduced sides): 2 × (${ea}×${eb} + ${eb}×${ec} + ${ea}×${ec}) = ${exact}.` : `The hidden block is ${ea} × ${eb} × ${ec} = ${exact}.`, `So the answer is ${ans}.`],
      tip: 'For an a × b × c cuboid reduce each side by 2 first: edges 4[(a−2)+(b−2)+(c−2)], faces 2[(a−2)(b−2) + (b−2)(c−2) + (a−2)(c−2)], inside (a−2)(b−2)(c−2).' });
  };
  B['cube-colours'] = (r, m) => {
    const n = int(r, 4, 6), e = n - 2, names = shuffle(r, ['red', 'blue', 'green', 'yellow', 'black', 'white']), faces = ['top', 'bottom', 'front', 'back', 'left', 'right'], paint = Object.fromEntries(faces.map((f, i) => [f, names[i]]));
    const OPP = { top: 'bottom', bottom: 'top', front: 'back', back: 'front', left: 'right', right: 'left' };
    const adjacent = (p, q) => OPP[p] !== q && p !== q, has = (f, ...cs) => cs.every(c => f.includes(c));
    const kind = pick(r, ['two', 'opposite', 'three', 'one', 'rim']);
    let q, ans, wrong, why;
    if (kind === 'two') { const fa = pick(r, faces), fb = pick(r, faces.filter(f => adjacent(fa, f))), x = paint[fa], y = paint[fb]; q = `exactly two painted faces, one ${x} and one ${y}`; ans = lgCubes([n, n, n], f => f.length === 2 && has(f, x, y), paint); wrong = [4 * e, 2 * e, n, n - 1, 12 * e]; why = `${x} and ${y} are neighbouring faces, so they share one edge of ${n} cubes; the ${e} between its two corners have exactly these two painted faces.`; }
    else if (kind === 'opposite') { const fa = pick(r, faces), x = paint[fa], y = paint[OPP[fa]]; q = `exactly two painted faces, one ${x} and one ${y}`; ans = lgCubes([n, n, n], f => f.length === 2 && has(f, x, y), paint); wrong = [e, 4 * e, n, 2 * e, e * e]; why = `${x} and ${y} are opposite faces. A 1 cm cube cannot touch two faces that are ${n} cm apart, so the count is 0.`; }
    else if (kind === 'three') { const fa = pick(r, faces), fb = pick(r, faces.filter(f => adjacent(fa, f))), fc = pick(r, faces.filter(f => adjacent(fa, f) && adjacent(fb, f))), x = paint[fa], y = paint[fb], z = paint[fc]; q = `three painted faces, coloured ${x}, ${y} and ${z}`; ans = lgCubes([n, n, n], f => f.length === 3 && has(f, x, y, z), paint); wrong = [8, 4, 3, e, 12]; why = `${x}, ${y} and ${z} meet at one corner of the cube, so only that one corner cube shows all three.`; }
    else if (kind === 'one') { const x = pick(r, names); q = `exactly one painted face, coloured ${x}`; ans = lgCubes([n, n, n], f => f.length === 1 && has(f, x), paint); wrong = [e * e * 6, (n - 1) ** 2, e * 4, n * n, 6 * e]; why = `The ${x} face has ${n} × ${n} cubes; those not on its rim (${e} × ${e}) have no other painted face.`; }
    else { const x = pick(r, names); q = `a ${x} face and at least one other painted face`; ans = lgCubes([n, n, n], f => f.length >= 2 && has(f, x), paint); wrong = [e * e, n * n, 4 * e, 4 * n, 4 * (n - 2) + 8]; why = `On the ${x} face, the rim cubes (${n}² − ${e}² = ${n * n - e * e}) also touch another painted face.`; }
    const shown = faces.map(f => `${f} ${paint[f]}`).join(', ');
    return textual(r, m, `A solid cube of side ${n} cm has its six faces painted in six different colours: ${shown}. It is cut into 1 cm cubes. How many of the small cubes have ${q}?`, String(ans), ans === 0 ? lgPositive(wrong).concat(['1']) : lgPositive(wrong, ans),
      j => String(ans + Math.ceil(j / 2) * (j % 2 ? 1 : -1) * 2 + (ans === 0 ? 2 : 0)), { inputs: { n, paint, ask: kind, text: q }, value: ans, steps: [why, `So the answer is ${ans}.`],
      tip: 'With a different colour on every face, think edge by edge and corner by corner: two neighbouring faces share one edge of (n − 2) cubes, three meeting faces share one corner, and opposite faces share nothing.' });
  };
  /* A die is [top, bottom, front, back, left, right]; two quarter turns generate all 24 rotations. */
  const lgTilt = d => [d[3], d[2], d[0], d[1], d[4], d[5]], lgSpin = d => [d[0], d[1], d[4], d[5], d[3], d[2]];
  function lgRotations(d) {
    const seen = new Map([[d.join(), d]]), queue = [d];
    while (queue.length) { const x = queue.pop(); for (const y of [lgTilt(x), lgSpin(x)]) if (!seen.has(y.join())) { seen.set(y.join(), y); queue.push(y); } }
    return [...seen.values()];
  }
  let LG_DICE = null;
  /* The 30 different dice (a die and its turned copies are the same die): each with the set of views (top, front, right) it can show. */
  function lgDiceAll() {
    if (LG_DICE) return LG_DICE;
    const keys = new Set(), out = [];
    for (const p of perms(6)) {
      const rots = lgRotations(p), key = rots.map(x => x.join('')).sort()[0];
      if (!keys.has(key)) { keys.add(key); out.push({ d: p, views: new Set(rots.map(x => [x[0], x[2], x[5]].join())) }); }
    }
    return out;
  }
  B['cube-dice'] = (r, m) => {
    const all = lgDiceAll(), syms = m.level === 'expert' ? ['A', 'B', 'C', 'D', 'E', 'F'] : ['1', '2', '3', '4', '5', '6'], nViews = m.level === 'expert' ? 3 : pick(r, [2, 3]);
    for (let tries = 0; tries < 400; tries++) {
      const truth = pick(r, all), corners = shuffle(r, [...truth.views].map(v => v.split(',').map(Number))), views = [];
      for (const v of corners) if (views.length < nViews && views.every(w => new Set([...w, ...v]).size > 3 || false) && !views.some(w => w.every(x => v.includes(x)))) views.push(v);
      if (views.length < nViews) continue;
      const fits = all.filter(x => views.every(v => x.views.has(v.join()))), seenIn = [...new Set(views.flat())];
      const opp = (x, f) => x.d[x.d.indexOf(f) ^ 1], askable = seenIn.filter(f => new Set(fits.map(x => opp(x, f))).size === 1);
      if (!askable.length) continue;
      const ask = pick(r, askable), map = shuffle(r, syms), s = i => map[i], right = s(opp(fits[0], ask));
      const beside = [...new Set(views.filter(v => v.includes(ask)).flat())].filter(f => f !== ask), others = [0, 1, 2, 3, 4, 5].filter(f => f !== ask), candidates = others.filter(f => !beside.includes(f));
      const lines = views.map((v, i) => `In view ${i + 1} the faces showing are ${s(v[0])} on top, ${s(v[1])} in front and ${s(v[2])} on the right.`);
      const steps = [`Faces seen together in one view are next to each other, so they cannot be opposite. Beside ${s(ask)} in the views: ${beside.map(s).join(', ')}.`,
        candidates.length === 1 ? `Only ${s(candidates[0])} is never seen beside ${s(ask)}, so it is the opposite face.` : `${candidates.map(s).join(', ')} are never seen beside ${s(ask)}. A corner is always read top → front → right in the same direction round the die, and only ${right} fits that order in every view (every die that matches all the views puts ${right} opposite ${s(ask)}).`, `So ${right} is opposite ${s(ask)}.`];
      return textual(r, m, `A die has a different ${m.level === 'expert' ? 'letter' : 'number'} on each of its six faces. It is shown in ${nViews} views, turned between views. In each view you see three faces: one on top, one in front of you and one on the right.\n${lines.join('\n')}\nWhich ${m.level === 'expert' ? 'letter' : 'number'} is opposite ${s(ask)}?`,
        right, beside.map(s), j => others.map(s)[j - 1], { inputs: { symbols: map.slice(), views: views.map(v => v.map(s)), ask: s(ask) }, value: null, steps, tip: 'Faces that appear together in a view are neighbours. The face opposite X is the one never seen with X; if two remain, use the order top → front → right at a corner.' });
    }
    throw new Error('No unique dice puzzle found');
  };
  /* Folding a net: roll a cube across the cells; the face touching the ground at each cell is the tile in that cell. State = [top, bottom, north, south, west, east] holding original face ids (a face and the one opposite share id >> 1). */
  function lgFold(grid) {
    const rows = grid.length, cols = grid[0].length, face = {}, tiles = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (grid[y][x] !== null) tiles.push([y, x]);
    const step = (s, dy, dx) => {
      const [t, b, n, so, w, e] = s;
      if (dx === 1) return [w, e, n, so, b, t];       // tip east: the east face goes down
      if (dx === -1) return [e, w, n, so, t, b];
      if (dy === -1) return [so, n, t, b, w, e];       // tip north
      return [n, so, b, t, w, e];                      // tip south
    };
    const [y0, x0] = tiles[0], todo = [[y0, x0, [0, 1, 2, 3, 4, 5]]], seen = new Set([y0 + ',' + x0]);
    while (todo.length) {
      const [y, x, s] = todo.shift(); face[grid[y][x]] = s[1];
      for (const [dy, dx] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) { const ny = y + dy, nx = x + dx; if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] !== null && !seen.has(ny + ',' + nx)) { seen.add(ny + ',' + nx); todo.push([ny, nx, step(s, dy, dx)]); } }
    }
    return face; // label -> face id; opposite faces have ids that differ only in the last bit
  }
  B['cube-net'] = (r, m) => {
    const syms = pick(r, [['1', '2', '3', '4', '5', '6'], ['A', 'B', 'C', 'D', 'E', 'F'], ['P', 'Q', 'R', 'S', 'T', 'U']]), lab = shuffle(r, syms), up = int(r, 0, 3), down = int(r, 0, 3);
    let grid = [0, 1, 2].map(() => [null, null, null, null]);
    grid[0][up] = lab[0]; for (let x = 0; x < 4; x++) grid[1][x] = lab[1 + x]; grid[2][down] = lab[5];
    if (r() < 0.5) grid = grid[0].map((_, x) => grid.map(row => row[x])); // lay the net on its side
    const face = lgFold(grid); if (new Set(Object.values(face)).size !== 6) throw new Error('Not a cube net');
    const oppOf = x => Object.keys(face).find(k => face[k] === (face[x] ^ 1)), ask = pick(r, lab), right = oppOf(ask);
    const pos = x => { for (let y = 0; y < grid.length; y++) { const i = grid[y].indexOf(x); if (i >= 0) return [y, i]; } }, [ay, ax] = pos(ask);
    const touching = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dy, dx]) => grid[ay + dy] && grid[ay + dy][ax + dx]).filter(Boolean);
    const rows = grid.map((row, y) => [`Row ${y + 1}`, ...row.map(c => c === null ? '·' : c)]);
    return textual(r, m, `The net below (squares marked · are empty) is cut out and folded into a cube. Which ${/\d/.test(syms[0]) ? 'number' : 'letter'} is opposite ${ask}?`, right, touching, j => lab.filter(x => x !== ask)[j - 1],
      { inputs: { grid, ask }, value: null, table: { title: 'Net of a cube', columns: ['Row', ...grid[0].map((_, i) => `Col ${i + 1}`)], rows }, idExtra: JSON.stringify(rows),
        steps: [`Fold the net: the four squares in a straight line form a belt round the cube; each square of the belt is opposite the one two places along it, and the two squares above and below the belt are opposite each other.`, `Folding the net with ${ask} on the base, the face opposite it is ${right}.`, `Squares that touch ${ask} in the net (${touching.join(', ')}) are neighbours on the cube, never opposite.`],
        tip: 'In a net, squares that touch are neighbours on the cube. In a line of four, the first and third are opposite, as are the second and fourth; the two squares hanging off the line are opposite each other.' });
  };
  /* -- Input–output (machine input) -- */
  const LG_WORDS = ['arch', 'bell', 'cart', 'dial', 'echo', 'fork', 'gate', 'hill', 'inch', 'jute', 'kite', 'lamp', 'mint', 'nest', 'oven', 'pond', 'quiz', 'rope', 'sofa', 'tent', 'urn', 'vase', 'wolf', 'yarn', 'zinc'];
  const lgIsNum = t => /^\d+$/.test(t), ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const lgMove = (a, from, to) => { const b = a.slice(), [x] = b.splice(from, 1); b.splice(to, 0, x); return b; };
  /* Moves the smallest/largest number (or the alphabetically first/last word) found in places lo..hi to the left or right end of that stretch. */
  function lgPlace(state, lo, hi, type, dir, side) {
    let best = -1;
    for (let i = lo; i <= hi; i++) {
      const t = state[i]; if ((type === 'n') !== lgIsNum(t)) continue;
      if (best < 0) { best = i; continue; }
      const cmp = type === 'n' ? Number(t) - Number(state[best]) : (t < state[best] ? -1 : 1);
      if (dir === 'min' ? cmp < 0 : cmp > 0) best = i;
    }
    return best < 0 ? state : lgMove(state, best, side === 'L' ? lo : hi);
  }
  const lgBump = (state, d) => d ? state.map(t => lgIsNum(t) ? String(Number(t) + d) : t) : state;
  /* Each base rule says, for step j, which kind of element is placed, in which order and at which end; the placed ends grow inwards. */
  const LG_BASES = {
    asc: { seq: () => ['n', 'min', 'L'], say: 'in each step the smallest number not yet placed goes to the left end' },
    desc: { seq: () => ['n', 'max', 'L'], say: 'in each step the largest number not yet placed goes to the left end' },
    'asc-r': { seq: () => ['n', 'min', 'R'], say: 'in each step the smallest number not yet placed goes to the right end' },
    'desc-r': { seq: () => ['n', 'max', 'R'], say: 'in each step the largest number not yet placed goes to the right end' },
    alpha: { seq: () => ['w', 'min', 'L'], say: 'in each step the alphabetically first word not yet placed goes to the left end' },
    ralpha: { seq: () => ['w', 'max', 'L'], say: 'in each step the alphabetically last word not yet placed goes to the left end' },
    'alpha-r': { seq: () => ['w', 'min', 'R'], say: 'in each step the alphabetically first word not yet placed goes to the right end' },
    'ralpha-r': { seq: () => ['w', 'max', 'R'], say: 'in each step the alphabetically last word not yet placed goes to the right end' },
    nw: { seq: (j, st) => j <= st.filter(lgIsNum).length ? ['n', 'min', 'L'] : ['w', 'min', 'L'], say: 'the numbers come first, then the words: the smallest number not yet placed goes to the left end in each step, and when the numbers are done the alphabetically first word does' },
    wn: { seq: (j, st) => j <= st.length - st.filter(lgIsNum).length ? ['w', 'min', 'L'] : ['n', 'min', 'L'], say: 'the words come first, then the numbers: the alphabetically first word not yet placed goes to the left end in each step, and when the words are done the smallest number does' },
    alt: { seq: j => j % 2 ? ['n', 'min', 'L'] : ['w', 'min', 'L'], say: 'the steps alternate: odd steps put the smallest number not yet placed, and even steps the alphabetically first word not yet placed, at the left end' },
    'alt-w': { seq: j => j % 2 ? ['w', 'min', 'L'] : ['n', 'min', 'L'], say: 'the steps alternate: odd steps put the alphabetically first word not yet placed, and even steps the smallest number not yet placed, at the left end' },
    ends: { seq: j => j % 2 ? ['n', 'min', 'L'] : ['w', 'min', 'R'], say: 'odd steps put the smallest number not yet placed at the left end, and even steps put the alphabetically first word not yet placed at the right end' },
    'ends-w': { seq: j => j % 2 ? ['w', 'min', 'L'] : ['n', 'min', 'R'], say: 'odd steps put the alphabetically first word not yet placed at the left end, and even steps put the smallest number not yet placed at the right end' },
    'ends-d': { seq: j => j % 2 ? ['n', 'max', 'L'] : ['w', 'max', 'R'], say: 'odd steps put the largest number not yet placed at the left end, and even steps put the alphabetically last word not yet placed at the right end' }
  };
  /* A rule name is a base plus an optional change to every number after each step, e.g. "ends+2" or "swap-1". Returns { step(state, j), limit }. */
  function lgRule(name) {
    const mm = /^([a-z-]+?)([+-]\d)?$/.exec(name), base = mm[1], d = mm[2] ? Number(mm[2]) : 0;
    if (base === 'swap') return { name, d, base, limit: 5, step: (st, j) => lgBump(lgMove(st, j - 1, j), d) };
    const b = LG_BASES[base];
    return { name, d, base, limit: 6, step: (st, j) => {
      let l = 0, rr = 0; for (let i = 1; i < j; i++) { if (b.seq(i, st)[2] === 'L') l++; else rr++; }
      const [type, dir, side] = b.seq(j, st), placed = lgPlace(st, l, st.length - 1 - rr, type, dir, side);
      return placed.join(' ') === st.join(' ') ? null : lgBump(placed, d); // nothing to move: the machine has finished
    } };
  }
  const lgSay = rule => (rule.base === 'swap' ? 'in step N the items in places N and N + 1 swap places' : LG_BASES[rule.base].say) + (rule.d ? `, and every number ${rule.d > 0 ? 'goes up' : 'goes down'} by ${Math.abs(rule.d)} after each step` : '');
  /* All the states of the machine: states[0] is the input and states[T] the last that differs from the one before; a no-op ends it. */
  function lgRun(rule, input) {
    const states = [input];
    for (let j = 1; j <= rule.limit; j++) { const nx = rule.step(states[j - 1], j); if (!nx || nx.join(' ') === states[j - 1].join(' ')) break; states.push(nx); }
    return states;
  }
  const LG_LIBRARY = Object.keys(LG_BASES).concat(['swap']).flatMap(b => ['', '+1', '+2', '+3', '-1'].map(d => b + d));
  const lgLine = st => st.join(' ');
  function lgMachineInput(r, kind) {
    const words = shuffle(r, LG_WORDS), nums = shuffle(r, Array.from({ length: 60 }, (_, i) => i + 10)).map(String);
    if (kind === 'numbers') return nums.slice(0, 6);
    if (kind === 'words') return words.slice(0, 6);
    return shuffle(r, [...nums.slice(0, 3), ...words.slice(0, 3)]);
  }
  const MC_KINDS = {
    'mc-sort': { input: 'numbers', rules: { easy: ['asc', 'desc'], medium: ['asc', 'desc', 'asc-r'] } },
    'mc-word': { input: 'words', rules: { easy: ['alpha', 'ralpha'], medium: ['alpha', 'ralpha'] } },
    'mc-wordright': { input: 'words', rules: { medium: ['alpha-r', 'ralpha-r'] } },
    'mc-mixed': { input: 'mixed', rules: { medium: ['nw', 'alt'], hard: ['alt-w', 'wn', 'nw+1', 'alt+1'] } },
    'mc-swap': { input: 'mixed', rules: { hard: ['swap+1', 'swap+2', 'swap-1', 'swap'] } },
    'mc-ends': { input: 'mixed', rules: { advanced: ['ends', 'ends-w', 'ends-d'], expert: ['ends+1', 'ends-w+2', 'ends-d-1'] } },
    'mc-combo': { input: 'mixed', rules: { expert: ['ends+2', 'ends-d+1', 'ends-w+3', 'alt-w+2', 'ends-1'] } }
  };
  const LG_ASK = { easy: ['step', 'at'], medium: ['step', 'last', 'at'], hard: ['step', 'last', 'count', 'at'], advanced: ['last', 'count', 'at', 'step'], expert: ['last', 'count', 'at', 'step'] };
  function lgMachine(r, m) {
    const cfg = MC_KINDS[m.kind], lv = cfg.rules[m.level] ? m.level : Object.keys(cfg.rules).slice(-1)[0];
    for (let tries = 0; tries < 600; tries++) {
      const name = pick(r, cfg.rules[lv]), rule = lgRule(name), input = lgMachineInput(r, cfg.input), states = lgRun(rule, input), T = states.length - 1;
      if (T < 4) continue;
      if (rule.limit === 5 ? T !== 5 : false) continue;
      const shown = ['easy', 'medium'].includes(m.level) ? pick(r, [1, 2]) : 2, ask = pick(r, LG_ASK[m.level]);
      if (ask === 'count' && rule.base === 'swap') continue;
      let N = ask === 'step' || ask === 'at' ? int(r, shown + 1, T) : T;
      if (ask === 'at' && m.level !== 'easy' && T > shown + 1 && N === shown + 1) N = T;
      if (ask === 'step' && m.level === 'easy') N = shown + 1;
      const pos = int(r, 1, 6), answerOf = (st, k) => ask === 'step' ? lgLine(st[Math.min(k, st.length - 1)]) : ask === 'last' ? lgLine(st[st.length - 1]) : ask === 'count' ? String(st.length - 1) : st[Math.min(k, st.length - 1)][pos - 1];
      const ans = answerOf(states, N);
      // The shown steps must not leave a different answer open: every library rule that reproduces them must agree.
      const sameSteps = x => x.length > shown && Array.from({ length: shown }, (_, i) => lgLine(x[i + 1]) === lgLine(states[i + 1])).every(Boolean);
      let clash = false; const wrongRules = [];
      for (const nm of LG_LIBRARY) { const alt = lgRun(lgRule(nm), input); if (sameSteps(alt)) { if (answerOf(alt, N) !== ans) { clash = true; break; } } else wrongRules.push(alt); }
      if (clash) continue;
      // Wrong options: one step early or late, then the answer of a nearby wrong rule (the same rule without its number change, or the opposite order).
      const near = nm => lgRun(lgRule(nm), input), nearNames = [rule.base + (rule.d ? '' : '+1'), rule.base + '+1', rule.base + '-1', { asc: 'desc', desc: 'asc', alpha: 'ralpha', ralpha: 'alpha', 'alpha-r': 'ralpha-r', 'ralpha-r': 'alpha-r', 'asc-r': 'desc-r', 'desc-r': 'asc-r', ends: 'ends-w', 'ends-d': 'ends', 'ends-w': 'ends', nw: 'wn', wn: 'nw', alt: 'alt-w', 'alt-w': 'alt', swap: 'swap' }[rule.base] + (rule.d ? (rule.d > 0 ? '+' : '') + rule.d : '')];
      const wrongs = [ask === 'count' ? String(T + 1) : answerOf(states, N + 1), ask === 'count' ? String(T - 1) : answerOf(states, N - 1), ...nearNames.map(nm => { try { return answerOf(near(nm), N); } catch { return null; } }), ...(ask === 'at' ? [states[N][pos % 6], states[N][(pos + 4) % 6]] : []), ...(ask === 'count' ? [String(T + 2), String(T - 2)] : [])];
      const header = `Input: ${lgLine(input)}\n${Array.from({ length: shown }, (_, i) => `Step ${ROMAN[i]}: ${lgLine(states[i + 1])}`).join('\n')}`;
      const question = { step: `What is step ${ROMAN[N - 1]} of this arrangement?`, last: 'What is the last step of this arrangement? (The machine stops when the rule has no further move to make.)', count: 'How many steps does the machine need to complete the arrangement? (It stops when the rule has no further move to make.)', at: `Which element is in the ${ordinal(pos)} place from the left in step ${ROMAN[N - 1]}?` }[ask];
      const used = ask === 'last' || ask === 'count' ? states.length - 1 : N;
      const steps = [`Compare the input with step I${shown > 1 ? ' and step I with step II' : ''}: ${lgSay(rule)}.`, ...states.slice(shown + 1, used + 1).map((st, i) => `Step ${ROMAN[shown + i]}: ${lgLine(st)}`),
        { step: `So step ${ROMAN[N - 1]} is ${ans}.`, last: `Step ${ROMAN[T - 1]} is the last, because the rule has no further move after it: ${ans}.`, count: `The arrangement is complete after step ${ROMAN[T - 1]}, so ${ans} steps.`, at: `The ${ordinal(pos)} element of step ${ROMAN[N - 1]} is ${ans}.` }[ask]];
      const filler = k => { if (ask === 'count') return String(T + k + 2); if (ask === 'at') return states[N][(pos - 1 + k) % 6]; const b = (ask === 'last' ? states[T] : states[N]).slice(), i = k % 5, j = (k + 2) % 6; [b[i], b[j]] = [b[j], b[i]]; return lgLine(b); };
      return textual(r, m, `A machine rearranges a line of ${cfg.input === 'numbers' ? 'numbers' : cfg.input === 'words' ? 'words' : 'words and numbers'} by the same rule at every step.\n${header}\n${question}`, ans, wrongs.filter(w => w != null && w !== ans), filler,
        { inputs: { rule: name, input, shown, ask, step: N, position: pos }, value: ask === 'count' ? T : null, steps, tip: 'Compare the input with step I, then step I with step II: name what moved and what changed in every step (such as every number going up). Test your rule on the next step before you trust it.' });
    }
    throw new Error('No machine puzzle found for ' + m.kind);
  }
  for (const k of Object.keys(MC_KINDS)) B[k] = (r, m) => lgMachine(r, { ...m, kind: k });
  /* -- Non-verbal reasoning: figure series and odd figure out. A frame is { cells: [{ shape, pos 0-8 on a 3×3 grid, rot, fill }], alt }. -- */
  const LG_POS = ['top left', 'top centre', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom centre', 'bottom right'];
  const LG_BORDER = [0, 1, 2, 5, 8, 7, 6, 3], LG_DIRS = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'], LG_FILL = { none: 'outlined', solid: 'solid', half: 'half-shaded' };
  const lgDirectional = shape => shape === 'arrow' || shape === 'triangle';
  const lgCell = (shape, pos, rot = 0, fill = 'none') => ({ shape, pos, rot: lgDirectional(shape) ? ((rot % 360) + 360) % 360 : 0, fill });
  const lgAlt = cells => cells.length ? cap(cells.slice().sort((a, b) => a.pos - b.pos).map(c => `${c.shape === 'dot' ? 'small dot' : LG_FILL[c.fill] + ' ' + c.shape}${lgDirectional(c.shape) ? ' pointing ' + LG_DIRS[c.rot / 45] : ''} in the ${LG_POS[c.pos]}`).join('; ')) : 'An empty frame';
  const lgFrame = cells => ({ cells, alt: lgAlt(cells) });
  const lgBorder = (start, step) => LG_BORDER[(((start + step) % 8) + 8) % 8];
  /* The properties in which two frames differ: 'count' when the number of shapes differs, otherwise "cell:property". */
  function lgFigDiff(a, b) {
    if (a.length !== b.length) return ['count'];
    const out = []; a.forEach((c, i) => { for (const k of ['shape', 'pos', 'rot', 'fill']) if (c[k] !== b[i][k]) out.push(i + ':' + k); });
    return out;
  }
  /* Builds the question from the shown frames, the true next frame and wrong candidates (each must differ from it in exactly one property). */
  function lgSeriesQ(r, m, spec) {
    const sig = c => JSON.stringify(c), used = new Set([sig(spec.correct)]), picked = [], clean = c => new Set(c.map(x => x.pos)).size === c.length;
    if (!clean(spec.correct) || !spec.frames.every(clean)) return null;
    for (const w of spec.wrongs) if (picked.length < 3 && clean(w) && !used.has(sig(w)) && lgFigDiff(spec.correct, w).length === 1) { used.add(sig(w)); picked.push(w); }
    if (picked.length < 3) return null;
    const order = shuffle(r, [spec.correct, ...picked]), idx = order.indexOf(spec.correct), letter = 'ABCD'[idx];
    return fixedChoice(m, 'Which figure comes next in the series? (The ? marks the missing figure.)', ['A', 'B', 'C', 'D'], idx, {
      figure: { kind: 'series', frames: spec.frames.map(lgFrame), answers: order.map(lgFrame) }, idExtra: sig([spec.frames, order]), inputs: spec.inputs,
      steps: [...spec.steps, `So the next figure is ${letter}: ${lgAlt(spec.correct).toLowerCase()}.`], tip: spec.tip });
  }
  const lgSeries = (build) => (r, m) => { for (let t = 0; t < 200; t++) { const q = build(r, m); if (q) return q; } throw new Error('No figure series found'); };
  const lgTurn = (s, dir) => `${Math.abs(s)}° ${dir * s > 0 ? 'clockwise' : 'anticlockwise'}`;
  B['fig-rotate'] = lgSeries((r, m) => {
    const pos = pick(r, [4, 4, 0, 2, 6, 8]), dir = pick(r, [1, -1]), s = pick(r, [45, 90]), rot0 = pick(r, [0, 45, 90, 135, 180, 225, 270, 315]), at = i => [lgCell('arrow', pos, rot0 + dir * s * i)];
    return lgSeriesQ(r, m, { frames: [0, 1, 2].map(at), correct: at(3), wrongs: [at(2), at(4), [lgCell('arrow', pos, rot0 - dir * s * 3)], at(5)],
      inputs: { rule: 'rotate', pos, rot0, step: dir * s, shown: 3 }, steps: [`The arrow turns ${lgTurn(s, dir)} from one figure to the next (${[0, 1, 2].map(i => LG_DIRS[at(i)[0].rot / 45]).join(' → ')}).`, `Turning ${s}° more makes it point ${LG_DIRS[at(3)[0].rot / 45]}.`],
      tip: 'Measure the turn between the first two figures, check it against the second and third, then turn once more. Wrong options usually stop turning, turn twice, or turn the other way.' });
  });
  B['fig-orbit'] = lgSeries((r, m) => {
    const k = pick(r, [1, 2]), dir = pick(r, [1, -1]), b0 = int(r, 0, 7), at = (i, kk = k, dd = dir) => [lgCell('square', 4), lgCell('dot', lgBorder(b0, dd * kk * i), 0, 'solid')];
    return lgSeriesQ(r, m, { frames: [0, 1, 2, 3].map(i => at(i)), correct: at(4), wrongs: [at(3), at(4, k === 1 ? 2 : 1), at(4, k, -dir), [lgCell('square', 0), at(4)[1]]],
      inputs: { rule: 'orbit', start: b0, speed: dir * k, shown: 4 }, steps: [`The square in the centre never changes. The dot moves ${k} place${k > 1 ? 's' : ''} ${dir > 0 ? 'clockwise' : 'anticlockwise'} round the 8 outer squares each time.`, `From the ${LG_POS[at(3)[1].pos]} it moves ${k} more, to the ${LG_POS[at(4)[1].pos]}.`],
      tip: 'Number the 8 outer squares round the frame, note how many places the dot moves each time and in which direction, then move it once more. Ignore the parts that never change.' });
  });
  B['fig-count'] = lgSeries((r, m) => {
    const shape = pick(r, ['circle', 'square', 'star', 'triangle']), fill = pick(r, ['none', 'solid']), path = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8]), cells = c => path.slice(0, c).map(p => lgCell(shape, p, 0, fill));
    const other = [0, 1, 2, 3, 4, 5, 6, 7, 8].find(p => !path.slice(0, 4).includes(p)), alt4 = cells(4), moved = alt4.map((c, i) => i === 3 ? lgCell(shape, other, 0, fill) : c), swapShape = alt4.map((c, i) => i === 3 ? lgCell(shape === 'circle' ? 'square' : 'circle', c.pos, 0, fill) : c);
    return lgSeriesQ(r, m, { frames: [1, 2, 3].map(cells), correct: alt4, wrongs: [cells(3), cells(5), moved, swapShape],
      inputs: { rule: 'count', shape, fill, path: path.slice(0, 6), shown: 3 }, steps: [`Each figure has one more ${shape} than the one before (1, 2, 3 …), and the new one is added in a new square while the old ones stay put.`, `So the next figure has 4 ${shape}s, the new one in the ${LG_POS[path[3]]}.`],
      tip: 'Count the shapes in each figure and note which square each new shape joins. The answer must have the next count and the new shape in its new square.' });
  });
  B['fig-rotfill'] = lgSeries((r, m) => {
    const shape = pick(r, ['arrow', 'triangle']), pos = pick(r, [4, 4, 1, 3, 5, 7]), dir = pick(r, [1, -1]), s = pick(r, [45, 90]), rot0 = pick(r, [0, 45, 90, 135, 180, 225, 270, 315]), f0 = pick(r, ['solid', 'none']), flip = f => f === 'solid' ? 'none' : 'solid';
    const at = (i, fill = (i % 2 ? flip(f0) : f0)) => [lgCell(shape, pos, rot0 + dir * s * i, fill)], other = [0, 2, 6, 8].find(p => p !== pos);
    return lgSeriesQ(r, m, { frames: [0, 1, 2, 3].map(i => at(i)), correct: at(4), wrongs: [at(3, at(4)[0].fill), at(4, at(3)[0].fill), [lgCell(shape, other, rot0 + dir * s * 4, at(4)[0].fill)], at(5, at(4)[0].fill)],
      inputs: { rule: 'rotfill', shape, pos, rot0, step: dir * s, fill0: f0, shown: 4 }, steps: [`Two things change together. Turn: the ${shape} turns ${lgTurn(s, dir)} each time. Fill: it alternates between solid and outlined.`, `Figure 4 is ${LG_FILL[at(3)[0].fill]}, so the next is ${LG_FILL[at(4)[0].fill]}, and it points ${LG_DIRS[at(4)[0].rot / 45]}.`],
      tip: 'Check each property on its own: first the turn, then the fill. A wrong option usually gets one right and the other wrong, so test both before you choose.' });
  });
  B['fig-speeds'] = lgSeries((r, m) => {
    const a0 = int(r, 0, 7), b0 = int(r, 0, 7), da = pick(r, [1, -1]), db = pick(r, [1, -1]), at = (i, sa = da, sb = 2 * db, ia = i, ib = i) => [lgCell('dot', lgBorder(a0, sa * ia), 0, 'solid'), lgCell('square', lgBorder(b0, sb * ib), 0, 'none')];
    if ([0, 1, 2, 3, 4].some(i => at(i)[0].pos === at(i)[1].pos)) return null;
    return lgSeriesQ(r, m, { frames: [0, 1, 2, 3].map(i => at(i)), correct: at(4), wrongs: [at(4, da, 2 * db, 3, 4), at(4, 2 * da, 2 * db), at(4, da, 2 * db, 4, 3), at(4, da, db), at(4, da, -2 * db)],
      inputs: { rule: 'speeds', dotStart: a0, dotSpeed: da, squareStart: b0, squareSpeed: 2 * db, shown: 4 }, steps: [`Two things move round the 8 outer squares at different speeds. The dot moves 1 place ${da > 0 ? 'clockwise' : 'anticlockwise'} each time; the square moves 2 places ${db > 0 ? 'clockwise' : 'anticlockwise'}.`, `After figure 4 the dot goes from the ${LG_POS[at(3)[0].pos]} to the ${LG_POS[at(4)[0].pos]} and the square from the ${LG_POS[at(3)[1].pos]} to the ${LG_POS[at(4)[1].pos]}.`],
      tip: 'Follow one object at a time. Count how many outer squares each moves between figures (the two speeds differ), then apply both moves to the last figure.' });
  });
  B['fig-three'] = lgSeries((r, m) => {
    const dp = pick(r, [1, -1]), p0 = int(r, 0, 7), dr = pick(r, [1, -1]) * pick(r, [45, 90]), rot0 = pick(r, [0, 90, 180, 270]), FILLS = ['none', 'half', 'solid'], f0 = int(r, 0, 2), at = (i, ip = i, ir = i, iff = i) => [lgCell('triangle', lgBorder(p0, dp * ip), rot0 + dr * ir, FILLS[(f0 + iff) % 3])];
    return lgSeriesQ(r, m, { frames: [0, 1, 2, 3, 4].map(i => at(i)), correct: at(5), wrongs: [at(5, 4), at(5, 5, 4), at(5, 5, 5, 4), at(5, 5, 5, 6), at(5, 6)],
      inputs: { rule: 'three', posStart: p0, posStep: dp, rot0, rotStep: dr, fill0: f0, shown: 5 }, steps: [`Three things change together. Position: the triangle moves 1 place ${dp > 0 ? 'clockwise' : 'anticlockwise'} round the 8 outer squares. Turn: it turns ${lgTurn(Math.abs(dr), dr > 0 ? 1 : -1)} each time. Fill: outlined → half-shaded → solid, then repeating.`,
        `Figure 5 is in the ${LG_POS[at(4)[0].pos]}, pointing ${LG_DIRS[at(4)[0].rot / 45]}, ${LG_FILL[at(4)[0].fill]}; one step further it is in the ${LG_POS[at(5)[0].pos]}, pointing ${LG_DIRS[at(5)[0].rot / 45]}, ${LG_FILL[at(5)[0].fill]}.`],
      tip: 'Write one line per property (position, turn, fill) and extend each by one figure. Each wrong option gets exactly one property wrong, so check all three before choosing.' });
  });
  /* Odd figure out: four figures follow a rule and one breaks it. */
  const LG_SHAPES = ['circle', 'square', 'star', 'triangle'];
  const lgRandCells = (r, k, shapes, fills, avoid = []) => shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(p => !avoid.includes(p))).slice(0, k).map(p => { const s = pick(r, shapes); return lgCell(s, p, pick(r, [0, 90, 180, 270]), pick(r, fills)); });
  const LG_ODD = {
    shape: { say: p => `every shape is a ${p.S}`, test: (c, p) => c.length > 0 && c.every(x => x.shape === p.S), level: 'easy',
      pick: r => { const [S, T] = shuffle(r, LG_SHAPES), fill = pick(r, ['none', 'solid']); return { p: { S }, good: () => lgRandCells(r, int(r, 2, 3), [S], [fill]), bad: () => lgRandCells(r, int(r, 2, 3), [T], [fill]), why: `figure {odd} is made of ${T}s` }; } },
    count: { say: p => `each figure has exactly ${p.K} shapes`, test: (c, p) => c.length === p.K, level: 'medium',
      pick: r => { const K = int(r, 2, 4), alt = pick(r, [K + 1, K - 1]); return { p: { K }, good: () => lgRandCells(r, K, LG_SHAPES, ['none', 'solid']), bad: () => lgRandCells(r, alt, LG_SHAPES, ['none', 'solid']), why: `figure {odd} has ${alt} shapes, not ${K}` }; } },
    balance: { say: () => 'each figure has as many solid shapes as outlined ones', test: c => c.filter(x => x.fill === 'solid').length === c.filter(x => x.fill === 'none').length, level: 'hard',
      pick: r => { const mk = n => { const cs = lgRandCells(r, 4, LG_SHAPES, ['none']); cs.forEach((x, i) => { if (i < n) x.fill = 'solid'; }); return cs; }, odd = pick(r, [1, 3]); return { p: {}, good: () => mk(2), bad: () => mk(odd), why: `figure {odd} has ${odd} solid and ${4 - odd} outlined shapes` }; } },
    both: { say: () => 'each figure has 3 shapes and exactly one of them is solid', test: c => c.length === 3 && c.filter(x => x.fill === 'solid').length === 1, level: 'advanced',
      pick: r => { const mk = (n, solid) => { const cs = lgRandCells(r, n, LG_SHAPES, ['none']); cs.forEach((x, i) => { if (i < solid) x.fill = 'solid'; }); return cs; }, variant = pick(r, [['4 shapes, one solid', 4, 1], ['3 shapes, two solid', 3, 2], ['3 shapes, none solid', 3, 0]]); return { p: {}, good: () => mk(3, 1), bad: () => mk(variant[1], variant[2]), why: `figure {odd} has ${variant[0]}` }; } },
    mirror: { say: () => 'the left half is a mirror image of the right half (same shape and fill in the matching square)', level: 'expert',
      test: c => c.every(x => c.some(y => y.pos === ((x.pos / 3 | 0) * 3 + 2 - x.pos % 3) && y.shape === x.shape && y.fill === x.fill)),
      pick: r => { const sh = ['circle', 'square', 'star'], mirror = p => (p / 3 | 0) * 3 + 2 - p % 3;
        const sym = () => { const left = shuffle(r, [0, 3, 6]).slice(0, int(r, 1, 3)), cs = []; for (const p of left) { const s = pick(r, sh), f = pick(r, ['none', 'solid']); cs.push(lgCell(s, p, 0, f), lgCell(s, mirror(p), 0, f)); } if (r() < 0.6) cs.push(lgCell(pick(r, sh), pick(r, [1, 4, 7]), 0, pick(r, ['none', 'solid']))); return cs; };
        const variant = pick(r, ['fill', 'shape']);
        return { p: {}, good: sym, bad: () => { const cs = sym(), i = cs.findIndex(c => c.pos % 3 === 2); if (variant === 'fill') cs[i] = lgCell(cs[i].shape, cs[i].pos, 0, cs[i].fill === 'solid' ? 'none' : 'solid'); else cs[i] = lgCell(sh.find(s => s !== cs[i].shape), cs[i].pos, 0, cs[i].fill); return cs; }, why: `figure {odd} has a right-hand ${variant} that does not match its left-hand twin` }; } }
  };
  const lgOdd = (key) => (r, m) => {
    const spec = LG_ODD[key];
    for (let t = 0; t < 300; t++) {
      const s = spec.pick(r), oddAt = int(r, 0, 4), frames = Array.from({ length: 5 }, (_, i) => i === oddAt ? s.bad() : s.good());
      if (frames.filter(f => spec.test(f, s.p)).length !== 4 || spec.test(frames[oddAt], s.p) || new Set(frames.map(f => JSON.stringify(f.slice().sort((a, b) => a.pos - b.pos)))).size < 5) continue;
      const letter = 'ABCDE'[oddAt], rule = spec.say(s.p);
      return fixedChoice(m, 'Four of the five figures follow one rule. Which figure is the odd one out?', ['A', 'B', 'C', 'D', 'E'], oddAt, {
        figure: { kind: 'odd', frames: frames.map(lgFrame), answers: null }, idExtra: JSON.stringify(frames), inputs: { rule: key, params: s.p, frames },
        steps: [`In the other four figures, ${rule}.`, `${cap(s.why.replace('{odd}', letter))}, so ${letter} is the odd one out.`], tip: 'Look for what the four figures share (shape, number, fill, balance, symmetry), not what makes each one look different. Test the rule on all five.' });
    }
    throw new Error('No odd-figure puzzle found');
  };
  B['fig-odd-shape'] = lgOdd('shape'); B['fig-odd-count'] = lgOdd('count'); B['fig-odd-balance'] = lgOdd('balance'); B['fig-odd-both'] = lgOdd('both'); B['fig-odd-mirror'] = lgOdd('mirror');
  /* -- Attention to detail: an original list against a copy with controlled copying errors -- */
  const DT_FIRST = ['Meera', 'Rohan', 'Kavya', 'Imran', 'Anita', 'Suresh', 'Divya', 'Harish', 'Farhan', 'Nisha', 'Arjun', 'Pooja', 'Vikram', 'Tanvi', 'Manoj', 'Sneha', 'Gautam', 'Rekha'];
  const DT_LAST = ['Nair', 'Iyer', 'Reddy', 'Sharma', 'Khan', 'Patel', 'Menon', 'Das', 'Rao', 'Gupta', 'Joshi', 'Bose', 'Singh', 'Pillai', 'Mehta', 'Kulkarni'];
  const DT_STATES = ['KA', 'TN', 'MH', 'DL', 'KL', 'AP', 'TS', 'GJ', 'RJ', 'UP'], DT_LETTERS = 'ABCDEFGHJKMNPRSTUVWXYZ', DT_DOMAINS = ['mailbox.in', 'postmail.co.in', 'netpost.com', 'inbox.org.in'];
  const dtDigits = (r, n, first = 0) => Array.from({ length: n }, (_, i) => int(r, i === 0 ? Math.max(first, 0) : 0, 9)).join('');
  const DT_MAKERS = {
    pin: r => `${pick(r, DT_FIRST)} ${pick(r, DT_LAST)}, ${int(r, 1, 8)}${dtDigits(r, 5)}`,
    account: r => `${dtDigits(r, 4, 1)} ${dtDigits(r, 4)} ${dtDigits(r, 4)}`,
    invoice: r => `INV-${dtDigits(r, 5, 1)} ₹${fmt(int(r, 1200, 98999), 0)}.${pick(r, ['25', '50', '75', '80', '40', '95', '15'])}`,
    vehicle: r => `${pick(r, DT_STATES)} ${String(int(r, 1, 69)).padStart(2, '0')} ${pick(r, [...DT_LETTERS])}${pick(r, [...DT_LETTERS])} ${int(r, 1000, 9999)}`,
    email: r => `${pick(r, DT_FIRST).toLowerCase()}.${pick(r, DT_LAST).toLowerCase()}${r() < 0.5 ? int(r, 21, 98) : ''}@${pick(r, DT_DOMAINS)}`
  };
  const DT_THINGS = { pin: 'name and PIN code', account: 'account number', invoice: 'invoice number and amount', vehicle: 'vehicle registration number', email: 'email ID' };
  /* Characters the site font could blur: never changed, doubled or dropped, and no change may turn one into another of its look-alikes. */
  const DT_BLUR = 'IlOo|', isDigit = c => c >= '0' && c <= '9', isLetter = c => /[A-Za-z]/.test(c);
  const dtLookalike = (a, b) => [['O', '0'], ['o', '0'], ['l', '1'], ['I', '1'], ['I', 'l'], ['O', 'Q']].some(([x, y]) => (a === x && b === y) || (a === y && b === x));
  /* Each copying error returns { s, text } or null when it does not apply to this record. */
  const DT_ERRORS = {
    transpose: (r, s, inner) => { const at = []; for (let i = inner ? 1 : 0; i < s.length - (inner ? 2 : 1); i++) if (isDigit(s[i]) && isDigit(s[i + 1]) && s[i] !== s[i + 1]) at.push(i); if (!at.length) return null; const i = pick(r, at); return { s: s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2), text: `two digits swapped (${s[i]}${s[i + 1]} became ${s[i + 1]}${s[i]})` }; },
    digit: (r, s, inner) => { const at = [...s].map((c, i) => isDigit(c) && !(inner && (i === 0 || i === s.length - 1)) ? i : -1).filter(i => i >= 0); if (!at.length) return null; const i = pick(r, at), d = pick(r, [...'0123456789'].filter(x => x !== s[i] && !dtLookalike(x, s[i]) && !(i === 0 && x === '0'))); return { s: s.slice(0, i) + d + s.slice(i + 1), text: `one digit changed (${s[i]} became ${d})` }; },
    letter: (r, s, inner) => { const at = [...s].map((c, i) => isLetter(c) && !DT_BLUR.includes(c) && !(inner && (i === 0 || i === s.length - 1)) ? i : -1).filter(i => i >= 0); if (!at.length) return null; const i = pick(r, at), pool = s[i] === s[i].toUpperCase() ? 'ABCDEFGHJKMNPRSTUVWXYZ' : 'abcdefghjkmnprstuvwxyz', d = pick(r, [...pool].filter(x => x !== s[i] && !dtLookalike(x, s[i]))); return { s: s.slice(0, i) + d + s.slice(i + 1), text: `one letter changed (${s[i]} became ${d})` }; },
    double: (r, s) => { const at = [...s].map((c, i) => (isLetter(c) || isDigit(c)) && !DT_BLUR.includes(c) && c !== '1' && c !== 'i' && c !== 'j' && s[i + 1] !== c ? i : -1).filter(i => i >= 0); if (!at.length) return null; const i = pick(r, at); return { s: s.slice(0, i + 1) + s[i] + s.slice(i + 1), text: `a character doubled (${s[i]}${s[i]})` }; },
    drop: (r, s, inner) => { const at = [...s].map((c, i) => (isLetter(c) || isDigit(c)) && !DT_BLUR.includes(c) && c !== '1' && c !== 'i' && c !== 'j' && s[i + 1] !== c && s[i - 1] !== c && !(inner && (i === 0 || i === s.length - 1)) ? i : -1).filter(i => i >= 0); if (!at.length) return null; const i = pick(r, at); return { s: s.slice(0, i) + s.slice(i + 1), text: `a character dropped (${s[i]})` }; },
    decimal: (r, s) => { const m = /\.(\d)(\d)$/.exec(s); if (!m) return null; const nd = m[1] !== m[2] && r() < 0.5 ? m[2] + m[1] : m[1] + pick(r, [...'0123456789'].filter(x => x !== m[2])); if (nd === m[1] + m[2]) return null; return { s: s.slice(0, s.length - 2) + nd, text: `the paise changed (.${m[1]}${m[2]} became .${nd})` }; }
  };
  const DT_LEVEL = {
    easy: { rows: 5, types: ['pin', 'vehicle'], errors: ['digit', 'letter', 'drop'], inner: false },
    medium: { rows: 6, types: ['pin', 'vehicle', 'invoice'], errors: ['digit', 'transpose', 'double', 'letter', 'drop'], inner: false },
    hard: { rows: 7, types: ['pin', 'account', 'invoice', 'vehicle', 'email'], errors: ['transpose', 'digit', 'double', 'drop', 'decimal', 'letter'], inner: true },
    advanced: { rows: 8, types: ['account', 'invoice', 'email', 'vehicle'], errors: ['transpose', 'digit', 'double', 'drop', 'decimal', 'letter'], inner: true },
    expert: { rows: 8, types: ['account', 'invoice', 'email', 'vehicle'], errors: ['transpose', 'digit', 'double', 'drop', 'decimal', 'letter'], inner: true }
  };
  function dtEdit(a, b) { // edit distance, used to say how far a copy is from its original
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  /* Builds the lists: `bad` maps a row to how many copying errors it gets (1 or 2). */
  function dtLists(r, level, nBad, twoRow) {
    const cfg = DT_LEVEL[level], type = pick(r, cfg.types), originals = new Set();
    while (originals.size < cfg.rows) originals.add(DT_MAKERS[type](r));
    const orig = [...originals], bad = shuffle(r, orig.map((_, i) => i)).slice(0, nBad), notes = {}, copy = orig.slice();
    for (const [k, i] of bad.entries()) {
      const want = twoRow && k === 0 ? 2 : 1;
      for (let tries = 0; tries < 60; tries++) {
        let cur = orig[i]; const used = [], said = [];
        for (let e = 0; e < want; e++) { const kind = pick(r, cfg.errors.filter(x => !used.includes(x))), res = DT_ERRORS[kind](r, cur, cfg.inner); if (!res) break; cur = res.s; used.push(kind); said.push(res.text); }
        if (used.length === want && cur !== orig[i] && (want === 1 ? dtEdit(orig[i], cur) >= 1 : dtEdit(orig[i], cur) >= 2)) { copy[i] = cur; notes[i] = said; break; }
      }
      if (copy[i] === orig[i]) return null;
    }
    return { type, orig, copy, bad: bad.sort((a, b) => a - b), notes };
  }
  const dtRows = (n, set) => set.map(i => i + 1).join(', ');
  function lgDetail(kind) {
    return (r, m) => {
      const lv = DT_LEVEL[m.level] ? m.level : 'hard', n = DT_LEVEL[lv].rows;
      for (let tries = 0; tries < 200; tries++) {
        const nBad = kind === 'which' ? 1 : kind === 'most' ? int(r, 3, 4) : lv === 'easy' ? int(r, 1, 2) : lv === 'medium' ? int(r, 2, 3) : int(r, 2, 4);
        const L = dtLists(r, lv, nBad, kind === 'most'); if (!L) continue;
        const dist = L.orig.map((o, i) => dtEdit(o, L.copy[i])), differing = L.orig.map((o, i) => o !== L.copy[i] ? i : -1).filter(i => i >= 0), matching = L.orig.map((_, i) => i).filter(i => !differing.includes(i));
        const rows = L.orig.map((o, i) => [`${i + 1}. ${o}`, `${i + 1}. ${L.copy[i]}`]), table = { title: `Records for ${DT_THINGS[L.type]}s: original list and copy`, columns: ['Original', 'Copy'], rows };
        const intro = `Compare the copy with the original, row by row.`, details = differing.map(i => `Row ${i + 1}: ${L.notes[i].join(' and ')}.`);
        const common = { table, idExtra: JSON.stringify(rows), tip: 'Compare in a fixed order: length first, then digit by digit, then letters. Re-check the last characters of every row, and do not stop at the first difference you find.' };
        if (kind === 'count') {
          const k = differing.length, sum = dist.reduce((x, y) => x + y, 0);
          return textual(r, m, `${intro} In how many rows does the copy differ from the original?`, String(k), lgPositive([k - 1, k + 1, sum !== k ? sum : null, n - k, k + 2], k).filter(v => Number(v) <= n + 3), j => String(k + j), { ...common, inputs: { rows: n, kind }, value: k, steps: [...details, `${k} row${k > 1 ? 's' : ''} differ: ${dtRows(n, differing)}.`] });
        }
        if (kind === 'which') {
          const k = differing[0], opts = shuffle(r, L.orig.map((_, i) => i).filter(i => i !== k));
          return textual(r, m, `${intro} Which row of the copy differs from the original?`, `Row ${k + 1}`, [k > 0 ? k : null, k < n - 1 ? k + 2 : null].filter(x => x != null).map(x => `Row ${x}`).concat(opts.map(i => `Row ${i + 1}`)), j => `Row ${j}`, { ...common, inputs: { rows: n, kind }, value: k + 1, steps: [...details, `Only row ${k + 1} differs.`] });
        }
        if (kind === 'match') {
          const sets = [matching, differing, matching.concat(differing.slice(0, 1)).sort((a, b) => a - b), matching.slice(1), matching.filter((_, i) => i !== matching.length - 1).concat(differing.slice(-1)).sort((a, b) => a - b)].map(x => dtRows(n, x)).filter(x => x);
          return textual(r, m, `${intro} Which rows of the copy match the original exactly?`, dtRows(n, matching), sets, j => dtRows(n, matching.length > j ? matching.slice(0, matching.length - j) : [...matching, j]), { ...common, inputs: { rows: n, kind }, steps: [...details, `The other rows are identical, so the rows that match exactly are ${dtRows(n, matching)}.`] });
        }
        const top = Math.max(...dist), best = dist.map((d, i) => d === top ? i : -1).filter(i => i >= 0);
        if (best.length !== 1) continue;
        const k = best[0], others = differing.filter(i => i !== k);
        return textual(r, m, `${intro} Which row of the copy has the most wrong characters?`, `Row ${k + 1}`, others.map(i => `Row ${i + 1}`), j => `Row ${j}`, { ...common, inputs: { rows: n, kind }, value: k + 1, steps: [...details, `Row ${k + 1} has two errors (${top} characters out), more than any other row.`] });
      }
      throw new Error('No detail question found');
    };
  }
  B['det-count'] = lgDetail('count'); B['det-which'] = lgDetail('which'); B['det-match'] = lgDetail('match'); B['det-most'] = lgDetail('most');
  /* lg-sentinel */

  /* ---------- Pseudocode ---------- */
  /* One notation, shown to students on the practice screen and in the test brief (see NOTATION). Every program is built as a small
     tree (statements and expressions as nested arrays). The code text is drawn from that tree by cdRender and the answer comes from
     running the same tree with cdRun. Wrong options come from running mutated copies of the tree that model a real slip (an
     off-by-one bound, real division, ^ read as a power, a function changing the caller's variable, ...), so each wrong option
     carries a named reason in inputs.mistakes. tests/aptitude-code.test.cjs checks the displayed text with an independent interpreter. */
  const CD_NOTATION = {
    code: ['Integer a, b, n', 'Set a = 5, b = 3', 'if (a > b && b != 0)', '    a = a mod b', 'else', '    a = a + 1', 'End if',
      'for (each i from 1 to n)        // includes both ends; "step 2" may follow', '    ...', 'End for', 'while (n > 0)', '    ...', 'End while',
      'Function f(Integer x)', '    if (x <= 1)', '        return 1', '    End if', '    return x * f(x - 1)', 'End Function', 'Print a                          // several Print lines print in order, separated by spaces'],
    notes: [
      '= assigns and == compares. Indentation is four spaces. Lines are numbered 1, 2, 3 … from the top.',
      '/ between integers is integer division: it drops the remainder (all numbers here are 0 or more). mod is the remainder.',
      '^ is bitwise XOR, not a power. & is bitwise AND, | is bitwise OR, << and >> shift bits. && , || and ! are logical and stop as soon as the answer is known.',
      'Order of evaluation, highest first: !, then * / mod, then + -, then << >>, then < <= > >=, then == !=, then &, ^, |, then &&, then ||. Brackets come first.',
      'for (each i from 1 to n) runs for i = 1, 2, … n, both ends included. A step may follow, and a negative step counts down: for (each i from 9 to 1 step -2).',
      'Arrays are written Integer arr[5] = {3, 1, 4, 1, 5}. The first index is 0, so arr[0] is 3.',
      'Parameters are passed by value: the function gets a copy, so changing a parameter does not change the caller’s variable.',
      'A name that is not a parameter or a local Integer inside a function is the global variable of that name. Function definitions run only when called; the program starts at the first line outside any function.'
    ]
  };
  const CD_PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '<=': 7, '>': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, mod: 10 };
  const CD_BITS = new Set(['|', '^', '&', '<<', '>>']), CD_CMP = ['<', '<=', '>', '>=', '==', '!='];
  const cdBin = e => Array.isArray(e) && CD_PREC[e[0]] !== undefined;
  /* Brackets are printed when the child binds looser than its parent, or when bitwise operators mix with a different operator (clearer for students). */
  const cdParen = (op, c, side) => cdBin(c) && (CD_PREC[c[0]] < CD_PREC[op] + (side === 2 ? 1 : 0) || (c[0] !== op && (CD_BITS.has(op) || CD_BITS.has(c[0]))));
  function cdExpr(e) {
    if (typeof e === 'number') return String(e);
    if (typeof e === 'string') return e;
    if (e[0] === '!') return '!' + (cdBin(e[1]) ? `(${cdExpr(e[1])})` : cdExpr(e[1]));
    if (e[0] === 'idx') return `${e[1]}[${cdExpr(e[2])}]`;
    if (e[0] === 'call') return `${e[1]}(${e[2].map(cdExpr).join(', ')})`;
    const side = (c, k) => cdParen(e[0], c, k) ? `(${cdExpr(c)})` : cdExpr(c);
    return `${side(e[1], 1)} ${e[0]} ${side(e[2], 2)}`;
  }
  /* The code text, one entry per line, and the line number of each statement. */
  function cdRender(prog) {
    const lines = [], at = new Map();
    const put = (text, d, s) => { lines.push('    '.repeat(d) + text); if (s) at.set(s, lines.length); };
    const block = (b, d) => b.forEach(s => stmt(s, d));
    function stmt(s, d) {
      switch (s[0]) {
        case 'int': put('Integer ' + s[1].join(', '), d, s); break;
        case 'arr': put(`Integer ${s[1]}[${s[2]}] = {${s[3].join(', ')}}`, d, s); break;
        case 'init': put('Set ' + s[1].map(([v, n]) => `${v} = ${n}`).join(', '), d, s); break;
        case 'set': put(`${s[1]} = ${cdExpr(s[2])}`, d, s); break;
        case 'aset': put(`${s[1]}[${cdExpr(s[2])}] = ${cdExpr(s[3])}`, d, s); break;
        case 'print': put('Print ' + cdExpr(s[1]), d, s); break;
        case 'ret': put('return ' + cdExpr(s[1]), d, s); break;
        case 'brk': put('break', d, s); break;
        case 'cont': put('continue', d, s); break;
        case 'callst': put(cdExpr(['call', s[1], s[2]]), d, s); break;
        case 'if': put(`if (${cdExpr(s[1])})`, d, s); block(s[2], d + 1); if (s[3] && s[3].length) { put('else', d); block(s[3], d + 1); } put('End if', d); break;
        case 'for': put(`for (each ${s[1]} from ${cdExpr(s[2])} to ${cdExpr(s[3])}${s[4] !== 1 ? ' step ' + s[4] : ''})`, d, s); block(s[5], d + 1); put('End for', d); break;
        case 'while': put(`while (${cdExpr(s[1])})`, d, s); block(s[2], d + 1); put('End while', d); break;
        case 'fn': put(`Function ${s[1]}(${s[2].map(p => 'Integer ' + p).join(', ')})`, d, s); block(s[3], d + 1); put('End Function', d); break;
        default: throw new Error('Unknown statement ' + s[0]);
      }
    }
    block(prog, 0);
    return { lines, at };
  }
  /* Runs a program. Options switch on a mistake: realDiv, xorPow, byRef (parameters write back to the caller), noShort (&& and || evaluate both sides). */
  function cdRun(prog, o = {}) {
    const fns = {}, G = {}, arrays = {}, out = [], calls = {}, hits = {}, trace = [], { at } = cdRender(prog);
    let steps = 0, depth = 0, neg = false, big = false, loops = 0, blk = 0, prev = {};
    prog.forEach(s => { if (s[0] === 'fn') fns[s[1]] = s; });
    const fail = msg => { throw new Error(msg); };
    const note = v => { if (v < 0) neg = true; if (Math.abs(v) > 9999) big = true; return v; };
    const look = (F, n) => F && n in F ? F[n] : n in G ? G[n] : fail('undefined ' + n);
    const put = (F, n, v) => { if (F && n in F) F[n] = v; else G[n] = v; };
    const show = v => cdNum(v);
    const snap = () => { const s = {}; for (const k of Object.keys(G)) s[k] = show(G[k]); for (const k of Object.keys(arrays)) s[k] = '[' + arrays[k].join(', ') + ']'; return s; };
    const changed = skip => { const s = snap(), list = Object.keys(s).filter(k => k !== skip && prev[k] !== s[k]).map(k => `${k} = ${s[k]}`); prev = s; return list.join(', ') || 'no change'; };
    function ev(e, F) {
      if (++steps > 40000) fail('steps');
      if (typeof e === 'number') return e;
      if (typeof e === 'string') return look(F, e);
      const op = e[0];
      if (op === 'idx') { const a = arrays[e[1]], i = ev(e[2], F); if (!a || !Number.isInteger(i) || i < 0 || i >= a.length) fail('index'); return a[i]; }
      if (op === 'call') return call(e[1], e[2], F);
      if (op === '!') return ev(e[1], F) ? 0 : 1;
      if (op === '&&') { const l = ev(e[1], F); if (o.noShort) { const rr = ev(e[2], F); return l && rr ? 1 : 0; } return l ? (ev(e[2], F) ? 1 : 0) : 0; }
      if (op === '||') { const l = ev(e[1], F); if (o.noShort) { const rr = ev(e[2], F); return l || rr ? 1 : 0; } return l ? 1 : (ev(e[2], F) ? 1 : 0); }
      const a = ev(e[1], F), b = ev(e[2], F);
      switch (op) {
        case '+': return note(a + b);
        case '-': return note(a - b);
        case '*': return note(a * b);
        case '/': if (b === 0) fail('div0'); return note(o.realDiv ? a / b : Math.trunc(a / b));
        case 'mod': if (b === 0) fail('div0'); return note(a % b);
        case '==': return a === b ? 1 : 0;
        case '!=': return a !== b ? 1 : 0;
        case '<': return a < b ? 1 : 0;
        case '<=': return a <= b ? 1 : 0;
        case '>': return a > b ? 1 : 0;
        case '>=': return a >= b ? 1 : 0;
        case '&': return note(a & b);
        case '|': return note(a | b);
        case '^': return note(o.xorPow ? Math.pow(a, b) : a ^ b);
        case '<<': return note(a << b);
        case '>>': return note(a >> b);
      }
      return fail('operator ' + op);
    }
    function call(name, args, F) {
      const f = fns[name]; if (!f) fail('function ' + name);
      if (++depth > 80) fail('depth');
      calls[name] = (calls[name] || 0) + 1;
      const vals = args.map(a => ev(a, F)), L = {};
      f[2].forEach((p, i) => { L[p] = vals[i]; });
      const sig = body(f[3], L); depth--;
      if (o.byRef) args.forEach((a, i) => { if (typeof a === 'string') put(F, a, L[f[2][i]]); });
      return sig && typeof sig === 'object' ? sig.ret : 0;
    }
    function body(b, F) { for (const s of b) { const g = exec(s, F); if (g) return g; } return null; }
    function exec(s, F) {
      if (++steps > 40000) fail('steps');
      const ln = at.get(s); if (ln) hits[ln] = (hits[ln] || 0) + 1;
      const top = !F && depth === 0 && loops === 0 && blk === 0;
      let sig = null;
      switch (s[0]) {
        case 'int': s[1].forEach(n => { (F || G)[n] = 0; }); if (top) { changed(); return null; } break;
        case 'arr': arrays[s[1]] = s[3].slice(); if (top) { changed(); return null; } break;
        case 'init': s[1].forEach(([n, v]) => put(F, n, v)); if (top) { changed(); trace.push(`Line ${ln}: ${s[1].map(([n, v]) => `${n} = ${v}`).join(', ')}`); return null; } break;
        case 'set': put(F, s[1], note(ev(s[2], F))); break;
        case 'aset': { const a = arrays[s[1]], i = ev(s[2], F); if (!a || !Number.isInteger(i) || i < 0 || i >= a.length) fail('index'); a[i] = note(ev(s[3], F)); break; }
        case 'print': { const v = ev(s[1], F); out.push(v); if (top) trace.push(`Line ${ln}: prints ${show(v)}`); break; }
        case 'ret': return { ret: ev(s[1], F) };
        case 'brk': return 'brk';
        case 'cont': return 'cont';
        case 'callst': call(s[1], s[2], F); break;
        case 'if': blk++; try { sig = ev(s[1], F) ? body(s[2], F) : s[3] ? body(s[3], F) : null; } finally { blk--; } break;
        case 'for': {
          const from = ev(s[2], F), to = ev(s[3], F), st = s[4], nest = loops++;
          for (let i = from, k = 0; st > 0 ? i <= to : i >= to; i += st, k++) {
            (F || G)[s[1]] = i; const g = body(s[5], F);
            if (!F && depth === 0 && nest === 0 && blk === 0) trace.push(`${s[1]} = ${i}: ${changed(s[1])}`);
            if (g === 'brk') break; if (g && g !== 'cont') { sig = g; break; }
          }
          loops--; break;
        }
        case 'while': {
          const nest = loops++; let k = 0;
          while (ev(s[1], F)) {
            k++; const g = body(s[2], F);
            if (!F && depth === 0 && nest === 0 && blk === 0) trace.push(`Pass ${k}: ${changed()}`);
            if (g === 'brk') break; if (g && g !== 'cont') { sig = g; break; }
          }
          loops--; break;
        }
        case 'fn': return null;
      }
      if (top && !['print', 'for', 'while'].includes(s[0])) trace.push(`Line ${ln}: ${changed()}`);
      return sig;
    }
    try { for (const s of prog) { const g = exec(s, null); if (g) break; } } catch (e) { return { error: e.message }; }
    return { out, G, arrays, calls, hits, neg, big, trace };
  }
  const cdNum = v => Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  const cdShow = nums => nums.map(cdNum).join(' ');
  const cdClone = p => JSON.parse(JSON.stringify(p));
  function cdStmts(prog, out = []) {
    for (const s of prog) {
      out.push(s);
      if (s[0] === 'if') { cdStmts(s[2], out); if (s[3]) cdStmts(s[3], out); } else if (s[0] === 'for') cdStmts(s[5], out); else if (s[0] === 'while') cdStmts(s[2], out); else if (s[0] === 'fn') cdStmts(s[3], out);
    }
    return out;
  }
  const cdConds = c => cdStmts(c).filter(s => s[0] === 'if' || s[0] === 'while');
  /* Left-to-right evaluation: the mistake of ignoring operator order. Bracketed parts stay together. */
  function cdL2R(e) {
    if (!Array.isArray(e)) return e;
    if (e[0] === '!') return ['!', cdL2R(e[1])];
    if (e[0] === 'idx') return ['idx', e[1], cdL2R(e[2])];
    if (e[0] === 'call') return ['call', e[1], e[2].map(cdL2R)];
    const operands = [], ops = [];
    const child = (c, op, side) => { if (cdBin(c) && !cdParen(op, c, side)) flat(c); else operands.push(cdL2R(c)); };
    function flat(x) { child(x[1], x[0], 1); ops.push(x[0]); child(x[2], x[0], 2); }
    flat(e);
    return ops.reduce((acc, op, i) => [op, acc, operands[i + 1]], operands[0]);
  }
  function cdMapExprs(c, fn) {
    for (const s of cdStmts(c)) {
      if (s[0] === 'set' || s[0] === 'print' || s[0] === 'ret') s[s.length - 1] = fn(s[s.length - 1]);
      else if (s[0] === 'aset') { s[2] = fn(s[2]); s[3] = fn(s[3]); } else if (s[0] === 'if') s[1] = fn(s[1]); else if (s[0] === 'while') s[1] = fn(s[1]);
    }
    return c;
  }
  const cdNodes = (e, out = []) => { if (Array.isArray(e)) { out.push(e); if (e[0] === 'call') e[2].forEach(x => cdNodes(x, out)); else if (e[0] === 'idx') cdNodes(e[2], out); else e.slice(1).forEach(x => cdNodes(x, out)); } return out; };
  const cdExprs = prog => cdStmts(prog).flatMap(s => s[0] === 'set' || s[0] === 'print' || s[0] === 'ret' ? [s[s.length - 1]] : s[0] === 'aset' ? [s[2], s[3]] : s[0] === 'if' || s[0] === 'while' ? [s[1]] : s[0] === 'callst' ? s[2] : s[0] === 'for' ? [s[2], s[3]] : []);
  const cdHas = (prog, op) => cdExprs(prog).some(e => cdNodes(e).some(n => n[0] === op));
  const cdFirstNode = (e, test) => cdNodes(e).find(test) || null;
  /* Each mutation models one slip. It returns { prog, opts } (a changed copy of the tree, or run options), or null when it does not apply. */
  const cdLoopBound = (dir, nth) => p => {
    const c = cdClone(p), f = cdStmts(c).filter(s => s[0] === 'for')[nth];
    if (!f) return null;
    const delta = (dir === 'short' ? -1 : 1) * Math.sign(f[4]);
    f[3] = typeof f[3] === 'number' ? f[3] + delta : [delta > 0 ? '+' : '-', f[3], 1];
    return { prog: c };
  };
  const cdWrongBranch = nth => p => { const c = cdClone(p), s = cdStmts(c).filter(x => x[0] === 'if')[nth]; if (!s) return null; s[1] = ['!', s[1]]; return { prog: c }; };
  const cdBase = delta => p => {
    const c = cdClone(p), f = cdStmts(c).find(s => s[0] === 'fn'); if (!f) return null;
    const s = cdStmts(f[3]).find(x => x[0] === 'if' && cdBin(x[1]) && CD_CMP.includes(x[1][0]) && typeof x[1][2] === 'number'); if (!s) return null;
    s[1][2] += delta; return { prog: c };
  };
  const CD_MUTANTS = {
    'bound-short': p => { const f = cdLoopBound('short', 0)(p); if (f) return f; const c = cdClone(p), w = cdStmts(c).find(s => s[0] === 'while' && cdBin(s[1]) && s[1][0] === '>' && s[1][2] === 0); if (!w) return null; w[1][2] = 9; return { prog: c }; },
    'bound-extra': cdLoopBound('extra', 0), 'bound-short-inner': cdLoopBound('short', 1), 'bound-extra-inner': cdLoopBound('extra', 1),
    boundary: p => {
      const c = cdClone(p), flip = { '<': '<=', '<=': '<', '>': '>=', '>=': '>' };
      for (const s of cdConds(c).filter(x => x[0] === 'if')) { const n = cdFirstNode(s[1], e => flip[e[0]] && cdBin(e)); if (n) { n[0] = flip[n[0]]; return { prog: c }; } }
      return null;
    },
    'wrong-branch': cdWrongBranch(0), 'wrong-branch-inner': cdWrongBranch(1),
    'and-or': p => { const c = cdClone(p); for (const s of cdConds(c)) { const n = cdFirstNode(s[1], e => e[0] === '&&' || e[0] === '||'); if (n) { n[0] = n[0] === '&&' ? '||' : '&&'; return { prog: c }; } } return null; },
    'left-to-right': p => { const c = cdMapExprs(cdClone(p), cdL2R); return JSON.stringify(c) === JSON.stringify(p) ? null : { prog: c }; },
    'real-div': p => cdHas(p, '/') ? { prog: p, opts: { realDiv: true } } : null,
    'xor-pow': p => cdHas(p, '^') ? { prog: p, opts: { xorPow: true } } : null,
    'no-short': p => cdHas(p, '&&') || cdHas(p, '||') ? { prog: p, opts: { noShort: true } } : null,
    'by-ref': p => cdStmts(p).some(s => s[0] === 'fn' && s[2].length) ? { prog: p, opts: { byRef: true } } : null,
    'base-case': cdBase(-1), 'base-case-up': cdBase(1),
    'bit-op-swap': p => { const c = cdClone(p), n = cdStmts(c).map(s => s[0] === 'set' || s[0] === 'print' ? cdFirstNode(s[s.length - 1], e => (e[0] === '&' || e[0] === '|') && cdBin(e)) : null).find(Boolean); if (!n) return null; n[0] = n[0] === '&' ? '|' : '&'; return { prog: c }; },
    'shift-swap': p => { const c = cdClone(p), n = cdStmts(c).map(s => s[0] === 'set' || s[0] === 'print' ? cdFirstNode(s[s.length - 1], e => (e[0] === '<<' || e[0] === '>>') && cdBin(e)) : null).find(Boolean); if (!n) return null; n[0] = n[0] === '<<' ? '>>' : '<<'; return { prog: c }; },
    'one-based': p => { const c = cdClone(p), fix = e => Array.isArray(e) ? (e[0] === 'idx' ? ['idx', e[1], ['-', fix(e[2]), 1]] : e[0] === 'call' ? ['call', e[1], e[2].map(fix)] : [e[0], ...e.slice(1).map(fix)]) : e;
      let any = false; cdMapExprs(c, e => { const f = fix(e); if (JSON.stringify(f) !== JSON.stringify(e)) any = true; return f; });
      for (const s of cdStmts(c)) if (s[0] === 'aset') { s[2] = ['-', s[2], 1]; any = true; }
      return any ? { prog: c } : null; },
    'param-order': p => { const c = cdClone(p), f = cdStmts(c).find(s => s[0] === 'fn' && s[2].length > 1); if (!f) return null; [f[2][0], f[2][1]] = [f[2][1], f[2][0]]; return { prog: c }; },
    'break-swap': p => { const c = cdClone(p), s = cdStmts(c).find(x => x[0] === 'brk' || x[0] === 'cont'); if (!s) return null; s[0] = s[0] === 'brk' ? 'cont' : 'brk'; return { prog: c }; }
  };
  const cdPick = (ran, ask) => ask.t === 'var' ? [ran.G[ask.name]] : ask.t === 'lines' ? [ran.hits[ask.line] || 0] : ask.t === 'calls' ? [ran.calls[ask.fn] || 0] : ran.out;
  function cdPrompt(r, ask) {
    if (ask.t === 'var') return pick(r, [`What is the value of ${ask.name} after the code runs?`, `After the code runs, what is stored in ${ask.name}?`]);
    if (ask.t === 'lines') return `How many times is line ${ask.line} executed?`;
    if (ask.t === 'calls') return `How many times is ${ask.fn} called in all, counting the first call?`;
    return pick(r, ['What will be printed?', 'What is the output of the program?', 'What does the program print?']);
  }
  /* Turns a spec { prog, ask, mutants, extras, lead, tip, steps } into a question, or null when the program is unsuitable (negative or large values, no wrong answer to offer). */
  function cdBuild(r, m, s) {
    const { lines, at } = cdRender(s.prog), ran = cdRun(s.prog), ask = s.ask(at);
    if (ran.error || ran.neg || ran.big) return null;
    const right = cdPick(ran, ask);
    if (!right.length || right.length > 8 || !right.every(v => Number.isInteger(v) && v >= 0 && v <= 9999) || lines.length > 40) return null;
    const rightText = cdShow(right), wrong = [];
    const add = (why, text) => { if (text && text !== rightText && !wrong.some(w => w.text === text)) wrong.push({ why, text }); };
    for (const name of s.mutants || []) {
      const mu = CD_MUTANTS[name](s.prog); if (!mu) continue;
      const res = cdRun(mu.prog, mu.opts);
      if (res.error) { if (res.error === 'div0' && name === 'no-short') add(name, 'Division by zero error'); continue; }
      const nums = cdPick(res, ask);
      if (nums.length && nums.every(v => Number.isFinite(v) && Math.abs(v) < 1e5)) add(name, cdShow(nums));
    }
    if (ask.t === 'print' && right.length > 1) { add('last-only', cdShow(right.slice(-1))); add('reversed', cdShow(right.slice().reverse())); }
    for (const e of s.extras || []) add(e.why, cdShow(e.nums));
    if (!wrong.length) return null;
    const n = right.length, fill = k => { const v = right.slice(); v[n === 1 ? 0 : n - 1 - (k - 1) % n] += Math.ceil(k / n) * (k % 2 ? 1 : -1); return v.some(x => x < 0) ? null : cdShow(v); };
    const prompt = s.prompt || cdPrompt(r, ask), steps = s.steps ? s.steps(ran, rightText) : [s.lead, ...ran.trace.slice(0, 14), `So ${ask.t === 'print' ? 'the program prints' : 'the answer is'} ${rightText}.`];
    const built = options(r, rightText, shuffle(r, wrong).map(w => w.text), fill);
    return make(m, prompt, built, { inputs: { ask, mistakes: wrong.map(w => ({ why: w.why, value: w.text })), ...(s.inputs || {}) }, steps, tip: s.tip, code: lines.join('\n'), value: right.length === 1 ? right[0] : null });
  }
  function codeQ(r, m, gen) {
    for (let k = 0; k < 80; k++) { const q = cdBuild(r, m, gen(k)); if (q) return q; }
    throw new Error('Could not build a code question for ' + m.kind);
  }
  const cdLv = m => LEVEL_IDS.indexOf(m.level);
  const ASK_PRINT = () => ({ t: 'print' });
  const askVar = name => () => ({ t: 'var', name });
  const TRACE_TIP = 'Keep a small table: one column per variable, one row per line. Update only the variable on the left of “=”, using the values the variables hold at that moment.';
  /* Values and call counts of a one-argument or two-argument function for each argument in `ks`, taken from the program itself (for worked solutions). */
  function cdTable(fnStmts, name, ks) { return ks.map(k => { const res = cdRun([...fnStmts, ['print', ['call', name, [k]]]]); return res.error ? null : { k, v: res.out[0], calls: res.calls[name] }; }); }

  /* ----- Operators & conditions ----- */
  B['cd-assign'] = (r, m) => codeQ(r, m, () => {
    const x = int(r, 2, 9), y = int(r, 2, 9), z = int(r, 1, 9), v = pick(r, cdLv(m) === 0 ? ['temp', 'plain'] : ['nosum', 'rotate', 'mul']);
    const prints = names => names.map(n => ['print', n]);
    const prog = {
      temp: [['int', ['a', 'b', 't']], ['init', [['a', x], ['b', y]]], ['set', 't', 'a'], ['set', 'a', 'b'], ['set', 'b', 't'], ...prints(['a', 'b'])],
      plain: [['int', ['a', 'b']], ['init', [['a', x], ['b', y]]], ['set', 'a', ['+', 'a', z]], ['set', 'b', ['*', 'a', 2]], ['set', 'a', ['-', 'b', 'a']], ...prints(['a', 'b'])],
      nosum: [['int', ['a', 'b']], ['init', [['a', x], ['b', y]]], ['set', 'a', ['+', 'a', 'b']], ['set', 'b', ['-', 'a', 'b']], ['set', 'a', ['-', 'a', 'b']], ...prints(['a', 'b'])],
      mul: [['int', ['a', 'b']], ['init', [['a', x], ['b', y]]], ['set', 'a', ['*', 'a', 'b']], ['set', 'b', ['/', 'a', 'b']], ['set', 'a', ['/', 'a', 'b']], ...prints(['a', 'b'])],
      rotate: [['int', ['a', 'b', 'c', 't']], ['init', [['a', x], ['b', y], ['c', z]]], ['set', 't', 'a'], ['set', 'a', 'b'], ['set', 'b', 'c'], ['set', 'c', 't'], ...prints(['a', 'b', 'c'])]
    }[v];
    return { prog: x === y && v !== 'plain' ? [] : prog, ask: ASK_PRINT, mutants: [], lead: 'Follow the lines in order. Each assignment copies the value on its right into the variable on its left.', tip: TRACE_TIP };
  });
  const cdLeaf = r => pick(r, ['a', 'b', 'c', ['+', 'a', 'b'], ['+', 'b', 'c'], ['-', 'a', 1], ['*', 'b', 2], ['*', 'c', 2]]);
  B['cd-ifelse'] = (r, m) => codeQ(r, m, () => {
    const a = int(r, 1, 9), b = r() < 0.4 ? a : int(r, 1, 9), c = int(r, 1, 9), nested = cdLv(m) >= 1, cmp = () => pick(r, ['>', '<', '>=', '<=', '==', '!=']);
    const body = nested
      ? [['if', [cmp(), 'a', 'b'], [['if', [cmp(), 'b', pick(r, ['c', int(r, 2, 8)])], [['set', 'x', cdLeaf(r)]], [['set', 'x', cdLeaf(r)]]]], [['set', 'x', cdLeaf(r)]]]]
      : [['if', [cmp(), 'a', 'b'], [['set', 'x', cdLeaf(r)]], [['set', 'x', cdLeaf(r)]]]];
    const asVar = r() < 0.4;
    return { prog: [['int', ['a', 'b', 'c', 'x']], ['init', [['a', a], ['b', b], ['c', c]]], ...body, ...(asVar ? [] : [['print', 'x']])], ask: asVar ? askVar('x') : ASK_PRINT, mutants: ['wrong-branch', 'wrong-branch-inner', 'boundary'],
      lead: 'Work out each condition with the actual values. Only the branch whose condition is true runs; the other branch is skipped.', tip: 'Replace each variable in the condition by its value and decide true or false before reading either branch. Watch “>” against “>=” when the two values are equal.' };
  });
  B['cd-divmod'] = (r, m) => codeQ(r, m, () => {
    const hard = cdLv(m) >= 2, v = pick(r, hard ? ['digits', 'chain'] : ['qr', 'exp']), d = int(r, 3, 9), n = int(r, hard ? 100 : 12, hard ? 999 : 99);
    const prog = {
      qr: [['int', ['n', 'd', 'q', 'rem']], ['init', [['n', n], ['d', d]]], ['set', 'q', ['/', 'n', 'd']], ['set', 'rem', ['mod', 'n', 'd']], ['print', 'q'], ['print', 'rem']],
      exp: [['int', ['n', 'd', 'x']], ['init', [['n', n], ['d', d]]], ['set', 'x', ['+', ['/', 'n', 'd'], ['*', ['mod', 'n', 'd'], 2]]], ['print', 'x']],
      digits: [['int', ['n', 'h', 't', 'o']], ['init', [['n', n]]], ['set', 'h', ['/', 'n', 100]], ['set', 't', ['mod', ['/', 'n', 10], 10]], ['set', 'o', ['mod', 'n', 10]], ['print', ['+', ['+', ['*', 'o', 100], ['*', 't', 10]], 'h']]],
      chain: [['int', ['n', 'k', 'u', 'z']], ['init', [['n', n], ['k', d]]], ['set', 'u', ['/', 'n', 'k']], ['set', 'u', ['*', 'u', 'k']], ['set', 'z', ['-', 'n', 'u']], ['print', 'z']]
    }[v];
    return { prog, ask: ASK_PRINT, mutants: ['real-div'], lead: '/ between integers drops the remainder, and mod gives the remainder.', tip: 'n / d is “how many whole times d fits in n” and n mod d is what is left over, so n = (n / d) × d + n mod d.' };
  });
  /* Random condition over a, b, c made from comparisons joined by &&, || and !. */
  function cdCond(r, deep) {
    const atom = () => { const l = pick(r, ['a', 'b', 'c']); return [pick(r, CD_CMP), l, r() < 0.6 ? int(r, 0, 8) : pick(r, ['a', 'b', 'c'].filter(v => v !== l))]; };
    return deep ? [pick(r, ['&&', '||']), r() < 0.5 ? ['!', atom()] : atom(), [pick(r, ['&&', '||']), atom(), atom()]] : [pick(r, ['&&', '||']), atom(), atom()];
  }
  B['cd-logic'] = (r, m) => codeQ(r, m, () => {
    const adv = cdLv(m) >= 3, a = int(r, 0, 8), b = r() < 0.5 ? 0 : int(r, 1, 8), c = int(r, 0, 8), k = int(r, 0, 4);
    const guard = r() < 0.5 ? ['&&', ['!=', 'b', 0], ['>', ['/', 'a', 'b'], k]] : ['||', ['==', 'b', 0], ['<', ['/', 'a', 'b'], k + 1]];
    const first = adv && r() < 0.6 ? cdCond(r, true) : guard;
    return { prog: [['int', ['a', 'b', 'c', 'x']], ['init', [['a', a], ['b', b], ['c', c], ['x', 0]]],
      ['if', first, [['set', 'x', ['+', 'x', int(r, 3, 9)]]], [['set', 'x', ['+', 'x', int(r, 1, 2)]]]],
      ['if', cdCond(r, adv), [['set', 'x', ['*', 'x', 2]]]], ['print', 'x']], ask: ASK_PRINT, mutants: ['no-short', 'and-or', 'wrong-branch', 'wrong-branch-inner', 'boundary'],
      lead: '&& is true only when both sides are true and || when at least one is; ! flips true and false. The right side is not evaluated at all when the left side already decides the result.', tip: 'For “A && B”, if A is false stop: B is never evaluated (so a division by zero in B cannot happen). For “A || B”, if A is true stop.' };
  });
  const cdBitLeaf = r => pick(r, ['a', 'b', int(r, 1, 3)]);
  B['cd-bitwise'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), v = pick(r, lv <= 2 ? ['ops', 'shift'] : lv === 3 ? ['ops', 'shift', 'mask', 'combo', 'kernighan'] : ['mix', 'kernighan', 'combo', 'mask']);
    let a = int(r, 3, 15), b = int(r, 3, 15), extras = [];
    if (v === 'ops' || v === 'combo' || v === 'mix') { if (r() < 0.5) { a = int(r, 2, 9); b = int(r, 2, 5); } }
    const pr = e => ['print', e];
    let prog;
    if (v === 'ops') prog = [['int', ['a', 'b']], ['init', [['a', a], ['b', b]]], ...shuffle(r, [['&', 'a', 'b'], ['|', 'a', 'b'], ['^', 'a', 'b']]).slice(0, 2 + (r() < 0.4 ? 1 : 0)).map(pr)];
    else if (v === 'shift') prog = [['int', ['a', 'x', 'y']], ['init', [['a', int(r, 2, 12)]]], ['set', 'x', ['<<', 'a', int(r, 1, 3)]], ['set', 'y', ['>>', 'x', int(r, 1, 2)]], pr('x'), pr('y')];
    else if (v === 'mask') prog = [['int', ['a', 'x']], ['init', [['a', int(r, 20, 99)]]], ['set', 'x', ['&', ['>>', 'a', int(r, 1, 3)], 1]], ['set', 'x', ['+', ['*', 'x', 10], ['&', 'a', 3]]], pr('x')];
    else if (v === 'combo') prog = [['int', ['a', 'b', 'x', 'y']], ['init', [['a', a], ['b', b]]], ['set', 'x', ['+', ['&', 'a', 'b'], ['^', 'a', 'b']]], ['set', 'y', ['-', ['|', 'a', 'b'], ['&', 'a', 'b']]], pr('x'), pr('y')];
    else if (v === 'mix') { const e = () => [pick(r, ['<<', '>>', '&', '|', '^']), cdBitLeaf(r), cdBitLeaf(r)]; prog = [['int', ['a', 'b', 'x']], ['init', [['a', a], ['b', b]]], ['set', 'x', [pick(r, ['+', '-', '|', '^', '&']), e(), e()]], pr('x')]; }
    else {
      const n = int(r, 11, 126), bits = n.toString(2), pop = bits.split('').filter(c => c === '1').length;
      prog = [['int', ['n', 'c']], ['init', [['n', n], ['c', 0]]], ['while', ['>', 'n', 0], [['set', 'n', ['&', 'n', ['-', 'n', 1]]], ['set', 'c', ['+', 'c', 1]]]], pr('c')];
      extras = [{ why: 'bit-length', nums: [bits.length] }, { why: 'header', nums: [pop + 1] }];
    }
    return { prog, ask: ASK_PRINT, mutants: ['xor-pow', 'bit-op-swap', 'shift-swap'], extras, lead: 'Write each number in binary, line the bits up, and apply the operator bit by bit.', tip: '& keeps a bit only where both numbers have 1, | where either has 1, ^ where exactly one has 1. x << k is x × 2^k and x >> k is x ÷ 2^k with the remainder dropped. In this pseudocode ^ is never a power.' };
  });
  B['cd-xorswap'] = (r, m) => codeQ(r, m, () => {
    const a = int(r, 2, 9), b = int(r, 2, 9), v = pick(r, ['swap', 'cancel', 'triple']);
    const prog = {
      swap: [['int', ['a', 'b']], ['init', [['a', a], ['b', b]]], ['set', 'a', ['^', 'a', 'b']], ['set', 'b', ['^', 'a', 'b']], ['set', 'a', ['^', 'a', 'b']], ['print', 'a'], ['print', 'b']],
      cancel: [['int', ['a', 'b', 'x', 'y']], ['init', [['a', a], ['b', b]]], ['set', 'x', ['^', 'a', 'b']], ['set', 'y', ['^', 'x', 'b']], ['print', 'y']],
      triple: [['int', ['a', 'b', 'x']], ['init', [['a', a], ['b', b]]], ['set', 'x', ['^', ['^', 'a', 'b'], 'a']], ['print', 'x']]
    }[v];
    return { prog, ask: ASK_PRINT, mutants: ['xor-pow'], extras: v === 'cancel' ? [{ why: 'stopped-early', nums: [a ^ b] }, { why: 'sum-for-xor', nums: [a + b] }] : v === 'triple' ? [{ why: 'forgot-cancel', nums: [a] }, { why: 'sum-for-xor', nums: [a + b + a] }] : [],
      lead: 'x ^ x is 0 and x ^ 0 is x, so XOR-ing the same number twice brings you back to where you started.', tip: 'XOR is its own undo: (a ^ b) ^ b = a. Three XORs in a row swap two variables without a temporary. Do not treat ^ as a power.' };
  });
  B['cd-precedence'] = (r, m) => codeQ(r, m, () => {
    if (r() < 0.65) {
      const num = () => int(r, 2, 9), term = () => { let t = num(); for (let i = int(r, 0, 2); i > 0; i--) t = [pick(r, ['*', '/', 'mod']), t, num()]; return t; };
      let e = term(); for (let i = int(r, 1, 2); i > 0; i--) e = [pick(r, ['+', '-']), e, term()];
      if (r() < 0.4) e = [pick(r, ['*', '-', '/']), ['+', num(), num()], e];
      return { prog: [['int', ['x']], ['set', 'x', e], ['print', 'x']], ask: ASK_PRINT, mutants: ['left-to-right', 'real-div'], lead: 'Do the brackets first, then * / mod from left to right, then + and − from left to right.', tip: '* / mod bind tighter than + and −. Equal-ranked operators go left to right, so 20 − 6 − 2 is 12, not 16. Underline the * / mod pieces first.' };
    }
    const a = int(r, 0, 6), b = int(r, 0, 6), c = int(r, 0, 6), at = () => { const l = pick(r, ['a', 'b', 'c']); return [pick(r, ['<', '>', '==', '!=']), l, int(r, 0, 6)]; };
    return { prog: [['int', ['a', 'b', 'c', 'x']], ['init', [['a', a], ['b', b], ['c', c], ['x', 0]]], ['if', ['||', at(), ['&&', at(), at()]], [['set', 'x', 1]], [['set', 'x', 2]]], ['print', 'x']], ask: ASK_PRINT, mutants: ['left-to-right', 'and-or', 'wrong-branch'],
      lead: '&& binds tighter than ||, so “A || B && C” means “A || (B && C)”.', tip: 'Put brackets round every && pair first: A || B && C is A || (B && C). Then evaluate the || last.' };
  });
  B['cd-short'] = (r, m) => codeQ(r, m, () => {
    const k = pick(r, [2, 3]), n = int(r, 5, 7), th = int(r, 2, 4), orForm = r() < 0.5, t = r() < 0.5 ? 0 : 1;
    const probe = ['call', 'probe', ['i']], cond = orForm ? ['||', ['<', 'i', th], ['==', probe, t]] : ['&&', ['==', ['mod', 'i', 2], 0], ['==', probe, t]], both = r() < 0.6;
    return { prog: [['int', ['hits', 's', 'i']], ['init', [['hits', 0], ['s', 0]]], ['fn', 'probe', ['v'], [['set', 'hits', ['+', 'hits', 1]], ['ret', ['mod', 'v', k]]]],
      ['for', 'i', 1, n, 1, [['if', cond, [['set', 's', ['+', 's', 'i']]]]]], ...(both ? [['print', 's'], ['print', 'hits']] : [['print', 'hits']])], ask: ASK_PRINT, mutants: ['no-short', 'and-or'],
      lead: 'Each call to probe adds 1 to hits. Because && and || skip the right side when the left side already decides the result, probe is not called on every pass.', tip: 'Count the calls, not the loop passes: in “A && B” B is only evaluated when A is true, and in “A || B” only when A is false.' };
  });

  /* ----- Loops ----- */
  B['cd-sumloop'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), v = pick(r, lv === 0 ? ['plain', 'step', 'sq', 'prod'] : ['down', 'twist', 'running', 'step']);
    const n = int(r, 4, 6), loop = (from, to, step, body) => ['for', 'i', from, to, step, body];
    const prog = {
      plain: [['int', ['i', 's']], ['init', [['s', 0]]], loop(1, n, 1, [['set', 's', ['+', 's', 'i']]]), ['print', 's']],
      step: [['int', ['i', 's']], ['init', [['s', 0]]], loop(1, int(r, 7, 11), 2, [['set', 's', ['+', 's', 'i']]]), ['print', 's']],
      sq: [['int', ['i', 's']], ['init', [['s', 0]]], loop(1, int(r, 3, 5), 1, [['set', 's', ['+', 's', ['*', 'i', 'i']]]]), ['print', 's']],
      prod: [['int', ['i', 'p']], ['init', [['p', 1]]], loop(1, int(r, 4, 5), 1, [['set', 'p', ['*', 'p', 'i']]]), ['print', 'p']],
      down: [['int', ['i', 's']], ['init', [['s', 0]]], loop(int(r, 9, 12), 1, -pick(r, [2, 3]), [['set', 's', ['+', 's', 'i']]]), ['print', 's']],
      twist: [['int', ['i', 's']], ['init', [['s', 1]]], loop(1, n - 1, 1, [['set', 's', ['+', ['*', 's', 2], 'i']]]), ['print', 's']],
      running: [['int', ['i', 'a', 'b']], ['init', [['a', 0], ['b', 0]]], loop(1, n, 1, [['set', 'a', ['+', 'a', 'i']], ['set', 'b', ['+', 'b', 'a']]]), ['print', 'b']]
    }[v];
    return { prog, ask: ASK_PRINT, mutants: ['bound-short', 'bound-extra'], lead: 'Run the loop one pass at a time. The loop variable takes each value from the start to the end, both included.', tip: 'Count the passes first: from 1 to n is n passes, and a step of k visits every k-th value. Then write one row per pass.' };
  });
  B['cd-countloop'] = (r, m) => codeQ(r, m, () => {
    const adv = cdLv(m) >= 1, n = int(r, 6, adv ? 12 : 9), k = int(r, 2, 4), t = int(r, 2, 6);
    const cond = !adv ? pick(r, [['==', ['mod', 'i', k], 0], ['>', 'i', t], ['==', ['mod', 'i', 2], 1]])
      : pick(r, [['||', ['==', ['mod', 'i', 2], 0], ['==', ['mod', 'i', 5], 0]], ['&&', ['==', ['mod', 'i', 2], 1], ['>', 'i', t]], ['&&', ['!=', ['mod', 'i', 3], 0], ['<', 'i', t + 4]]]);
    return { prog: [['int', ['i', 'c']], ['init', [['c', 0]]], ['for', 'i', 1, n, 1, [['if', cond, [['set', 'c', ['+', 'c', 1]]]]]], ['print', 'c']], ask: ASK_PRINT, mutants: ['bound-short', 'bound-extra', 'and-or', 'boundary'],
      lead: 'Go through each value of i, decide whether the condition is true, and add 1 to c only when it is.', tip: 'List the values of i that pass the test and count them. With “mod”, remember i mod k == 0 picks the multiples of k.' };
  });
  const cdDigits = n => String(n).split('').map(Number);
  B['cd-digits'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), n = int(r, lv <= 1 ? 100 : 1000, lv <= 1 ? 999 : 9999), ds = cdDigits(n), v = pick(r, lv >= 2 ? ['sum', 'rev', 'count', 'evens', 'root'] : ['sum', 'rev', 'count', 'evens']);
    const last = n % 10, step = ['set', 'n', ['/', 'n', 10]], w = (cond, bodyList) => ['while', cond, bodyList];
    let prog, extras = [];
    if (v === 'sum') { prog = [['int', ['n', 's']], ['init', [['n', n], ['s', 0]]], w(['>', 'n', 0], [['set', 's', ['+', 's', ['mod', 'n', 10]]], step]), ['print', 's']]; extras = [{ why: 'skipped-last-digit', nums: [ds.reduce((x, y) => x + y, 0) - last] }]; }
    else if (v === 'rev') { prog = [['int', ['n', 'rev']], ['init', [['n', n], ['rev', 0]]], w(['>', 'n', 0], [['set', 'rev', ['+', ['*', 'rev', 10], ['mod', 'n', 10]]], step]), ['print', 'rev']]; extras = [{ why: 'digit-sum', nums: [ds.reduce((x, y) => x + y, 0)] }, { why: 'not-reversed', nums: [n] }]; }
    else if (v === 'count') { prog = [['int', ['n', 'c']], ['init', [['n', n], ['c', 0]]], w(['>', 'n', 0], [['set', 'c', ['+', 'c', 1]], step]), ['print', 'c']]; extras = [{ why: 'header', nums: [ds.length + 1] }]; }
    else if (v === 'evens') { prog = [['int', ['n', 'c', 'd']], ['init', [['n', n], ['c', 0]]], w(['>', 'n', 0], [['set', 'd', ['mod', 'n', 10]], ['if', ['==', ['mod', 'd', 2], 0], [['set', 'c', ['+', 'c', 1]]]], step]), ['print', 'c']]; extras = [{ why: 'counted-all-digits', nums: [ds.length] }]; }
    else { prog = [['int', ['n', 's']], ['init', [['n', n]]], w(['>=', 'n', 10], [['set', 's', 0], w(['>', 'n', 0], [['set', 's', ['+', 's', ['mod', 'n', 10]]], step]), ['set', 'n', 's']]), ['print', 'n']]; extras = [{ why: 'one-pass', nums: [ds.reduce((x, y) => x + y, 0)] }]; }
    return { prog, ask: ASK_PRINT, mutants: ['bound-short'], extras, lead: 'n mod 10 is the last digit and n / 10 removes it. The loop repeats until no digits are left.', tip: 'Peel the digits off from the right: last digit = n mod 10, then n = n / 10. Write n and the running result on each pass.' };
  });
  B['cd-nested'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), v = pick(r, lv <= 2 ? ['count', 'sum', 'print'] : lv === 3 ? ['tri', 'tri-cond', 'sum', 'count-cond'] : ['tri-cond', 'tri-step', 'up', 'count-cond']), p = int(r, 2, lv <= 2 ? 3 : 5), q = int(r, 2, 3);
    const inner = (to, body, from = 1, step = 1) => ['for', 'j', from, to, step, body], outer = (to, body) => ['for', 'i', 1, to, 1, body], base = [['int', ['i', 'j', 'c']], ['init', [['c', 0]]]];
    const cnt = [['set', 'c', ['+', 'c', 1]]], mul = [['set', 'c', ['+', 'c', ['*', 'i', 'j']]]], addj = [['set', 'c', ['+', 'c', 'j']]];
    const prog = {
      count: [...base, outer(p, [inner(q + 1, cnt)]), ['print', 'c']],
      sum: [...base, outer(p, [inner(q, mul)]), ['print', 'c']],
      print: [['int', ['i', 'j']], outer(2, [inner(q + 1, [['print', ['+', 'i', 'j']]])])],
      tri: [...base, outer(p, [inner('i', addj)]), ['print', 'c']],
      'tri-cond': [...base, outer(p + 1, [inner('i', [['if', ['!=', 'i', 'j'], [['set', 'c', ['+', 'c', ['*', 'i', 'j']]]]]])]), ['print', 'c']],
      'tri-step': [...base, outer(p + 1, [inner(p + 1, cnt, 'i', 2)]), ['print', 'c']],
      up: [...base, outer(p, [inner(p + 1, [['if', ['<', 'i', 'j'], cnt]], 'i')]), ['print', 'c']],
      'count-cond': [...base, outer(p + 1, [inner(q + 2, [['if', ['==', ['mod', ['+', 'i', 'j'], 2], 0], cnt]])]), ['print', 'c']]
    }[v];
    return { prog, ask: ASK_PRINT, mutants: ['bound-short', 'bound-extra', 'bound-short-inner', 'bound-extra-inner'], lead: 'The inner loop runs completely for every pass of the outer loop. When its limit uses i, it changes with each outer pass.', tip: 'Make one row per outer pass and work out how many times the inner body runs on that pass, then add the rows. For a limit that depends on i, the counts are usually 1, 2, 3, …' };
  });
  B['cd-breakcont'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), k = int(r, 2, 4), t = int(r, 4, 8), n = int(r, 8, 10), brk = ['if', ['>', 'i', t], [['brk']]], cnt = ['if', ['==', ['mod', 'i', k], 0], [['cont']]], add = ['set', 's', ['+', 's', 'i']];
    let prog;
    if (lv <= 2) prog = [['int', ['i', 's']], ['init', [['s', 0]]], ['for', 'i', 1, n, 1, r() < 0.5 ? [brk, add] : [cnt, add]], ['print', 's']];
    else if (lv === 3) prog = [['int', ['i', 's']], ['init', [['s', 0]]], ['for', 'i', 1, n, 1, [cnt, brk, add]], ['print', 's']];
    else { const lim = int(r, 4, 6); prog = [['int', ['i', 'j', 's']], ['init', [['s', 0]]], ['for', 'i', 1, 4, 1, [['for', 'j', 1, 4, 1, [['if', ['>', ['+', 'i', 'j'], lim], [['brk']]], ['set', 's', ['+', 's', 'j']]]]]], ['print', 's']]; }
    return { prog, ask: ASK_PRINT, mutants: ['break-swap', 'bound-short', 'bound-extra', 'bound-short-inner'], lead: 'break leaves the loop at once. continue skips the rest of this pass and starts the next one. In nested loops, break only leaves the loop it is in.', tip: 'Write the pass number, then ask: does a break or continue fire before the update line is reached? A skipped line contributes nothing on that pass.' };
  });
  B['cd-linecount'] = (r, m) => codeQ(r, m, () => {
    const p = int(r, 4, 6), guarded = r() < 0.6, tri = r() < 0.6, k = pick(r, [2, 3]);
    const target = guarded ? ['set', 'c', ['+', 'c', 1]] : ['set', 'c', ['+', 'c', 'j']], ifs = ['if', ['==', ['mod', 'j', k], 1], [target]];
    const innerBody = guarded ? [ifs, ['set', 's', ['+', 's', 1]]] : [target, ['set', 's', ['+', 's', 1]]];
    const prog = [['int', ['i', 'j', 'c', 's']], ['init', [['c', 0], ['s', 0]]], ['for', 'i', 1, p, 1, [['for', 'j', tri ? 'i' : 1, p, 1, innerBody]]], ['print', 'c']];
    // counts per outer pass, computed here directly as a cross-check for the worked solution
    const per = []; for (let i = 1; i <= p; i++) { let inner = 0, hit = 0; for (let j = tri ? i : 1; j <= p; j++) { inner++; if (j % k === 1) hit++; } per.push({ i, inner, hit }); }
    const total = per.reduce((a, x) => a + (guarded ? x.hit : x.inner), 0), allInner = per.reduce((a, x) => a + x.inner, 0);
    return { prog, ask: at => ({ t: 'lines', line: at.get(target) }), mutants: ['bound-short', 'bound-extra', 'bound-short-inner', 'bound-extra-inner', 'wrong-branch'],
      extras: guarded ? [{ why: 'ignored-condition', nums: [allInner] }, { why: 'header', nums: [total + 1] }] : [{ why: 'header', nums: [total + 1] }, { why: 'outer-only', nums: [p] }],
      steps: (ran, shown) => [`The inner loop runs ${per.map(x => x.inner).join(', ')} time${per.length > 1 ? 's' : ''} on passes i = 1 to ${p}, ${allInner} times in all.`,
        guarded ? `The line is only reached when j mod ${k} == 1. Those hits per pass are ${per.map(x => x.hit).join(', ')}.` : 'The line is not inside any condition, so it runs on every inner pass.', `Total: ${shown}.`],
      tip: 'Count passes of the loop that contains the line, then apply any if-condition around it. The loop header is not part of the body, so do not count it.' };
  });

  /* ----- Functions, recursion and arrays ----- */
  const fnDef = (name, params, body) => ['fn', name, params, body];
  B['cd-func'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), v = pick(r, lv === 0 ? ['two', 'branch'] : lv === 1 ? ['abs', 'compose', 'two'] : ['loop', 'abs', 'compose']), a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 2, 9);
    const f1 = x => x * 2 + 3;
    const prog = {
      two: [fnDef('f', ['x', 'y'], [['ret', ['+', ['*', 'x', 2], 'y']]]), ['int', ['a', 'b']], ['init', [['a', a], ['b', b]]], ['set', 'a', ['call', 'f', ['a', 'b']]], ['print', 'a']],
      branch: [fnDef('g', ['x'], [['if', ['>', 'x', 5], [['ret', ['-', 'x', 5]]]], ['ret', ['+', 'x', 5]]]), ['print', ['+', ['call', 'g', [a]], ['call', 'g', [b + 4]]]]],
      abs: [fnDef('d', ['x', 'y'], [['if', ['>', 'x', 'y'], [['ret', ['-', 'x', 'y']]]], ['ret', ['-', 'y', 'x']]]), ['print', ['+', ['call', 'd', [a, b + 3]], ['*', ['call', 'd', [c + 4, b]], 2]]]],
      compose: [fnDef('f', ['x'], [['ret', ['+', ['*', 'x', 2], 3]]]), ['int', ['a']], ['init', [['a', a]]], ['set', 'a', ['call', 'f', [['call', 'f', ['a']]]]], ['print', 'a']],
      loop: [fnDef('g', ['n'], [['int', ['s', 'i']], ['init', [['s', 0]]], ['for', 'i', 1, 'n', 1, [['set', 's', ['+', 's', ['*', 'i', 2]]]]], ['ret', 's']]), ['print', ['+', ['call', 'g', [int(r, 3, 5)]], ['call', 'g', [int(r, 2, 3)]]]]]
    }[v];
    return { prog, ask: ASK_PRINT, mutants: ['param-order', 'wrong-branch', 'boundary', 'bound-short', 'bound-extra'], extras: v === 'compose' ? [{ why: 'inner-call-only', nums: [f1(a)] }, { why: 'applied-once-more', nums: [f1(f1(f1(a)))] }] : [],
      lead: 'A call runs the function body with the argument values, and the call is replaced by the value after return.', tip: 'Evaluate the innermost call first and replace it by its returned value. Match arguments to parameters by position, left to right.' };
  });
  B['cd-byval'] = (r, m) => codeQ(r, m, () => {
    const v = pick(r, cdLv(m) === 0 ? ['proc', 'ret'] : ['swap', 'ret', 'proc']), a = int(r, 2, 9), b = int(r, 2, 9), k = int(r, 3, 9);
    const prog = {
      proc: [fnDef('addK', ['x'], [['set', 'x', ['+', 'x', k]]]), ['int', ['a']], ['init', [['a', a]]], ['callst', 'addK', ['a']], ['print', 'a']],
      ret: [fnDef('change', ['x'], [['set', 'x', ['+', 'x', k]], ['ret', ['*', 'x', 2]]]), ['int', ['a', 'b']], ['init', [['a', a]]], ['set', 'b', ['call', 'change', ['a']]], ['print', 'a'], ['print', 'b']],
      swap: [fnDef('swap', ['x', 'y'], [['int', ['t']], ['set', 't', 'x'], ['set', 'x', 'y'], ['set', 'y', 't']]), ['int', ['a', 'b']], ['init', [['a', a], ['b', b === a ? b + 1 : b]]], ['callst', 'swap', ['a', 'b']], ['print', 'a'], ['print', 'b']]
    }[v];
    return { prog, ask: ASK_PRINT, mutants: ['by-ref'], lead: 'The function receives copies of the arguments. Changing a parameter changes only the copy, which disappears when the function ends.', tip: 'Ask what the function returns and what it changes outside. In pass-by-value the caller’s variable keeps its old value unless you assign the returned value to it.' };
  });
  B['cd-array'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), vals = Array.from({ length: 5 }, () => int(r, 1, 12)), v = pick(r, lv <= 1 ? ['index'] : lv === 2 ? ['prefix', 'count', 'shift', 'max'] : lv === 3 ? ['pass', 'indirect', 'xor', 'prefix'] : ['pass2', 'indirect', 'xor', 'rotate']);
    const A5 = ['arr', 'arr', 5, vals], showAll = ['for', 'i', 0, 4, 1, [['print', ['idx', 'arr', 'i']]]], idx = e => ['idx', 'arr', e];
    let prog;
    if (v === 'index') { const i = int(r, 1, 2); prog = [A5, ['int', ['i']], ['init', [['i', i]]], ['aset', 'arr', 'i', ['+', idx(['-', 'i', 1]), idx(['+', 'i', 1])]], ['aset', 'arr', ['+', 'i', 2], ['-', idx('i'), 1]], ['print', idx(['+', 'i', 2])], ['print', idx('i')]]; }
    else if (v === 'prefix') prog = [A5, ['int', ['i']], ['for', 'i', 1, 4, 1, [['aset', 'arr', 'i', ['+', idx('i'), idx(['-', 'i', 1])]]]], showAll];
    else if (v === 'count') { const t = int(r, 4, 8); prog = [A5, ['int', ['i', 'c']], ['init', [['c', 0]]], ['for', 'i', 0, 4, 1, [['if', ['>', idx('i'), t], [['set', 'c', ['+', 'c', 1]]]]]], ['print', 'c']]; }
    else if (v === 'shift') prog = [A5, ['int', ['i']], ['for', 'i', 0, 3, 1, [['aset', 'arr', 'i', idx(['+', 'i', 1])]]], showAll];
    else if (v === 'max') prog = [A5, ['int', ['i', 'm', 'p']], ['init', [['m', 0], ['p', 0]]], ['for', 'i', 0, 4, 1, [['if', ['>', idx('i'), 'm'], [['set', 'm', idx('i')], ['set', 'p', 'i']]]]], ['print', 'm'], ['print', 'p']];
    else if (v === 'pass' || v === 'pass2') { const bub = ['for', 'i', 0, 3, 1, [['if', ['>', idx('i'), idx(['+', 'i', 1])], [['set', 't', idx('i')], ['aset', 'arr', 'i', idx(['+', 'i', 1])], ['aset', 'arr', ['+', 'i', 1], 't']]]]]; prog = [A5, ['int', v === 'pass' ? ['i', 't'] : ['i', 'j', 't']], ...(v === 'pass' ? [bub] : [['for', 'j', 1, 2, 1, [bub]]]), showAll]; }
    else if (v === 'indirect') { const a = Array.from({ length: 5 }, () => int(r, 0, 4)); prog = [['arr', 'arr', 5, a], ['int', ['i', 's']], ['init', [['s', 0]]], ['for', 'i', 0, 3, 1, [['set', 's', ['+', 's', idx(idx('i'))]]]], ['print', 's']]; }
    else if (v === 'xor') { const p = int(r, 1, 9), q = int(r, 1, 9), u = int(r, 1, 9); prog = [['arr', 'arr', 5, shuffle(r, [p, q, p, u, q])], ['int', ['i', 'x']], ['init', [['x', 0]]], ['for', 'i', 0, 4, 1, [['set', 'x', ['^', 'x', idx('i')]]]], ['print', 'x']]; }
    else prog = [A5, ['int', ['i', 't']], ['set', 't', idx(4)], ['for', 'i', 4, 1, -1, [['aset', 'arr', 'i', idx(['-', 'i', 1])]]], ['aset', 'arr', 0, 't'], showAll];
    return { prog, ask: ASK_PRINT, mutants: ['bound-short', 'bound-extra', 'one-based', 'bound-short-inner'], lead: 'Arrays start at index 0, so arr[0] is the first value. Write the array as a row of boxes and update the boxes as the code runs.', tip: 'Draw the array as boxes numbered from 0 and cross out each old value as you overwrite it. Work out the index expression (i + 1, arr[i], …) before you read the box.' };
  });
  const REC = {
    sum: { base: ['<=', 'n', 1], ret0: 1, rec: n => ['+', 'n', n] }, fact: { base: ['<=', 'n', 1], ret0: 1, rec: n => ['*', 'n', n] }, pow2: { base: ['==', 'n', 0], ret0: 1, rec: n => ['*', 2, n] },
    step: { base: ['==', 'n', 0], ret0: 2, rec: n => ['+', n, 3] }
  };
  B['cd-recsum'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), v = pick(r, lv <= 1 ? ['sum', 'fact', 'pow2'] : ['sum', 'step', 'digits', 'gcd', 'pow2']);
    let fn, call, name = 'f';
    if (v === 'digits') { fn = fnDef('f', ['n'], [['if', ['==', 'n', 0], [['ret', 0]]], ['ret', ['+', ['mod', 'n', 10], ['call', 'f', [['/', 'n', 10]]]]]]); call = ['call', 'f', [int(r, 100, 999)]]; }
    else if (v === 'gcd') { const g = int(r, 2, 6); fn = fnDef('g', ['a', 'b'], [['if', ['==', 'b', 0], [['ret', 'a']]], ['ret', ['call', 'g', ['b', ['mod', 'a', 'b']]]]]); call = ['call', 'g', [g * int(r, 3, 8), g * int(r, 2, 6)]]; name = 'g'; }
    else { const d = REC[v]; fn = fnDef('f', ['n'], [['if', d.base, [['ret', d.ret0]]], ['ret', d.rec(['call', 'f', [['-', 'n', 1]]])]]); call = ['call', 'f', [int(r, 3, v === 'pow2' ? 6 : 5)]]; }
    const viaVar = r() < 0.4, prog = viaVar ? [fn, ['int', ['r']], ['set', 'r', call], ['print', 'r']] : [fn, ['print', call]];
    const ks = v === 'digits' || v === 'gcd' ? [] : Array.from({ length: call[2][0] + 1 }, (_, i) => i);
    return { prog, ask: ASK_PRINT, mutants: ['base-case', 'base-case-up', 'real-div', 'param-order'], steps: (ran, shown) => {
      const tbl = ks.length ? cdTable([fn], name, ks).filter(Boolean) : [];
      return [tbl.length ? 'Start from the base case and build up: ' + tbl.map(x => `${name}(${x.k}) = ${x.v}`).join(', ') + '.' : 'Follow the calls down until the base case, then bring the values back up.', `So the program prints ${shown}.`];
    }, tip: 'Write the calls going down (f(5) needs f(4), which needs f(3) …) until the base case answers directly, then fill in the answers coming back up.' };
  });
  const FIBS = {
    fib: { base: ['<=', 'n', 1], ret: 'n', rec: c => ['+', c(1), c(2)] }, fib1: { base: ['<=', 'n', 1], ret: 1, rec: c => ['+', c(1), c(2)] },
    trib: { base: ['<=', 'n', 2], ret: 1, rec: c => ['+', ['+', c(1), c(2)], c(3)] }, lin: { base: ['<=', 'n', 1], ret: 1, rec: c => ['+', ['*', 2, c(1)], c(2)] }
  };
  B['cd-fib'] = (r, m) => codeQ(r, m, () => {
    const lv = cdLv(m), v = pick(r, lv <= 3 ? ['fib', 'fib1', 'lin'] : ['fib', 'fib1', 'lin', 'trib']), d = FIBS[v], calls = r() < 0.5, n = int(r, 4, calls ? 5 : 6);
    const c = k => ['call', 'f', [['-', 'n', k]]], fn = fnDef('f', ['n'], [['if', d.base, [['ret', d.ret]]], ['ret', d.rec(c)]]);
    return { prog: [fn, ['print', ['call', 'f', [n]]]], ask: calls ? () => ({ t: 'calls', fn: 'f' }) : ASK_PRINT, mutants: ['base-case', 'base-case-up'],
      extras: calls ? [{ why: 'value-not-calls', nums: [cdRun([fn, ['print', ['call', 'f', [n]]]]).out[0]] }, { why: 'calls-equal-n', nums: [n] }] : [],
      steps: (ran, shown) => { const tbl = cdTable([fn], 'f', Array.from({ length: n + 1 }, (_, i) => i)).filter(Boolean);
        return [calls ? 'Calls needed: ' + tbl.map(x => `f(${x.k}): ${x.calls}`).join(', ') + '. Each call to f(n) is one call plus the calls made by f(n − 1) and the other branches.' : 'Build up from the base cases: ' + tbl.map(x => `f(${x.k}) = ${x.v}`).join(', ') + '.', `The answer is ${shown}.`]; },
      tip: calls ? 'Count calls with the same recursion as the function: calls(n) = 1 + calls of each branch, and the base case counts 1.' : 'Make a table of f(0), f(1), f(2), … from the base cases upwards. Each new value uses the earlier ones, so no call is worked out twice.' };
  });
  B['cd-reccount'] = (r, m) => codeQ(r, m, () => {
    const v = pick(r, ['fibcount', 'evencount', 'sumcount']), n = int(r, 4, 5), inc = e => ['set', 'count', ['+', 'count', e]];
    const fn = {
      fibcount: fnDef('f', ['n'], [inc(1), ['if', ['<=', 'n', 1], [['ret', 1]]], ['ret', ['+', ['call', 'f', [['-', 'n', 1]]], ['call', 'f', [['-', 'n', 2]]]]]]),
      evencount: fnDef('f', ['n'], [['if', ['==', ['mod', 'n', 2], 0], [inc(1)]], ['if', ['<=', 'n', 1], [['ret', 1]]], ['ret', ['+', ['call', 'f', [['-', 'n', 1]]], ['call', 'f', [['-', 'n', 2]]]]]]),
      sumcount: fnDef('f', ['n'], [inc('n'), ['if', ['==', 'n', 0], [['ret', 0]]], ['ret', ['+', ['call', 'f', [['-', 'n', 1]]], 1]]])
    }[v], both = v === 'fibcount' || r() < 0.4;
    const prog = [['int', ['count', 'r']], ['init', [['count', 0]]], fn, ['set', 'r', ['call', 'f', [n]]], ...(both ? [['print', 'r']] : []), ['print', 'count']];
    return { prog, ask: ASK_PRINT, mutants: ['base-case', 'base-case-up'], steps: (ran, shown) => {
      const calls = ran.calls.f; return [`The call f(${n}) makes ${calls} calls in all (the base case also counts), and each one runs the lines that update count.`, `Following the calls in order, ${both ? 'r and count end up as' : 'count ends up as'} ${shown}.`];
    }, tip: 'A global variable is shared by every call. Count how many calls reach the line that changes it (and what each one adds), and do not restart the count in each call.' };
  });

  /* ---------- Quantitative (more): ages, clocks, mensuration, algebra, data sufficiency ---------- */
  const qmYears = v => units(v, 'year'), qmInt = v => Number.isInteger(v) && v > 0;
  const qmShow = u => v => `${fmt(v)} ${u}`;
  const qmPlus = n => n < 0 ? `− ${-n}` : `+ ${n}`, qmA = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w, qmX = (k, v = 'x') => k === 1 ? v : k === -1 ? '−' + v : `${k}${v}`.replace('-', '−');
  const qmTwo = r => shuffle(r, [...MEN, ...WOMEN]).slice(0, 2);
  /* n/d written as a mixed number: 16 4/11 */
  function qmMixed(n, d) { const g = gcd(n, d) || 1; n /= g; d /= g; const w = Math.floor(n / d), rest = n - w * d; return rest === 0 ? String(w) : w === 0 ? `${rest}/${d}` : `${w} ${rest}/${d}`; }

  /* --- Ages --- */
  const QM_ELDERS = [['father', 'son'], ['mother', 'daughter'], ['uncle', 'nephew'], ['teacher', 'student'], ['father', 'daughter'], ['mother', 'son']];
  B['age-sum-ratio'] = (r, m) => {
    const [p, q] = pick(r, [[2, 1], [3, 1], [3, 2], [4, 1], [5, 2], [5, 3], [7, 3], [4, 3], [7, 2]]), k = int(r, 4, 9), [E, Y] = pick(r, QM_ELDERS), S = (p + q) * k, ask = pick(r, ['older', 'younger']);
    const old = p * k, young = q * k, ans = ask === 'older' ? old : young;
    return numeric(r, m, `The sum of the ages of ${qmA(E)} and the ${Y} is ${S} years, and their ages are in the ratio ${p} : ${q}. How old is the ${ask === 'older' ? E : Y}?`, ans, {
      inputs: { S, p, q, ask }, show: qmYears, ok: qmInt, step: 2, wrong: [ask === 'older' ? young : old, S / 2, k],
      steps: [`Total parts = ${p} + ${q} = ${p + q}`, `One part = ${S} ÷ ${p + q} = ${k} years`, `The ${E} has ${p} parts = ${old} years and the ${Y} has ${q} parts = ${young} years`, `The ${ask === 'older' ? E : Y} is ${ans} years old`],
      tip: 'Add the ratio terms, divide the sum by that total to get one part, then multiply by the part you need.' });
  };
  B['age-diff-times'] = (r, m) => {
    const k = int(r, 2, 5), s = int(r, 4, Math.floor(70 / k)), d = (k - 1) * s, f = k * s, [E, Y] = pick(r, QM_ELDERS), ask = pick(r, [E, Y]), ans = ask === E ? f : s;
    return numeric(r, m, `${cap(qmA(E))} is ${k} times as old as the ${Y}, and ${E === 'mother' ? 'she' : 'he'} is ${d} years older. How old is the ${ask}?`, ans, {
      inputs: { k, d, ask: ask === E ? 'elder' : 'younger' }, show: qmYears, ok: qmInt, step: 2, wrong: [ask === E ? s : f, d, d / k, d / (k + 1)],
      steps: [`The ${E}'s age is ${k} parts and the ${Y}'s is 1 part, so the difference is ${k - 1} part${k > 2 ? 's' : ''} = ${d} years`, `One part = ${d} ÷ ${k - 1} = ${s} years (the ${Y})`, `The ${E} = ${k} × ${s} = ${f} years`],
      tip: `The gap between the ages is always (k − 1) times the younger age, so younger = gap ÷ (${k} − 1).` });
  };
  B['age-ratio-years'] = (r, m) => {
    const pool = m.level === 'medium' ? [[1, 3], [2, 5], [1, 4], [3, 8], [1, 2], [2, 3], [3, 4], [2, 7]] : [[3, 7], [4, 9], [5, 8], [3, 10], [5, 11], [4, 11], [2, 9], [3, 11]];
    for (let guard = 0; guard < 2000; guard++) {
      const [a, b] = pick(r, pool), k = int(r, 3, 12), n = pick(r, [2, 3, 4, 5, 6, 8, 10, 12]), dir = r() < (m.level === 'medium' ? 0.6 : 0.5) ? 1 : -1;
      const x = a * k + dir * n, y = b * k + dir * n; if (x <= 0 || b * k > 75) continue;
      const g = gcd(x, y), c = x / g, d = y / g; if (c * b === d * a || c > 30 || d > 45) continue;
      const [rel, pron, names] = pick(r, [['mother', 'her', WOMEN], ['father', 'his', MEN]]), name = pick(r, names), ask = pick(r, ['younger', 'elder']), ans = ask === 'younger' ? a * k : b * k, op = dir > 0 ? '+' : '−';
      return numeric(r, m, `The present ages of ${name} and ${pron} ${rel} are in the ratio ${a} : ${b}. ${dir > 0 ? `After ${n} years the ratio will be` : `${n} years ago the ratio was`} ${c} : ${d}. How old is ${ask === 'younger' ? name : `${pron} ${rel}`} now?`, ans, {
        inputs: { a, b, c, d, n, dir, ask }, show: qmYears, ok: qmInt, step: 2, wrong: [ans + n, ans - n, ask === 'younger' ? b * k : a * k],
        steps: [`Let the present ages be ${a}x and ${b}x`, `${dir > 0 ? 'After' : 'Before'} ${n} years: (${a}x ${op} ${n}) : (${b}x ${op} ${n}) = ${c} : ${d}`, `Cross-multiply: ${d}(${a}x ${op} ${n}) = ${c}(${b}x ${op} ${n}) → ${qmX(d * a - c * b)} = ${dir * n * (c - d)}${d * a - c * b === 1 ? '' : ` → x = ${k}`}`, `${name} is ${a} × ${k} = ${a * k} and ${pron} ${rel} is ${b} × ${k} = ${b * k}`],
        tip: 'Test the options: the right present age makes both ratios work. Remember the years are added to (or taken from) each person, not to the ratio.' });
    }
  };
  B['age-sum-years'] = (r, m) => {
    for (;;) {
      const [A, Bn] = qmTwo(r), k = int(r, 2, 5), n = int(r, 3, 10), y = int(r, 6, 25), x = k * (y + n) - n, S = x + y;
      if (x > 70 || x <= y) continue;
      const ask = pick(r, ['A', 'B']), ans = ask === 'A' ? x : y;
      return numeric(r, m, `The sum of the present ages of ${A} and ${Bn} is ${S} years. After ${n} years ${A} will be ${k} times as old as ${Bn}. How old is ${ask === 'A' ? A : Bn} now?`, ans, {
        inputs: { S, k, n, ask }, show: qmYears, ok: qmInt, step: 2, wrong: [ask === 'A' ? y : x, ans + n, ask === 'A' ? S * k / (k + 1) : S / (k + 1)],
        steps: [`Let ${Bn}'s age be y. Then ${A}'s age is ${S} − y`, `After ${n} years: ${S} − y + ${n} = ${k}(y + ${n})`, `${S + n} − y = ${k}y + ${k * n} → ${qmX(k + 1, 'y')} = ${S + n - k * n} → y = ${y}`, `${A} = ${S} − ${y} = ${x}`],
        tip: 'Put the unknown on the person whose future age is multiplied: the other age is just the sum minus it.' });
    }
  };
  B['age-ago-future'] = (r, m) => {
    for (let g = 0; g < 5000; g++) {
      const x = int(r, 2, 10), y = int(r, 2, 10), k = int(r, 3, 9), mm = int(r, 2, k - 1), num = (k - 1) * x + (mm - 1) * y;
      if (num % (k - mm)) continue;
      const s = num / (k - mm), F = k * (s - x) + x; if (s <= x || s > 40 || F > 80 || F - s < 18) continue;
      const name = pick(r, MEN), ask = pick(r, ['father', 'son']), ans = ask === 'father' ? F : s;
      return numeric(r, m, `${x} years ago ${name} was ${k} times as old as his son. ${y} years from now he will be ${mm} times as old as his son. How old is ${ask === 'father' ? name : 'his son'} now?`, ans, {
        inputs: { x, y, k, m: mm, ask }, show: qmYears, ok: qmInt, step: 2, wrong: [ask === 'father' ? F - x : s - x, ask === 'father' ? F + y : s + y, ask === 'father' ? s : F],
        steps: [`Let the son be s now. ${name} was ${k}(s − ${x}) ${x} years ago, so he is ${k}(s − ${x}) + ${x} = ${k}s − ${(k - 1) * x} now`, `In ${y} years: ${k}s − ${(k - 1) * x} + ${y} = ${mm}(s + ${y})`, `${qmX(k - mm, 's')} = ${(k - 1) * x} + ${(mm - 1) * y} = ${num}${k - mm === 1 ? '' : ` → s = ${s}`}`, `The son is ${s} and ${name} is ${k}(${s} − ${x}) + ${x} = ${F}`],
        tip: 'Two clues, two moments: write one equation for the past and one for the future in the same unknown, and subtract so the father drops out.' });
    }
    throw new Error('no ages found');
  };
  B['age-three'] = (r, m) => {
    const [A, Bn, C] = shuffle(r, [...MEN, ...WOMEN]).slice(0, 3), nm = { A, B: Bn, C };
    for (;;) {
      const t = int(r, 1, 3); let a, b, c, clues, steps, inputs, tip;
      if (t === 1) {
        const [p, q] = pick(r, [[2, 3], [3, 4], [1, 2], [3, 5], [2, 5], [4, 5], [3, 2], [5, 3]]), k = int(r, 2, 9), d = int(r, 3, 12); b = p * k; c = q * k; a = b + d;
        clues = [`${A} is ${d} years older than ${Bn}.`, `The ages of ${Bn} and ${C} are in the ratio ${p} : ${q}.`, `The sum of the ages of all three is ${a + b + c} years.`];
        inputs = { t, p, q, d, T: a + b + c };
        steps = [`Let ${Bn} = ${p}x and ${C} = ${q}x, so ${A} = ${p}x + ${d}`, `Sum: ${p}x + ${q}x + ${p}x + ${d} = ${a + b + c} → ${2 * p + q}x = ${a + b + c - d} → x = ${k}`, `${A} = ${a}, ${Bn} = ${b}, ${C} = ${c}`];
        tip = 'Express all three ages with one letter (the ratio part), then use the sum to find it.';
      } else if (t === 2) {
        const bb = int(r, 5, 25), d = int(r, 2, 10); if ((4 * bb + d) % 3) continue; b = bb; a = 2 * b; c = b + d; const avg = (a + b + c) / 3;
        clues = [`The average age of ${A}, ${Bn} and ${C} is ${avg} years.`, `${A} is twice as old as ${Bn}.`, `${C} is ${d} years older than ${Bn}.`];
        inputs = { t, avg, d };
        steps = [`Let ${Bn} = x. Then ${A} = 2x and ${C} = x + ${d}`, `Total = 3 × ${avg} = ${3 * avg} = 2x + x + x + ${d} = 4x + ${d} → x = ${b}`, `${A} = ${a}, ${Bn} = ${b}, ${C} = ${c}`];
        tip = 'An average hides a total: multiply it back by the number of people before using the other clues.';
      } else {
        const [p, q] = pick(r, [[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [2, 5]]), k = int(r, 3, 9), rr = int(r, 2, 8), n = int(r, 2, 6); a = p * k; b = q * k; c = b - rr; if (c < 3) continue;
        const T = a + b + c + 3 * n;
        clues = [`The ages of ${A} and ${Bn} are in the ratio ${p} : ${q}.`, `${Bn} is ${rr} years older than ${C}.`, `After ${n} years the sum of the ages of all three will be ${T} years.`];
        inputs = { t, p, q, rr, n, T };
        steps = [`Let ${A} = ${p}x, ${Bn} = ${q}x and ${C} = ${q}x − ${rr}`, `In ${n} years each is ${n} older: ${p}x + ${q}x + ${q}x − ${rr} + ${3 * n} = ${T} → ${p + 2 * q}x = ${T - 3 * n + rr} → x = ${k}`, `${A} = ${a}, ${Bn} = ${b}, ${C} = ${c}`];
        tip = 'Years passing add to every person: three people means 3 × the number of years in the total.';
      }
      if (Math.max(a, b, c) > 80 || new Set([a, b, c]).size < 3) continue;
      const ask = pick(r, ['A', 'B', 'C']), ages = { A: a, B: b, C: c }, ans = ages[ask], others = ['A', 'B', 'C'].filter(z => z !== ask);
      return numeric(r, m, `${clues.join(' ')} How old is ${nm[ask]}?`, ans, { inputs: { ...inputs, ask }, show: qmYears, ok: qmInt, step: 2, wrong: [ages[others[0]], ages[others[1]], (a + b + c) / 3],
        steps: [...steps, `${nm[ask]} is ${ans} years old`], tip });
    }
  };
  B['age-family'] = (r, m) => {
    const v = pick(r, ['youngest', 'leaves', 'husband', 'baby']);
    if (v === 'youngest') {
      const n = pick(r, [5, 6, 7]), j = int(r, 5, 8), y = int(r, 3, 12), a = j * (n - 1) + y, ans = n * j;
      return numeric(r, m, `The average age of a family of ${n} members is ${a} years. The youngest member is ${y} years old. What was the average age of the other ${n - 1} members when the youngest was born?`, ans, {
        inputs: { v, n, a, y }, show: qmYears, ok: qmInt, step: 2, wrong: [a - y, (n * a - y) / (n - 1), a],
        steps: [`Total age now = ${n} × ${a} = ${n * a}`, `Without the youngest: ${n * a} − ${y} = ${n * a - y} for ${n - 1} people`, `${y} years ago each of them was ${y} years younger: ${n * a - y} − ${n - 1} × ${y} = ${ans * (n - 1)}`, `Average = ${ans * (n - 1)} ÷ ${n - 1} = ${ans} years`],
        tip: 'Work with totals. Going back y years takes y off every person who was alive then, so the other n − 1 members lose (n − 1) × y between them.' });
    }
    if (v === 'leaves') {
      for (;;) {
        const n = int(r, 4, 8), b = int(r, 22, 40), p = int(r, 18, 62), tot = (n - 1) * b + p; if (tot % n) continue;
        const a = tot / n;
        return numeric(r, m, `The average age of a family of ${n} members is ${a} years. When one member leaves, the average age of the remaining ${n - 1} members becomes ${b} years. How old was the member who left?`, p, {
          inputs: { v, n, a, b }, show: qmYears, ok: qmInt, step: 3, wrong: [2 * a - b, n * (a - b), (n - 1) * b - (n - 1) * a],
          steps: [`Total before = ${n} × ${a} = ${n * a}`, `Total after = ${n - 1} × ${b} = ${(n - 1) * b}`, `Member who left = ${n * a} − ${(n - 1) * b} = ${p} years`],
          tip: 'The age of the person who leaves is the difference of the two totals, never the difference of the two averages.' });
      }
    }
    if (v === 'husband') {
      for (;;) {
        const H = int(r, 30, 55), W = int(r, 25, 50), C = int(r, 7, 20), n1 = int(r, 3, 6), n2 = int(r, 3, 6);
        if ((H + W + C - 3 * n1) % 3 || (W + C - 2 * n2) % 2 || C <= Math.max(n1, n2)) continue;
        const avg1 = (H + W + C - 3 * n1) / 3, avg2 = (W + C - 2 * n2) / 2;
        return numeric(r, m, `${n1} years ago the average age of a husband, his wife and their child was ${avg1} years. ${n2} years ago the average age of the wife and the child was ${avg2} years. What is the husband's present age?`, H, {
          inputs: { v, n1, n2, avg1, avg2 }, show: qmYears, ok: qmInt, step: 3, wrong: [3 * avg1 - 2 * avg2, 3 * avg1 + 3 * n1 - 2 * avg2, 3 * avg1 + 3 * n1 - 2 * avg2 - 2 * n2 + n2],
          steps: [`The three together: 3 × ${avg1} = ${3 * avg1} then, so ${3 * avg1} + 3 × ${n1} = ${3 * avg1 + 3 * n1} now`, `Wife and child: 2 × ${avg2} = ${2 * avg2} then, so ${2 * avg2} + 2 × ${n2} = ${2 * avg2 + 2 * n2} now`, `Husband = ${3 * avg1 + 3 * n1} − ${2 * avg2 + 2 * n2} = ${H} years`],
          tip: 'Bring each total to the present first: add (years × number of people) to it. Only then subtract.' });
      }
    }
    for (;;) {
      const n = int(r, 3, 6), a = int(r, 24, 40), t = int(r, 2, 6), tot = n * a + n * t + t; if (tot % (n + 1)) continue;
      const ans = tot / (n + 1);
      return numeric(r, m, `The average age of a family of ${n} members is ${a} years. A baby is born into the family. What is the average age of the whole family ${t} years after the baby's birth?`, ans, {
        inputs: { v, n, a, t }, show: qmYears, ok: qmInt, step: 2, wrong: [a + t, (n * a + n * t) / (n + 1), (n * a + t) / (n + 1)],
        steps: [`Today's total for the ${n} members = ${n} × ${a} = ${n * a}`, `${t} years later each has aged ${t}: ${n * a} + ${n} × ${t} = ${n * a + n * t}`, `The baby is ${t}: total = ${n * a + n * t} + ${t} = ${tot} for ${n + 1} people`, `Average = ${tot} ÷ ${n + 1} = ${ans} years`],
        tip: 'Add the years to every member who was there, then add the baby with its own age, then divide by the new head count.' });
    }
  };
  B['age-digits'] = (r, m) => {
    for (let g = 0; g < 5000; g++) {
      const t = int(r, 4, 9), u = int(r, 1, t - 2), F = 10 * t + u, S = 10 * u + t, D = F - S, mm = int(r, 2, 4), top = F - mm * S; if (top <= 0 || top % (mm - 1)) continue;
      const n = top / (mm - 1); if (n < 1 || n > 20) continue;
      const pairs = []; for (let uu = 1; uu <= 9; uu++) { const tt = uu + D / 9; if (tt <= 9) pairs.push([10 * tt + uu, 10 * uu + tt]); }
      const fits = pairs.filter(([f, s]) => f + n === mm * (s + n)); if (fits.length !== 1) continue;
      const wrongs = pairs.map(p => p[0]).filter(f => f !== F);
      const name = pick(r, MEN);
      return numeric(r, m, `The ages of ${name} and his son are two-digit numbers written with the same digits in reverse order. ${name} is ${D} years older than his son, and in ${n} years he will be ${mm} times as old as his son. How old is ${name} now?`, F, {
        inputs: { D, n, m: mm }, show: qmYears, ok: v => qmInt(v) && v < 100, step: 9, wrong: [S, ...wrongs],
        steps: [`Father 10a + b and son 10b + a differ by 9(a − b) = ${D}, so a − b = ${D / 9}`, `Possible (father, son): ${pairs.map(([f, s]) => `(${f}, ${s})`).join(', ')}`, `Test "in ${n} years father = ${mm} × son": ${F} + ${n} = ${F + n} and ${mm} × (${S} + ${n}) = ${mm * (S + n)} ✓; the other pairs fail`, `${name} is ${F}`],
        tip: 'Reversing the digits changes a number by a multiple of 9, so the age gap pins down the digit difference and leaves only a short list to test.' });
    }
    throw new Error('no ages found');
  };

  /* --- Clocks and calendars --- */
  const QM_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const QM_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const qmDow = (y, mo, d) => new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  const qmLeap = y => new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1;
  const qmDim = (y, mo) => new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const qmDoy = (y, mo, d) => Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1;
  const qmDate = (y, mo, d) => `${d} ${QM_MONTHS[mo - 1]} ${y}`;
  const qmRandDate = (r, y0, y1) => { const y = int(r, y0, y1), mo = int(r, 1, 12), d = int(r, 1, qmDim(y, mo)); return { y, mo, d }; };
  const qmHM = (h, mi) => `${h}:${String(mi).padStart(2, '0')}`;
  const qmNorm = a => { a = Math.abs(a) % 360; return a > 180 ? 360 - a : a; };
  const qmTime12 = min => { min = ((Math.round(min) % 1440) + 1440) % 1440; const h = Math.floor(min / 60); return `${h % 12 || 12}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const qmDay = i => QM_DAYS[((i % 7) + 7) % 7];

  B['clk-angle'] = (r, m) => {
    const h = int(r, 1, 12), mi = 5 * int(r, 0, 11), hh = h % 12, hourPos = 30 * hh + mi / 2, minPos = 6 * mi, raw = Math.abs(hourPos - minPos), ans = raw > 180 ? 360 - raw : raw;
    return numeric(r, m, `What is the angle between the hour hand and the minute hand of a clock at ${qmHM(h, mi)}?`, ans, {
      inputs: { h, m: mi }, show: v => `${fmt(v)}°`, ok: v => Number.isFinite(v) && v >= 0 && v <= 360, step: 5,
      wrong: [360 - ans, qmNorm(30 * hh - 6 * mi), qmNorm(hourPos + minPos), qmNorm(30 * hh - 5 * mi)],
      steps: [`Hour hand: 30 × ${hh} + ${mi} ÷ 2 = ${fmt(hourPos)}° from 12`, `Minute hand: 6 × ${mi} = ${minPos}° from 12`, `Difference = ${fmt(raw)}°${raw > 180 ? `, which is more than 180°, so the angle is 360° − ${fmt(raw)}° = ${fmt(ans)}°` : ''}`],
      tip: 'Angle = |30h − 5.5m|. The hour hand also creeps 0.5° every minute, so do not leave it on the numeral. If the answer is above 180°, take it from 360°.' });
  };
  B['clk-days-after'] = (r, m) => {
    const { y, mo, d } = qmRandDate(r, 2010, 2040), N = pick(r, [60, 100, 125, 150, 200, 250, 300, 365, 400, 500]) + int(r, 0, 9), back = r() < 0.3;
    const w0 = qmDow(y, mo, d), w1 = ((w0 + (back ? -N : N)) % 7 + 7) % 7;
    if (w1 !== new Date(Date.UTC(y, mo - 1, d + (back ? -N : N))).getUTCDay()) throw new Error('calendar mismatch');
    const odd = N % 7;
    return textual(r, m, `${qmDate(y, mo, d)} is a ${QM_DAYS[w0]}. What day of the week is it ${N} days ${back ? 'earlier' : 'later'}?`, QM_DAYS[w1],
      [qmDay(w1 + 1), qmDay(w1 - 1), qmDay(w0 + (back ? N : -N)), qmDay(w0 + Math.floor(N / 7))], k => qmDay(w1 + k), {
        inputs: { y, mo, d, N, back }, value: w1,
        steps: [`${N} = ${Math.floor(N / 7)} × 7 + ${odd}, so only the ${odd} odd day${odd === 1 ? '' : 's'} (left over after whole weeks) matter`, `${QM_DAYS[w0]} ${back ? '−' : '+'} ${odd} day${odd === 1 ? '' : 's'} = ${QM_DAYS[w1]}`],
        tip: `Divide by 7 and use only the remainder. Counting forward from ${QM_DAYS[w0]}, ${odd} day${odd === 1 ? '' : 's'} later is ${qmDay(w0 + odd)}; going back, count backwards.` });
  };
  B['clk-odd-days'] = (r, m) => {
    const t = pick(r, ['century', 'years', 'span']); let prompt, ans, wrong, steps, tip, inputs;
    if (t === 'century') {
      const c = int(r, 1, 4); ans = [5, 3, 1, 0][c - 1]; prompt = `How many odd days are there in ${c * 100} years?`; inputs = { t, c };
      wrong = [(5 * c) % 7, c === 4 ? 6 : 7 - ans, 2 * c % 7];
      steps = [`100 years have 24 leap years and 76 ordinary years: 76 × 1 + 24 × 2 = 124 odd-day units, and 124 = 17 weeks + 5, so 5 odd days`, c === 4 ? `400 years: 5 × 4 = 20, plus 1 because the fourth century's last year (divisible by 400) is a leap year = 21 = 3 weeks exactly, so 0 odd days` : `${c * 100} years: ${c} × 5 = ${5 * c} = ${Math.floor(5 * c / 7)} week${Math.floor(5 * c / 7) === 1 ? '' : 's'} + ${ans}, so ${ans} odd day${ans === 1 ? '' : 's'}`];
      tip = 'Remember 100 years → 5, 200 → 3, 300 → 1, 400 → 0 odd days. A century year is leap only if divisible by 400.';
    } else if (t === 'years') {
      const x = int(r, 2, 9), y = int(r, 1, 4); ans = (x + 2 * y) % 7; prompt = `How many odd days are there in a period of ${x} ordinary years and ${y} leap year${y > 1 ? 's' : ''}?`; inputs = { t, x, y };
      wrong = [(x + y) % 7, (2 * x + y) % 7, (x + 2 * y + 1) % 7];
      steps = [`An ordinary year is 365 = 52 weeks + 1, so 1 odd day. A leap year is 366 = 52 weeks + 2, so 2 odd days`, `${x} × 1 + ${y} × 2 = ${x + 2 * y}, and ${x + 2 * y} leaves ${ans} after whole weeks`];
      tip = 'Ordinary year → 1 odd day, leap year → 2 odd days. Add them and keep only the remainder after dividing by 7.';
    } else {
      const y1 = int(r, 1901, 2085), n = int(r, 5, 12), y2 = y1 + n - 1; let L = 0; for (let y = y1; y <= y2; y++) if (qmLeap(y)) L++;
      if ((Date.UTC(y2, 11, 31) - Date.UTC(y1, 0, 1)) / 864e5 + 1 !== 365 * n + L) throw new Error('year length mismatch');
      ans = (n + L) % 7; prompt = `How many odd days are there from 1 January ${y1} to 31 December ${y2} (both days included)?`; inputs = { t, y1, y2 };
      wrong = [n % 7, (n + 2 * L) % 7, (n + L + 1) % 7];
      steps = [`${n} years from ${y1} to ${y2}, of which ${L} are leap years`, `Odd days = ${n} × 1 + ${L} × 1 extra = ${n + L}`, `${n + L} leaves ${ans} after whole weeks`];
      tip = 'Each year gives 1 odd day, and each leap year gives one more. Count the leap years carefully (divisible by 4, and century years only if divisible by 400).';
    }
    return numeric(r, m, prompt, ans, { inputs, ok: v => Number.isInteger(v) && v >= 0 && v <= 6, fill: k => String((ans + k) % 7), wrong, steps, tip });
  };

  /* Elevenths of a minute (N, so the time is N/11 minutes past h o'clock) at which the minute hand is `gap` degrees ahead of the hour hand */
  const qmWhen = (h, gaps) => { const out = []; for (const gap of gaps) for (let j = -3; j <= 3; j++) { const N = 60 * h + 2 * gap + 720 * j; if (N > 0 && N < 660) out.push(N); } return out.sort((a, b) => a - b); };
  const QM_WHEN = { coincide: [0], opposite: [180], right: [90, 270] };
  B['clk-when'] = (r, m) => {
    const type = pick(r, ['coincide', 'opposite', 'right']);
    const hs = type === 'coincide' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : type === 'opposite' ? [0, 1, 2, 3, 4, 7, 8, 9, 10, 11] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const h = pick(r, hs), N = qmWhen(h, QM_WHEN[type])[0], shown = h || 12, text = n => `${qmMixed(n, 11)} minutes past ${shown}`, nxt = ((h + 1) % 12) || 12;
    const prompt = type === 'right' ? `After ${shown} o'clock, at what time are the hands of a clock at right angles for the first time?` : type === 'coincide' ? `At what time between ${shown} and ${nxt} o'clock do the hands of a clock coincide?` : `At what time between ${shown} and ${nxt} o'clock are the hands of a clock in a straight line, pointing in opposite directions?`;
    const naive = type === 'coincide' ? 55 * h : type === 'opposite' ? 11 * ((5 * h + 30) % 60) : 11 * ((5 * h + 15) % 60), others = qmWhen(h, QM_WHEN[type]).slice(1);
    const alt = hh => { const l = qmWhen(hh % 12, QM_WHEN[type]); return l.length ? l[0] : null; };
    const wrong = [naive, 660 - N, alt(h + 1), alt(h + 11), ...others].filter(n => n != null && n > 0 && n < 660 && n !== N).map(text);
    const X = N / 2 - 30 * h, eq = X >= 0 ? `6m − (${30 * h} + m/2) = ${X}` : `(${30 * h} + m/2) − 6m = ${-X}`;
    return textual(r, m, prompt, text(N), wrong, k => { const n = N + k * (k % 2 ? 1 : -1) * Math.ceil(k / 2); return n > 0 && n < 660 ? text(n) : null; }, {
      inputs: { type, h: shown }, value: N / 11,
      steps: [`m minutes after ${shown} o'clock the minute hand is at 6m° and the hour hand at ${30 * h} + m/2°`, type === 'coincide' ? `They coincide when 6m = ${30 * h} + m/2, so 5.5m = ${30 * h}` : type === 'opposite' ? `They are opposite when the gap is 180°: ${eq}` : `They are at right angles when the gap is 90° (or 270° the other way): ${eq}`, `m = ${N}/11 = ${qmMixed(N, 11)} minutes past ${shown}`],
      tip: type === 'coincide' ? 'Hands coincide at 60h/11 minutes past h (h = 1 to 10): the hour hand has a head start of 5h minute-spaces and the minute hand gains 11/12 of a space per minute.' : 'The minute hand gains 5.5° every minute on the hour hand. Divide the gap you need (after counting the hour hand’s head start) by 5.5.' });
  };
  function qmDowSteps(y, mo, d) {
    const base = y > 2000 ? 2000 : 1900, bc = base === 1900 ? 1 : 0, e = y - 1 - base, L = Math.floor(e / 4), doy = qmDoy(y, mo, d), tot = bc + e + L + doy;
    let L2 = 0; for (let k = base + 1; k < y; k++) if (qmLeap(k)) L2++;
    if (L2 !== L || tot % 7 !== qmDow(y, mo, d)) throw new Error('odd-days method disagrees with the calendar');
    return { bc, e, L, doy, tot, w: tot % 7, base, lines: [
      base === 1900 ? `1900 years = 1600 years (0 odd days) + 300 years (1 odd day) = 1 odd day` : `2000 years = 5 × 400 years = 0 odd days`,
      e ? `Complete years ${base + 1} to ${y - 1}: ${e} years with ${L} leap years, so ${e} + ${L} = ${e + L} → ${(e + L) % 7} odd day${(e + L) % 7 === 1 ? '' : 's'}` : `No complete years after ${base}`,
      `Days from 1 January to ${qmDate(y, mo, d)} (counting both): ${doy} → ${doy % 7} odd day${doy % 7 === 1 ? '' : 's'}`,
      `Total = ${bc} + ${(e + L) % 7} + ${doy % 7} = ${bc + (e + L) % 7 + doy % 7} → ${tot % 7} (0 = Sunday, 1 = Monday … 6 = Saturday) = ${QM_DAYS[tot % 7]}`] };
  }
  const QM_EVENTS = [[1947, 8, 15, 'India became independent on'], [1950, 1, 26, 'India became a republic on'], [1983, 6, 25, 'India won the cricket World Cup on'], [1969, 7, 20, 'the first Moon landing was on'], [2011, 4, 2, 'India won the World Cup final on'], [1991, 7, 24, 'the economic reforms were announced on']];
  B['clk-date-dow'] = (r, m) => {
    const ev = r() < 0.3 ? pick(r, QM_EVENTS) : null, { y, mo, d } = ev ? { y: ev[0], mo: ev[1], d: ev[2] } : qmRandDate(r, 1901, 2099), S = qmDowSteps(y, mo, d), w = S.w;
    const wrong = [qmDay(w + 1), qmDay(w - 1), qmDay(w - S.bc), qmDay(w - (S.L + S.e) % 7), qmDay(w + 2)];
    return textual(r, m, ev ? `${ev[3]} ${qmDate(y, mo, d)}. On which day of the week was that?` : `On which day of the week does ${qmDate(y, mo, d)} fall?`, QM_DAYS[w], wrong, k => qmDay(w + k), {
      inputs: { y, mo, d }, value: w, steps: S.lines, tip: 'Use the odd-days method: 1900 → 1 odd day, 2000 → 0; each ordinary year adds 1 and each leap year 2; the days up to the date count too. Take the total mod 7 (0 = Sunday).' });
  };
  B['clk-gain-loss'] = (r, m) => {
    const gain = r() < 0.5, b = pick(r, [1, 2, 3, 4, 5, 6]), a = pick(r, [2, 3, 4, 5, 6, 8, 10]), n = int(r, 1, Math.floor(12 / b)), E = b * n, s = int(r, 6, 10), start = s * 60, ch = a * n * (gain ? 1 : -1);
    const trueT = start + 60 * E, shown = trueT + ch, S = 60 * E + ch, per = `${a} minute${a > 1 ? 's' : ''} every ${b === 1 ? 'hour' : `${b} hours`}`;
    const naive = S * a / (60 * b), wrong = [shown, trueT + 2 * ch, Number.isInteger(naive) ? start + S - (gain ? 1 : -1) * naive : null].filter(x => x != null && x !== trueT).map(qmTime12);
    return textual(r, m, `A clock is set right at ${qmTime12(start)}. It ${gain ? 'gains' : 'loses'} ${per}. What is the correct time when the clock shows ${qmTime12(shown)}?`, qmTime12(trueT), wrong, k => qmTime12(trueT + 5 * Math.ceil(k / 2) * (k % 2 ? 1 : -1)), {
      inputs: { gain, a, b, start, shown }, value: trueT,
      steps: [`The clock shows ${S} minutes of progress (${qmTime12(start)} to ${qmTime12(shown)})`, `It ${gain ? 'gains' : 'loses'} ${a} min in ${b} hour${b > 1 ? 's' : ''}, so ${60 * b} true minutes appear as ${60 * b + (gain ? a : -a)} minutes on the clock`, `True time passed = ${S} × ${60 * b} ÷ ${60 * b + (gain ? a : -a)} = ${60 * E} minutes = ${E} hour${E > 1 ? 's' : ''}`, `Correct time = ${qmTime12(start)} + ${E} hour${E > 1 ? 's' : ''} = ${qmTime12(trueT)}`],
      tip: `True time = (time shown) × 60b ÷ (60b ${gain ? '+' : '−'} a). The clock's reading is the quantity that is wrong, so convert from it, not to it.` });
  };
  B['clk-same-calendar'] = (r, m) => {
    for (let g = 0; g < 500; g++) {
      const Y = int(r, 1901, 2070), leap = qmLeap(Y); let Z = 0;
      for (let y = Y + 1; y <= 2099; y++) if (qmLeap(y) === leap && qmDow(y, 1, 1) === qmDow(Y, 1, 1)) { Z = y; break; }
      if (!Z) continue;
      const trail = []; let acc = 0; for (let y = Y; y < Z; y++) { acc += qmLeap(y) ? 2 : 1; trail.push(`${y + 1} → ${acc}`); }
      const wrong = [Y + 6, Y + 11, Y + 28, Y + 5, Y + 12, Y + 7].filter(x => x !== Z).map(String);
      return textual(r, m, `Which is the next year after ${Y} that has exactly the same calendar as ${Y}?`, String(Z), wrong, k => String(Z + (k % 2 ? 1 : -1) * Math.ceil(k / 2)), {
        inputs: { Y }, value: Z,
        steps: [`${Y} is ${leap ? 'a leap year' : 'an ordinary year'}. The new year must have the same type and start on the same weekday, so the odd days must add up to a multiple of 7`, `Add 1 for each ordinary year and 2 for each leap year (total at the start of the year): ${trail.length > 12 ? trail.slice(0, 6).join(', ') + ' … ' + trail.slice(-3).join(', ') : trail.join(', ')}`, `${acc} is a multiple of 7 and ${Z} is ${leap ? 'a leap year' : 'an ordinary year'} too, so the calendars match in ${Z}`],
        tip: 'Count odd days year by year (1 for ordinary, 2 for leap) until the total is a multiple of 7 in a year of the same type. Ordinary years repeat after 6, 11 or 12 years, leap years usually after 28.' });
    }
    throw new Error('no repeating year found');
  };

  /* Hands: events in half-open [a, b) minutes after 12 o'clock, as elevenths of a minute */
  const qmEvents = (type, a, b) => { const out = []; for (const g of QM_WHEN[type]) for (let j = -1; j <= 26; j++) { const N = 2 * g + 720 * j; if (N >= 11 * a && N < 11 * b) out.push(N); } return out.sort((x, y) => x - y); };
  const QM_SAFE_HOURS = [1, 2, 4, 5, 7, 8, 10, 11];
  B['clk-times-day'] = (r, m) => {
    const type = pick(r, ['coincide', 'opposite', 'right']), txt = { coincide: 'do the hands of a clock coincide', opposite: 'do the hands of a clock point in exactly opposite directions', right: 'are the hands of a clock at right angles' }[type];
    const kind = pick(r, ['day', 'half', 'window', 'window']); let a = 0, b = 1440, prompt, L;
    if (kind === 'day') prompt = `How many times in a day (24 hours) ${txt}?`;
    else if (kind === 'half') { b = 720; prompt = `How many times in 12 hours (from one 12 o'clock to the next) ${txt}?`; }
    else {
      for (;;) { const s = pick(r, QM_SAFE_HOURS), e = pick(r, [...QM_SAFE_HOURS, ...QM_SAFE_HOURS.map(x => x + 12)]); if (e - s >= 4 && e - s <= 13) { a = 60 * s; b = 60 * e; L = e - s; break; } }
      const t12 = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
      prompt = `How many times between ${t12(a / 60)} and ${t12(b / 60)} on the same day ${txt}?`;
    }
    const ev = qmEvents(type, a, b), ans = ev.length, hours = (b - a) / 60, per = type === 'right' ? 22 : 11;
    const wrong = [hours, 2 * hours, Math.round(ans / 2), ans * 2, ans + 1, ans - 1, kind === 'day' ? per : 2 * per].filter(x => Number.isInteger(x) && x > 0 && x !== ans);
    const period = type === 'right' ? 360 : 720, steps = kind === 'window'
      ? [`The hands ${type === 'right' ? 'are at right angles' : type === 'coincide' ? 'coincide' : 'are opposite'} every ${qmMixed(period, 11)} minutes in a regular pattern, starting from 12 o'clock`, `Counting the moments inside the ${hours} hours (${60 * hours} minutes): the first is ${qmMixed(ev[0] - 11 * a, 11)} minutes after the start and the last is ${qmMixed(ev[ev.length - 1] - 11 * a, 11)} minutes after it`, `That gives ${ans} times`]
      : [`In 12 hours the hands coincide 11 times and are opposite 11 times (the 12th time is the 12 o'clock that starts the next round), so at right angles 22 times`, kind === 'day' ? `A day has two rounds of 12 hours: ${per} × 2 = ${ans}` : `So the answer is ${ans}`];
    return numeric(r, m, prompt, ans, { inputs: { type, a, b }, ok: v => Number.isInteger(v) && v > 0, wrong, steps, tip: 'In 12 hours: coincide 11, opposite 11, right angles 22. Double all of them for a day. For a partial window, use the repeat gap (65 5/11 min for coincide and opposite, 32 8/11 min for right angles).', fill: k => String(ans + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (type === 'right' ? 2 : 1)) });
  };
  B['clk-mirror'] = (r, m) => {
    const h = int(r, 1, 11), mi = 5 * int(r, 1, 11), shown = h * 60 + mi, real = 720 - shown, tm = t => { t = ((t % 720) + 720) % 720; return qmHM(Math.floor(t / 60) || 12, t % 60); };
    return textual(r, m, `A clock seen in a mirror shows ${qmHM(h, mi)}. What is the actual time?`, tm(real), [tm(real + 60), tm(shown), tm((12 - h) * 60 + mi), tm(real - 60)], k => tm(real + 5 * Math.ceil(k / 2) * (k % 2 ? 1 : -1)), {
      inputs: { h, m: mi }, value: real,
      steps: [`Actual time = 11:60 − mirror time (the hands swap sides about the 12–6 line)`, `11 h 60 min − ${h} h ${mi} min = ${11 - h} h ${60 - mi} min`, `Actual time = ${tm(real)}`],
      tip: 'Subtract the mirror time from 11:60 (or from 12:00). Borrow the hour: 12:00 − 8:20 is 3:40, not 4:40.' });
  };
  B['clk-dow-century'] = (r, m) => {
    for (let g = 0; g < 2000; g++) {
      const n = pick(r, [100, 100, 100, 60, 75, 80, 90, 120, 125, 140]), fwd = r() < 0.5, K = int(r, 1901, 2099), O = fwd ? K + n : K - n; if (O < 1901 || O > 2099) continue;
      const { mo, d } = qmRandDate(r, K, K); if (d > qmDim(O, mo)) continue;
      const w0 = qmDow(K, mo, d), w1 = qmDow(O, mo, d), lo = Math.min(K, O), hi = Math.max(K, O), t0 = Date.UTC(lo, mo - 1, d), t1 = Date.UTC(hi, mo - 1, d); let L = 0;
      for (let y = lo; y <= hi; y++) { const f = Date.UTC(y, 1, 29); if (qmLeap(y) && f > t0 && f <= t1) L++; }
      const days = n * 365 + L; if ((t1 - t0) / 864e5 !== days || ((w0 + (fwd ? days : -days)) % 7 + 7) % 7 !== w1) throw new Error('century count mismatch');
      const odd = days % 7, steps = [`${n} years contain ${L} leap days${lo < 2000 && hi > 2000 ? ' (remember that 2000 is a leap year because it is divisible by 400)' : ''}, so the gap is ${n} × 365 + ${L} = ${days} days`, `${days} = ${Math.floor(days / 7)} × 7 + ${odd} → ${odd} odd day${odd === 1 ? '' : 's'}`, `${QM_DAYS[w0]} ${fwd ? '+' : '−'} ${odd} = ${QM_DAYS[w1]}`];
      const sgn = fwd ? 1 : -1, wrong = [qmDay(w0 + sgn * (n % 7)), qmDay(w0 + sgn * ((n + L - 1) % 7)), qmDay(w0 + sgn * ((n + L + 1) % 7)), qmDay(w0 + sgn * (n === 100 ? 5 : n + Math.floor(n / 4)))];
      return textual(r, m, `${qmDate(K, mo, d)} is a ${QM_DAYS[w0]}. On which day of the week does ${qmDate(O, mo, d)} fall?`, QM_DAYS[w1], wrong, k => qmDay(w1 + k), {
        inputs: { K, O, mo, d }, value: w1, steps, tip: 'Count the leap days between the two dates (watch the century year 2000, which is leap), add them to 365 × years and keep only the remainder after dividing by 7. Go back if the other date is earlier.' });
    }
    throw new Error('no date found');
  };

  /* --- Area and volume: π = 22/7 and radii that are multiples of 7, so answers are exact or clean to 2 decimal places --- */
  const QM_CONES = [[7, 24, 25], [14, 48, 50], [21, 20, 29], [21, 28, 35], [28, 21, 35], [35, 12, 37]];
  const qmDp = v => Number.isInteger(v) ? '' : ' Give the answer correct to 2 decimal places.';
  const qmPi = (n, d = 1) => 22 * n / (7 * d), qmPi314 = n => 3.14 * n;
  B['mens-rect'] = (r, m) => {
    const [u, ctx] = pick(r, [['m', 'field'], ['m', 'hall'], ['cm', 'sheet of cardboard'], ['m', 'park'], ['cm', 'notice board'], ['m', 'plot']]), w = int(r, 4, 25), l = w + int(r, 2, 20), t = pick(r, ['area', 'perimeter', 'side']), U = u + '²';
    if (t === 'area') return numeric(r, m, `A rectangular ${ctx} is ${l} ${u} long and ${w} ${u} wide. What is its area?`, l * w, { inputs: { t, l, w }, show: qmShow(U), wrong: [2 * (l + w), l + w, l * w / 2], steps: [`Area = length × breadth = ${l} × ${w} = ${l * w} ${U}`], tip: 'Area is in square units and multiplies the two sides; perimeter is in plain units and adds them.' });
    if (t === 'perimeter') return numeric(r, m, `A rectangular ${ctx} is ${l} ${u} long and ${w} ${u} wide. What is the distance all the way round its edge?`, 2 * (l + w), { inputs: { t, l, w }, show: qmShow(u), wrong: [l * w, l + w, 2 * l + w], steps: [`Perimeter = 2 × (length + breadth) = 2 × (${l} + ${w}) = ${2 * (l + w)} ${u}`], tip: 'Going round the edge covers each pair of sides twice: 2 × (l + b), not l × b.' });
    const A = l * w;
    return numeric(r, m, `The area of a rectangular ${ctx} is ${fmt(A)} ${U} and its length is ${l} ${u}. What is its perimeter?`, 2 * (l + w), { inputs: { t, A, l }, show: qmShow(u), wrong: [w, l + w, A], steps: [`Breadth = area ÷ length = ${fmt(A)} ÷ ${l} = ${w} ${u}`, `Perimeter = 2 × (${l} + ${w}) = ${2 * (l + w)} ${u}`], tip: 'Find the missing side from the area first, then use 2 × (l + b). Do not stop at the breadth.' });
  };
  B['mens-square'] = (r, m) => {
    const s = int(r, 3, 30), u = pick(r, ['m', 'cm']), U = u + '²', t = pick(r, ['p2a', 'a2p', 'same']);
    if (t === 'p2a') return numeric(r, m, `The perimeter of a square plot is ${4 * s} ${u}. What is its area?`, s * s, { inputs: { t, s }, show: qmShow(U), ok: qmInt, wrong: [(2 * s) ** 2, 4 * s * s, 4 * s], steps: [`Side = perimeter ÷ 4 = ${4 * s} ÷ 4 = ${s} ${u}`, `Area = side² = ${s}² = ${s * s} ${U}`], tip: 'Square: perimeter = 4 × side, area = side × side. Find the side first.' });
    if (t === 'a2p') return numeric(r, m, `The area of a square sheet is ${s * s} ${U}. What is its perimeter?`, 4 * s, { inputs: { t, s }, show: qmShow(u), ok: qmInt, wrong: [2 * s, s, s * s / 4], steps: [`Side = √${s * s} = ${s} ${u}`, `Perimeter = 4 × ${s} = ${4 * s} ${u}`], tip: 'Take the square root for the side, then multiply by 4. A square sheet of area 100 has a side of 10, not 25.' });
    const d2 = int(r, 1, Math.min(s - 1, 12)), L = s + d2, W = s - d2;
    return numeric(r, m, `A square and a rectangle have the same perimeter. The rectangle is ${L} ${u} long and ${W} ${u} wide. What is the side of the square?`, s, { inputs: { t, L, W }, show: qmShow(u), wrong: [Math.sqrt(L * W), L + W, 2 * (L + W) / 8], steps: [`Perimeter of the rectangle = 2 × (${L} + ${W}) = ${2 * (L + W)} ${u}`, `Side of the square = ${2 * (L + W)} ÷ 4 = ${s} ${u}`], tip: 'Equal perimeters means equal totals of edge length, not equal areas: side = (l + b) ÷ 2.' });
  };
  B['mens-circle'] = (r, m) => {
    const rad = 7 * int(r, 1, 6), u = pick(r, ['cm', 'm']), U = u + '²', t = pick(r, ['area', 'circ', 'c2a', 'wheel']), useD = r() < 0.4, thing = pick(r, ['circular garden', 'round table', 'circular pond', 'circular ground']);
    const what = useD ? `diameter ${2 * rad} ${u}` : `radius ${rad} ${u}`;
    if (t === 'area') return numeric(r, m, `A ${thing} has ${what}. What is its area? (Take π = 22/7.)`, qmPi(rad * rad), { inputs: { t, rad, useD }, show: qmShow(U), wrong: [useD ? qmPi((2 * rad) ** 2) : qmPi(2 * rad), qmPi314(rad * rad), qmPi(2 * rad * rad)],
      steps: [`Radius = ${rad} ${u}${useD ? ` (half of the diameter ${2 * rad})` : ''}`, `Area = π r² = 22/7 × ${rad}² = ${fmt(qmPi(rad * rad))} ${U}`], tip: `Area uses r², and radius is half the diameter. With r a multiple of 7, 22/7 cancels: 22 × ${rad / 7} × ${rad} = ${fmt(qmPi(rad * rad))}.` });
    if (t === 'circ') return numeric(r, m, `A ${thing} has ${what}. What is the length of its boundary (its circumference)? (Take π = 22/7.)`, qmPi(2 * rad), { inputs: { t, rad, useD }, show: qmShow(u), wrong: [qmPi(rad), qmPi(rad * rad), qmPi314(2 * rad), useD ? qmPi(4 * rad) : qmPi(4 * rad * rad)],
      steps: [`Radius = ${rad} ${u}`, `Circumference = 2πr = 2 × 22/7 × ${rad} = ${fmt(qmPi(2 * rad))} ${u}`], tip: 'Circumference = 2πr = πd. Forgetting the 2 (using πr) is the most common slip.' });
    if (t === 'c2a') return numeric(r, m, `The circumference of a ${thing} is ${fmt(qmPi(2 * rad))} ${u}. What is its area? (Take π = 22/7.)`, qmPi(rad * rad), { inputs: { t, C: qmPi(2 * rad) }, show: qmShow(U), wrong: [qmPi((qmPi(2 * rad) / 2) ** 2), qmPi(2 * rad) * rad, qmPi(rad * rad) / 2],
      steps: [`2πr = ${fmt(qmPi(2 * rad))} → r = ${fmt(qmPi(2 * rad))} × 7 ÷ 44 = ${rad} ${u}`, `Area = πr² = 22/7 × ${rad}² = ${fmt(qmPi(rad * rad))} ${U}`], tip: 'Go from circumference to radius first (r = C ÷ 2π), then to area. Using C ÷ 2 as the radius overshoots badly.' });
    const N = 25 * int(r, 2, 20), cm = rad, dist = qmPi(2 * cm) * N / 100;
    return numeric(r, m, `A wheel has a radius of ${cm} cm. How many complete turns does it make to cover ${fmt(dist)} metres? (Take π = 22/7.)`, N, { inputs: { t, rad: cm, dist }, show: v => fmt(v), ok: v => Number.isInteger(v) && v > 0, step: 10, wrong: [dist * 100 / qmPi(cm), dist * 100 / qmPi(cm * cm), dist / qmPi(2 * cm)],
      steps: [`One turn covers the circumference = 2 × 22/7 × ${cm} = ${fmt(qmPi(2 * cm))} cm`, `Distance = ${fmt(dist)} m = ${fmt(dist * 100)} cm`, `Turns = ${fmt(dist * 100)} ÷ ${fmt(qmPi(2 * cm))} = ${N}`], tip: 'Convert the distance to the same unit as the wheel first, then divide by one circumference.' });
  };
  B['mens-cuboid'] = (r, m) => {
    const l = int(r, 3, 15), b = int(r, 2, 12), h = int(r, 2, 10), t = pick(r, ['volume', 'height', 'litres', 'tsa', 'cubes']), thing = pick(r, ['box', 'tank', 'room', 'container']);
    if (t === 'volume') return numeric(r, m, `A ${thing} measures ${l} cm × ${b} cm × ${h} cm. What is its volume?`, l * b * h, { inputs: { t, l, b, h }, show: qmShow('cm³'), wrong: [2 * (l * b + b * h + h * l), l + b + h, l * b], steps: [`Volume = l × b × h = ${l} × ${b} × ${h} = ${l * b * h} cm³`], tip: 'Volume multiplies all three edges. Adding them, or using the surface-area formula, is a different quantity.' });
    if (t === 'height') return numeric(r, m, `A cuboid has a volume of ${fmt(l * b * h)} cm³ and a base of ${l} cm × ${b} cm. What is its height?`, h, { inputs: { t, V: l * b * h, l, b }, show: qmShow('cm'), wrong: [l * b * h / l, l * b * h / (l + b), l * b * h / (2 * (l + b))], steps: [`Base area = ${l} × ${b} = ${l * b} cm²`, `Height = volume ÷ base area = ${fmt(l * b * h)} ÷ ${l * b} = ${h} cm`], tip: 'Volume = base area × height, so height = volume ÷ base area.' });
    if (t === 'litres') { const L = int(r, 2, 6), B2 = int(r, 2, 5), H = int(r, 1, 4); return numeric(r, m, `A water tank is ${L} m long, ${B2} m wide and ${H} m deep. How many litres of water does it hold when full? (1 m³ = 1000 litres)`, L * B2 * H * 1000, { inputs: { t, L, B: B2, H }, show: v => `${fmt(v)} litres`, wrong: [L * B2 * H, L * B2 * H * 100, L * B2 * H * 10000], step: 1000, steps: [`Volume = ${L} × ${B2} × ${H} = ${L * B2 * H} m³`, `1 m³ = 1000 litres, so ${L * B2 * H} × 1000 = ${fmt(L * B2 * H * 1000)} litres`], tip: '1 m³ = 1000 litres (1 litre is 1000 cm³). Leaving the answer in m³ or multiplying by 100 are the usual slips.' }); }
    if (t === 'tsa') return numeric(r, m, `Find the total surface area of a cuboid ${l} cm long, ${b} cm wide and ${h} cm high.`, 2 * (l * b + b * h + h * l), { inputs: { t, l, b, h }, show: qmShow('cm²'), wrong: [l * b * h, 2 * (l + b + h), l * b + b * h + h * l], steps: [`Three pairs of faces: ${l} × ${b}, ${b} × ${h}, ${h} × ${l}`, `Total = 2 × (${l * b} + ${b * h} + ${h * l}) = ${2 * (l * b + b * h + h * l)} cm²`], tip: 'A cuboid has six faces in three equal pairs. Add the three different face areas and double.' });
    const s = pick(r, [1, 2, 3, 4, 5]), n = int(r, 2, 5), a = s * int(r, 3, 6), c = s * int(r, 2, 5), d = s * n, cubes = (a / s) * (c / s) * n;
    return numeric(r, m, `How many cubes of side ${s} cm fit exactly in a box of ${a} cm × ${c} cm × ${d} cm?`, cubes, { inputs: { t, s, a, c, d }, show: v => fmt(v), ok: qmInt, step: 4, wrong: [a * c * d / s, a * c * d / (s * s), (a + c + d) / s], steps: [`Cubes along each edge: ${a / s}, ${c / s} and ${d / s}`, `Number = ${a / s} × ${c / s} × ${d / s} = ${cubes}`], tip: 'Divide each edge by the cube side, then multiply the three counts (or divide the two volumes).' });
  };
  B['mens-path'] = (r, m) => {
    const L = int(r, 12, 40), W = int(r, 8, L - 2), w = pick(r, [1, 2, 3, 4]), t = pick(r, ['outside', 'inside', 'cross']), rate = pick(r, [20, 25, 40, 50, 60]), cost = r() < 0.4;
    let area, wrong, steps, intro;
    if (t === 'outside') { area = (L + 2 * w) * (W + 2 * w) - L * W; wrong = [2 * w * (L + W), (L + 2 * w) * (W + 2 * w), w * (L + W)]; intro = `A rectangular garden is ${L} m × ${W} m. A path ${w} m wide runs all round it on the outside.`; steps = [`Outer rectangle = (${L} + ${2 * w}) × (${W} + ${2 * w}) = ${(L + 2 * w) * (W + 2 * w)} m²`, `Path = ${(L + 2 * w) * (W + 2 * w)} − ${L * W} = ${area} m²`]; }
    else if (t === 'inside') { area = L * W - (L - 2 * w) * (W - 2 * w); wrong = [2 * w * (L + W), L * W, 2 * w * (L + W) - 2 * w * w]; intro = `A rectangular garden is ${L} m × ${W} m. A path ${w} m wide runs all round it on the inside, along the fence.`; steps = [`Inner rectangle = (${L} − ${2 * w}) × (${W} − ${2 * w}) = ${(L - 2 * w) * (W - 2 * w)} m²`, `Path = ${L * W} − ${(L - 2 * w) * (W - 2 * w)} = ${area} m²`]; }
    else { area = (L + W) * w - w * w; wrong = [(L + W) * w, L * w + W * w + w * w, 2 * (L + W) * w - w * w]; intro = `A rectangular lawn is ${L} m × ${W} m. Two paths, each ${w} m wide, run through the middle of the lawn, one parallel to each side and crossing each other.`; steps = [`Path along the length = ${L} × ${w} = ${L * w} m², path along the width = ${W} × ${w} = ${W * w} m²`, `The square where they cross, ${w} × ${w} = ${w * w} m², is counted twice, so path = ${L * w} + ${W * w} − ${w * w} = ${area} m²`]; }
    const base = { inputs: { t, L, W, w, rate: cost ? rate : 0 } };
    if (cost) return numeric(r, m, `${intro} What is the cost of paving the path at ₹${rate} per m²?`, area * rate, { ...base, show: rupees, step: 100, wrong: wrong.map(x => x * rate), steps: [...steps, `Cost = ${area} × ${rate} = ₹${fmt(area * rate)}`], tip: t === 'cross' ? 'Crossing paths share one square: subtract it once. Then multiply by the rate.' : 'Path area = bigger rectangle − smaller rectangle. Add 2w to each side outside, subtract 2w inside. Do not forget the four corner squares.' });
    return numeric(r, m, `${intro} What is the area of the path?`, area, { ...base, show: qmShow('m²'), wrong, steps, tip: t === 'cross' ? 'Crossing paths share one square: subtract it once.' : 'Path area = bigger rectangle − smaller rectangle. 2w × (L + W) misses the four corner squares of 4w².' });
  };
  B['mens-solid'] = (r, m) => {
    const shape = pick(r, ['cylinder', 'cone', 'sphere', 'hemisphere']), u = pick(r, ['cm', 'm']), S2 = u + '²', S3 = u + '³'; let rad, h, l, ask, ans, wrong, steps, text, tip, unit;
    if (shape === 'cylinder') {
      rad = 7 * int(r, 1, 3); h = int(r, 4, 30); ask = pick(r, ['volume', 'curved surface area', 'total surface area']); text = `A cylinder has a base radius of ${rad} ${u} and a height of ${h} ${u}.`;
      if (ask === 'volume') { ans = qmPi(rad * rad * h); unit = S3; wrong = [qmPi(rad * h), qmPi(2 * rad * h), ans / 3, qmPi314(rad * rad * h)]; steps = [`Volume = πr²h = 22/7 × ${rad}² × ${h} = ${fmt(ans)} ${S3}`]; tip = 'Volume = πr²h: the radius is squared. πrh or 2πrh are other quantities.'; }
      else if (ask === 'curved surface area') { ans = qmPi(2 * rad * h); unit = S2; wrong = [qmPi(rad * rad * h), qmPi(2 * rad * (rad + h)), qmPi(rad * h), 2 * qmPi314(rad * h)]; steps = [`Curved surface = 2πrh = 2 × 22/7 × ${rad} × ${h} = ${fmt(ans)} ${S2}`]; tip = 'Curved surface 2πrh (unroll it into a rectangle 2πr by h); total adds two circles: 2πr(r + h).'; }
      else { ans = qmPi(2 * rad * (rad + h)); unit = S2; wrong = [qmPi(2 * rad * h), qmPi(2 * rad * h + rad * rad), qmPi(rad * rad * h), qmPi(2 * rad * h) + qmPi(2 * rad)]; steps = [`Total surface = 2πr(r + h) = 2 × 22/7 × ${rad} × (${rad} + ${h}) = ${fmt(ans)} ${S2}`]; tip = 'Total surface = curved part + two circular ends: 2πrh + 2πr² = 2πr(r + h).'; }
    } else if (shape === 'cone') {
      [rad, h, l] = pick(r, QM_CONES); ask = pick(r, ['volume', 'curved surface area', 'total surface area']); text = `A cone has a base radius of ${rad} ${u} and a vertical height of ${h} ${u}.`;
      if (ask === 'volume') { ans = qmPi(rad * rad * h, 3); unit = S3; wrong = [qmPi(rad * rad * h), qmPi(rad * rad * l, 3), qmPi(rad * h, 3)]; steps = [`Volume = ⅓πr²h = ⅓ × 22/7 × ${rad}² × ${h} = ${fmt(ans)} ${S3}`]; tip = 'A cone is one third of the cylinder with the same base and height. Use the vertical height here, not the slant.'; }
      else { const csa = qmPi(rad * l); steps = [`Slant height l = √(r² + h²) = √(${rad}² + ${h}²) = ${l} ${u}`]; if (ask === 'curved surface area') { ans = csa; wrong = [qmPi(rad * h), qmPi(rad * (l + rad)), qmPi(rad * rad * h, 3)]; steps.push(`Curved surface = πrl = 22/7 × ${rad} × ${l} = ${fmt(ans)} ${S2}`); tip = 'Curved surface = πrl with the slant height l = √(r² + h²). Using the vertical height is the classic slip.'; } else { ans = qmPi(rad * (l + rad)); wrong = [csa, qmPi(rad * (h + rad)), qmPi(rad * l) + qmPi(2 * rad * rad)]; steps.push(`Total surface = πr(l + r) = 22/7 × ${rad} × (${l} + ${rad}) = ${fmt(ans)} ${S2}`); tip = 'Total surface = curved surface + base circle = πr(l + r). Find l from Pythagoras first.'; } unit = S2; }
    } else if (shape === 'sphere') {
      rad = 7 * int(r, 1, 3); ask = pick(r, ['volume', 'surface area']); text = `A sphere has a radius of ${rad} ${u}.`;
      if (ask === 'volume') { ans = qmPi(4 * rad ** 3, 3); unit = S3; wrong = [qmPi(4 * rad * rad), qmPi(4 * rad * rad, 3), qmPi(2 * rad ** 3, 3), qmPi314(4 * rad ** 3) / 3]; steps = [`Volume = 4/3 πr³ = 4/3 × 22/7 × ${rad}³ = ${fmt(ans)} ${S3}`]; tip = 'Volume 4/3 πr³ (cubed), surface area 4πr² (squared). Mixing the two is the usual error.'; }
      else { ans = qmPi(4 * rad * rad); unit = S2; wrong = [qmPi(4 * rad ** 3, 3), qmPi(rad * rad), qmPi(2 * rad * rad), qmPi314(4 * rad * rad)]; steps = [`Surface area = 4πr² = 4 × 22/7 × ${rad}² = ${fmt(ans)} ${S2}`]; tip = 'A sphere\'s surface is four times the area of its great circle: 4πr².'; }
    } else {
      rad = 7 * int(r, 1, 3); ask = pick(r, ['volume', 'curved surface area', 'total surface area']); text = `A solid hemisphere has a radius of ${rad} ${u}.`;
      if (ask === 'volume') { ans = qmPi(2 * rad ** 3, 3); unit = S3; wrong = [qmPi(4 * rad ** 3, 3), qmPi(2 * rad * rad), qmPi(rad ** 3, 3)]; steps = [`Volume = ⅔πr³ = ⅔ × 22/7 × ${rad}³ = ${fmt(ans)} ${S3}`]; tip = 'A hemisphere is half a sphere: ⅔πr³.'; }
      else if (ask === 'curved surface area') { ans = qmPi(2 * rad * rad); unit = S2; wrong = [qmPi(3 * rad * rad), qmPi(4 * rad * rad), qmPi(rad * rad)]; steps = [`Curved surface = 2πr² = 2 × 22/7 × ${rad}² = ${fmt(ans)} ${S2}`]; tip = 'Curved surface of a hemisphere = 2πr²; total adds the flat circle πr² to make 3πr².'; }
      else { ans = qmPi(3 * rad * rad); unit = S2; wrong = [qmPi(2 * rad * rad), qmPi(4 * rad * rad), qmPi(rad * rad)]; steps = [`Total surface = 2πr² + πr² = 3πr² = 3 × 22/7 × ${rad}² = ${fmt(ans)} ${S2}`]; tip = 'A solid hemisphere has a curved face (2πr²) and a flat circular face (πr²): 3πr² in all.'; }
    }
    return numeric(r, m, `${text} What is its ${ask}? (Take π = 22/7.)${qmDp(ans)}`, ans, { inputs: { shape, ask, rad, h: h ?? null }, show: qmShow(unit), wrong, steps, tip });
  };
  let QM_RECAST = null;
  const QM_3V = { sphere: a => 4 * a[0] ** 3, cylinder: a => 3 * a[0] ** 2 * a[1], cone: a => a[0] ** 2 * a[1] };   /* 3 × volume ÷ π */
  function qmRecastTable() {
    if (QM_RECAST) return QM_RECAST;
    const bigs = [], smalls = [];
    for (let R = 3; R <= 15; R++) bigs.push(['sphere', [R]]);
    for (let a = 2; a <= 12; a++) for (let h = 3; h <= 30; h++) { bigs.push(['cylinder', [a, h]]); if (a >= 3) bigs.push(['cone', [a, h]]); }
    for (let a = 1; a <= 6; a++) smalls.push(['sphere', [a]]);
    for (let a = 1; a <= 6; a++) for (let h = 1; h <= 12; h++) { smalls.push(['cylinder', [a, h]]); smalls.push(['cone', [a, h]]); }
    const out = []; for (const b of bigs) for (const s of smalls) { const n = QM_3V[b[0]](b[1]) / QM_3V[s[0]](s[1]); if (Number.isInteger(n) && n >= 2 && n <= 200 && (b[0] !== s[0] || b[1].some((x, i) => x !== s[1][i])) && b[1][0] > s[1][0]) out.push([b, s, n]); }
    return (QM_RECAST = out);
  }
  const qmDescribe = (s, small) => s[0] === 'sphere' ? `${small ? 'spheres' : 'sphere'} of radius ${s[1][0]} cm` : s[0] === 'cylinder' ? `${small ? 'cylinders' : 'cylinder'} of radius ${s[1][0]} cm and height ${s[1][1]} cm` : `${small ? 'cones' : 'cone'} of base radius ${s[1][0]} cm and height ${s[1][1]} cm`;
  const qmFormula = s => s[0] === 'sphere' ? `4/3 π × ${s[1][0]}³` : s[0] === 'cylinder' ? `π × ${s[1][0]}² × ${s[1][1]}` : `1/3 π × ${s[1][0]}² × ${s[1][1]}`;
  B['mens-recast'] = (r, m) => {
    const table = qmRecastTable(), [big, small, n] = pick(r, table), B3 = QM_3V[big[0]](big[1]), S3 = QM_3V[small[0]](small[1]);
    const noThird = s => s[0] === 'cone' ? 3 * s[1][0] ** 2 * s[1][1] : QM_3V[s[0]](s[1]), n1 = noThird(big) / noThird(small), n2 = big[0] === 'sphere' && small[0] === 'sphere' ? big[1][0] / small[1][0] : null;
    const halfSphere = s => s[0] === 'sphere' ? 2 * s[1][0] ** 3 : QM_3V[s[0]](s[1]), n3 = halfSphere(big) / halfSphere(small);
    return numeric(r, m, `A solid metal ${qmDescribe(big, false)} is melted and recast into small ${qmDescribe(small, true)}. How many small pieces can be made, assuming no metal is lost?`, n, {
      inputs: { big, small }, show: v => fmt(v), ok: qmInt, step: Math.max(1, Math.round(n * 0.1)), wrong: [n1, n2, n3, n * 2, n / 2],
      steps: [`Volume of the big solid = ${qmFormula(big)}`, `Volume of one small piece = ${qmFormula(small)}`, `Number = big ÷ small. The π cancels: ${fmt(B3)}/3 ÷ ${fmt(S3)}/3 = ${fmt(B3)} ÷ ${fmt(S3)} = ${n}`],
      tip: 'Melting keeps the volume. Write both volumes, cancel π (and any ⅓ or 4/3 that does not match) and divide. A cone has the ⅓, a cylinder does not.' });
  };
  B['mens-percent'] = (r, m) => {
    for (let g = 0; g < 500; g++) {
      const shape = pick(r, ['rect', 'circle', 'cube', 'cylinder', 'cuboid', 'square']), P = () => pick(r, [10, 20, 25, 50, -10, -20, -25, -50]); let ch, q, prompt, qty, steps;
      const word = x => `${x > 0 ? 'increased' : 'decreased'} by ${Math.abs(x)}%`;
      if (shape === 'rect') { const a = P(), b = P(); ch = [a, b]; qty = 'area'; prompt = `The length of a rectangle is ${word(a)} and its breadth is ${word(b)}. What is the percentage change in its area?`; }
      else if (shape === 'circle') { const a = P(); ch = [a, a]; qty = 'area'; prompt = `The radius of a circle is ${word(a)}. What is the percentage change in its area?`; }
      else if (shape === 'square') { const a = P(); ch = [a, a]; qty = 'area'; prompt = `The side of a square is ${word(a)}. What is the percentage change in its area?`; }
      else if (shape === 'cube') { const a = P(); ch = [a, a, a]; qty = 'volume'; prompt = `The edge of a cube is ${word(a)}. What is the percentage change in its volume?`; }
      else if (shape === 'cylinder') { const a = P(), b = P(); ch = [a, a, b]; qty = 'volume'; prompt = `The radius of a cylinder is ${word(a)} and its height is ${word(b)}. What is the percentage change in its volume?`; }
      else { const a = P(), b = P(), c = P(); ch = [a, b, c]; qty = 'volume'; prompt = `The length, breadth and height of a cuboid are ${word(a)}, ${word(b)} and ${word(c)} respectively. What is the percentage change in its volume?`; }
      const mult = ch.reduce((p, x) => p * (100 + x), 1) / 100 ** ch.length, net = (mult - 1) * 100;
      if (Math.abs(net * 100 - Math.round(net * 100)) > 1e-6 || Math.abs(net) < 1) continue;
      const show = v => v > 0 ? `${fmt(v)}% increase` : v < 0 ? `${fmt(-v)}% decrease` : 'No change', sum = ch.reduce((s, x) => s + x, 0), first = ch[0];
      steps = [`Multipliers: ${ch.map(x => fmt(1 + x / 100, 2)).join(' × ')} = ${fmt(mult, 4)}`, `New ${qty} is ${fmt(mult, 4)} times the old one → ${show(net)}`];
      return numeric(r, m, prompt, net, { inputs: { shape, ch }, show, ok: Number.isFinite, step: 5, wrong: [sum, -net, first, ch.length === 2 && shape === 'rect' ? sum + ch[0] * ch[1] / 100 + 1 : first * ch.length],
        steps, tip: `${qty === 'area' ? 'Area' : 'Volume'} depends on ${ch.length} length factors, so multiply their multipliers (${ch.map(x => fmt(1 + x / 100, 2)).join(' × ')}); adding the percentages ignores the compounding.` });
    }
    throw new Error('no percentage change found');
  };
  const qmHM2 = t => t % 60 === 0 ? `${t / 60} hour${t === 60 ? '' : 's'}` : t < 60 ? `${t} minutes` : `${Math.floor(t / 60)} h ${t % 60} min`;
  B['mens-tank'] = (r, m) => {
    for (let g = 0; g < 6000; g++) {
      const cyl = r() < 0.35, rad = pick(r, [7, 14]), h = int(r, 1, 5), l = int(r, 3, 12), b = int(r, 2, 10), H = pick(r, [1, 1.5, 2, 2.5, 3]);
      const V = cyl ? qmPi(rad * rad * h) : l * b * H, part = pick(r, [0, 0, 1 / 4, 1 / 2, 1 / 5]), rest = V * (1 - part), Rm = pick(r, [200, 250, 300, 400, 500, 600, 750, 800, 1000, 1200, 1500, 2000]), T = 1000 * rest / Rm;
      if (!Number.isInteger(T) || T < 10 || T > 600) continue;
      const mode = pick(r, ['lpm', 'lps', 'm3h']); if ((mode === 'lps' && Rm % 60) || (mode === 'm3h' && Rm % 50)) continue;
      const rate = mode === 'lpm' ? `${fmt(Rm)} litres per minute` : mode === 'lps' ? `${fmt(Rm / 60)} litres per second` : `${fmt(Rm * 60 / 1000)} cubic metres per hour`;
      const tank = cyl ? `a cylindrical tank of radius ${rad} m and height ${h} m` : `a rectangular tank ${l} m long, ${b} m wide and ${H} m deep`, fullness = part === 0 ? 'empty' : `already ${part === 1 / 4 ? 'one-quarter' : part === 1 / 2 ? 'half' : 'one-fifth'} full`;
      const wrongs = [T / 10, part ? 1000 * V / Rm : null, part ? 1000 * V * part / Rm : null, T * 2, T / 2].filter(x => x != null && Number.isInteger(x) && x > 0 && x !== T);
      return numeric(r, m, `A pipe fills ${tank}, which is ${fullness}, at ${rate}. How long will it take to fill the tank completely?${cyl ? ' (Take π = 22/7.)' : ''}`, T, {
        inputs: { cyl, rad, h, l, b, H, part, Rm }, show: qmHM2, ok: v => Number.isInteger(v) && v > 0, step: 15, wrong: wrongs, fill: k => { const v = T + 15 * Math.ceil(k / 2) * (k % 2 ? 1 : -1); return v > 0 ? qmHM2(v) : null; },
        steps: [`Capacity = ${cyl ? `πr²h = 22/7 × ${rad}² × ${h}` : `${l} × ${b} × ${H}`} = ${fmt(V)} m³ = ${fmt(V * 1000)} litres`, ...(part ? [`Still to fill: ${fmt(1 - part, 2)} of it = ${fmt(rest * 1000)} litres`] : []), `Rate = ${fmt(Rm)} litres per minute${mode === 'lpm' ? '' : ` (${rate})`}`, `Time = ${fmt(rest * 1000)} ÷ ${fmt(Rm)} = ${T} minutes = ${qmHM2(T)}`],
        tip: 'Volume in m³ × 1000 = litres. Put the rate in litres per minute (a per-second rate × 60, a per-hour rate ÷ 60) and divide the part still to fill by it.' });
    }
    throw new Error('no tank found');
  };
  B['mens-cost'] = (r, m) => {
    const v = pick(r, ['room', 'fence', 'ring']);
    if (v === 'room') for (let g = 0; g < 2000; g++) {
      const l = pick(r, [6, 8, 10, 12]), b = pick(r, [4, 5, 6, 8, 10]), h = pick(r, [3, 3.5, 4]), k = int(r, 2, 4), withCeiling = r() < 0.5, rate = pick(r, [12, 15, 18, 20, 25, 30]);
      const walls = 2 * (l + b) * h, openings = 2 + 1.5 * k, area = walls - openings + (withCeiling ? l * b : 0), cost = area * rate; if (!Number.isInteger(cost)) continue;
      return numeric(r, m, `A room is ${l} m long, ${b} m wide and ${fmt(h)} m high. It has one door of ${fmt(2)} m × 1 m and ${k} windows of 1.5 m × 1 m each. What is the cost of painting ${withCeiling ? 'the four walls and the ceiling' : 'the four walls'} at ₹${rate} per m², leaving out the door and windows?`, cost, {
        inputs: { v, l, b, h, k, withCeiling, rate }, show: rupees, step: 200, wrong: [(walls + (withCeiling ? l * b : 0)) * rate, (walls - openings + (withCeiling ? 0 : l * b)) * rate, (walls - openings + l * b * 2) * rate, 2 * (l + b) * rate].filter(x => x !== cost),
        steps: [`Four walls = 2 × (${l} + ${b}) × ${fmt(h)} = ${fmt(walls)} m²`, `Door and windows = 2 + ${k} × 1.5 = ${fmt(openings)} m²`, `Area to paint = ${fmt(walls)} − ${fmt(openings)}${withCeiling ? ` + ceiling ${l * b}` : ''} = ${fmt(area)} m²`, `Cost = ${fmt(area)} × ${rate} = ₹${fmt(cost)}`],
        tip: 'Four walls = perimeter × height. Subtract every opening, add the ceiling only if it is painted, and never the floor.' });
    }
    if (v === 'fence') for (let g = 0; g < 2000; g++) {
      const l = int(r, 20, 80), b = int(r, 15, 60), gate = pick(r, [2, 3, 4, 5]), rows = int(r, 2, 4), rate = pick(r, [4, 5, 6, 8, 10, 12]), threeSides = r() < 0.4, len = threeSides ? 2 * b + l - gate : 2 * (l + b) - gate, cost = len * rows * rate;
      return numeric(r, m, `A rectangular plot is ${l} m long and ${b} m wide. It is fenced ${threeSides ? `on three sides (one length of ${l} m runs along a wall)` : 'all round'} with ${rows} rows of barbed wire, leaving a gate ${gate} m wide. Wire costs ₹${rate} per metre. What is the total cost of the wire?`, cost, {
        inputs: { v, l, b, gate, rows, rate, threeSides }, show: rupees, step: 200, wrong: [len * rate, (len + gate) * rows * rate, l * b * rate, (threeSides ? 2 * (l + b) - gate : 2 * b + l - gate) * rows * rate].filter(x => x !== cost),
        steps: [`Length to fence = ${threeSides ? `${b} + ${b} + ${l}` : `2 × (${l} + ${b})`} − ${gate} (gate) = ${len} m`, `Wire needed for ${rows} rows = ${len} × ${rows} = ${len * rows} m`, `Cost = ${len * rows} × ${rate} = ₹${fmt(cost)}`],
        tip: 'Measure the length of fence once (leave out the gate and any wall side), then multiply by the number of rows and the rate per metre.' });
    }
    for (let g = 0; g < 2000; g++) {
      const rad = 7 * int(r, 2, 4), w = pick(r, [7, 7, 14]), rate = pick(r, [20, 25, 40, 50]), fence = r() < 0.4, R = rad + w;
      const area = qmPi(R * R - rad * rad), cost = fence ? qmPi(2 * R) * rate : area * rate; if (!Number.isInteger(cost * 2)) continue;
      return numeric(r, m, `A circular park of radius ${rad} m is surrounded by a path ${fmt(w)} m wide. What is the cost of ${fence ? 'fencing the outer edge of the path' : 'paving the path'} at ₹${rate} per ${fence ? 'metre' : 'm²'}? (Take π = 22/7.)`, cost, {
        inputs: { v, rad, w, rate, fence }, show: rupees, step: 200, wrong: fence ? [qmPi(2 * rad) * rate, qmPi(2 * w) * rate, qmPi(R * R) * rate] : [qmPi(R * R) * rate, qmPi(w * w) * rate, qmPi(2 * rad * w) * rate, qmPi(R * R - rad * rad) * rate / 2],
        steps: fence ? [`Outer radius = ${rad} + ${fmt(w)} = ${fmt(R)} m`, `Outer boundary = 2πR = 2 × 22/7 × ${fmt(R)} = ${fmt(qmPi(2 * R))} m`, `Cost = ${fmt(qmPi(2 * R))} × ${rate} = ₹${fmt(cost)}`] : [`Outer radius = ${rad} + ${fmt(w)} = ${fmt(R)} m`, `Path area = π(R² − r²) = 22/7 × (${fmt(R)}² − ${rad}²) = ${fmt(area)} m²`, `Cost = ${fmt(area)} × ${rate} = ₹${fmt(cost)}`],
        tip: fence ? 'Fence the outer edge of the path, so use the outer radius. The inner park radius is not the boundary.' : 'Ring area = π(R² − r²) with R the outer radius. Subtract areas, not radii: πw² undercounts.' });
    }
    throw new Error('no cost found');
  };
  B['mens-sector'] = (r, m) => {
    const fam = pick(r, [[3, 4, 5, 216], [4, 3, 5, 288]]), ask = pick(r, ['radius', 'height', 'volume', 'curved surface']), k = ask === 'volume' || ask === 'curved surface' ? 7 : int(r, 2, 9), [a, c, d, theta] = fam, rad = a * k, h = c * k, l = d * k;
    let ans, wrong, steps, unit, tip;
    const common = [`The slant height of the cone is the radius of the sector: ${l} cm`, `The arc of the sector becomes the base circle: 2πr = ${theta}/360 × 2π × ${l} → r = ${theta}/360 × ${l} = ${rad} cm`];
    if (ask === 'radius') { ans = rad; unit = 'cm'; wrong = [l, h, l * theta / 180, l - rad]; steps = common; tip = 'Arc of the sector = circumference of the cone\'s base, so r = (θ/360) × (sector radius).'; }
    else if (ask === 'height') { ans = h; unit = 'cm'; wrong = [l - rad, rad, Math.sqrt(l * l + rad * rad), l]; steps = [...common, `Height = √(l² − r²) = √(${l}² − ${rad}²) = ${h} cm`]; tip = 'Slant height l = sector radius, base radius r = (θ/360) × l, then h = √(l² − r²).'; }
    else if (ask === 'volume') { ans = qmPi(rad * rad * h, 3); unit = 'cm³'; wrong = [qmPi(rad * rad * h), qmPi(l * l * h, 3), qmPi(rad * rad * l, 3)]; steps = [...common, `Height = √(${l}² − ${rad}²) = ${h} cm`, `Volume = ⅓πr²h = ⅓ × 22/7 × ${rad}² × ${h} = ${fmt(ans)} cm³`]; tip = 'Work out r from the arc, h from Pythagoras, then ⅓πr²h. Using the sector radius as the base radius is the usual slip.'; }
    else { ans = qmPi(rad * l); unit = 'cm²'; wrong = [qmPi(l * l), qmPi(rad * (rad + l)), qmPi(rad * h)]; steps = [...common, `Curved surface = πrl = 22/7 × ${rad} × ${l} = ${fmt(ans)} cm²`]; tip = 'The curved surface of the cone is the sector itself: (θ/360) × πl², which equals πrl.'; }
    return numeric(r, m, `A sector of a circle of radius ${l} cm and angle ${theta}° is rolled into a cone. What is the ${ask === 'radius' ? 'base radius' : ask === 'height' ? 'vertical height' : ask === 'volume' ? 'volume' : 'curved surface area'} of the cone?${ask === 'volume' || ask === 'curved surface' ? ' (Take π = 22/7.)' + qmDp(ans) : ''}`, ans, { inputs: { ask, l, theta }, show: qmShow(unit), wrong, steps, tip });
  };
  B['mens-composite'] = (r, m) => {
    const kind = pick(r, ['cylinder', 'cone']), ask = pick(r, ['volume', 'surface']), u = 'cm', rad = 7 * int(r, 1, 3); let h, l, ans, wrong, steps, text, tip;
    if (kind === 'cylinder') {
      h = int(r, 4, 20); text = `A solid is a cylinder of radius ${rad} cm and height ${h} cm with a hemisphere of the same radius fixed on top.`;
      if (ask === 'volume') { ans = qmPi(rad * rad * h) + qmPi(2 * rad ** 3, 3); wrong = [qmPi(rad * rad * h) + qmPi(4 * rad ** 3, 3), qmPi(rad * rad * h), qmPi(rad * rad * h) + qmPi(2 * rad * rad)]; steps = [`Cylinder: πr²h = 22/7 × ${rad}² × ${h} = ${fmt(qmPi(rad * rad * h))} cm³`, `Hemisphere: ⅔πr³ = ⅔ × 22/7 × ${rad}³ = ${fmt(qmPi(2 * rad ** 3, 3))} cm³`, `Total = ${fmt(ans)} cm³`]; tip = 'Add the volumes: πr²h + ⅔πr³. A hemisphere is half of 4/3πr³.'; }
      else { ans = qmPi(2 * rad * h) + qmPi(2 * rad * rad) + qmPi(rad * rad); wrong = [ans + qmPi(rad * rad), qmPi(2 * rad * h) + qmPi(2 * rad * rad), qmPi(2 * rad * h) + qmPi(4 * rad * rad) + qmPi(rad * rad)]; steps = [`Curved surface of the cylinder: 2πrh = ${fmt(qmPi(2 * rad * h))} cm²`, `Curved surface of the hemisphere: 2πr² = ${fmt(qmPi(2 * rad * rad))} cm²`, `Base circle of the cylinder: πr² = ${fmt(qmPi(rad * rad))} cm²`, `Total = ${fmt(ans)} cm². The circle where the hemisphere joins is hidden, so it is not counted`]; tip = 'Only count faces you can touch: cylinder side + bottom circle + hemisphere curve. The joint circle is hidden.'; }
    } else {
      const pick1 = pick(r, QM_CONES.filter(x => x[0] <= 21)); const rr = pick1[0]; h = pick1[1]; l = pick1[2]; ans = null; text = `An ice-cream is a cone of base radius ${rr} cm and vertical height ${h} cm with a hemisphere of the same radius on top.`;
      if (ask === 'volume') { ans = qmPi(rr * rr * h, 3) + qmPi(2 * rr ** 3, 3); wrong = [qmPi(rr * rr * h, 3), qmPi(rr * rr * h) + qmPi(2 * rr ** 3, 3), qmPi(rr * rr * h, 3) + qmPi(4 * rr ** 3, 3)]; steps = [`Cone: ⅓πr²h = ⅓ × 22/7 × ${rr}² × ${h} = ${fmt(qmPi(rr * rr * h, 3))} cm³`, `Hemisphere: ⅔πr³ = ${fmt(qmPi(2 * rr ** 3, 3))} cm³`, `Total = ${fmt(ans)} cm³`]; tip = 'Add the cone, ⅓πr²h, and the hemisphere, ⅔πr³. A cone needs its ⅓; leaving it out turns the cone into a cylinder.'; }
      else { ans = qmPi(rr * l) + qmPi(2 * rr * rr); wrong = [qmPi(rr * h) + qmPi(2 * rr * rr), qmPi(rr * l) + qmPi(3 * rr * rr), qmPi(rr * l) + qmPi(rr * rr), qmPi(rr * l)]; steps = [`Slant height of the cone = √(${rr}² + ${h}²) = ${l} cm`, `Curved surface of the cone: πrl = 22/7 × ${rr} × ${l} = ${fmt(qmPi(rr * l))} cm²`, `Curved surface of the hemisphere: 2πr² = ${fmt(qmPi(2 * rr * rr))} cm²`, `Total = ${fmt(ans)} cm². The circles where they join are hidden`]; tip = 'Use the slant height for the cone and 2πr² for the hemisphere. The base of the cone and the lid of the hemisphere are hidden.'; }
      return numeric(r, m, `${text} What is its total ${ask === 'volume' ? 'volume' : 'outer surface area'}? (Take π = 22/7.)${qmDp(ans)}`, ans, { inputs: { kind, ask, rad: rr, h }, show: qmShow(ask === 'volume' ? 'cm³' : 'cm²'), wrong, steps, tip });
    }
    return numeric(r, m, `${text} What is its total ${ask === 'volume' ? 'volume' : 'outer surface area'}? (Take π = 22/7.)${qmDp(ans)}`, ans, { inputs: { kind, ask, rad, h }, show: qmShow(ask === 'volume' ? 'cm³' : 'cm²'), wrong, steps, tip });
  };

  /* --- Equations and inequalities --- */
  function qmQuad(a, b, c, v) {
    const t = [`${a === 1 ? '' : a}${v}²`]; if (b) t.push(`${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${v}`); if (c) t.push(`${c < 0 ? '−' : '+'} ${Math.abs(c)}`);
    return t.join(' ') + ' = 0';
  }
  const qmN = n => String(n).replace(/-(?=\d)/g, '−');
  const qmRat = ([n, d]) => qmN(d === 1 ? String(n) : `${n}/${d}`);
  const qmCmp = (p, q) => Math.sign(p[0] * q[1] - q[0] * p[1]);
  const qmReduce = (n, d) => { const g = gcd(n, d) || 1; return d < 0 ? [-n / g, -d / g] : [n / g, d / g]; };
  /* An equation (d1·x − n1)(d2·x − n2) = 0 in lowest whole-number coefficients, with its two roots n1/d1 and n2/d2 */
  function qmFromRoots(p1, p2) {
    let a = p1[1] * p2[1], b = -(p1[1] * p2[0] + p2[1] * p1[0]), c = p1[0] * p2[0]; const g = gcd(a, gcd(b, c)) || 1; a /= g; b /= g; c /= g;
    return { a, b, c, roots: [p1, p2] };
  }
  const qmFactor = (p, v) => `(${qmX(p[1], v)} ${p[0] < 0 ? '+' : '−'} ${Math.abs(p[0])})`;
  const QM_ALG_OPTS = ['x > y', 'x < y', 'x ≥ y', 'x ≤ y', 'x = y or the relationship cannot be established'];
  function qmCategory(X, Y) {
    const c = []; for (const p of X) for (const q of Y) c.push(qmCmp(p, q));
    if (c.every(v => v === 0)) return 4;
    if (c.every(v => v > 0)) return 0; if (c.every(v => v < 0)) return 1;
    if (c.every(v => v >= 0)) return 2; if (c.every(v => v <= 0)) return 3;
    return 4;
  }
  B['alg-linear-word'] = (r, m) => {
    const t = int(r, 0, 3), name = pick(r, [...MEN, ...WOMEN]); let prompt, eq, off = 0, wrong, steps, tip, x;
    if (t === 0) { const a = int(r, 2, 9), b = int(r, 3, 30); x = int(r, 3, 30); const c = a * x + b; prompt = `${name} thinks of a number, multiplies it by ${a} and adds ${b}. The result is ${c}. What is the number?`; eq = { a1: a, b1: b, a2: 0, b2: c };
      wrong = [(c + b) / a, c / a - b, c - b - a]; steps = [`${a}x + ${b} = ${c}`, `${a}x = ${c} − ${b} = ${c - b}`, `x = ${c - b} ÷ ${a} = ${x}`]; tip = 'Undo the steps in reverse order: take away the added number first, then divide.'; }
    else if (t === 1) { x = int(r, 4, 40); const S = 3 * x + 3, ask = pick(r, ['smallest', 'largest']); off = ask === 'largest' ? 2 : 0; prompt = `The sum of three consecutive whole numbers is ${S}. What is the ${ask} of them?`; eq = { a1: 3, b1: 3, a2: 0, b2: S };
      wrong = [S / 3, S / 3 + (ask === 'largest' ? 2 : -2), x + (ask === 'largest' ? 0 : 2), (S - 3) / 3 + 1 + off]; steps = [`Let the numbers be x, x + 1, x + 2. Then 3x + 3 = ${S}`, `x = (${S} − 3) ÷ 3 = ${x}, so they are ${x}, ${x + 1}, ${x + 2}`, `The ${ask} is ${x + off}`]; tip = 'The middle one is the sum ÷ 3; the others are 1 below and above it.'; }
    else if (t === 2) { const q = pick(r, [3, 4, 5, 6]), j = int(r, 2, 12); x = q * j; const D = (q - 1) * j; prompt = `A number exceeds its ${q === 3 ? 'third' : q === 4 ? 'quarter' : q === 5 ? 'fifth' : 'sixth'} by ${D}. What is the number?`; eq = { a1: q - 1, b1: 0, a2: 0, b2: q * D };
      wrong = [D * q, D / q, D * (q - 1) / q, D + j]; steps = [`x − x/${q} = ${D}`, `(${q - 1}/${q})x = ${D} → x = ${D} × ${q} ÷ ${q - 1} = ${x}`]; tip = `“Exceeds its 1/${q}” means x − x/${q}: the remaining ${q - 1} parts equal ${D}, so one part is ${j}.`; }
    else { for (;;) { const a = int(r, 3, 9), c = int(r, 1, a - 1), b = int(r, 1, 25); x = int(r, 2, 20); const d = a * x + b - c * x; if (d <= 0) continue; prompt = `${name} notices that ${a} times a number plus ${b} is the same as ${c === 1 ? 'the number itself' : `${c} times the number`} plus ${d}. What is the number?`; eq = { a1: a, b1: b, a2: c, b2: d };
      wrong = [(d + b) / (a - c), (d - b) / (a + c), (d - b) / a]; steps = [`${a}x + ${b} = ${qmX(c)} + ${d}`, `${qmX(a - c)} = ${d} − ${b} = ${d - b}`, `x = ${d - b} ÷ ${a - c} = ${x}`]; tip = 'Collect the x terms on one side and the numbers on the other, then divide by the left-over coefficient.'; break; } }
    return numeric(r, m, prompt, x + off, { inputs: { t, ...eq, off }, ok: v => Number.isInteger(v) && v > 0, step: 2, wrong, steps, tip });
  };
  const QM_PAIRS = [['pen', 'pens', 'pencil', 'pencils'], ['notebook', 'notebooks', 'pen', 'pens'], ['samosa', 'samosas', 'cup of tea', 'cups of tea'], ['banana', 'bananas', 'apple', 'apples'], ['chocolate', 'chocolates', 'biscuit packet', 'biscuit packets']];
  B['alg-pens'] = (r, m) => {
    const [s1, p1, s2, p2] = pick(r, QM_PAIRS);
    for (let g = 0; g < 2000; g++) {
      const a1 = int(r, 1, 6), b1 = int(r, 1, 6), a2 = int(r, 1, 7), b2 = int(r, 1, 7), det = a1 * b2 - a2 * b1; if (!det || (a1 === a2 && b1 === b2)) continue;
      const P = int(r, 5, 30), Q = int(r, 2, 20), C1 = a1 * P + b1 * Q, C2 = a2 * P + b2 * Q, ask = pick(r, [[1, 0], [0, 1], [1, 0], [0, 1], [1, 1]]), ans = ask[0] * P + ask[1] * Q;
      const what = ask[0] && ask[1] ? `one ${s1} and one ${s2} together` : ask[0] ? `one ${s1}` : `one ${s2}`, u = n => `${n} ${n === 1 ? s1 : p1}`, w = n => `${n} ${n === 1 ? s2 : p2}`;
      return numeric(r, m, `${u(a1)} and ${w(b1)} cost ₹${C1}. ${u(a2)} and ${w(b2)} cost ₹${C2}. What is the cost of ${what}?`, ans, {
        inputs: { a1, b1, C1, a2, b2, C2, ask }, show: rupees, ok: qmInt, step: 2, wrong: [ask[0] && ask[1] ? P : ask[0] ? Q : P, C1 / (a1 + b1), (C1 + C2) / (a1 + b1 + a2 + b2), ask[0] && ask[1] ? P * Q : P + Q],
        steps: [`${a1}p + ${b1}q = ${C1} … (i)    ${a2}p + ${b2}q = ${C2} … (ii)  (p = price of ${qmA(s1)}, q = price of ${qmA(s2)})`, `Eliminate q: (i) × ${b2} − (ii) × ${b1} gives ${qmN(qmX(det, 'p'))} = ${qmN(C1 * b2 - C2 * b1)} → p = ₹${P}`, `From (i): ${b1}q = ${C1} − ${a1 * P} = ${C1 - a1 * P} → q = ₹${Q}`, `${what.charAt(0).toUpperCase() + what.slice(1)} cost${ask[0] && ask[1] ? '' : 's'} ₹${ans}`],
        tip: 'Make the coefficient of one item equal in both equations (multiply each bill by the other bill’s count), subtract, and the other item drops out.' });
    }
    throw new Error('no prices found');
  };
  B['alg-roots'] = (r, m) => {
    for (let g = 0; g < 2000; g++) {
      const al = int(r, -9, 9), be = int(r, -9, 9), S = al + be, P = al * be; if (!al || !be || !S || al === be) continue;
      const a = pick(r, [1, 1, 2, 3, 4]), b = -a * S, c = a * P, ask = pick(r, m.level === 'medium' ? ['sum', 'product', 'sumsq', 'diffsq'] : ['sumsq', 'diffsq', 'cubes', 'recip']), eq = qmQuad(a, b, c, 'x');
      const base = { inputs: { a, b, c, ask } }, head = `If α and β are the roots of ${eq}, what is`;
      if (ask === 'recip') { const ans = qmRat(qmReduce(S, P)); return textual(r, m, `${head} 1/α + 1/β?`, ans, [qmRat(qmReduce(P, S)), qmRat(qmReduce(-S, P)), qmRat(qmReduce(S, -P)), String(S)], k => qmRat(qmReduce(S + k, P)), { ...base, value: S / P,
        steps: [`${a === 1 ? '' : `Divide by ${a}: x² ${qmPlus(b / a)}x ${qmPlus(c / a)} = 0, so `}α + β = ${qmN(S)} and αβ = ${qmN(P)}`, `1/α + 1/β = (α + β) ÷ αβ = ${qmN(S)} ÷ ${P < 0 ? `(${qmN(P)})` : P} = ${ans}`], tip: '1/α + 1/β = (α + β)/αβ. Get the sum and product from the coefficients first: −b/a and c/a.' }); }
      const val = { sum: S, product: P, sumsq: S * S - 2 * P, diffsq: S * S - 4 * P, cubes: S ** 3 - 3 * S * P }[ask];
      if (!val || Math.abs(val) > 4000) continue;
      const wrong = { sum: [-S, b, S + P, S * a], product: [-P, c, P + S, a * P], sumsq: [S * S, S * S + 2 * P, S * S - P, S * S - 4 * P], diffsq: [S * S + 4 * P, S * S - 2 * P, S * S, Math.abs(al - be)], cubes: [S ** 3, S ** 3 + 3 * S * P, S ** 3 - S * P, S * (S * S - 2 * P)] }[ask];
      const what = { sum: 'the sum of the roots', product: 'the product of the roots', sumsq: 'α² + β²', diffsq: '(α − β)²', cubes: 'α³ + β³' }[ask];
      return numeric(r, m, `${ask === 'sum' || ask === 'product' ? `What is ${what} of ${eq}?` : `${head} ${what}?`}`, val, { ...base, ok: v => Number.isInteger(v) && v !== 0, step: 3, wrong,
        steps: [`${a === 1 ? '' : `Divide by ${a}: x² ${qmPlus(b / a)}x ${qmPlus(c / a)} = 0, so `}α + β = −b/a = ${qmN(S)} and αβ = c/a = ${qmN(P)}`, { sum: `Sum of the roots = ${qmN(S)}`, product: `Product of the roots = ${qmN(P)}`, sumsq: `α² + β² = (α + β)² − 2αβ = (${qmN(S)})² − 2(${qmN(P)}) = ${qmN(val)}`, diffsq: `(α − β)² = (α + β)² − 4αβ = (${qmN(S)})² − 4(${qmN(P)}) = ${qmN(val)}`, cubes: `α³ + β³ = (α + β)³ − 3αβ(α + β) = (${qmN(S)})³ − 3(${qmN(P)})(${qmN(S)}) = ${qmN(val)}` }[ask]],
        tip: 'For ax² + bx + c = 0: sum of roots = −b/a, product = c/a. Rewrite any symmetric expression using only these two.' });
    }
    throw new Error('no roots found');
  };
  B['alg-compare'] = (r, m) => {
    const target = int(r, 0, 4), pool = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9], pickRoot = () => r() < 0.65 ? [pick(r, pool), 1] : [pick(r, [1, 3, 5, 7, 9, 11, -1, -3, -5, -7]), 2];
    let X, Y, best = null;
    for (let g = 0; g < 800; g++) {
      const p1 = qmReduce(...pickRoot()), p2 = qmReduce(...pickRoot()); let q1 = qmReduce(...pickRoot()), q2 = qmReduce(...pickRoot());
      if (r() < 0.55) q1 = r() < 0.5 ? p1 : p2;
      const ex = qmFromRoots(p1, p2), ey = qmFromRoots(q1, q2); if (ex.a > 6 || ey.a > 6 || Math.abs(ex.b) > 40 || Math.abs(ey.b) > 40 || Math.abs(ex.c) > 80 || Math.abs(ey.c) > 80) continue;
      best = [ex, ey]; if (qmCategory(ex.roots, ey.roots) === target) break;
    }
    [X, Y] = best;
    const cat = qmCategory(X.roots, Y.roots), line = (e, v) => `${qmFactor(e.roots[0], v)}${qmFactor(e.roots[1], v)} = 0 → ${v} = ${qmRat(e.roots[0])} or ${qmRat(e.roots[1])}`;
    const pairs = []; for (const p of X.roots) for (const q of Y.roots) pairs.push(`${qmRat(p)} ${['<', '=', '>'][qmCmp(p, q) + 1]} ${qmRat(q)}`);
    return fixedChoice(m, `I. ${qmQuad(X.a, X.b, X.c, 'x')}\nII. ${qmQuad(Y.a, Y.b, Y.c, 'y')}\nCompare x and y.`, QM_ALG_OPTS, cat, {
      inputs: { eqs: [{ a: X.a, b: X.b, c: X.c }, { a: Y.a, b: Y.b, c: Y.c }] },
      steps: [`I. ${line(X, 'x')}`, `II. ${line(Y, 'y')}`, `Compare every x with every y: ${pairs.join('; ')}`, ['Every x is bigger than every y, so x > y', 'Every x is smaller than every y, so x < y', 'Every pair has x bigger than or equal to y, with equality in some, so x ≥ y', 'Every pair has x smaller than or equal to y, with equality in some, so x ≤ y', 'The result changes from pair to pair (or the roots are identical), so the relationship cannot be established'][cat]],
      tip: 'Factorise each equation, list both roots, then compare every x with every y. All one way: strict sign. All one way but equal somewhere: ≥ or ≤. Mixed: the last option.' });
  };
  /* Inequalities: each condition is {k:'lin', a, b, op, c} (ax + b op c), {k:'abs', p, op, c} (|x − p| op c), {k:'quad', s, pr, op} (x² − sx + pr op 0) or {k:'sq', op, c} (x² op c) */
  const qmOpHolds = (op, v, c) => op === '<' ? v < c : op === '≤' ? v <= c : op === '>' ? v > c : v >= c;
  const qmCondHolds = (cd, x) => cd.k === 'lin' ? qmOpHolds(cd.op, cd.a * x + cd.b, cd.c) : cd.k === 'abs' ? qmOpHolds(cd.op, Math.abs(x - cd.p), cd.c) : cd.k === 'quad' ? qmOpHolds(cd.op, x * x - cd.s * x + cd.pr, 0) : qmOpHolds(cd.op, x * x, cd.c);
  const QM_FLIP = { '<': '≤', '≤': '<', '>': '≥', '≥': '>' }, QM_REV = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' };
  const qmSolutions = conds => { const out = []; for (let x = -150; x <= 150; x++) if (conds.every(cd => qmCondHolds(cd, x))) out.push(x); return out; };
  const qmCondText = cd => cd.k === 'lin' ? `${qmX(cd.a)}${cd.b ? ` ${qmPlus(cd.b)}` : ''} ${cd.op} ${cd.c}` : cd.k === 'abs' ? `|x ${cd.p === 0 ? '' : cd.p > 0 ? `− ${cd.p}` : `+ ${-cd.p}`}| ${cd.op} ${cd.c}`.replace('|x |', '|x|') : cd.k === 'quad' ? `${qmQuad(1, -cd.s, cd.pr, 'x').replace(' = 0', '')} ${cd.op} 0` : `x² ${cd.op} ${cd.c}`;
  B['alg-inequality'] = (r, m) => {
    for (let g = 0; g < 5000; g++) {
      const t = pick(r, ['pair', 'pair', 'abs', 'quad', 'sq']); let conds, steps = [];
      if (t === 'pair') {
        const mk = (up) => { const a = (r() < 0.25 ? -1 : 1) * int(r, 1, 5), b = int(r, -9, 9), c = int(r, -12, 25); return { k: 'lin', a, b, op: pick(r, up ? ['<', '≤'] : ['>', '≥']), c }; };
        conds = [mk(true), mk(false)]; if (r() < 0.5) conds.reverse();
        for (const cd of conds) { const v = (cd.c - cd.b) / cd.a, op = cd.a < 0 ? QM_REV[cd.op] : cd.op; steps.push(`${qmCondText(cd)} → ${cd.a < 0 ? `divide by ${cd.a} and reverse the sign: ` : ''}x ${op} ${fmt(v)}`); }
      } else if (t === 'abs') { const p = int(r, -6, 8), c = int(r, 2, 9), op = pick(r, ['<', '≤']); conds = [{ k: 'abs', p, op, c }]; steps.push(`${qmCondText(conds[0])} means ${p - c} ${op === '<' ? '<' : '≤'} x ${op === '<' ? '<' : '≤'} ${p + c}`); }
      else if (t === 'quad') { const p = int(r, -6, 6), q = p + int(r, 3, 9), op = pick(r, ['<', '≤']); conds = [{ k: 'quad', s: p + q, pr: p * q, op }]; steps.push(`${qmCondText(conds[0])} → (x ${p < 0 ? '+' : '−'} ${Math.abs(p)})(x ${q < 0 ? '+' : '−'} ${Math.abs(q)}) ${op} 0, so x lies between ${p} and ${q}${op === '≤' ? ' (the ends count)' : ' (the ends do not count)'}`); }
      else { const c = int(r, 10, 90), op = pick(r, ['<', '≤']); conds = [{ k: 'sq', op, c }]; const root = Math.sqrt(c); steps.push(`x² ${op} ${c} → −√${c} ${op} x ${op} √${c}, that is about −${fmt(root, 2)} to ${fmt(root, 2)}`); }
      const sol = qmSolutions(conds); if (sol.length < 3 || sol.length > 16 || sol[0] <= -149 || sol[sol.length - 1] >= 149) continue;
      const flip = conds.map(cd => ({ ...cd, op: QM_FLIP[cd.op] })), nFlip = qmSolutions(flip).length, n = sol.length;
      const wrong = [n - 1, n + 1, nFlip, t === 'abs' ? (sol[sol.length - 1] - conds[0].p) : sol.length + 2];
      const text = t === 'pair' ? `How many integers x satisfy both ${qmCondText(conds[0])} and ${qmCondText(conds[1])}?` : `How many integers x satisfy ${qmCondText(conds[0])}?`;
      return numeric(r, m, text, n, { inputs: { conds }, ok: qmInt, step: 2, wrong,
        steps: [...steps, qmN(`The integers are ${sol[0]}${sol.length > 5 ? `, ${sol[1]}, … , ${sol[n - 1]}` : sol.slice(1).map(x => `, ${x}`).join('')}, that is ${sol[n - 1]} − (${sol[0]}) + 1 = ${n} values`)].map(qmN),
        tip: 'Solve to an interval first, then list the whole numbers. Strict signs drop the end values, and the count is (largest − smallest + 1): not just the difference.' });
    }
    throw new Error('no inequality found');
  };
  B['alg-three'] = (r, m) => {
    const t = int(r, 0, 2), [N1, N2, N3] = shuffle(r, [...MEN, ...WOMEN]).slice(0, 3); let x, y, z, eqs, prompt, ask, desc;
    do { x = int(r, 3, 30); y = int(r, 3, 30); z = int(r, 3, 30); } while (x === y || y === z || x === z);
    if (t === 0) { eqs = [[1, 1, 0, x + y], [0, 1, 1, y + z], [1, 0, 1, z + x]]; prompt = `x + y = ${x + y}, y + z = ${y + z} and z + x = ${z + x}. What is the value of `; ask = pick(r, [[1, 0, 0, 'x'], [0, 1, 0, 'y'], [0, 0, 1, 'z'], [1, 1, 1, 'x + y + z'], [1, 0, 0, 'x'], [0, 1, 0, 'y']]); prompt += `${ask[3]}?`; }
    else if (t === 1) { const T = x + y + z, d = x - y, e = y - z; eqs = [[1, 1, 1, T], [1, -1, 0, d], [0, 1, -1, e]]; ask = pick(r, [[1, 0, 0, N1], [0, 1, 0, N2], [0, 0, 1, N3]]);
      prompt = `${N1}, ${N2} and ${N3} together have ₹${T}. ${N1} has ₹${Math.abs(d)} ${d >= 0 ? 'more' : 'less'} than ${N2}, and ${N2} has ₹${Math.abs(e)} ${e >= 0 ? 'more' : 'less'} than ${N3}. How much does ${ask[3]} have?`; }
    else { eqs = [[2, 1, 1, 2 * x + y + z], [1, 2, 1, x + 2 * y + z], [1, 1, 2, x + y + 2 * z]]; ask = pick(r, [[1, 1, 1, 'x + y + z'], [1, 0, 0, 'x'], [0, 0, 1, 'z'], [1, 1, 1, 'x + y + z']]); prompt = `2x + y + z = ${2 * x + y + z}, x + 2y + z = ${x + 2 * y + z} and x + y + 2z = ${x + y + 2 * z}. What is the value of ${ask[3]}?`; }
    const vals = [x, y, z], ans = ask[0] * x + ask[1] * y + ask[2] * z, others = vals.filter((_, i) => !ask[i]), tot = x + y + z;
    const steps = t === 0 ? [`Add all three: 2(x + y + z) = ${2 * tot} → x + y + z = ${tot}`, `x = ${tot} − (y + z) = ${tot} − ${y + z} = ${x}; y = ${tot} − ${z + x} = ${y}; z = ${tot} − ${x + y} = ${z}`, `The value is ${ans}`]
      : t === 1 ? [`Let ${N3} have ₹c. Then ${N2} has ₹(c ${qmPlus(y - z)}) and ${N1} has ₹(c ${qmPlus(x - z)})`, `Total: 3c ${qmPlus(y - z + x - z)} = ${tot} → c = ${z}`, `${N3} = ₹${z}, ${N2} = ₹${y}, ${N1} = ₹${x}`]
        : [`Add all three: 4(x + y + z) = ${4 * tot} → x + y + z = ${tot}`, `Subtract it from each equation: x = ${2 * x + y + z} − ${tot} = ${x}, y = ${y}, z = ${z}`, `The value is ${ans}`];
    return numeric(r, m, prompt, ans, { inputs: { eqs, ask: ask.slice(0, 3) }, show: t === 1 ? rupees : undefined, ok: qmInt, step: 3, wrong: [...others, tot / 3, ans + 1].filter(v => v !== ans), steps, tip: t === 1 ? 'Give the smallest share a letter and write the others from it; the total then gives one equation in one unknown.' : 'With symmetric equations, add them all first: the total of the three unknowns appears at once, and each unknown is then one subtraction away.' });
  };
  B['alg-root-cond'] = (r, m) => {
    const v = pick(r, ['ratio', 'diff', 'root', 'equal']);
    if (v === 'ratio') { const rt = int(r, 1, 9), k = pick(r, [2, 3, 4, 5]), S = (k + 1) * rt, ans = k * rt * rt;
      return numeric(r, m, `One root of x² − ${S}x + k = 0 is ${k === 2 ? 'twice' : `${k} times`} the other. What is the value of k?`, ans, { inputs: { v, S, m: k }, ok: qmInt, step: 4, wrong: [k * rt, rt * rt, (S / 2) ** 2, S * k],
        steps: [`Let the roots be t and ${k}t. Sum: ${k + 1}t = ${S} → t = ${rt}`, `Product = k = t × ${k}t = ${k}t² = ${k} × ${rt}² = ${ans}`], tip: 'Name the roots t and m·t. The sum gives t, and the product gives k.' }); }
    if (v === 'diff') { for (;;) { const a = int(r, 4, 14), b = int(r, 1, a - 2), S = a + b, D = a - b; return numeric(r, m, `The roots of x² − ${S}x + k = 0 differ by ${D}. What is the value of k?`, a * b, { inputs: { v, S, D }, ok: qmInt, step: 4, wrong: [(S * S - D * D) / 2, (S * S + D * D) / 4, S * S - D * D, a * b + D],
        steps: [`Roots: sum = ${S}, difference = ${D}, so the roots are (${S} + ${D})/2 = ${a} and (${S} − ${D})/2 = ${b}`, `k = product = ${a} × ${b} = ${a * b}`], tip: 'From sum and difference, the roots are (S + D)/2 and (S − D)/2; or use k = (S² − D²)/4 directly.' }); } }
    if (v === 'root') { for (;;) { const a = int(r, 2, 9), b = int(r, 2, 12), P = a * b, k = a + b; return numeric(r, m, `If x = ${a} is a root of x² − kx + ${P} = 0, what is the value of k?`, k, { inputs: { v, a, P }, ok: qmInt, step: 2, wrong: [b, P - a, a * a + P - a, -k],
        steps: [`Put x = ${a}: ${a * a} − ${a}k + ${P} = 0`, `${a}k = ${a * a + P} → k = ${k}`, `(The other root is ${P} ÷ ${a} = ${b}, and ${a} + ${b} = ${k})`], tip: 'Substitute the given root into the equation and solve for k. As a check, the sum of the roots equals k.' }); } }
    const a = pick(r, [1, 2, 3, 4]), rt = int(r, 1, 9), b = 2 * a * rt, k = a * rt * rt;
    return numeric(r, m, `For what value of k does ${qmQuad(a, -b, 0, 'x').replace(' = 0', '')} + k = 0 have two equal roots?`, k, { inputs: { v, a, b }, ok: qmInt, step: 4, wrong: [b * b / 4, rt * rt, b * b / (2 * a), a * rt],
      steps: [`Equal roots need the discriminant b² − 4ac = 0`, `(${b})² − 4 × ${a} × k = 0 → ${b * b} = ${4 * a}k`, `k = ${b * b} ÷ ${4 * a} = ${k}`], tip: 'Equal roots means discriminant zero: k = b² ÷ 4a. Do not forget to divide by a.' });
  };

  /* --- Data sufficiency: each question is a small finite set of possible worlds, and its answer is decided by brute force. ---
     A statement is a plain description (`inputs.statements`) of a condition on the worlds; the answer follows from asking, for I alone, II alone
     and both together, whether the worlds that fit give a single answer to the question. */
  const QM_DS = ['Statement I alone is sufficient, but II alone is not', 'Statement II alone is sufficient, but I alone is not', 'Either statement alone is sufficient', 'Both statements together are needed', 'The statements together are not sufficient'];
  const qmE = (t, c = 0) => ({ t, c });
  const qmPoly = (e, w) => e.t.reduce((s, [k, vs]) => s + k * vs.reduce((p, v) => p * w[v], 1), 0) + e.c;
  const qmIsPrime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  function qmHolds(s, w) {
    switch (s.k) {
      case 'eq': { const x = qmPoly(s.e, w); return (s.abs ? Math.abs(x) : x) === s.v; }
      case 'gt': return qmPoly(s.e, w) > s.v;
      case 'lt': return qmPoly(s.e, w) < s.v;
      case 'mod': return (((qmPoly(s.e, w) % s.m) + s.m) % s.m) === s.r;
      case 'in': return s.vals.includes(qmPoly(s.e, w));
      case 'notin': return !s.vals.includes(qmPoly(s.e, w));
      case 'range': return w[s.who] >= s.lo && w[s.who] <= s.hi && w[s.who] % s.m === 0;
      case 'prime': return qmIsPrime(w[s.who]);
      case 'square': return Number.isInteger(Math.sqrt(w[s.who]));
    }
    throw new Error('unknown statement ' + s.k);
  }
  function qmAns(q, w) {
    if (q.q === 'val') { let x = qmPoly(q.e, w); if (q.div) x /= q.div; if (q.mod) x = ((x % q.mod) + q.mod) % q.mod; return String(Math.round(x * 1e6) / 1e6); }
    if (q.q === 'is') return qmHolds(q.s, w) ? 'Yes' : 'No';
    return Object.keys(w).find(k => w[k] === q.pos);
  }
  function qmWorlds(dom) {
    if (dom.kind === 'grid') { let out = [{}]; for (const [name, [lo, hi, st]] of Object.entries(dom.vars)) { const next = []; for (const w of out) for (let v = lo; v <= hi; v += st) next.push({ ...w, [name]: v }); out = next; } return out; }
    if (dom.kind === 'row') { const out = []; for (let N = dom.lo; N <= dom.hi; N++) for (let a = 1; a <= N; a++) for (let b = 1; b <= N; b++) if (a !== b) out.push({ N, a, b }); return out; }
    return perms(dom.people.length).map(p => Object.fromEntries(dom.people.map((n, i) => [n, p[i] + 1])));
  }
  const qmModText = (label, m, rem) => m === 2 ? `${label} is ${rem ? 'odd' : 'even'}` : rem === 0 ? `${label} is a multiple of ${m}` : `${label} leaves remainder ${rem} when divided by ${m}`;
  const qmUniq = (r, list, n = 12) => { const seen = new Set(); return shuffle(r, list).filter(c => !seen.has(c.text) && seen.add(c.text)).slice(0, n); };
  const qmList = xs => xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  function qmDs(r, m, build) {
    const target = int(r, 0, 4); let chosen = null, fallback = null;
    for (let attempt = 0; attempt < 40 && !chosen; attempt++) {
      const t = build(r); for (const c of t.cands) if (!qmHolds(c.s, t.world)) throw new Error(`statement "${c.text}" is false in the true world`);
      const worlds = qmWorlds(t.dom), qa = worlds.map(w => qmAns(t.q, w)), masks = t.cands.map(c => worlds.map(w => qmHolds(c.s, w)));
      const single = masks.map(mk => { const s = new Set(); mk.forEach((b, k) => { if (b) s.add(qa[k]); }); return s; }), hits = [], all = [];
      const together = (i, j) => { const s = new Set(); for (let k = 0; k < worlds.length; k++) if (masks[i][k] && masks[j][k]) s.add(qa[k]); return s; };
      for (let i = 0; i < masks.length; i++) for (let j = 0; j < masks.length; j++) {
        if (i === j) continue;
        const a = single[i].size === 1, b = single[j].size === 1; let o;
        if (a && b) o = 2; else if (a) o = 0; else if (b) o = 1; else o = together(i, j).size === 1 ? 3 : 4;
        all.push([t, i, j, o, single, together]); if (o === target) hits.push(all[all.length - 1]);
      }
      if (hits.length) chosen = pick(r, hits); else if (all.length && !fallback) fallback = pick(r, all);
    }
    const [t, i, j, o, single, together] = chosen || fallback, s1 = single[i], s2 = single[j], sb = o <= 2 ? null : together(i, j);
    const sortVals = set => [...set].sort((x, y) => (Number(x) - Number(y)) || String(x).localeCompare(String(y)));
    const explain = (label, set, alone) => qmN(set.size === 1 ? `${label}: every possibility that fits it gives the same answer (${sortVals(set)[0]}), so it ${alone ? 'is sufficient on its own' : 'is enough'}.`
      : `${label}: ${set.size} different answers still fit (for example ${qmList(sortVals(set).slice(0, 3))}), so it ${alone ? 'is not sufficient on its own' : 'does not settle it'}.`);
    const both = sb || (s1.size === 1 ? s1 : s2), steps = [explain('Statement I alone', s1, true), explain('Statement II alone', s2, true)];
    if (o > 2) steps.push(explain('Statements I and II together', sb, false)); else if (o === 2) steps.push(`Each statement gives the answer ${sortVals(s1)[0]} by itself, so either one is enough.`); else steps.push(`Only ${o === 0 ? 'I' : 'II'} is needed; the other statement leaves the question open.`);
    steps.push(`So: ${QM_DS[o]}.`);
    return fixedChoice(m, `${t.intro}\n${t.qtext}\nI. ${t.cands[i].text}\nII. ${t.cands[j].text}`, QM_DS, o, {
      inputs: { template: t.id, dom: t.dom, q: t.q, statements: [t.cands[i].s, t.cands[j].s] }, value: both.size === 1 ? [...both][0] : null, steps,
      tip: 'Check I alone, then II alone, then both together. You only have to decide whether a single answer is forced, so never solve the question fully. Try a second example that fits the statement but gives a different answer.' });
  }
  const dsLinear = r => {
    const x = int(r, 2, 19), y = int(r, 2, 19), cands = [], add = (s, text) => cands.push({ s, text }), X = qmE([[1, ['x']]]), Y = qmE([[1, ['y']]]);
    for (let i = 0; i < 3; i++) { const a = int(r, 2, 5), b = int(r, -7, 9); add({ k: 'eq', e: qmE([[a, ['x']]], b), v: a * x + b }, qmN(`${qmX(a)}${b ? ' ' + qmPlus(b) : ''} = ${a * x + b}`)); }
    for (let i = 0; i < 2; i++) { const a = int(r, 2, 5), b = int(r, -7, 9); add({ k: 'eq', e: qmE([[a, ['y']]], b), v: a * y + b }, qmN(`${qmX(a, 'y')}${b ? ' ' + qmPlus(b) : ''} = ${a * y + b}`)); }
    add({ k: 'eq', e: qmE([[1, ['x']], [1, ['y']]]), v: x + y }, `x + y = ${x + y}`); add({ k: 'eq', e: qmE([[1, ['x']], [-1, ['y']]]), v: x - y }, qmN(`x − y = ${x - y}`));
    add({ k: 'eq', e: qmE([[1, ['x']], [2, ['y']]]), v: x + 2 * y }, `x + 2y = ${x + 2 * y}`); add({ k: 'eq', e: qmE([[2, ['x']], [1, ['y']]]), v: 2 * x + y }, `2x + y = ${2 * x + y}`);
    if (y % x === 0) add({ k: 'eq', e: qmE([[1, ['y']], [-y / x, ['x']]]), v: 0 }, `y = ${y / x}x`); if (x % y === 0) add({ k: 'eq', e: qmE([[1, ['x']], [-x / y, ['y']]]), v: 0 }, `x = ${x / y}y`);
    add({ k: 'eq', e: qmE([[1, ['x', 'x']]]), v: x * x }, `x² = ${x * x}`); add({ k: 'eq', e: qmE([[1, ['y', 'y']]]), v: y * y }, `y² = ${y * y}`);
    for (const [who, val] of [['x', x], ['y', y]]) {
      add({ k: 'mod', e: qmE([[1, [who]]]), m: 2, r: val % 2 }, qmModText(who, 2, val % 2)); const md = pick(r, [3, 4, 5, 6, 7]); add({ k: 'mod', e: qmE([[1, [who]]]), m: md, r: val % md }, qmModText(who, md, val % md));
      const lo = val - int(r, 1, Math.min(4, val - 1)), hi = val + int(r, 1, 4); add({ k: 'gt', e: qmE([[1, [who]]]), v: lo }, `${who} > ${lo}`); add({ k: 'lt', e: qmE([[1, [who]]]), v: hi }, `${who} < ${hi}`);
    }
    for (const [who, val] of [['x', x], ['y', y]]) { const md = pick(r, [3, 4, 5, 6, 7]); if (val % md === 0) add({ k: 'range', who, lo: val - md + 1, hi: val + md - 1, m: md }, `${who} is a multiple of ${md} between ${val - md + 1} and ${val + md - 1}`); }
    if (x !== y) add(x > y ? { k: 'gt', e: qmE([[1, ['x']], [-1, ['y']]]), v: 0 } : { k: 'lt', e: qmE([[1, ['x']], [-1, ['y']]]), v: 0 }, x > y ? 'x is greater than y' : 'x is less than y');
    const sum = r() < 0.3;
    return { id: 'linear', dom: { kind: 'grid', vars: { x: [1, 20, 1], y: [1, 20, 1] } }, intro: 'x and y are whole numbers from 1 to 20.', qtext: `What is the value of ${sum ? 'x + y' : 'x'}?`, q: { q: 'val', e: sum ? qmE([[1, ['x']], [1, ['y']]]) : X }, cands: qmUniq(r, cands), world: { x, y } };
  };
  B['ds-linear'] = (r, m) => qmDs(r, m, dsLinear);
  const dsAges = r => {
    const [nA, nB] = qmTwo(r), A = int(r, 8, 55), Bv = int(r, 4, 50), cands = [], add = (s, text) => cands.push({ s, text }), n = pick(r, [3, 4, 5, 6, 8, 10]);
    const AA = qmE([[1, ['A']]]), BB = qmE([[1, ['B']]]);
    add({ k: 'eq', e: qmE([[1, ['A']], [1, ['B']]]), v: A + Bv }, `The sum of their ages is ${A + Bv} years`);
    if (A !== Bv) add({ k: 'eq', e: qmE([[1, ['A']], [-1, ['B']]]), v: A - Bv }, A > Bv ? `${nA} is ${A - Bv} years older than ${nB}` : `${nB} is ${Bv - A} years older than ${nA}`);
    if (A % Bv === 0) add({ k: 'eq', e: qmE([[1, ['A']], [-(A / Bv), ['B']]]), v: 0 }, `${nA} is ${A / Bv === 2 ? 'twice' : `${A / Bv} times`} as old as ${nB}`);
    if (Bv % A === 0) add({ k: 'eq', e: qmE([[1, ['B']], [-(Bv / A), ['A']]]), v: 0 }, `${nB} is ${Bv / A === 2 ? 'twice' : `${Bv / A} times`} as old as ${nA}`);
    const g = gcd(A, Bv), p = A / g, q = Bv / g; add({ k: 'eq', e: qmE([[q, ['A']], [-p, ['B']]]), v: 0 }, `The ages of ${nA} and ${nB} are in the ratio ${p} : ${q}`);
    { const g2 = gcd(A + n, Bv + n), c = (A + n) / g2, d = (Bv + n) / g2; add({ k: 'eq', e: qmE([[d, ['A']], [-c, ['B']]], n * (d - c)), v: 0 }, `After ${n} years the ratio of their ages will be ${c} : ${d}`); }
    if (A > n && Bv > n) { const g2 = gcd(A - n, Bv - n), c = (A - n) / g2, d = (Bv - n) / g2; add({ k: 'eq', e: qmE([[d, ['A']], [-c, ['B']]], -n * (d - c)), v: 0 }, `${n} years ago the ratio of their ages was ${c} : ${d}`); }
    add({ k: 'eq', e: qmE([[1, ['A']]], -n), v: A - n }, `${n} years ago ${nA} was ${A - n} years old`); add({ k: 'eq', e: qmE([[1, ['B']]], n), v: Bv + n }, `After ${n} years ${nB} will be ${Bv + n} years old`);
    add({ k: 'eq', e: qmE([[1, ['A']], [1, ['B']]], 2 * n), v: A + Bv + 2 * n }, `After ${n} years the sum of their ages will be ${A + Bv + 2 * n}`);
    const t1 = A - int(r, 1, 4), t2 = Bv + int(r, 1, 4); add({ k: 'gt', e: AA, v: t1 }, `${nA} is more than ${t1} years old`); add({ k: 'lt', e: BB, v: t2 }, `${nB} is less than ${t2} years old`);
    for (const [who, nm, val] of [['A', nA, A], ['B', nB, Bv]]) { const md = pick(r, [2, 3, 5, 7]); add({ k: 'mod', e: qmE([[1, [who]]]), m: md, r: val % md }, qmModText(`${nm}'s age`, md, val % md)); if (val % 5 === 0) add({ k: 'range', who, lo: val - 4, hi: val + 4, m: 5 }, `${nm}'s age is a multiple of 5 between ${val - 4} and ${val + 4}`); }
    if (A !== Bv) add(A > Bv ? { k: 'gt', e: qmE([[1, ['A']], [-1, ['B']]]), v: 0 } : { k: 'lt', e: qmE([[1, ['A']], [-1, ['B']]]), v: 0 }, A > Bv ? `${nA} is older than ${nB}` : `${nB} is older than ${nA}`);
    const ask = pick(r, ['A', 'B', 'sum', 'older']);
    return { id: 'ages', dom: { kind: 'grid', vars: { A: [1, 60, 1], B: [1, 60, 1] } }, intro: `${nA} and ${nB} are friends. Each age is a whole number of years from 1 to 60.`, world: { A, B: Bv },
      qtext: ask === 'A' ? `How old is ${nA}?` : ask === 'B' ? `How old is ${nB}?` : ask === 'sum' ? 'What is the sum of their ages?' : `Is ${nA} older than ${nB}?`,
      q: ask === 'A' ? { q: 'val', e: AA } : ask === 'B' ? { q: 'val', e: BB } : ask === 'sum' ? { q: 'val', e: qmE([[1, ['A']], [1, ['B']]]) } : { q: 'is', s: { k: 'gt', e: qmE([[1, ['A']], [-1, ['B']]]), v: 0 } }, cands: qmUniq(r, cands) };
  };
  const dsMoney = r => {
    if (r() < 0.5) {
      const P = 1000 * int(r, 1, 10), R = int(r, 2, 15), T = int(r, 2, 10), cands = [], add = (s, text) => cands.push({ s, text }), PRT = qmE([[1, ['P', 'R', 'T']]]);
      add({ k: 'eq', e: qmE([[1, ['P']]]), v: P }, `The principal is ₹${fmt(P)}`); add({ k: 'eq', e: qmE([[1, ['R']]]), v: R }, `The rate is ${R}% per annum`); add({ k: 'eq', e: qmE([[1, ['T']]]), v: T }, `The money is lent for ${T} years`);
      add({ k: 'eq', e: qmE([[1, ['P', 'R']]]), v: P * R }, `The interest for the first year alone is ₹${fmt(P * R / 100)}`); add({ k: 'eq', e: PRT, v: P * R * T }, `The total interest is ₹${fmt(P * R * T / 100)}`);
      add({ k: 'eq', e: qmE([[100, ['P']], [1, ['P', 'R', 'T']]]), v: 100 * P + P * R * T }, `The amount (principal + interest) at the end is ₹${fmt(P + P * R * T / 100)}`); add({ k: 'eq', e: qmE([[1, ['R', 'T']]]), v: R * T }, `The rate (in per cent) multiplied by the time (in years) is ${R * T}`);
      if (R % T === 0) add({ k: 'eq', e: qmE([[1, ['R']], [-R / T, ['T']]]), v: 0 }, `The rate (in per cent) is ${R / T === 1 ? 'equal to' : `${R / T} times`} the time (in years)`); if (T % R === 0 && T !== R) add({ k: 'eq', e: qmE([[1, ['T']], [-T / R, ['R']]]), v: 0 }, `The time (in years) is ${T / R} times the rate (in per cent)`);
      const askI = pick(r, ['si', 'si', 'rate', 'principal']), thP = P - 500 - 1000 * int(r, 0, Math.min(2, P / 1000 - 1)); add({ k: 'gt', e: qmE([[1, ['P']]]), v: thP }, `The principal is more than ₹${fmt(thP)}`);
      add({ k: 'gt', e: qmE([[1, ['T']]]), v: T - 1 }, `The money is lent for more than ${T - 1} years`); add({ k: 'lt', e: qmE([[1, ['R']]]), v: R + 1 }, `The rate is less than ${R + 1}% per annum`);
      return { id: 'si', dom: { kind: 'grid', vars: { P: [1000, 10000, 1000], R: [1, 15, 1], T: [1, 10, 1] } }, intro: 'A sum of money is lent at simple interest. The principal is a whole number of thousands of rupees (₹1,000 to ₹10,000), the rate a whole number of per cent (1 to 15) and the time a whole number of years (1 to 10).', world: { P, R, T },
        qtext: askI === 'si' ? 'What is the simple interest earned in the whole period?' : askI === 'rate' ? 'What is the rate of interest per annum?' : 'What is the principal?', q: askI === 'si' ? { q: 'val', e: PRT, div: 100 } : askI === 'rate' ? { q: 'val', e: qmE([[1, ['R']]]) } : { q: 'val', e: qmE([[1, ['P']]]) }, cands: qmUniq(r, cands) };
    }
    const CP = 100 * int(r, 2, 20), SP = 100 * int(r, 2, 30), cands = [], add = (s, text) => cands.push({ s, text }), item = pick(r, ['a mixer-grinder', 'a school bag', 'a ceiling fan', 'a pair of shoes', 'a bicycle']), diff = qmE([[1, ['SP']], [-1, ['CP']]]);
    add({ k: 'eq', e: qmE([[1, ['CP']]]), v: CP }, `The cost price is ₹${fmt(CP)}`); add({ k: 'eq', e: qmE([[1, ['SP']]]), v: SP }, `The selling price is ₹${fmt(SP)}`);
    if (SP !== CP) add({ k: 'eq', e: diff, v: SP - CP }, SP > CP ? `The profit is ₹${fmt(SP - CP)}` : `The loss is ₹${fmt(CP - SP)}`);
    if ((SP * 100) % CP === 0) add({ k: 'eq', e: qmE([[100, ['SP']], [-(SP * 100 / CP), ['CP']]]), v: 0 }, `The selling price is ${SP * 100 / CP}% of the cost price`);
    add({ k: 'eq', e: qmE([[1, ['SP']], [1, ['CP']]]), v: SP + CP }, `The cost price and the selling price add up to ₹${fmt(SP + CP)}`);
    const thS = SP - 100 * int(r, 1, 3), thC = CP + 100 * int(r, 1, 3); add({ k: 'gt', e: qmE([[1, ['SP']]]), v: thS }, `The selling price is more than ₹${fmt(thS)}`); add({ k: 'lt', e: qmE([[1, ['CP']]]), v: thC }, `The cost price is less than ₹${fmt(thC)}`);
    if (SP > CP) add({ k: 'gt', e: diff, v: 0 }, 'The selling price is higher than the cost price'); else if (SP < CP) add({ k: 'lt', e: diff, v: 0 }, 'The selling price is lower than the cost price');
    const ask = pick(r, ['profit', 'cp', 'is']);
    return { id: 'profit', dom: { kind: 'grid', vars: { CP: [100, 2000, 100], SP: [100, 3000, 100] } }, intro: `A shopkeeper sold ${item}. Its cost price is a multiple of ₹100 up to ₹2,000, and its selling price is a multiple of ₹100 up to ₹3,000.`, world: { CP, SP },
      qtext: ask === 'profit' ? 'What is the profit or loss in rupees (selling price − cost price)?' : ask === 'cp' ? 'What is the cost price?' : 'Did the shopkeeper make a profit?', q: ask === 'profit' ? { q: 'val', e: diff } : ask === 'cp' ? { q: 'val', e: qmE([[1, ['CP']]]) } : { q: 'is', s: { k: 'gt', e: diff, v: 0 } }, cands: qmUniq(r, cands) };
  };
  B['ds-ages'] = (r, m) => qmDs(r, m, dsAges);
  B['ds-money'] = (r, m) => qmDs(r, m, dsMoney);
  const dsRank = r => {
    const [nA, nB] = qmTwo(r), N = int(r, 10, 24), a = int(r, 1, N), b = (() => { let v; do v = int(r, 1, N); while (v === a); return v; })(), cands = [], add = (s, text) => cands.push({ s, text });
    const NA = qmE([[1, ['a']]]), NB = qmE([[1, ['b']]]), diff = qmE([[1, ['b']], [-1, ['a']]]), fromRight = x => qmE([[1, ['N']], [-1, [x]]], 1);
    add({ k: 'eq', e: NA, v: a }, `${nA} is ${ordinal(a)} from the left end`); add({ k: 'eq', e: fromRight('a'), v: N - a + 1 }, `${nA} is ${ordinal(N - a + 1)} from the right end`);
    add({ k: 'eq', e: NB, v: b }, `${nB} is ${ordinal(b)} from the left end`); add({ k: 'eq', e: fromRight('b'), v: N - b + 1 }, `${nB} is ${ordinal(N - b + 1)} from the right end`);
    const gap = Math.abs(a - b) - 1; add({ k: 'eq', e: qmE([[1, ['a']], [-1, ['b']]]), abs: true, v: Math.abs(a - b) }, gap === 0 ? `${nA} and ${nB} stand next to each other` : `There ${gap === 1 ? 'is 1 student' : `are ${gap} students`} between ${nA} and ${nB}`);
    add(b > a ? { k: 'gt', e: diff, v: 0 } : { k: 'lt', e: diff, v: 0 }, b > a ? `${nA} stands to the left of ${nB}` : `${nA} stands to the right of ${nB}`);
    add({ k: 'eq', e: diff, v: b - a }, b > a ? `${nB} is ${b - a} place${b - a === 1 ? '' : 's'} to the right of ${nA}` : `${nB} is ${a - b} place${a - b === 1 ? '' : 's'} to the left of ${nA}`);
    if (2 * a === N + 1) add({ k: 'eq', e: qmE([[2, ['a']], [-1, ['N']]], -1), v: 0 }, `${nA} stands exactly in the middle of the row`); if (2 * b === N + 1) add({ k: 'eq', e: qmE([[2, ['b']], [-1, ['N']]], -1), v: 0 }, `${nB} stands exactly in the middle of the row`);
    const lo = N - int(r, 1, 6), hi = N + int(r, 1, 6); add({ k: 'gt', e: qmE([[1, ['N']]]), v: lo }, `There are more than ${lo} students in the row`); add({ k: 'lt', e: qmE([[1, ['N']]]), v: hi }, `There are fewer than ${hi} students in the row`);
    for (const md of [3, 4, 5, 6, 7]) add({ k: 'mod', e: qmE([[1, ['N']]]), m: md, r: N % md }, N % md === 0 ? `The number of students is a multiple of ${md}` : `The number of students leaves remainder ${N % md} when divided by ${md}`);
    add({ k: 'mod', e: qmE([[1, ['N']]]), m: 2, r: N % 2 }, `The number of students is ${N % 2 ? 'odd' : 'even'}`);
    const ask = pick(r, ['N', 'N', 'left', 'pos']);
    return { id: 'rank', dom: { kind: 'row', lo: 8, hi: 25 }, intro: `Some students, between 8 and 25 of them, stand in a single row. ${nA} and ${nB} are two of them.`, world: { N, a, b },
      qtext: ask === 'N' ? 'How many students are in the row?' : ask === 'left' ? `Does ${nA} stand to the left of ${nB}?` : `What is ${nA}'s position from the left end?`,
      q: ask === 'N' ? { q: 'val', e: qmE([[1, ['N']]]) } : ask === 'left' ? { q: 'is', s: { k: 'gt', e: diff, v: 0 } } : { q: 'val', e: NA }, cands: qmUniq(r, cands) };
  };
  const dsParity = r => {
    const x = int(r, 1, 20), y = int(r, 1, 20), cands = [], add = (s, text) => cands.push({ s, text }), W = { x, y };
    const EX = [['x', qmE([[1, ['x']]])], ['y', qmE([[1, ['y']]])], ['x + y', qmE([[1, ['x']], [1, ['y']]])], ['x − y', qmE([[1, ['x']], [-1, ['y']]])], ['the product xy', qmE([[1, ['x', 'y']]])]];
    for (const [label, e] of EX) for (const md of [2, 3, 4, 5, 6]) { const rem = ((qmPoly(e, W) % md) + md) % md; add({ k: 'mod', e, m: md, r: rem }, qmModText(label, md, rem)); }
    add(x > y ? { k: 'gt', e: qmE([[1, ['x']], [-1, ['y']]]), v: 0 } : { k: 'lt', e: qmE([[1, ['x']], [-1, ['y']]]), v: 0 }, x > y ? 'x is greater than y' : 'x is less than y');
    if (x === y) cands.pop(); const t = x - int(r, 1, Math.min(5, x)); add({ k: 'gt', e: qmE([[1, ['x']]]), v: t }, `x is greater than ${t}`);
    const Qs = [['Is x + y even?', { k: 'mod', e: EX[2][1], m: 2, r: 0 }], ['Is the product xy even?', { k: 'mod', e: EX[4][1], m: 2, r: 0 }], ['Is x divisible by 3?', { k: 'mod', e: EX[0][1], m: 3, r: 0 }], ['Is the product xy divisible by 4?', { k: 'mod', e: EX[4][1], m: 4, r: 0 }], ['Is x − y divisible by 3?', { k: 'mod', e: EX[3][1], m: 3, r: 0 }], ['Is x + y divisible by 3?', { k: 'mod', e: EX[2][1], m: 3, r: 0 }], ['Is x even?', { k: 'mod', e: EX[0][1], m: 2, r: 0 }]];
    const [qtext, s] = pick(r, Qs);
    return { id: 'parity', dom: { kind: 'grid', vars: { x: [1, 20, 1], y: [1, 20, 1] } }, intro: 'x and y are positive whole numbers, each at most 20.', world: W, qtext, q: { q: 'is', s }, cands: qmUniq(r, cands, 14) };
  };
  B['ds-rank'] = (r, m) => qmDs(r, m, dsRank);
  B['ds-parity'] = (r, m) => qmDs(r, m, dsParity);
  const dsMixture = r => {
    const M = int(r, 5, 50), W = int(r, 5, 50), cands = [], add = (s, text) => cands.push({ s, text }), n = pick(r, [5, 10, 15, 20]);
    const MM = qmE([[1, ['M']]]), WW = qmE([[1, ['W']]]), diff = qmE([[1, ['W']], [-1, ['M']]]);
    add({ k: 'eq', e: qmE([[1, ['M']], [1, ['W']]]), v: M + W }, `The mixture is ${M + W} litres in all`); const g = gcd(M, W); add({ k: 'eq', e: qmE([[W / g, ['M']], [-M / g, ['W']]]), v: 0 }, `Milk and water are in the ratio ${M / g} : ${W / g}`);
    { const g2 = gcd(M, W + n), c = M / g2, d = (W + n) / g2; add({ k: 'eq', e: qmE([[d, ['M']], [-c, ['W']]], -c * n), v: 0 }, `After ${n} litres of water are added, the ratio of milk to water becomes ${c} : ${d}`); }
    if (M > n) { const g2 = gcd(M - n, W), c = (M - n) / g2, d = W / g2; add({ k: 'eq', e: qmE([[d, ['M']], [-c, ['W']]], -d * n), v: 0 }, `After ${n} litres of milk are taken out, the ratio of milk to water becomes ${c} : ${d}`); }
    if (M !== W) add({ k: 'eq', e: diff, v: W - M }, W > M ? `There are ${W - M} litres more water than milk` : `There are ${M - W} litres more milk than water`);
    if ((100 * M) % (M + W) === 0) { const pc = 100 * M / (M + W); add({ k: 'eq', e: qmE([[100 - pc, ['M']], [-pc, ['W']]]), v: 0 }, `Milk makes up ${pc}% of the mixture`); }
    add({ k: 'eq', e: MM, v: M }, `There are ${M} litres of milk`); add({ k: 'eq', e: WW, v: W }, `There are ${W} litres of water`);
    const lm = M - int(r, 1, 4), hw = W + int(r, 1, 4); add({ k: 'gt', e: MM, v: lm }, `There are more than ${lm} litres of milk`); add({ k: 'lt', e: WW, v: hw }, `There are fewer than ${hw} litres of water`);
    add({ k: 'mod', e: MM, m: 5, r: M % 5 }, qmModText('The quantity of milk (litres)', 5, M % 5)); add({ k: 'mod', e: WW, m: 3, r: W % 3 }, qmModText('The quantity of water (litres)', 3, W % 3));
    if (M !== W) add(M > W ? { k: 'lt', e: diff, v: 0 } : { k: 'gt', e: diff, v: 0 }, M > W ? 'There is more milk than water' : 'There is more water than milk');
    const ask = pick(r, ['M', 'W', 'total', 'more']);
    return { id: 'mixture', dom: { kind: 'grid', vars: { M: [1, 60, 1], W: [1, 60, 1] } }, intro: 'A vessel holds a mixture of milk and water. Each quantity is a whole number of litres from 1 to 60.', world: { M, W },
      qtext: ask === 'M' ? 'How many litres of milk are in the vessel?' : ask === 'W' ? 'How many litres of water are in the vessel?' : ask === 'total' ? 'What is the total quantity of the mixture in litres?' : 'Is there more milk than water?',
      q: ask === 'M' ? { q: 'val', e: MM } : ask === 'W' ? { q: 'val', e: WW } : ask === 'total' ? { q: 'val', e: qmE([[1, ['M']], [1, ['W']]]) } : { q: 'is', s: { k: 'lt', e: diff, v: 0 } }, cands: qmUniq(r, cands) };
  };
  const dsSpeed = r => {
    const v = 5 * int(r, 2, 20), t = int(r, 2, 12), cands = [], add = (s, text) => cands.push({ s, text }), VT = qmE([[1, ['v', 't']]]);
    add({ k: 'eq', e: qmE([[1, ['v']]]), v }, `The speed was ${v} km/h`); add({ k: 'eq', e: qmE([[1, ['t']]]), v: t }, `The journey took ${t} hours`); add({ k: 'eq', e: VT, v: v * t }, `The distance was ${fmt(v * t)} km`);
    for (let dl = 5; dl <= 30; dl += 5) for (let tau = 1; tau < t; tau++) if ((v + dl) * (t - tau) === v * t) add({ k: 'eq', e: qmE([[-tau, ['v']], [dl, ['t']]], -dl * tau), v: 0 }, `Had the speed been ${dl} km/h more, the journey would have taken ${tau} hour${tau === 1 ? '' : 's'} less`);
    if (v % t === 0) add({ k: 'eq', e: qmE([[1, ['v']], [-v / t, ['t']]]), v: 0 }, `The speed (in km/h) was ${v / t} times the time taken (in hours)`); if (v === t) add({ k: 'eq', e: qmE([[1, ['v']], [-1, ['t']]]), v: 0 }, 'The speed (in km/h) equals the time taken (in hours)');
    const tl = t - int(r, 1, Math.min(3, t - 1)), vh = v + 5 * int(r, 1, 4); add({ k: 'gt', e: qmE([[1, ['t']]]), v: tl }, `The journey took more than ${tl} hours`); add({ k: 'lt', e: qmE([[1, ['v']]]), v: vh }, `The speed was less than ${vh} km/h`);
    const dmin = Math.floor(v * t / 50) * 50, dmax = dmin + 50 + 50 * int(r, 0, 2); if (dmin > 0 && dmin < v * t) add({ k: 'gt', e: VT, v: dmin }, `The distance was more than ${fmt(dmin)} km`); add({ k: 'lt', e: VT, v: dmax }, `The distance was less than ${fmt(dmax)} km`);
    add({ k: 'mod', e: qmE([[1, ['v']]]), m: 4, r: v % 4 }, qmModText('The speed (in km/h)', 4, v % 4)); add({ k: 'mod', e: qmE([[1, ['t']]]), m: 5, r: t % 5 }, qmModText('The time taken (in hours)', 5, t % 5));
    const ask = pick(r, ['d', 'v', 't', 'is']), th = Math.round(v * t / 50) * 50 + (r() < 0.5 ? 0 : 50);
    return { id: 'speed', dom: { kind: 'grid', vars: { v: [10, 100, 5], t: [1, 12, 1] } }, intro: 'A bus travels at a steady speed, a multiple of 5 km/h from 10 to 100 km/h, for a whole number of hours from 1 to 12.', world: { v, t },
      qtext: ask === 'd' ? 'What distance did the bus cover, in km?' : ask === 'v' ? 'What was the speed of the bus, in km/h?' : ask === 't' ? 'How many hours did the journey take?' : `Did the bus cover more than ${fmt(th)} km?`,
      q: ask === 'd' ? { q: 'val', e: VT } : ask === 'v' ? { q: 'val', e: qmE([[1, ['v']]]) } : ask === 't' ? { q: 'val', e: qmE([[1, ['t']]]) } : { q: 'is', s: { k: 'gt', e: VT, v: th } }, cands: qmUniq(r, cands) };
  };
  B['ds-mixture'] = (r, m) => qmDs(r, m, dsMixture);
  B['ds-speed'] = (r, m) => qmDs(r, m, dsSpeed);
  const dsRemainder = r => {
    const n = int(r, 5, 99), cands = [], add = (s, text) => cands.push({ s, text }), NN = qmE([[1, ['n']]]);
    for (const md of [2, 3, 4, 5, 7, 8, 9, 10]) add({ k: 'mod', e: NN, m: md, r: n % md }, qmModText('n', md, n % md));
    for (const md of [3, 4, 5, 7]) { const k = (md - (n % md)) % md; if (k) add({ k: 'mod', e: qmE([[1, ['n']]], k), m: md, r: 0 }, `n + ${k} is a multiple of ${md}`); }
    for (const md of [3, 4, 5]) add({ k: 'mod', e: qmE([[1, ['n', 'n']]]), m: md, r: (n * n) % md }, `n² leaves remainder ${(n * n) % md} when divided by ${md}`);
    if (qmIsPrime(n)) add({ k: 'prime', who: 'n' }, 'n is a prime number'); if (Number.isInteger(Math.sqrt(n))) add({ k: 'square', who: 'n' }, 'n is a perfect square');
    const lo = n - int(r, 1, 12), hi = n + int(r, 1, 12); add({ k: 'gt', e: NN, v: lo }, `n is greater than ${lo}`); add({ k: 'lt', e: NN, v: hi }, `n is less than ${hi}`);
    const dv = pick(r, [6, 6, 6, 4, 5, 8, 9]);
    return { id: 'remainder', dom: { kind: 'grid', vars: { n: [1, 99, 1] } }, intro: 'n is a positive whole number less than 100.', world: { n }, qtext: `What is the remainder when n is divided by ${dv}?`, q: { q: 'val', e: NN, mod: dv }, cands: qmUniq(r, cands, 14) };
  };
  const dsOrder = r => {
    const people = shuffle(r, MEN).slice(0, 5), perm = shuffle(r, [1, 2, 3, 4, 5]), W = Object.fromEntries(people.map((n, i) => [n, perm[i]])), cands = [], add = (s, text) => cands.push({ s, text });
    const E = n => qmE([[1, [n]]]), D = (a, b) => qmE([[1, [b]], [-1, [a]]]);
    for (const a of people) for (const b of people) if (a !== b) {
      const d = W[b] - W[a];
      if (d === 1) add({ k: 'eq', e: D(a, b), v: 1 }, `${a} sits immediately to the left of ${b}`); if (Math.abs(d) === 1 && a < b) add({ k: 'eq', e: D(a, b), abs: true, v: 1 }, `${a} and ${b} sit next to each other`);
      if (Math.abs(d) >= 2 && a < b) add({ k: 'eq', e: D(a, b), abs: true, v: Math.abs(d) }, `Exactly ${Math.abs(d) - 1} ${Math.abs(d) === 2 ? 'person sits' : 'people sit'} between ${a} and ${b}`);
      if (d > 0) add({ k: 'gt', e: D(a, b), v: 0 }, `${a} sits somewhere to the left of ${b}`);
    }
    for (const a of people) {
      const p = W[a]; if (p === 1 || p === 5) add({ k: 'in', e: E(a), vals: [1, 5] }, `${a} sits at one of the two ends`); else add({ k: 'notin', e: E(a), vals: [1, 5] }, `${a} does not sit at either end`);
      add({ k: 'eq', e: E(a), v: p }, `${a} sits in seat ${p}`); const other = [1, 2, 3, 4, 5].filter(s => s !== p); add({ k: 'notin', e: E(a), vals: [pick(r, other)] }, '');
      add({ k: 'in', e: E(a), vals: p % 2 ? [1, 3, 5] : [2, 4] }, `${a} sits in an ${p % 2 ? 'odd' : 'even'}-numbered seat`);
    }
    for (const c of cands) if (!c.text) c.text = `${people.find(n => c.s.e.t[0][1][0] === n)} does not sit in seat ${c.s.vals[0]}`;
    const a = pick(r, people), b = pick(r, people.filter(x => x !== a)), ask = pick(r, ['mid', 'left', 'right', 'order']);
    return { id: 'order', dom: { kind: 'perm', people }, intro: `${qmList(people)} sit in a row of five seats, numbered 1 to 5 from the left.`, world: W,
      qtext: ask === 'mid' ? 'Who sits in the middle seat (seat 3)?' : ask === 'left' ? 'Who sits in seat 1, at the left end?' : ask === 'right' ? 'Who sits in seat 5, at the right end?' : `Does ${a} sit to the left of ${b}?`,
      q: ask === 'mid' ? { q: 'who', pos: 3 } : ask === 'left' ? { q: 'who', pos: 1 } : ask === 'right' ? { q: 'who', pos: 5 } : { q: 'is', s: { k: 'gt', e: D(a, b), v: 0 } }, cands: qmUniq(r, cands, 14) };
  };
  B['ds-remainder'] = (r, m) => qmDs(r, m, dsRemainder);
  B['ds-order'] = (r, m) => qmDs(r, m, dsOrder);

  /* ---------- Verbal (authored bank) ---------- */
  function bank() {
    if (root && root.APTITUDE_VERBAL) return root.APTITUDE_VERBAL;
    if (typeof require === 'function') { try { return require('../content/aptitude-verbal.js'); } catch { /* not available */ } }
    return { ITEMS: [], PASSAGES: [] };
  }
  function fromItem(item, topic, passage) {
    return { id: item.id, section: topicOf(topic).section, topic, kind: item.kind || topic, level: passage ? passage.level : item.level, prompt: item.prompt, options: item.options.slice(), answer: item.answer, display: item.options[item.answer],
      value: null, inputs: {}, solution: [item.explanation], shortcut: item.tip || topicOf(topic).tip, chart: null, table: null, passage: passage ? { id: passage.id, title: passage.title, text: passage.text } : null, figure: null };
  }
  /* Items at the wanted level come first, then the rest of the band (for mixed sets), then anything else. */
  function levelPool(list, level, r, band = [level]) {
    const rank = x => x.level === level ? 2 : band.includes(x.level) ? 1 : 0;
    return shuffle(r, list).sort((x, y) => rank(y) - rank(x));
  }
  function verbalPool(topic, level, r, band = [level]) {
    const b = bank();
    return levelPool(topic === 'reading' ? b.PASSAGES : b.ITEMS.filter(i => i.topic === topic), level, r, band);
  }
  /* Authored topics: a pool of units (a single item, or a passage that brings its questions together) and how a unit becomes questions.
     Verbal and the reasoning bank both use this, so generate() and buildSet() treat them alike. */
  const AUTHORED = {};
  VERBAL.forEach(t => { AUTHORED[t] = { pool: (level, r, band) => verbalPool(t, level, r, band), questions: u => t === 'reading' ? u.questions.map(q => fromItem(q, t, u)) : [fromItem(u, t)] }; });
  function reasoningBank() {
    if (root && root.APTITUDE_REASONING) return root.APTITUDE_REASONING;
    if (typeof require === 'function') { try { return require('../content/aptitude-reasoning.js'); } catch { /* not available */ } }
    return { ITEMS: [], PASSAGES: [] };
  }
  AUTHORED.critical = { pool: (level, r, band) => levelPool(reasoningBank().ITEMS.filter(i => i.topic === 'critical'), level, r, band), questions: u => [fromItem(u, 'critical')] };
  AUTHORED.tfcs = { pool: (level, r, band) => levelPool(reasoningBank().PASSAGES, level, r, band), questions: u => u.questions.map(q => fromItem({ ...q, kind: 'tf-statement' }, 'tfcs', u)) };

  /* ---------- Topic → question kinds by level ---------- */
  /* Advanced and Expert lean on the new kinds; an older kind listed there runs with its Hard settings. */
  const KINDS = {
    percent: { easy: ['pct-of', 'pct-successive', 'pct-reverse'], medium: ['pct-successive', 'pct-reverse', 'pct-compound', 'pct-of'], hard: ['pct-compound', 'pct-reverse', 'pct-successive', 'pct-of'],
      advanced: ['pct-expense', 'pct-exam', 'pct-compound'], expert: ['pct-voters', 'pct-expense', 'pct-exam'] },
    profit: { easy: ['pl-percent', 'pl-cp'], medium: ['pl-markup', 'pl-cp', 'pl-percent'], hard: ['pl-target', 'pl-weight', 'pl-markup'],
      advanced: ['pl-free', 'pl-two-items', 'pl-target'], expert: ['pl-dishonest', 'pl-two-items', 'pl-free'] },
    interest: { easy: ['si'], medium: ['si-rate', 'ci', 'si'], hard: ['ci', 'ci-si-diff', 'si-rate'],
      advanced: ['ci-two-amounts', 'ci-si-diff', 'ci'], expert: ['ci-instalment', 'ci-si-diff3', 'ci-two-amounts'] },
    ratio: { easy: ['ratio-share', 'prop-direct'], medium: ['ratio-chain', 'prop-inverse', 'ratio-share'], hard: ['ratio-age', 'ratio-chain', 'prop-inverse'],
      advanced: ['ratio-coins', 'ratio-age', 'ratio-partnership'], expert: ['ratio-partnership', 'ratio-coins'] },
    average: { easy: ['avg-add'], medium: ['avg-replace', 'alligation', 'avg-add'], hard: ['alligation-qty', 'avg-replace', 'alligation'],
      advanced: ['avg-wrong', 'mix-replace', 'alligation-qty'], expert: ['mix-vessels', 'mix-replace', 'avg-wrong'] },
    work: { easy: ['work-together', 'work-wages'], medium: ['work-together', 'work-leave', 'work-wages'], hard: ['work-three', 'work-leave', 'work-efficiency'],
      advanced: ['work-mdh', 'work-alternate', 'work-efficiency'], expert: ['work-men-women', 'work-alternate', 'work-mdh'] },
    pipes: { easy: ['pipes-net'], medium: ['pipes-net', 'pipes-leak'], hard: ['pipes-three', 'pipes-leak'],
      advanced: ['pipes-close', 'pipes-three', 'pipes-leak'], expert: ['pipes-capacity', 'pipes-close'] },
    speed: { easy: ['train-pole', 'avg-speed'], medium: ['train-platform', 'train-cross', 'avg-speed', 'boat'], hard: ['train-cross', 'boat', 'avg-speed'],
      advanced: ['speed-late', 'boat-find', 'train-cross'], expert: ['speed-circle', 'speed-late', 'boat-find'] },
    number: { easy: ['lcm-bells', 'divisible', 'remainder-divisor'], medium: ['hcf-lcm', 'divisible', 'unit-digit', 'lcm-bells'], hard: ['remainder-power', 'unit-digit', 'divisible', 'hcf-lcm'],
      advanced: ['number-zeros', 'number-factors', 'remainder-power'], expert: ['number-crt', 'number-factors', 'number-zeros'] },
    pnc: { easy: ['pnc-word', 'pnc-handshake'], medium: ['pnc-committee', 'pnc-circle', 'pnc-word'], hard: ['pnc-atleast', 'pnc-together', 'pnc-vowels', 'pnc-word'],
      advanced: ['pnc-not-together', 'pnc-digits', 'pnc-vowels'], expert: ['pnc-distribute', 'pnc-digits', 'pnc-not-together'] },
    probability: { easy: ['prob-dice', 'prob-coins', 'prob-balls'], medium: ['prob-cards', 'prob-balls', 'prob-dice', 'prob-coins'], hard: ['prob-balls', 'prob-cards', 'prob-dice'],
      advanced: ['prob-two-bags', 'prob-solve', 'prob-balls'], expert: ['prob-bayes', 'prob-two-cards', 'prob-solve'] },
    di: { easy: ['di-average', 'di-share'], medium: ['di-growth', 'di-share', 'di-average'], hard: ['di-change', 'di-growth', 'di-share'],
      advanced: ['di-max-growth', 'di-change', 'di-share-change'], expert: ['di-share-change', 'di-required', 'di-max-growth'] },
    ages: { easy: ['age-sum-ratio', 'age-diff-times'], medium: ['age-ratio-years', 'age-sum-years'], hard: ['age-ago-future', 'age-ratio-years'],
      advanced: ['age-three', 'age-ago-future'], expert: ['age-family', 'age-digits', 'age-three'] },
    clocks: { easy: ['clk-angle'], medium: ['clk-days-after', 'clk-odd-days'], hard: ['clk-when', 'clk-date-dow'],
      advanced: ['clk-gain-loss', 'clk-same-calendar'], expert: ['clk-times-day', 'clk-mirror', 'clk-dow-century'] },
    mensuration: { easy: ['mens-rect', 'mens-square'], medium: ['mens-circle', 'mens-cuboid', 'mens-path'], hard: ['mens-solid', 'mens-recast'],
      advanced: ['mens-percent', 'mens-tank'], expert: ['mens-cost', 'mens-sector', 'mens-composite'] },
    algebra: { easy: ['alg-linear-word'], medium: ['alg-pens', 'alg-roots'], hard: ['alg-compare', 'alg-roots'],
      advanced: ['alg-inequality', 'alg-compare'], expert: ['alg-three', 'alg-root-cond'] },
    ds: { easy: ['ds-linear'], medium: ['ds-ages', 'ds-money'], hard: ['ds-rank', 'ds-parity'],
      advanced: ['ds-mixture', 'ds-speed'], expert: ['ds-remainder', 'ds-order'] },
    series: { easy: ['series-number', 'series-letter'], medium: ['series-number', 'series-letter'], hard: ['series-number', 'series-letter'],
      advanced: ['series-number', 'series-wrong'], expert: ['series-number', 'series-wrong'] },
    coding: { easy: ['code-shift', 'code-sum'], medium: ['code-shift', 'code-sum'], hard: ['code-shift', 'code-sum'],
      advanced: ['code-ops', 'code-shift'], expert: ['code-words', 'code-ops'] },
    blood: { easy: ['blood'], medium: ['blood'], hard: ['blood'], advanced: ['blood-coded', 'blood'], expert: ['blood-coded'] },
    direction: { easy: ['dir-distance', 'dir-facing'], medium: ['dir-distance', 'dir-facing'], hard: ['dir-distance', 'dir-facing'],
      advanced: ['dir-shadow', 'dir-distance'], expert: ['dir-points', 'dir-shadow'] },
    seating: { easy: ['seating'], medium: ['seating'], hard: ['seating'], advanced: ['seating-circle', 'seating'], expert: ['floors', 'seating-circle'] },
    syllogism: { easy: ['syllogism'], medium: ['syllogism'], hard: ['syllogism'], advanced: ['syllogism-possible', 'syllogism'], expert: ['syllogism-possible'] },
    odd: { easy: ['odd-number', 'odd-letters'], medium: ['odd-number', 'odd-letters'], hard: ['odd-number', 'odd-letters'], advanced: ['odd-pairs', 'odd-number'], expert: ['odd-pairs', 'odd-letters'] },
    cubes: { easy: ['cube-paint'], medium: ['cube-paint'], hard: ['cube-colours', 'cube-cuboid'], advanced: ['cube-dice', 'cube-colours'], expert: ['cube-net', 'cube-dice'] },
    machine: { easy: ['mc-sort', 'mc-word'], medium: ['mc-mixed', 'mc-wordright'], hard: ['mc-swap', 'mc-mixed'], advanced: ['mc-ends', 'mc-swap'], expert: ['mc-combo', 'mc-ends'] },
    figures: { easy: ['fig-rotate', 'fig-odd-shape'], medium: ['fig-orbit', 'fig-count', 'fig-odd-count'], hard: ['fig-rotfill', 'fig-odd-balance'], advanced: ['fig-speeds', 'fig-odd-both'], expert: ['fig-three', 'fig-odd-mirror'] },
    detail: { easy: ['det-count', 'det-which'], medium: ['det-count', 'det-which', 'det-match'], hard: ['det-match', 'det-count', 'det-which'], advanced: ['det-most', 'det-match'], expert: ['det-most', 'det-count'] },
    'code-basics': { easy: ['cd-assign', 'cd-ifelse'], medium: ['cd-ifelse', 'cd-divmod', 'cd-assign'], hard: ['cd-divmod', 'cd-logic', 'cd-bitwise'],
      advanced: ['cd-logic', 'cd-bitwise', 'cd-xorswap'], expert: ['cd-precedence', 'cd-short', 'cd-bitwise'] },
    'code-loops': { easy: ['cd-sumloop', 'cd-countloop'], medium: ['cd-sumloop', 'cd-countloop', 'cd-digits'], hard: ['cd-digits', 'cd-nested', 'cd-breakcont'],
      advanced: ['cd-nested', 'cd-breakcont', 'cd-digits'], expert: ['cd-linecount', 'cd-nested', 'cd-breakcont'] },
    'code-functions': { easy: ['cd-func', 'cd-byval'], medium: ['cd-byval', 'cd-array', 'cd-recsum'], hard: ['cd-recsum', 'cd-array', 'cd-func'],
      advanced: ['cd-fib', 'cd-array', 'cd-recsum'], expert: ['cd-reccount', 'cd-fib', 'cd-array'] }
  };
  const levelId = l => LEVEL_IDS.includes(l) ? l : 'medium';
  const CORE_KINDS = new Set(['easy', 'medium', 'hard'].flatMap(l => Object.values(KINDS).flatMap(k => k[l])).filter(k => k !== 'series-number'));

  function generate(topic, level, rand, kind) {
    if (!topicOf(topic)) throw new Error('Unknown topic: ' + topic);
    level = levelId(level);
    if (AUTHORED[topic]) {
      const pool = AUTHORED[topic].pool(level, rand); if (!pool.length) throw new Error('No authored questions for ' + topic);
      const qs = AUTHORED[topic].questions(pool[0]);
      return qs.length === 1 ? qs[0] : pick(rand, qs);
    }
    kind = kind || pick(rand, KINDS[topic][level]);
    if (!B[kind]) throw new Error('Unknown kind: ' + kind);
    const asHard = CORE_KINDS.has(kind) && !kind.startsWith('cd-') && !MIXES.mixed.includes(level), q = B[kind](rand, { topic, kind, level: asHard ? 'hard' : level });
    q.level = level;
    return q;
  }

  const dupKey = q => q.prompt + JSON.stringify(q.chart || q.table) + (q.code || '');
  /* A set of questions for the chosen topics, balanced across them. Reading passages bring all their questions together. */
  function buildSet({ topics = [], level = 'medium', count = 10, seed = Date.now() } = {}) {
    const chosen = topics.filter(t => topicOf(t));
    if (!chosen.length) throw new Error('Choose at least one topic.');
    const rand = rng(seed), order = shuffle(rand, chosen), seen = new Set(), out = [], pools = {};
    for (let i = 0; out.length < count; i++) {
      const topic = order[i % order.length], lv = MIXES[level] ? pick(rand, MIXES[level]) : levelId(level);
      if (AUTHORED[topic]) {
        if (!pools[topic] || !pools[topic].length) pools[topic] = AUTHORED[topic].pool(lv, rand, MIXES[level] || [lv]);
        if (!pools[topic].length) throw new Error('No authored questions for ' + topic);
        for (const q of AUTHORED[topic].questions(pools[topic].shift()).slice(0, count - out.length)) out.push(q);
        continue;
      }
      let q;
      for (let tries = 0; tries < 12; tries++) { q = generate(topic, lv, rand); if (!seen.has(dupKey(q))) break; }
      seen.add(dupKey(q)); out.push(q);
    }
    return out;
  }
  /* A placement-style test: sections in the usual order, each with `perSection` questions, or the number in `counts` for that section (for example { quant: 20, verbal: 25 }). */
  function buildTest({ sections = ['quant', 'logical', 'verbal'], perSection = 10, level = 'mixed', seed = Date.now(), counts = {} } = {}) {
    const chosen = SECTIONS.map(s => s.id).filter(s => sections.includes(s));
    if (!chosen.length) throw new Error('Choose at least one section.');
    return chosen.flatMap((s, i) => buildSet({ topics: TOPICS.filter(t => t.section === s).map(t => t.id), level, count: Number.isInteger(counts && counts[s]) && counts[s] > 0 ? counts[s] : perSection, seed: (Number(seed) + i * 7919) >>> 0 }));
  }

  /* Marks: +1 for a correct answer, −negative for a wrong one, 0 when unanswered. */
  function score(questions, answers, negative = 0) {
    let correct = 0, wrong = 0, unanswered = 0;
    questions.forEach((q, i) => { const a = answers[i]; if (a == null) unanswered++; else if (a === q.answer) correct++; else wrong++; });
    return { correct, wrong, unanswered, attempted: correct + wrong, total: questions.length, negative, score: round(correct - wrong * negative, 2), accuracy: correct + wrong ? correct / (correct + wrong) : null };
  }

  /* How one result item turned out. Practice has no skipped state: showing the solution counts as a miss.
     In a test an unanswered question is skipped if it was visited and not reached otherwise; older results
     without a `visited` flag count as visited when any time was spent on them. */
  function outcome(item, mode) {
    if (item.choice != null) return item.choice === item.q.answer ? 'right' : 'wrong';
    if (mode !== 'test') return 'wrong';
    return (typeof item.visited === 'boolean' ? item.visited : Number(item.seconds) > 0) ? 'skipped' : 'unreached';
  }

  const median = list => { if (!list.length) return null; const s = list.slice().sort((a, b) => a - b), h = Math.floor(s.length / 2); return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  /* Per-topic accuracy over the most recent `window` answered questions of each topic. */
  function summarise(history, window = 30) {
    const by = Object.fromEntries(TOPIC_IDS.map(t => [t, []]));
    for (const h of (history || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0))) for (const x of h.results || []) if (by[x.topic] && x.answered) by[x.topic].push(x);
    return TOPICS.map(t => { const recent = by[t.id].slice(-window), correct = recent.filter(x => x.ok).length;
      return { topic: t.id, section: t.section, title: t.title, attempts: recent.length, correct, accuracy: recent.length ? correct / recent.length : null, medianSeconds: median(recent.filter(x => Number.isFinite(x.seconds)).map(x => x.seconds)) }; });
  }
  function weakest(stats, minAttempts = 4) {
    const ranked = stats.filter(s => s.attempts >= minAttempts).sort((a, b) => a.accuracy - b.accuracy || (b.medianSeconds ?? 0) - (a.medianSeconds ?? 0));
    return ranked.length && ranked[0].accuracy < 1 ? ranked[0] : null;
  }

  const api = { NOTATION: CD_NOTATION, fixedChoice, LEVELS, LEVEL_IDS, MIXES, SECTIONS, TOPICS, TOPIC_IDS, KINDS, topicOf, rng, generate, buildSet, buildTest, score, outcome, summarise, weakest, median, fmt, bank, relationOf, holds, perms };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AptitudeQuestions = api;
})(this);
