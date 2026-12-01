/* Situational judgement practice: workplace scenes, four responses each, in practice (reasons after every scene) and
   timed test (one clock, no feedback until the end) modes. The rules and scoring live in sjt-logic.js (no DOM); the
   authored key is in content/sjt.js. Uses core.js helpers and flowBar()/nudge() from cases.js.
   The test clock is computed from the start time saved in cr-sjt-run, so a reload resumes honestly.
   The run and finished runs stay in this browser under cr-sjt-* keys. */
(() => {
  const L = SJTLogic;
  const RUN_KEY = 'cr-sjt-run', HISTORY_KEY = 'cr-sjt-history', LETTERS = 'ABCD';
  const newSeed = () => (Math.random() * 4294967296) >>> 0;
  const day = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const pts = n => String(Math.round(n * 10) / 10);

  let past = L.cleanHistory(read(HISTORY_KEY, []));
  let run = L.cleanRun(read(RUN_KEY, null));
  let screen = 'home', ticker = null, said = new Set();
  let setup = { comps: L.COMPETENCIES.map(c => c.id), format: 'most-least', count: 5, tFormat: 'most-least', tCount: 12 };
  const savePast = () => save(HISTORY_KEY, past);
  const saveRun = () => save(RUN_KEY, run);

  function setHash(h) { try { window.history.replaceState(null, '', location.pathname + location.search + h); } catch { /* file:// or sandboxed frames */ } }
  function stopTicker() { if (ticker) { clearInterval(ticker); ticker = null; } }
  function enter(name) { stopTicker(); view = 'sjt'; screen = name; setHash('#sjt'); window.scrollTo(0, 0); }
  const recentIds = () => past.slice(0, 3).flatMap(h => h.results.map(r => r.id));

  /* ---------- Home ---------- */
  function open() {
    if (run && run.mode === 'test') return resume();
    renderHome();
  }
  function barRow(c) {
    const s = c.share;
    return `<li><span class="sjt-bar-name">${esc(c.title)}</span><span class="sjt-meter" aria-hidden="true"><i style="width:${s == null ? 0 : s}%"></i></span><span class="sjt-bar-val">${s == null ? 'Not tried yet' : `${s}% <small>of ${c.scenarios} scenario${c.scenarios === 1 ? '' : 's'}</small>`}</span></li>`;
  }
  function radios(name, options, current) {
    return options.map(o => `<label class="sjt-opt"><input type="radio" name="${name}" value="${esc(o.value)}" ${String(o.value) === String(current) ? 'checked' : ''}><span><b>${esc(o.title)}</b>${o.note ? `<small>${esc(o.note)}</small>` : ''}</span></label>`).join('');
  }
  function renderHome() {
    enter('home');
    const rows = L.summarise(past), any = rows.some(r => r.scenarios);
    const fmtOpts = L.FORMATS.map(f => ({ value: f.id, title: f.title, note: f.short }));
    const resumeCard = run ? `<section class="panel bh-resume sjt-resume"><div><b>Unfinished practice</b><p class="note">Scenario ${run.index + 1} of ${run.items.length} · ${esc(L.formatOf(run.format).title)}</p></div><div class="actions"><button class="primary" id="sjtResume">Carry on →</button><button class="wu-link" id="sjtDiscard">Discard</button></div></section>` : '';
    $('#app').innerHTML = `<section class="bh-head"><div class="eyebrow">SITUATIONAL JUDGEMENT</div><h1 class="bh-title">Judge the situation, <em>then the response.</em></h1>
      <p class="lead">Many graduate employers use a situational judgement test (SJT) in the online assessment. You read a short workplace scene, such as a customer complaint, a clash of deadlines or a mistake of your own, and judge how effective each of four possible responses would be. There is no maths. It tests how you handle work.</p></section>${resumeCard}
      <p class="bh-honest-box"><b>An honest note.</b> Every employer writes its own key. This one was written for Case Room from common guidance: own the problem, be honest, keep commitments, involve the right person early, protect the customer. Use the reasons, not the score.</p>
      <div class="sjt-grid">
      <section class="panel sjt-setup" aria-labelledby="sjtPH"><div class="eyebrow">WITH REASONS AFTER EACH SCENE</div><h2 id="sjtPH">Practice</h2>
        <fieldset class="sjt-fields"><legend>Competencies</legend>${L.COMPETENCIES.map(c => `<label class="sjt-opt"><input type="checkbox" name="sjtComp" value="${c.id}" ${setup.comps.includes(c.id) ? 'checked' : ''}><span><b>${esc(c.title)}</b><small>${esc(c.tests)}</small></span></label>`).join('')}</fieldset>
        <fieldset class="sjt-fields"><legend>How to answer</legend>${radios('sjtFormat', fmtOpts, setup.format)}</fieldset>
        <fieldset class="sjt-fields sjt-inline"><legend>How many scenarios</legend>${radios('sjtCount', L.PRACTICE_SIZES.map(n => ({ value: n, title: String(n) })), setup.count)}</fieldset>
        <p class="note">Each competency has seven scenarios, so one competency alone gives at most seven.</p><p class="sjt-msg" id="sjtMsg" role="status"></p>
        <div class="actions"><button class="primary" id="sjtStartP">Start practice →</button></div></section>
      <section class="panel sjt-setup" aria-labelledby="sjtTH"><div class="eyebrow">LIKE THE REAL THING</div><h2 id="sjtTH">Timed test</h2>
        <p class="note">Mixed competencies, ${L.SECONDS_EACH} seconds for each scenario on one overall clock. You see nothing about right and wrong until the end, and you move forward only. If the clock runs out, the test is submitted as it stands.</p>
        <fieldset class="sjt-fields"><legend>How to answer</legend>${radios('sjtTFormat', fmtOpts, setup.tFormat)}</fieldset>
        <fieldset class="sjt-fields sjt-inline"><legend>Length</legend>${radios('sjtTCount', L.TEST_SIZES.map(n => ({ value: n, title: `${n} scenarios`, note: clock(n * L.SECONDS_EACH) })), setup.tCount)}</fieldset>
        <div class="actions"><button class="primary" id="sjtStartT">Start timed test →</button></div></section></div>
      ${any ? `<section class="panel"><h2>Your recent results</h2><p class="note">Share of points by competency over your last ${Math.min(past.length, 10)} run${past.length === 1 ? '' : 's'}. Early numbers rest on few scenarios, so treat them as a rough guide.</p><ul class="sjt-bars">${rows.map(barRow).join('')}</ul></section>` : ''}
      ${past.length ? `<section class="panel"><h2>Past runs</h2><ul class="sjt-past">${past.slice(0, 5).map(h => { const t = L.totals(h.results); return `<li><div><b>${t.share}% · ${esc(h.mode === 'test' ? 'Timed test' : 'Practice')}</b><span class="note">${day(h.at)} · ${t.scenarios} scenarios · ${esc(L.formatOf(h.format).title)}</span></div><button data-sjt-review="${esc(h.id)}">Review</button></li>`; }).join('')}</ul>
        <div class="actions"><button id="sjtClear">Delete my SJT history</button></div></section>` : ''}`;
    $('#sjtStartP').onclick = () => {
      readSetup();
      if (!setup.comps.length) { $('#sjtMsg').textContent = 'Pick at least one competency.'; return; }
      start('practice');
    };
    $('#sjtStartT').onclick = () => { readSetup(); start('test'); };
    if ($('#sjtResume')) $('#sjtResume').onclick = renderScene;
    if ($('#sjtDiscard')) $('#sjtDiscard').onclick = () => { run = null; saveRun(); renderHome(); };
    if ($('#sjtClear')) $('#sjtClear').onclick = () => { if (!confirm('Delete every saved SJT result from this browser? This cannot be undone.')) return; past = []; savePast(); renderHome(); };
    document.querySelectorAll('[data-sjt-review]').forEach(b => { b.onclick = () => { const h = past.find(x => x.id === b.dataset.sjtReview); if (h) renderResults(h); }; });
  }
  function readSetup() {
    const val = n => { const e = document.querySelector(`input[name="${n}"]:checked`); return e ? e.value : null; };
    setup.comps = [...document.querySelectorAll('input[name="sjtComp"]:checked')].map(e => e.value);
    setup.format = val('sjtFormat') || setup.format; setup.count = Number(val('sjtCount')) || setup.count;
    setup.tFormat = val('sjtTFormat') || setup.tFormat; setup.tCount = Number(val('sjtTCount')) || setup.tCount;
  }

  function start(mode, over = {}) {
    if (run && run.answers.some(Boolean) && !confirm('Start a new run? Your unfinished one will be discarded.')) return;
    const test = mode === 'test';
    run = L.newRun({ mode, format: over.format || (test ? setup.tFormat : setup.format), competencies: over.comps || (test ? [] : setup.comps),
      count: over.count || (test ? setup.tCount : setup.count), seed: newSeed(), recent: recentIds(), now: Date.now() });
    saveRun(); renderScene();
  }
  function resume() { renderScene(); }

  /* ---------- One scenario ---------- */
  const youTag = (format, a, i) => {
    if (!a) return '';
    if (format === 'most-least') return a.most === i ? 'You chose this as the most effective' : a.least === i ? 'You chose this as the least effective' : '';
    return a.ratings[i] != null ? `You rated it ${a.ratings[i]}` : '';
  };
  function responseRow(r, pos, format, a, reveal) {
    const i = r.index, letter = LETTERS[pos];
    const pick = format === 'most-least'
      ? `<div class="sjt-pick" role="group" aria-label="Response ${letter}"><button type="button" class="sjt-btn" data-most="${i}" aria-pressed="false">Most effective</button><button type="button" class="sjt-btn" data-least="${i}" aria-pressed="false">Least effective</button></div>`
      : `<div class="sjt-pick sjt-rate" role="group" aria-label="Rate response ${letter}">${[4, 3, 2, 1].map(v => `<button type="button" class="sjt-btn" data-rate="${i}:${v}" aria-pressed="false"><b>${v}</b><small>${L.RATING_WORDS[v]}</small></button>`).join('')}</div>`;
    const fb = reveal ? feedbackOf(r, format, a) : '';
    return `<li class="sjt-resp" data-i="${i}"><p class="sjt-text"><b class="sjt-letter" aria-hidden="true">${letter}</b><span>${esc(r.text)}</span></p>${pick}${fb}</li>`;
  }
  function feedbackOf(r, format, a) {
    const you = youTag(format, a, r.index), s = L.styleOf(r.style);
    return `<div class="sjt-fb k${r.rating}"><p class="sjt-key"><b>Key: ${r.rating} · ${L.RATING_WORDS[r.rating]}</b>${you ? `<span class="sjt-you">${esc(you)}</span>` : ''}</p><p>${esc(r.why)}</p><p class="note">Style: ${esc(s.title.toLowerCase())}</p></div>`;
  }
  function renderScene() {
    if (!run) return renderHome();
    const now = Date.now(), test = run.mode === 'test';
    if (test && L.timeUp(run, now)) return submit(true);
    enter('scene');
    const item = run.items[run.index], sc = L.shown(item), n = run.items.length, i = run.index, a = run.answers[i], checked = run.checked[i], fmt = run.format;
    const last = i === n - 1;
    const head = `<div class="flow-head"><div><div class="eyebrow">SITUATIONAL JUDGEMENT · ${test ? 'TIMED TEST' : 'PRACTICE'} · ${i + 1} OF ${n}</div><h2 class="section-title" id="sjtTitle" tabindex="-1">${esc(L.competencyOf(sc.competency).title)} · level ${sc.level}</h2></div>${test ? '' : '<button class="wu-link" id="sjtExit">Exit · progress is saved</button>'}</div>
      <ol class="flow-progress" aria-hidden="true">${run.items.map((_, k) => `<li class="${k < i || (k === i && checked) ? 'done' : k === i ? 'now' : ''}"></li>`).join('')}</ol>`;
    const clockBar = test ? `<div class="sjt-clockbar"><div class="sjt-clock" id="sjtClock" aria-hidden="true">${clock(L.secondsLeft(run, now))}</div><p class="note">Time left for all ${n} scenarios. No feedback until the end. You move forward only.</p><p class="sr-only" id="sjtSay" role="status" aria-live="polite"></p></div>` : '';
    const instr = fmt === 'most-least' ? 'Mark the most effective and the least effective response.' : 'Rate each response from 4 (very effective) to 1 (counter-productive).';
    const tally = checked ? (() => { const s = L.score(fmt, L.scenarioOf(item.id), a); return `<div class="sjt-result" id="sjtFeedback" role="status" tabindex="-1"><b>You scored ${pts(s.points)} of ${s.max} on this one.</b><p>${esc(sc.principle)}</p></div>`; })() : '';
    const primary = test ? `<button class="primary next" id="sjtNext">${last ? 'Finish test →' : 'Next →'}</button>` : checked ? `<button class="primary next" id="sjtNext">${last ? 'See your results →' : 'Next scenario →'}</button>` : '<button class="primary next" id="sjtCheck">Check →</button>';
    const back = test ? '<button class="wu-link" id="sjtFinish">Finish now</button>' : '';
    $('#app').innerHTML = `<section class="flow-screen sjt-scene">${head}${clockBar}
      <div class="sjt-scenario"><div class="eyebrow">${esc(sc.role)}</div><p class="sjt-situation">${esc(sc.situation)}</p><p class="sjt-question"><b>${esc(sc.question)}</b></p><p class="note">${instr}</p></div>
      <ol class="sjt-responses" id="sjtList">${sc.responses.map((r, pos) => responseRow(r, pos, fmt, a, checked)).join('')}</ol>${tally}
      ${flowBar({ back, primary, hint: test ? 'Unanswered scenarios score nothing.' : '' })}</section>`;
    paint();
    const list = $('#sjtList');
    if (!checked) list.onclick = e => { const b = e.target.closest('button'); if (b) choose(b); };
    if ($('#sjtExit')) $('#sjtExit').onclick = renderHome;
    if ($('#sjtCheck')) $('#sjtCheck').onclick = check;
    if ($('#sjtNext')) $('#sjtNext').onclick = next;
    if ($('#sjtFinish')) $('#sjtFinish').onclick = () => { if (confirm('Finish the test now? Scenarios you have not answered score nothing.')) submit(false); };
    if (test) startClock(now);
    const target = checked ? $('#sjtFeedback') : $('#sjtTitle');
    if (target) target.focus({ preventScroll: !checked });
  }
  /* Reflects the stored answer onto the buttons without re-rendering, so focus stays where it is. */
  function paint() {
    const a = run.answers[run.index], fmt = run.format;
    document.querySelectorAll('#sjtList button').forEach(b => {
      let on = false;
      if (b.dataset.most != null) on = !!a && a.most === Number(b.dataset.most);
      else if (b.dataset.least != null) on = !!a && a.least === Number(b.dataset.least);
      else if (b.dataset.rate != null) { const [i, v] = b.dataset.rate.split(':').map(Number); on = !!a && a.ratings[i] === v; }
      b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on);
      if (run.checked[run.index]) b.disabled = true;
    });
    if (fmt === 'most-least') document.querySelectorAll('#sjtList .sjt-resp').forEach(li => { const i = Number(li.dataset.i); li.classList.toggle('is-most', !!a && a.most === i); li.classList.toggle('is-least', !!a && a.least === i); });
  }
  function choose(b) {
    if (run.checked[run.index]) return;
    const fmt = run.format, cur = run.answers[run.index];
    if (fmt === 'most-least') {
      const a = { most: cur ? cur.most : null, least: cur ? cur.least : null };
      if (b.dataset.most != null) { const i = Number(b.dataset.most); a.most = a.most === i ? null : i; if (a.least === i) a.least = null; }
      else { const i = Number(b.dataset.least); a.least = a.least === i ? null : i; if (a.most === i) a.most = null; }
      run.answers[run.index] = L.cleanAnswer(fmt, a);
    } else {
      const [i, v] = b.dataset.rate.split(':').map(Number), ratings = cur ? cur.ratings.slice() : [null, null, null, null];
      ratings[i] = ratings[i] === v ? null : v;
      run.answers[run.index] = L.cleanAnswer(fmt, { ratings });
    }
    saveRun(); paint();
    if ($('#flowHint') && run.mode === 'practice') $('#flowHint').textContent = '';
  }
  function check() {
    const a = run.answers[run.index];
    if (!L.isComplete(run.format, a)) return nudge(run.format === 'most-least' ? 'Mark both a most effective and a least effective response first.' : 'Rate all four responses first.', '#sjtList button');
    run.checked[run.index] = true; saveRun(); renderScene();
  }
  function next() {
    if (run.index >= run.items.length - 1) return submit(false);
    run.index++; saveRun(); renderScene();
  }

  /* ---------- The clock ---------- */
  const CALLS = [[600, '10 minutes left'], [300, '5 minutes left'], [120, '2 minutes left'], [60, '1 minute left'], [30, '30 seconds left']];
  function startClock(now) {
    said = new Set(CALLS.filter(([t]) => L.secondsLeft(run, now) <= t).map(([t]) => t));
    stopTicker(); ticker = setInterval(tick, 1000);
  }
  /* One step of the clock. The seconds come from the saved start time every time. Spoken calls come only at a few marks. */
  function tick() {
    if (!run || run.mode !== 'test' || screen !== 'scene' || !$('#sjtClock')) return stopTicker();
    const left = L.secondsLeft(run, Date.now());
    if (!left) return submit(true);
    $('#sjtClock').textContent = clock(left); $('#sjtClock').classList.toggle('over', left <= 60);
    for (const [t, text] of CALLS) if (left <= t && !said.has(t)) { said.add(t); $('#sjtSay').textContent = text; }
  }

  /* ---------- Finishing ---------- */
  function submit(auto) {
    if (!run) return renderHome();
    const entry = L.finish(run, Date.now()), answered = run.answers.filter(a => L.isComplete(run.format, a)).length, total = run.items.length;
    past.unshift(entry); past = past.slice(0, L.MAX_HISTORY); savePast();
    run = null; saveRun(); stopTicker();
    renderResults(entry, auto ? `Time ran out, so the test was submitted with ${answered} of ${total} scenarios answered. Unanswered scenarios score nothing.` : '');
  }

  /* ---------- Results ---------- */
  function reviewItem(r, n) {
    const sc = L.scenarioOf(r.id), a = r.answer, missed = r.points < r.max;
    const rows = sc.responses.map((x, i) => `<li class="sjt-resp"><p class="sjt-text"><b class="sjt-letter" aria-hidden="true">${LETTERS[i]}</b><span>${esc(x.text)}</span></p>${feedbackOf({ ...x, index: i }, r.format, a)}</li>`).join('');
    return `<details class="sjt-review" ${missed ? 'open' : ''}><summary><span>${n}. ${esc(L.competencyOf(sc.competency).title)} · ${esc(sc.role)}</span><b>${pts(r.points)} / ${r.max}</b></summary>
      <p class="sjt-situation">${esc(sc.situation)}</p><p class="sjt-question"><b>${esc(sc.question)}</b></p>${a ? '' : '<p class="note">You did not answer this one.</p>'}<ol class="sjt-responses">${rows}</ol><p class="sjt-principle"><b>Takeaway.</b> ${esc(sc.principle)}</p></details>`;
  }
  function renderResults(entry, note = '') {
    enter('results');
    const t = L.totals(entry.results), rows = L.summariseRun(entry), notes = L.patterns(entry.results);
    const weak = L.weakest(rows) || rows.slice().sort((a, b) => a.share - b.share)[0];
    $('#app').innerHTML = `<section class="flow-screen sjt-results"><div class="eyebrow">SITUATIONAL JUDGEMENT · ${entry.mode === 'test' ? 'TIMED TEST' : 'PRACTICE'} · RESULTS</div>
      <h1 class="bh-title" id="sjtResultTitle" tabindex="-1">${t.share}% <em>of the points.</em></h1>
      <p class="lead">${pts(t.points)} of ${t.max} points over ${t.scenarios} scenario${t.scenarios === 1 ? '' : 's'}, answered as: ${esc(L.formatOf(entry.format).title.toLowerCase())}.${entry.seconds != null ? ` Time taken ${clock(entry.seconds)}.` : ''}</p>
      ${note ? `<p class="bh-honest-box" role="status">${esc(note)}</p>` : ''}
      <section class="panel"><h2>By competency</h2><ul class="sjt-bars">${rows.map(barRow).join('')}</ul></section>
      <section class="panel"><h2>Patterns in your misses</h2>${notes.length ? `<ul class="sjt-notes">${notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="note">These count only the responses you rated above the key, or chose as the most effective when they were not. A pattern over a few scenarios is a prompt to look, not a verdict on you.</p>` : '<p class="note">You had fewer than three misses of this kind, which is too few to show a pattern.</p>'}</section>
      <section class="panel"><h2>Review every scenario</h2><p class="note">Scenarios you missed points on are open. The key is this site's own, so read the reasons rather than counting points.</p>${entry.results.map((r, k) => reviewItem(r, k + 1)).join('')}</section>
      ${flowBar({ back: '<button class="wu-link" id="sjtBack">Back to SJT practice</button><button id="sjtDownload">Download a text report</button>', primary: weak ? `<button class="primary" id="sjtHard">Practise ${esc(weak.title.toLowerCase())}, my hardest →</button>` : '' })}</section>`;
    $('#sjtBack').onclick = renderHome;
    $('#sjtDownload').onclick = () => download(L.exportText(entry), `case-room-sjt-${new Date(entry.at).toISOString().slice(0, 10)}.txt`);
    if ($('#sjtHard')) $('#sjtHard').onclick = () => start('practice', { comps: [weak.id], format: entry.format, count: 5 });
    $('#sjtResultTitle').focus({ preventScroll: true });
  }

  /* ---------- Integration with the rest of Case Room ---------- */
  const priorHome = home;
  home = function () { stopTicker(); priorHome(); if (location.hash === '#sjt') setHash(''); };

  /* Plans start a short practice set directly. An unfinished run is resumed instead of being replaced. */
  function practice({ count = 5 } = {}) { if (run) return resume(); start('practice', { count: count === 10 ? 10 : 5, format: 'most-least', comps: [] }); }

  window.SJTTool = { open, resume, practice, tick, state: () => ({ past, run, screen }) };
})();
