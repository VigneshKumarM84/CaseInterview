/* The home page and the Case interview page.
   The home page is short and starts from what the student wants to do: plan for the next round, continue
   something unfinished, or open one round. Each round tile leads straight to that round's page.
   The case library (12 full cases) now lives on its own Case interview page, with the warm-up, maths drill
   and peer interview in front of it.
   The home page has two halves, Test yourself (the five rounds) and Train one skill (the five-minute Moves). Loaded after every tool and before ai-client.js, which wraps home() and casesPage() to cancel AI requests.

   How it hooks in: each tool wraps home() to tidy up when the student leaves it (pause timers, clear its #hash).
   That chain ends in cases.js, which draws the case library. leaveTool() below runs that whole chain, so the
   tidy-up always happens, and then home() or casesPage() draws its own page. */
(() => {
  const leaveTool = home;
  function setHash(h) { try { window.history.replaceState(null, '', location.pathname + location.search + (h || '')); } catch { /* file:// or sandboxed frames */ } }

  /* ---------- The rounds, in the order a campus process usually runs ---------- */
  /* Below a short top band the home page splits on intent: "Test yourself" opens a round as it really runs;
     "Train one skill" lists the five-minute Moves under the same round names. `moves` puts every move under exactly one round;
     `short` is the round's name in the navigation, used as the row label in the Train list. */
  const ROUNDS = [
    { id: 'resume', short: 'Résumé', n: 1, title: 'Résumé shortlisting', text: 'Check every bullet, see missing job-description keywords, or build a clean one-page résumé.', moves: ['put-a-number'], open: () => ResumeTool.open() },
    { id: 'aptitude', short: 'Aptitude', n: 2, title: 'Online aptitude test', text: 'Quant, logical, verbal and pseudocode practice with worked solutions, timed mock tests, situational judgement and spoken English.', moves: ['triage'], open: () => Aptitude.open() },
    { id: 'gd', short: 'Group discussion', n: 3, title: 'Group discussion', text: 'A timed discussion for three to six of you, with briefs, an observer’s tally and a printable kit.', moves: ['next-line'], open: () => GDTool.open() },
    { id: 'case', short: 'Case interview', n: 4, title: 'Case or guesstimate interview', text: 'A 10-minute warm-up, 12 full cases, case maths and a mock interview with a friend.', moves: ['split-it', 'one-question', 'so-what', 'number-sense'], open: () => casesPage() },
    { id: 'hr', short: 'HR interview', n: 5, title: 'HR interview', text: 'Timed answers to the common questions, a bank of stories, and a résumé or project defence.', moves: ['answer-first', 'hold-or-change'], open: () => Behavioural.open() }
  ];
  const moveOf = id => MovesContent.MOVES.find(m => m.id === id);
  const roundTile = r => `<li><button class="round-tile" data-round="${r.id}" id="round-${r.id}"><span class="round-n" aria-hidden="true">${r.n}</span><span class="round-body"><b>${esc(r.title)}</b>${r.tag ? `<span class="round-tag">${esc(r.tag)}</span>` : ''}<span class="note">${esc(r.text)}</span></span><span class="home-go" aria-hidden="true">→</span></button></li>`;
  const moveButton = id => { const m = moveOf(id), line = MovesTool.statusLine(id), ready = line.startsWith('Ready'); return `<li><button class="home-move${ready ? ' ready' : line === 'Not started' ? ' new' : ''}" id="homeMove-${m.id}"><b>${esc(m.title)}</b><span class="note">${ready ? '<span aria-hidden="true">✓ </span>' : ''}${esc(line)}</span></button></li>`; };
  const moveGroup = r => `<div class="train-group"><h3 class="train-round">${esc(r.short)}</h3><ul class="home-move-list">${r.moves.map(moveButton).join('')}</ul></div>`;

  /* ---------- Unfinished work, from each tool's saved state ---------- */
  function unfinished() {
    const out = [];
    if (session) { const c = CASES.find(x => x.id === session.id); if (c) out.push({ id: 'case', label: 'Case', title: caseLabel(session), detail: `Stage ${session.step + 1} of ${session.version === 3 ? 8 : 4}`, go: () => renderSession() }); }
    const w = WarmupTool.state().run;
    if (w && w.step < 4 && (w.step > 0 || Object.keys(w.revealed).length || Object.values(w.answers).some(a => a.trim()))) out.push({ id: 'warmup', label: 'Warm-up', title: 'More tickets, less money', detail: `Step ${w.step + 1} of 4`, go: () => WarmupTool.resume() });
    const a = Aptitude.state().run;
    if (a) out.push({ id: 'aptitude', label: 'Aptitude', title: a.mode === 'test' ? 'Timed mock test' : 'Practice set', detail: `Question ${a.index + 1} of ${a.questions.length}`, go: () => Aptitude.open() });
    const sj = SJTTool.state().run;
    if (sj) out.push({ id: 'sjt', label: 'Situational judgement', title: sj.mode === 'test' ? 'Timed test' : 'Practice set', detail: `Scenario ${sj.index + 1} of ${sj.items.length}`, go: () => SJTTool.resume() });
    const en = EnglishTool.state().run;
    if (en) out.push({ id: 'english', label: 'Spoken English', title: en.kind === 'full' ? 'Full practice' : EnglishCheck.typeOf(en.kind).title, detail: `Task ${en.index + 1} of ${en.items.length}`, go: () => EnglishTool.resume() });
    const d = CaseDrill.state().run;
    if (d) out.push({ id: 'drill', label: 'Maths drill', title: 'Case maths round', detail: `Question ${d.index + 1} of ${d.questions.length}`, go: () => CaseDrill.open() });
    const { draft: b, set: hs } = Behavioural.state();
    if ((hs && hs.fixed) || (b && b.text && b.text.trim()) || (hs && hs.review)) out.push({ id: 'behavioural', label: 'HR interview', title: hs && hs.fixed ? 'Practice interview' : 'An answer you started',
      detail: hs && hs.fixed ? `Question ${hs.index + 1} of ${hs.qids.length}` : 'Not finished yet', go: () => Behavioural.resume() });
    const df = DefenceTool.state().run;
    if (df) out.push({ id: 'defence', label: 'Defence', title: (s => s.length > 60 ? s.slice(0, 59).trimEnd() + '…' : s)(df.kind === 'project' ? df.title : df.line), detail: `Question ${df.index + 1} of ${df.questions.length}`, go: () => DefenceTool.resume() });
    const gd = GDTool.state().run;
    if (gd && gd.phase !== 'debrief') out.push({ id: 'gd', label: 'Group discussion', title: GD_CONTENT.BRIEFS.find(b => b.id === gd.briefId).title, detail: { prepare: 'Reading the brief', discuss: 'Discussing now', summary: 'At the summary' }[gd.phase], go: () => GDTool.resume() });
    const p = PeerMock.state().run;
    if (p) out.push({ id: 'peer', label: 'Peer interview', title: 'Mock interview with a friend', detail: 'In progress', go: () => PeerMock.open() });
    const mv = MovesTool.progress();
    if (mv) out.push({ id: 'moves', label: 'Move', title: mv.title, detail: mv.detail, go: () => MovesTool.resume() });
    const plan = NextRoundTool.state();
    if (plan.round && plan.items.length) {
      const r = NextRound.ROUNDS.find(x => x.id === plan.round);
      out.push({ id: 'plan', label: 'Your plan', title: r.id === 'unknown' ? 'Next round not known yet' : r.title, detail: `${plan.done.length} of ${plan.items.length} done`, go: () => NextRoundTool.open() });
    }
    return out;
  }

  /* ---------- Home ---------- */
  home = function () {
    leaveTool(); view = 'home'; setHash(''); window.scrollTo(0, 0);
    const todo = unfinished();
    $('#app').innerHTML = `<section class="home-hero">
        <div class="home-hero-text"><h1>Get ready for your <em>next round.</em></h1>
          <p class="lead">Practise each round of a campus placement, from résumé shortlisting to the HR interview. Your answers stay in this browser unless you turn on optional AI help.</p></div>
        <div class="home-hero-plan"><button class="primary" id="homePlan">Plan my prep →</button>
          <p class="note">Tell us your next round and how long you have. You get a short plan to start right away.</p></div>
      </section>
      ${todo.length ? `<section class="home-continue" aria-labelledby="homeContinueTitle"><h2 id="homeContinueTitle">Continue where you left off</h2><ul>${todo.map(t => `<li><button class="home-continue-item" data-continue="${t.id}"><span class="eyebrow">${esc(t.label)}</span><b>${esc(t.title)}</b><span class="note">${esc(t.detail)}</span><span class="home-go" aria-hidden="true">→</span></button></li>`).join('')}</ul></section>`
        : `<section class="home-how" aria-label="How it works"><ol><li><b>Tell us your next round</b><span>From your placement notice, or “I don’t know yet”.</span></li><li><b>Test yourself, or train one skill</b><span>Sit a full round, or spend five minutes on one habit.</span></li><li><b>See what to fix</b><span>Worked answers and examples after every attempt.</span></li></ol></section>`}
      <div class="home-split">
        <section class="home-half home-test" aria-labelledby="homeRoundsTitle">
          <div class="home-half-head"><div><div class="eyebrow">TEST YOURSELF · 10–45 MIN</div><h2 class="section-title" id="homeRoundsTitle">Sit a full round</h2></div></div>
          <p class="note">Each round as it really runs, in the order campus rounds usually come.</p>
          <ol class="round-tiles">${ROUNDS.map(roundTile).join('')}</ol>
          <p class="note home-technical">Technical or coding round? Case Room does not cover it. <button class="wu-link" id="homeTechnical">See what you can still practise here</button></p>
        </section>
        <section class="home-half home-train" aria-labelledby="homeMovesTitle">
          <div class="home-half-head"><div><div class="eyebrow">TRAIN ONE SKILL · 5 MIN</div><h2 class="section-title" id="homeMovesTitle">Fix one habit at a time</h2></div><button class="wu-link" id="homeMovesHub">See all moves</button></div>
          <p class="note">A rule, quick picks with the reason after each, then you try it against a clock.</p>
          <div class="train-groups">${ROUNDS.map(moveGroup).join('')}</div>
        </section>
      </div>
      <p class="home-foot note">Free · no account · your answers stay in this browser · dictation may use your browser’s online speech service · optional AI feedback sends your answers to the provider you choose</p>`;
    $('#homePlan').onclick = () => NextRoundTool.open();
    $('#homeTechnical').onclick = () => NextRoundTool.open('technical');
    $('#homeMovesHub').onclick = () => MovesTool.open();
    MovesContent.MOVES.forEach(m => { $('#homeMove-' + m.id).onclick = () => MovesTool.openMove(m.id); });
    document.querySelectorAll('[data-round]').forEach(b => b.onclick = () => ROUNDS.find(r => r.id === b.dataset.round).open());
    document.querySelectorAll('[data-continue]').forEach(b => b.onclick = () => todo.find(t => t.id === b.dataset.continue).go());
  };

  /* ---------- Case interview page: the library, with the shorter practice in front ---------- */
  window.casesPage = function () {
    leaveTool(); view = 'cases'; setHash('#cases'); window.scrollTo(0, 0);
    const box = $('#caseTools'); if (!box) return;
    // The warm-up goes first only for someone who has neither finished nor skipped it.
    const seen = WarmupTool.state().seen, fresh = !seen;
    const tools = [
      { id: 'warmup', eyebrow: fresh ? 'NEW TO CASES? START HERE · 10 MIN' : 'WARM-UP · 10 MIN', title: 'Guided warm-up', text: 'One question, one number, one calculation and a 30-second recommendation, with an example after each.', label: seen === 'done' ? 'Redo the warm-up' : 'Start the warm-up →', go: () => WarmupTool.open() },
      { id: 'drill', eyebrow: 'CASE MATHS · 5–10 MIN', title: 'Maths drill', text: 'Percentages, margins, break-evens, growth and estimates, with the working after every answer.', label: 'Start a maths drill →', go: () => CaseDrill.open() },
      { id: 'peer', eyebrow: 'WITH A FRIEND · 45 MIN', title: 'Peer interview', text: 'One of you interviews from a guide with answers and scoring cues; the other answers out loud.', label: 'Set up a peer interview →', go: () => PeerMock.open() },
      { id: 'moves', eyebrow: 'ONE SKILL · 5 MIN', title: 'Train one move', text: 'Split a problem, ask the one question, read a table, catch a wrong number. Five minutes each, with the reason after every pick.', label: 'Choose a move →', go: () => MovesTool.open() }
    ];
    box.innerHTML = tools.map((t, i) => `<div class="case-tool${i === 0 && fresh ? ' first' : ''}"><div class="eyebrow">${t.eyebrow}</div><h3>${t.title}</h3><p class="note">${t.text}</p><button class="${i === 0 && fresh ? 'primary' : ''}" id="caseTool-${t.id}">${t.label}</button></div>`).join('');
    tools.forEach(t => { $('#caseTool-' + t.id).onclick = t.go; });
  };

  /* ---------- Navigation: the five rounds in order, between the planner and Train one skill, with the current page marked ---------- */
  const NAV = { homeNav: ['home'], gdNav: ['gd'], movesNav: ['moves'], planNav: ['next-round'], resumeNav: ['resume', 'resume-build'], aptitudeNav: ['aptitude', 'english', 'sjt'], casesNav: ['cases', 'session', 'report', 'warmup', 'drill', 'peer'], behaviouralNav: ['behavioural', 'defence'], historyNav: ['history'] };
  function markNav() {
    for (const [id, views] of Object.entries(NAV)) { const b = document.getElementById(id); if (b) { if (views.includes(view)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } }
    // On a phone the tab strip scrolls sideways: keep the current tab in sight.
    const now = document.querySelector('nav.tabs [aria-current=page]'), strip = now && now.parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = Math.max(0, now.offsetLeft - (strip.clientWidth - now.offsetWidth) / 2);
  }
  $('#planNav').onclick = () => NextRoundTool.open();
  $('#casesNav').onclick = () => casesPage();
  $('#gdNav').onclick = () => GDTool.open();
  $('#movesNav').onclick = () => MovesTool.open();
  new MutationObserver(markNav).observe($('#app'), { childList: true });

  window.HomePage = { rounds: ROUNDS, unfinished };
})();
