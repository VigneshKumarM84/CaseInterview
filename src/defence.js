/* Résumé and project defence: an interviewer picks one line of your résumé, or one project, and keeps asking until
   they know what you did. Questions come from DefenceContent (src/defence-content.js): simple rules over the words in
   the line, each with the reason it was asked. It runs as a live interview in the shared room (src/live-room.js): the
   interviewer greets you and asks aloud, the conversation builds up as a thread, there is one 10-minute clock for the
   whole defence and optional thinking time. No skipping, no second attempt, no help, one follow-up at most per answer,
   and feedback only at the end. AI is optional and off by default: if the student has
   connected their own key in Settings (window.AIClient), the interviewer can ask an AI follow-up and the debrief can
   show AI feedback. Only the line or project title, its kind and the answers are sent, never the résumé. No server of ours.
   Uses core.js helpers and stopMedia()/attachDictation()/flowBar()/nudge() and LiveRoom from
   cases.js, ResumeCheck.lintBullet and ResumeTool (put a rewritten line back), and Behavioural.importStories.
   Stores two things in this browser: cr-defence-run (the session in progress) and cr-defence-past (up to 20 finished
   sessions). Only the one line or project title and the answers are kept, never the résumé. */
(() => {
  const D = DefenceContent, RC = ResumeCheck, L = D.LIMITS;
  const RUN_KEY = 'cr-defence-run', PAST_KEY = 'cr-defence-past', MAX_PAST = 20, MAX_Q = 10, MAX_MS = 36e5, BUDGET = 6e5, WARN_MS = 12e4;
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const newId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const secs = n => n == null ? 'not timed' : n < 60 ? `${Math.round(n)}s` : clock(Math.round(n));
  const day = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const short = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
  const tidy = (s, max) => String(s == null ? '' : s).replace(/^[\s•\-*–▪·]+/, '').replace(/\s+/g, ' ').trim().slice(0, max);
  const STOCK = 'Built an Excel model to forecast demand for 120 SKUs, cutting stock-outs by 18% over six weeks';

  /* ---------- Storage, validated field by field on every load ---------- */
  function cleanQuestion(q) {
    if (!isObj(q) || typeof q.text !== 'string' || !q.text.trim()) return null;
    const listenFor = Array.isArray(q.listenFor) ? q.listenFor.filter(x => typeof x === 'string' && x.trim()).slice(0, 3).map(x => x.slice(0, 200)) : [];
    return { id: str(q.id, 20), text: q.text.slice(0, 700), why: str(q.why, 400), listenFor };
  }
  const cleanFollow = f => isObj(f) && typeof f.text === 'string' && f.text.trim() ? { id: str(f.id, 20), text: f.text.slice(0, 400), why: str(f.why, 300), ...(f.ai === true ? { ai: true } : {}) } : null;
  /* Saved AI feedback, kept only if it has a summary and well-formed per-question notes. */
  function cleanFeedback(v, kind) {
    if (!isObj(v) || !isObj(v.result) || typeof v.result.summary !== 'string' || !v.result.summary.trim() || !Array.isArray(v.result.answers)) return null;
    const answers = v.result.answers.slice(0, MAX_Q).map(a => isObj(a) && Number.isInteger(a.index) && a.index >= 0 && a.index < MAX_Q ? { index: a.index, didWell: str(a.didWell, 500), missing: str(a.missing, 500), quote: str(a.quote, 500) } : null);
    if (answers.some(a => !a)) return null;
    const result = { summary: v.result.summary.slice(0, 900), answers };
    if (kind === 'line') { result.suggestedLine = str(v.result.suggestedLine, L.line); result.newNumbers = Array.isArray(v.result.newNumbers) ? v.result.newNumbers.filter(x => typeof x === 'string' && x.trim()).slice(0, 10).map(x => x.slice(0, 40)) : []; }
    return { provider: str(v.provider, 60), model: str(v.model, 100), at: Number.isFinite(v.at) ? v.at : Date.now(), result };
  }
  const seconds = v => Number.isFinite(v) && v > 0 ? Math.min(v, MAX_MS / 1000) : null;
  function cleanAnswer(a, q) {
    if (!isObj(a) || !q || a.id !== q.id || typeof a.text !== 'string' || !a.text.trim()) return null;
    const follow = cleanFollow(a.follow), reply = follow ? str(a.reply, L.answer) : '';
    return { id: q.id, text: a.text.slice(0, L.answer), seconds: seconds(a.seconds), voice: !!a.voice, follow: follow && reply.trim() ? follow : null, reply: follow && reply.trim() ? reply : '', replySeconds: follow && reply.trim() ? seconds(a.replySeconds) : null };
  }
  function cleanHeard(h, questions, answers) {
    const out = {};
    if (!isObj(h)) return out;
    for (const [k, v] of Object.entries(h)) {
      const i = Number(k);
      if (!/^\d{1,2}$/.test(k) || i >= questions.length || !answers[i] || !Array.isArray(v)) continue;
      const ok = [...new Set(v.filter(n => Number.isInteger(n) && n >= 0 && n < questions[i].listenFor.length))].sort((a, b) => a - b);
      if (ok.length) out[i] = ok;
    }
    return out;
  }
  /* A session read back from storage, or null. done is true for a finished one. Answers stop at the first bad one, and
     the question being answered is worked out from them, so a half-edited record can never point past its questions. */
  function cleanSession(v, done) {
    if (!isObj(v) || (v.kind !== 'line' && v.kind !== 'project')) return null;
    const questions = Array.isArray(v.questions) ? v.questions.map(cleanQuestion) : [];
    if (!questions.length || questions.length > MAX_Q || questions.some(q => !q)) return null;
    const kind = v.kind, line = kind === 'line' ? tidy(v.line, L.line) : '', title = kind === 'project' ? tidy(v.title, L.title) : '';
    if (!(kind === 'line' ? line : title)) return null;
    const answers = [];
    for (const a of Array.isArray(v.answers) ? v.answers : []) { const c = cleanAnswer(a, questions[answers.length]); if (!c || answers.length >= questions.length) break; answers.push(c); }
    let follow = done ? null : cleanFollow(v.follow), index = answers.length;
    if (follow && answers.length && !answers[answers.length - 1].follow) index = answers.length - 1; else follow = null;
    if (done && !answers.length) return null;
    const s = { id: typeof v.id === 'string' && /^[\w-]{1,30}$/.test(v.id) ? v.id : newId(), kind, line, title, projectKind: D.kindOf(v.projectKind).id, fromResume: kind === 'line' && !!v.fromResume,
      questions, index, follow, answers, draft: done ? '' : str(v.draft, L.answer), heard: cleanHeard(v.heard, questions, answers),
      rewrite: kind === 'line' && typeof v.rewrite === 'string' && v.rewrite.trim() ? v.rewrite.slice(0, L.line) : null, storySaved: !!v.storySaved, putBack: kind === 'line' && !!v.putBack,
      aiFeedback: done ? cleanFeedback(v.aiFeedback, kind) : null,
      started: Number.isFinite(v.started) ? v.started : Date.now(), finished: done ? (Number.isFinite(v.finished) ? v.finished : Date.now()) : null,
      elapsedMs: !done && Number.isFinite(v.elapsedMs) && v.elapsedMs > 0 ? Math.min(v.elapsedMs, MAX_MS) : 0, voice: !done && !!v.voice, spoken: !done && !!v.spoken,
      budgetMs: Number.isFinite(v.budgetMs) && v.budgetMs >= 6e4 ? Math.min(v.budgetMs, MAX_MS) : BUDGET, usedMs: Number.isFinite(v.usedMs) && v.usedMs > 0 ? Math.min(v.usedMs, MAX_MS) : 0,
      thought: !done && !!v.thought, warned: !done && !!v.warned, timeUp: done && !!v.timeUp,
      asides: !done && Array.isArray(v.asides) ? v.asides.filter(a => isObj(a) && Number.isInteger(a.at) && a.at >= 0 && a.at <= 2 * MAX_Q && typeof a.text === 'string' && a.text.trim()).slice(0, 3).map(a => ({ at: a.at, text: a.text.slice(0, 120) })) : [] };
    return s;
  }
  const list = (k, done) => { const v = read(k, []); return Array.isArray(v) ? v.map(s => cleanSession(s, done)).filter(Boolean) : []; };

  let past = list(PAST_KEY, true).slice(0, MAX_PAST).filter((s, i, all) => all.findIndex(x => x.id === s.id) === i);
  let run = cleanSession(read(RUN_KEY, null), false);
  let screen = 'home', viewing = null, since = null, picked = null;
  const toPast = s => ({ ...s, index: s.answers.length, follow: null, draft: '', elapsedMs: 0, voice: false, spoken: false, thought: false, warned: false, asides: [], finished: Date.now() });
  // A session whose every question was answered but which never reached the debrief goes to the past list.
  if (run && run.index >= run.questions.length) { past.unshift(toPast(run)); past = past.slice(0, MAX_PAST); run = null; save(PAST_KEY, past); save(RUN_KEY, null); }

  const savePast = () => save(PAST_KEY, past);
  const elapsedMs = () => (run ? run.elapsedMs : 0) + (since != null ? Math.max(0, Date.now() - since) : 0);
  function persist() { tickUsed(); if (run) save(RUN_KEY, { ...run, elapsedMs: Math.min(MAX_MS, elapsedMs()) }); else save(RUN_KEY, null); }
  const canSpeak = () => voiceOn();
  const prompt = () => run.follow ? run.follow.text : run.questions[run.index].text;

  function setHash(h) { try { window.history.replaceState(null, '', location.pathname + location.search + h); } catch { /* file:// or sandboxed frames */ } }
  function enter(name) { tickUsed(); lastTick = null; bank(); stopMedia(); LiveRoom.cancel(); view = 'defence'; screen = name; setHash('#defence'); window.scrollTo(0, 0); }

  /* ---------- Clocks ----------
     Two of them. The answer clock (since/elapsedMs) starts with the first typed character or when dictation starts and gives
     each answer its seconds. The overall clock (usedMs against budgetMs) runs only while the question screen is showing, and
     is what the room's clock counts down. */
  function bank() { if (since != null && run) { const d = Math.max(0, Date.now() - since); since = null; run.elapsedMs = Math.min(MAX_MS, run.elapsedMs + d); persist(); } since = null; }
  function startClock() { if (run && since == null) { since = Date.now(); persist(); } }
  const onQuestion = () => !!run && view === 'defence' && screen === 'question';
  let lastTick = null;
  /* Adds the time since the last tick to the overall clock while the question screen is showing (at most a minute a tick, so a sleeping laptop is not counted). */
  function tickUsed() {
    const now = Date.now();
    if (onQuestion() && lastTick != null) run.usedMs = Math.min(MAX_MS, run.usedMs + Math.min(60000, Math.max(0, now - lastTick)));
    lastTick = onQuestion() ? now : null;
  }
  const leftMs = () => run.budgetMs - run.usedMs;
  /* Me-turns so far in the thread: each answer, and each reply to a follow-up. */
  const meTurns = () => run.answers.reduce((n, a) => n + 1 + (a.follow && a.reply ? 1 : 0), 0);
  function paint() {
    if (!onQuestion()) return;
    const left = leftMs();
    LiveRoom.clock(left);
    if (left <= 0) return timeUp();
    if (left <= WARN_MS && !run.warned) {
      run.warned = true; const text = 'We have about two minutes left.'; run.asides.push({ at: meTurns(), text }); persist();
      const th = $('#lrThread'); if (th) { const li = document.createElement('li'); li.className = 'lr-aside'; li.innerHTML = `<p>${esc(text)}</p>`; th.appendChild(li); if (li.scrollIntoView) li.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
    }
  }
  /* Every half second. Leaving the question screen by any route (another tool, the nav) pauses both clocks. */
  function beat() { if (since != null && !onQuestion()) bank(); tickUsed(); paint(); }
  setInterval(beat, 500);
  window.addEventListener('pagehide', () => { bank(); persist(); });
  const took = () => { const ms = elapsedMs(); return ms > 0 ? Math.max(1, Math.round(ms / 1000)) : null; };

  /* ---------- Home ---------- */
  function open(mode) {
    enter('home'); renderHome();
    const first = mode === 'project' ? '#dfKind' : mode === 'line' ? '#dfLine' : null, panel = mode === 'project' ? '#dfPanelProject' : '#dfPanelLine';
    if (first && $(first)) { $(panel).scrollIntoView({ block: 'start' }); $(first).focus({ preventScroll: true }); }
  }
  function renderHome() {
    const bullets = ResumeTool.state().analysis?.bullets || [];
    const kind = D.KINDS[0];
    picked = null;
    const resume = run ? `<section class="panel bh-resume"><div><b>Unfinished defence</b><p class="note">Question ${run.index + 1} of ${run.questions.length}${run.follow ? ' · follow-up' : ''} · ${esc(short(run.kind === 'project' ? run.title : run.line, 90))} · your place and typed text are kept</p></div><div class="actions"><button class="primary" id="dfResume">Carry on →</button><button class="wu-link" id="dfDiscard">Discard</button></div></section>` : '';
    $('#app').innerHTML = `<section class="bh-head"><div class="eyebrow">RÉSUMÉ AND PROJECT DEFENCE</div><h1 class="bh-title">Defend what <em>you wrote.</em></h1>
      <p class="lead">An interviewer picks a line from your résumé, or a project, and keeps asking until they know what you did. It runs like the real thing: 10 minutes, timed, one attempt, and feedback at the end.</p></section>${resume}
      <div class="df-grid"><section class="panel df-panel" id="dfPanelLine"><h2>A line from my résumé</h2>
        <label for="dfLine">One line, as it appears on your résumé</label>
        <textarea id="dfLine" rows="3" maxlength="${L.line}" placeholder="${esc(STOCK)}"></textarea>
        ${bullets.length ? `<label for="dfPick">or pick a line from the résumé you checked</label><select id="dfPick"><option value="">Choose a bullet…</option>${bullets.map((b, i) => `<option value="${i}">${esc(short(b.text, 90))}</option>`).join('')}</select>` : ''}
        <div class="actions"><button class="primary" id="dfStartLine">Start the defence →</button></div>
        <p class="flow-hint df-hint" id="flowHint" role="status"></p></section>
      <section class="panel df-panel" id="dfPanelProject"><h2>A project</h2>
        <label for="dfKind">What kind of work was it?</label><select id="dfKind">${D.KINDS.map(k => `<option value="${k.id}">${esc(k.label)}</option>`).join('')}</select>
        <label for="dfTitle">Its name or a short description</label><input id="dfTitle" maxlength="${L.title}" placeholder="${esc(kind.example)}" autocomplete="off">
        <p class="note">No internship is needed. A course project, lab work, a fest you ran, volunteering or a family business all work.</p>
        <div class="actions"><button id="dfStartProject">Start the project defence →</button></div></section></div>
      <p class="note df-ai-note" id="dfAiNote"></p>
      <p class="note">${LiveRoom.howLink('defence')}</p>
      ${past.length ? `<section class="panel df-past"><h2>Past defences</h2><ul class="df-past-list">${past.map(s => `<li><div><b>${esc(short(s.kind === 'project' ? s.title : s.line, 90))}</b><span class="note">${esc(day(s.finished))} · ${s.kind === 'project' ? 'project' : 'résumé line'} · ${s.answers.length} of ${plural(s.questions.length, 'question')} answered</span></div><div class="bh-row-actions"><button data-df-view="${esc(s.id)}">View</button><button data-df-delete="${esc(s.id)}" aria-label="Delete this defence">Delete</button></div></li>`).join('')}</ul>
        <div class="actions"><button id="dfClearPast">Delete all</button></div></section>` : ''}`;
    paintAiNote();
    $('#dfStartLine').onclick = startLine;
    $('#dfStartProject').onclick = startProject;
    $('#dfKind').onchange = e => { $('#dfTitle').placeholder = D.kindOf(e.target.value).example; };
    if ($('#dfPick')) $('#dfPick').onchange = e => {
      const b = bullets[Number(e.target.value)]; if (!b) { picked = null; return; }
      picked = tidy(b.text, L.line); $('#dfLine').value = picked;
    };
    if ($('#dfResume')) $('#dfResume').onclick = renderQuestion;
    if ($('#dfDiscard')) $('#dfDiscard').onclick = () => { if (run.answers.length && !confirm('Discard this unfinished defence? Your answers will not be saved.')) return; run = null; since = null; persist(); renderHome(); };
    document.querySelectorAll('[data-df-view]').forEach(b => b.onclick = () => renderDebrief(b.dataset.dfView));
    document.querySelectorAll('[data-df-delete]').forEach(b => b.onclick = () => { if (!confirm('Delete this defence from your history?')) return; past = past.filter(s => s.id !== b.dataset.dfDelete); savePast(); renderHome(); });
    if ($('#dfClearPast')) $('#dfClearPast').onclick = () => { if (!confirm('Delete every saved defence from this browser? This cannot be undone.')) return; past = []; savePast(); renderHome(); };
  }
  const aiOn = () => { const ai = window.AIClient; return !!ai && ai.enabled(); };
  function paintAiNote() {
    const n = $('#dfAiNote'); if (!n) return;
    n.innerHTML = aiOn() ? 'AI follow-ups and feedback are on.' : 'Optional: add your own API key in Settings to get AI follow-up questions and feedback. Free keys work. <button class="wu-link" id="dfAiSettings">Open Settings</button>';
    if ($('#dfAiSettings')) $('#dfAiSettings').onclick = () => { const ai = window.AIClient; if (ai) ai.openSettings(); };
  }
  /* The hint line is one element; it moves to the panel that needs it. */
  function hintIn(panel, msg, focus) { const h = $('#flowHint'), p = $(panel); if (h && p) p.appendChild(h); nudge(msg, focus); }
  function startLine() {
    const line = tidy($('#dfLine').value, L.line);
    if (D.words(line) < L.minLineWords) return hintIn('#dfPanelLine', `Type or paste a whole line from your résumé: at least ${L.minLineWords} words, such as “${short(STOCK, 60)}”.`, '#dfLine');
    begin({ kind: 'line', line, fromResume: picked != null && picked === line });
  }
  function startProject() {
    const title = tidy($('#dfTitle').value, L.title);
    if (!title) return hintIn('#dfPanelProject', 'Give the project a name or a short description first.', '#dfTitle');
    begin({ kind: 'project', title, projectKind: $('#dfKind').value });
  }
  /* A résumé line to defend straight away (from the résumé checker). A line too short to question opens the line box instead. */
  function openLine(text, source = {}) {
    const line = tidy(text, L.line);
    if (D.words(line) < L.minLineWords) { open('line'); $('#dfLine').value = line; return hintIn('#dfPanelLine', `That line has fewer than ${L.minLineWords} words. Add what you did and what came of it, then start.`, '#dfLine'); }
    begin({ kind: 'line', line, fromResume: !!(source && source.fromResume) });
  }
  function begin(o) {
    if (run && !confirm('Replace your unfinished defence? What you have answered so far will not be saved.')) return;
    const questions = o.kind === 'project' ? D.projectQuestions({ title: o.title, kind: o.projectKind }) : D.lineQuestions(o.line);
    since = null; lastTick = null;
    run = cleanSession({ id: newId(), kind: o.kind, line: o.line, title: o.title, projectKind: o.projectKind, fromResume: o.fromResume, questions, index: 0, follow: null, answers: [], draft: '', heard: {}, rewrite: null, storySaved: false, started: Date.now() }, false);
    persist(); renderQuestion();
  }

  /* ---------- The live room ---------- */
  const shortSubject = () => short(subject(run), 120);
  const greetingText = () => LiveRoom.greeting('defence', { ms: run.budgetMs, subject: shortSubject() });
  /* The conversation so far, in order: greeting, each answered question with its answer and follow-up, then what is being asked now. */
  function threadOf() {
    const t = [{ from: 'them', text: greetingText() }];
    let me = 0;
    const asides = () => run.asides.filter(a => a.at === me).forEach(a => t.push({ from: 'aside', text: a.text }));
    run.answers.forEach((a, i) => {
      t.push({ from: 'them', text: run.questions[i].text }); asides(); t.push({ from: 'me', text: a.text }); me++;
      if (a.follow && a.reply) { t.push({ from: 'them', tag: 'follow-up', text: a.follow.text }); asides(); t.push({ from: 'me', text: a.reply }); me++; }
    });
    t.push({ from: 'them', ...(run.follow ? { tag: 'follow-up' } : {}), text: prompt() }); asides();
    return t;
  }
  function renderQuestion() {
    if (!run) return open();
    // An AI follow-up was still pending when the student left: the answer is saved, so move past it.
    if (!run.follow && run.answers.length > run.index) { run.index = run.answers.length; persist(); if (run.index >= run.questions.length) return endDefence(); }
    enter('question'); lastTick = Date.now();
    const i = run.index, n = run.questions.length, follow = !!run.follow, p = prompt(), owner = run;
    LiveRoom.mount({ kind: 'defence', title: run.kind === 'project' ? 'Project defence' : 'Résumé defence', step: `Question ${i + 1} of ${n}`, progress: { done: i, total: n }, leftMs: leftMs(), thread: threadOf(),
      dock: { value: run.draft, maxLength: L.answer, thinkSeconds: 20, thinkUsed: !!run.thought, onThink: () => { owner.thought = true; persist(); }, primaryLabel: 'Done answering →' } });
    bindAnswer();
    $('#lrEnd').onclick = endEarly;
    $('#lrDone').onclick = finish;
    paint();
    if (!run.spoken) { run.spoken = true; persist(); LiveRoom.ask(i === 0 && !follow ? greetingText() + ' ' + p : p); }
    else LiveRoom.status('Your turn. Press the microphone or type your answer.');
  }
  function bindAnswer() {
    const owner = run, area = $('#lrAnswer');
    area.oninput = () => { owner.draft = area.value.slice(0, L.answer); if (area.value.trim()) { startClock(); LiveRoom.status(''); } persist(); };
    attachDictation({ button: $('#lrMic'), target: area, status: $('#lrStatus'), language: dictationLang, isCurrent: () => run === owner,
      onStart: () => { owner.voice = true; startClock(); persist(); },
      onText: v => { owner.draft = v.slice(0, L.answer); owner.voice = true; persist(); } });
  }
  /* Records the answer (or the reply to a follow-up). Returns the question when it was a main answer, null for a reply. */
  function record(text) {
    bank();
    const t = took();
    if (run.follow) { const a = run.answers[run.index]; a.follow = run.follow; a.reply = text; a.replySeconds = t; run.follow = null; return null; }
    const q = run.questions[run.index];
    run.answers.push({ id: q.id, text, seconds: t, voice: run.voice, follow: null, reply: '', replySeconds: null });
    return q;
  }
  /* Time is up: the answer in progress is kept if it has words, with no follow-up, and the defence ends. */
  function timeUp() {
    if (!run || run.timeUp) return;
    stopMedia(); LiveRoom.cancel();
    const text = run.draft.trim();
    if (text) record(text);
    run.draft = ''; run.follow = null;
    if (!run.answers.length) { run = null; since = null; persist(); open(); return toast('Time ran out before any answer was given, so nothing was saved.'); }
    run.timeUp = true; endDefence();
  }
  /* Saves the answer, then asks the follow-up if the rules give one (never a follow-up to a follow-up), the next question, or ends. */
  function finish() {
    if (!run) return;
    const text = run.draft.trim();
    if (!text) { LiveRoom.status('Say or type something first. If you cannot remember, say so and explain what you would check.'); return $('#lrAnswer').focus(); }
    stopMedia(); LiveRoom.cancel();
    const q = record(text);
    if (q) {
      if (aiOn()) return askAi(q, text);
      const f = D.followUp(q, text);
      if (f) { run.follow = { id: f.id, text: f.text, why: f.why }; return nextPrompt(); }
    }
    advance();
  }
  function advance() { run.index++; if (run.index >= run.questions.length) return endDefence(); nextPrompt(); }
  const turnsOf = (s, n) => s.answers.slice(0, n).map((a, i) => ({ question: s.questions[i].text, answer: a.text, ...(a.follow && a.reply ? { followUp: a.follow.text, reply: a.reply } : {}) }));
  const aiSubject = s => ({ kind: s.kind, subject: subject(s), projectKind: s.kind === 'project' ? D.kindOf(s.projectKind).label : '' });
  /* The answer is saved first. The AI interviewer then asks one follow-up, none, or the rules do if the request fails. */
  async function askAi(q, text) {
    const owner = run, i = owner.index;
    owner.draft = ''; persist();
    $('#lrDone').disabled = true; $('#lrAnswer').readOnly = true; LiveRoom.status('The interviewer is thinking…');
    const stale = () => run !== owner || screen !== 'question' || owner.index !== i || owner.answers.length !== i + 1 || owner.follow;
    let f = null;
    try {
      const res = await window.AIClient.request('defence-followup', null, { ...aiSubject(owner), question: q.text, answer: text, earlier: turnsOf(owner, i) });
      if (stale()) return;
      const r = res && res.result, t = r && typeof r.question === 'string' ? r.question.trim().slice(0, 400) : '';
      if (t) f = { id: 'ai', text: t, why: str(r.why, 300) || 'Asked by the AI interviewer from your answer.', ai: true };
    } catch (e) {
      if (stale()) return;
      toast('AI follow-up unavailable: ' + ((e && e.message) || 'the request failed.') + ' Using the built-in follow-up.');
      const r = D.followUp(q, text); if (r) f = { id: r.id, text: r.text, why: r.why };
    }
    if (f) { run.follow = f; return nextPrompt(); }
    advance();
  }
  function nextPrompt() { run.draft = ''; run.voice = false; run.spoken = false; run.thought = false; run.elapsedMs = 0; since = null; persist(); renderQuestion(); }
  /* Leaving early keeps what was answered and goes to the debrief; the answer in progress is not saved. */
  function endEarly() {
    const any = run.answers.length > 0;
    if (!confirm(any ? 'End the defence now? The answer you are giving is not saved. You go straight to the debrief on what you have answered.' : 'End the defence now? Nothing has been answered, so nothing will be saved.')) return;
    stopMedia(); LiveRoom.cancel();
    if (any) return endDefence();
    run = null; since = null; persist(); open();
  }
  /* Moves the session into the past list; from here edits go to the stored copy. */
  function endDefence() {
    tickUsed(); since = null;
    const s = toPast(run); past.unshift(s); past = past.slice(0, MAX_PAST); savePast();
    run = null; persist(); renderDebrief(s.id);
  }

  /* ---------- Debrief ---------- */
  const mark = status => status === 'pass' ? '<span class="rc-mark ok" aria-label="Pass">✓</span>' : status === 'info' ? '<span class="rc-mark info" aria-label="Suggestion">i</span>' : '<span class="rc-mark warn" aria-label="Look at this">!</span>';
  const checksHtml = text => !text.trim() ? '' : RC.lintBullet(text).checks.map(c => `<li class="${c.status}">${mark(c.status)}<div><b>${esc(c.label)}</b> ${esc(c.reason)}${c.status === 'warn' && c.fix ? `<span class="rc-fix">Try: ${esc(c.fix)}</span>` : ''}</div></li>`).join('');
  const noteOf = (words, s) => `${plural(words, 'word')} · ${secs(s)}`;
  const subject = s => s.kind === 'project' ? s.title : s.line;
  function storyButtons(s) {
    return `<button id="dfStory">${s.storySaved ? 'Saved · update it' : 'Save as a story'}</button>${s.storySaved ? '<button class="wu-link" id="dfOpenStories">Open story bank</button>' : ''}`;
  }
  const whyOf = f => f.ai ? `Asked by the AI interviewer: ${f.why}` : `Why it was asked: ${f.why}`;
  const anyAi = s => s.answers.some(a => a.follow && a.follow.ai);
  const AI_NOTE = ' Follow-ups marked as AI came from the AI interviewer, not from these rules, and it can be wrong.';
  function aiResultHtml(s, fb) {
    const r = fb.result, nums = r.newNumbers || [];
    return `<p id="dfAiSummary">${esc(r.summary)}</p><ol class="df-ai-list">${r.answers.filter(a => s.questions[a.index]).map(a => `<li><b>${esc(short(s.questions[a.index].text, 120))}</b>
        ${a.didWell ? `<p><span class="df-ai-tag">Did well</span> ${esc(a.didWell)}</p>` : ''}${a.missing ? `<p><span class="df-ai-tag">Still missing</span> ${esc(a.missing)}</p>` : ''}${a.quote ? `<p class="note">“${esc(a.quote)}”</p>` : ''}</li>`).join('')}</ol>
      ${r.suggestedLine ? `<div class="df-ai-line"><p><b>Suggested line:</b> <span id="dfAiLine">${esc(r.suggestedLine)}</span></p><button id="dfAiUse">Use in my rewrite</button>${nums.length ? `<p class="df-ai-warn" role="note">Adds a number that is not in your line or your answers (${esc(nums.join(', '))}). Use it only if it is true.</p>` : ''}</div>` : ''}
      <p class="note">${esc([fb.provider, fb.model].filter(Boolean).join(' · '))}${fb.provider || fb.model ? ' · ' : ''}AI feedback can be wrong. Keep only what is true and what you can defend.</p>`;
  }
  function paintAi(s) {
    const box = $('#dfAiPanel'); if (!box) return;
    const fb = s.aiFeedback, on = aiOn();
    if (!on && !fb) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = `<h2>AI feedback</h2>` + (on ? `<p class="note">Sends this ${s.kind === 'line' ? 'line' : 'project title'} and your answers to the AI provider you chose in Settings. Never your résumé.</p><div class="actions"><button id="dfAiGo">${fb ? 'Get new AI feedback' : 'Get AI feedback'}</button></div><p class="note" id="dfAiStatus" role="status"></p>${fb ? `<div id="dfAiResult">${aiResultHtml(s, fb)}</div>` : ''}`
      : `<details id="dfAiSaved"><summary>Saved AI feedback</summary>${aiResultHtml(s, fb)}</details>`);
    if ($('#dfAiGo')) $('#dfAiGo').onclick = () => getAiFeedback(s);
    if ($('#dfAiUse')) $('#dfAiUse').onclick = () => { const a = $('#dfRewrite'); if (!a) return; a.value = s.aiFeedback.result.suggestedLine.slice(0, L.line); a.dispatchEvent(new window.Event('input', { bubbles: true })); a.focus({ preventScroll: true }); toast('Put the suggestion in your rewrite. Edit it so it is true.'); };
  }
  async function getAiFeedback(s) {
    const ai = window.AIClient, btn = $('#dfAiGo'), st = $('#dfAiStatus');
    if (!ai || !btn) return;
    btn.disabled = true; st.textContent = 'Asking the AI provider for feedback…';
    const here = () => screen === 'debrief' && viewing === s.id && $('#dfAiPanel');
    try {
      const res = await ai.request('defence-feedback', null, { ...aiSubject(s), turns: turnsOf(s, s.answers.length) });
      const fb = cleanFeedback({ provider: res && res.provider, model: res && res.model, at: Date.now(), result: res && res.result }, s.kind);
      if (!fb) throw new Error('The AI returned feedback in an unexpected form. Try again.');
      s.aiFeedback = fb; savePast();
      if (here()) { paintAi(s); $('#dfAiStatus').textContent = 'AI feedback ready.'; }
    } catch (e) { if (here() && $('#dfAiStatus')) { $('#dfAiStatus').textContent = (e && e.message) || 'The AI request failed.'; $('#dfAiGo').disabled = false; } }
  }
  function renderDebrief(id) {
    const s = past.find(x => x.id === id); if (!s) return renderHome();
    enter('debrief'); viewing = s.id;
    const n = s.questions.length, line = s.kind === 'line';
    const item = (q, i) => {
      const a = s.answers[i], ticked = s.heard[i] || [];
      if (!a) return `<li><h3>${esc(q.text)}</h3><p class="note">Not asked.</p></li>`;
      return `<li><h3>${esc(q.text)}</h3><p class="note">Why it was asked: ${esc(q.why)}</p>
        <details class="df-answer"><summary>Your answer · ${noteOf(D.words(a.text), a.seconds)}${a.voice ? ' · dictated' : ''}</summary><p class="transcript">${esc(a.text)}</p></details>
        ${a.follow ? `<div class="bh-asked"><p><b>Follow-up:</b> “${esc(a.follow.text)}”</p><p class="note">${esc(whyOf(a.follow))}</p><details class="df-answer"><summary>Your reply · ${noteOf(D.words(a.reply), a.replySeconds)}</summary><p class="transcript">${esc(a.reply)}</p></details></div>` : ''}
        ${q.listenFor.length ? `<fieldset class="bh-heard df-heard"><legend>Did your answer cover these? Tick only what you clearly said.</legend>${q.listenFor.map((x, k) => `<label class="selfcheck"><input type="checkbox" data-df-heard="${i}-${k}" ${ticked.includes(k) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</fieldset>` : ''}</li>`;
    };
    $('#app').innerHTML = `<section class="flow-screen df-debrief"><div class="eyebrow">${line ? 'RÉSUMÉ' : 'PROJECT'} DEFENCE · DEFENCE OVER</div><h1 class="bh-title">You answered ${s.answers.length} of ${plural(n, 'question')}.</h1>
      <p class="df-quote" id="dfQuote">${line ? `“${esc(s.line)}”` : `<b>Project:</b> ${esc(s.title)} <span class="note">· ${esc(D.kindOf(s.projectKind).label)}</span>`}</p>
      ${s.timeUp ? '<p class="note df-timeup">The interviewer stopped the defence when time ran out.</p>' : ''}<p class="note">${LiveRoom.howLink('defence')}</p>
      <ol class="bh-debrief">${s.questions.map(item).join('')}</ol>
      <section class="panel df-ai" id="dfAiPanel" hidden></section>
      ${line ? `<section class="panel df-rewrite" id="dfRewritePanel"><h2>Rewrite the line</h2><p class="note">Your line: “<span id="dfOrig">${esc(s.line)}</span>”</p>
        <ul class="df-hints" id="dfHints"></ul>
        <label for="dfRewrite" class="flow-label">Your new line</label><textarea id="dfRewrite" rows="3" maxlength="${L.line}">${esc(s.rewrite || s.line)}</textarea>
        <ul class="rc-checks df-checks" id="dfChecks" aria-live="polite"></ul>
        <div class="actions"><button id="dfCopy">Copy the new line</button><span id="dfPutBackSlot"></span></div></section>` : ''}
      <section class="panel df-story"><h2>Keep it as a story</h2><p class="note">This copies your answers into your HR story bank in this browser, so you can practise telling it later. Saving again updates the same story.</p><div class="actions" id="dfStoryActions"></div></section>
      ${flowBar({ back: '<button class="wu-link" id="dfBack">Back to defence home</button><button class="wu-link" id="dfDownload">Download (.txt)</button>', primary: '<button id="dfRetry">Defend this again</button><button class="primary" id="dfAgain">Defend another →</button>' })}</section>`;
    document.querySelectorAll('[data-df-heard]').forEach(el => el.onchange = () => {
      const [i, k] = el.dataset.dfHeard.split('-').map(Number), cur = s.heard[i] || [], next = el.checked ? [...new Set([...cur, k])].sort((a, b) => a - b) : cur.filter(x => x !== k);
      if (next.length) s.heard[i] = next; else delete s.heard[i];
      savePast();
    });
    if (line) bindRewrite(s);
    paintAi(s);
    const paintStory = () => { $('#dfStoryActions').innerHTML = storyButtons(s); bindStory(s, paintStory); };
    paintStory();
    $('#dfBack').onclick = () => open();
    $('#dfDownload').onclick = () => download(defenceText(s), `case-room-defence-${new Date(s.finished).toISOString().slice(0, 10)}.txt`);
    $('#dfAgain').onclick = () => open(s.kind);
    $('#dfRetry').onclick = () => begin({ kind: s.kind, line: s.line, title: s.title, projectKind: s.projectKind, fromResume: false });
    if (window.MovesTool && MovesTool.afterDebrief) MovesTool.afterDebrief('defence', s.id);
  }
  function bindRewrite(s) {
    const area = $('#dfRewrite');
    const paintChecks = () => { $('#dfChecks').innerHTML = checksHtml(area.value); };
    const paintLine = () => { $('#dfOrig').textContent = s.line; $('#dfQuote').innerHTML = `“${esc(s.line)}”`; $('#dfHints').innerHTML = D.rewriteHints(s.line).map(h => `<li>${esc(h)}</li>`).join(''); };
    const paintPutBack = () => {
      $('#dfPutBackSlot').innerHTML = ResumeTool.hasBullet(s.line) ? '<button id="dfPutBack">Put it back in my résumé</button>' : '';
      if ($('#dfPutBack')) $('#dfPutBack').onclick = () => {
        const text = tidy(area.value, L.line);
        if (!text) return toast('Write the new line first.');
        if (!ResumeTool.replaceBullet(s.line, text)) { paintPutBack(); return toast('That line is no longer in the résumé you checked.'); }
        s.line = text; s.rewrite = text; s.putBack = true; savePast(); paintLine(); paintPutBack();
        toast('Put the new line back in your résumé. The résumé checker has re-checked it.');
      };
    };
    paintLine(); paintChecks(); paintPutBack();
    area.oninput = () => { s.rewrite = area.value.trim() ? area.value.slice(0, L.line) : null; savePast(); paintChecks(); };
    $('#dfCopy').onclick = () => {
      const text = tidy(area.value, L.line);
      const fallback = () => { modal(`<h2>Copy your new line</h2><p class="note">Select all the text below and copy it.</p><textarea id="dfCopyText" rows="5" readonly>${esc(text)}</textarea>`); const t = $('#dfCopyText'); t.focus(); t.select(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('Copied the new line.'), fallback); else fallback();
    };
  }
  function bindStory(s, repaint) {
    $('#dfStory').onclick = () => {
      const story = { id: 'df' + s.id, ...D.toStory({ kind: s.kind, line: s.line, title: s.title, answers: s.answers }) };
      let r; try { r = Behavioural.importStories(JSON.stringify([story])); } catch (e) { return toast(e.message); }
      if (!r.added && !r.updated) return toast('Your story bank is full. Delete a story there to make room, then save again.');
      s.storySaved = true; savePast(); repaint();
      toast('Saved to your story bank. Tag the competencies it covers there.');
      $('#dfStory').focus({ preventScroll: true });
    };
    if ($('#dfOpenStories')) $('#dfOpenStories').onclick = () => Behavioural.stories();
  }
  function aiText(s) {
    const fb = s.aiFeedback; if (!fb) return '';
    const r = fb.result, rule = '='.repeat(60);
    return `\n\n${rule}\n\nAI FEEDBACK (${[fb.provider, fb.model].filter(Boolean).join(' · ') || 'AI'}; it can be wrong, keep only what is true)\n${r.summary}\n` +
      r.answers.filter(a => s.questions[a.index]).map(a => `\nQUESTION ${a.index + 1}\n${a.didWell ? `Did well: ${a.didWell}\n` : ''}${a.missing ? `Still missing: ${a.missing}\n` : ''}${a.quote ? `Quote: “${a.quote}”\n` : ''}`).join('') +
      (r.suggestedLine ? `\nSUGGESTED LINE\n${r.suggestedLine}\n${r.newNumbers && r.newNumbers.length ? `Adds a number that is not in your line or your answers (${r.newNumbers.join(', ')}). Use it only if it is true.\n` : ''}` : '');
  }
  function defenceText(s) {
    const line = s.kind === 'line', rule = '='.repeat(60);
    const qs = s.questions.map((q, i) => {
      const a = s.answers[i];
      if (!a) return `QUESTION ${i + 1}\n${q.text}\nNot asked.`;
      const ticked = s.heard[i] || [];
      return `QUESTION ${i + 1}\n${q.text}\nWhy it was asked: ${q.why}\n\nYOUR ANSWER (${noteOf(D.words(a.text), a.seconds)})\n${a.text}\n` +
        (a.follow ? `\nFOLLOW-UP\n${a.follow.text}\n${whyOf(a.follow)}\n\nYOUR REPLY (${noteOf(D.words(a.reply), a.replySeconds)})\n${a.reply}\n` : '') +
        `\nDID YOUR ANSWER COVER THESE? (your own ticks)\n${q.listenFor.map((x, k) => `[${ticked.includes(k) ? 'x' : ' '}] ${x}`).join('\n')}`;
    }).join(`\n\n${rule}\n\n`);
    return `CASE ROOM — ${line ? 'RÉSUMÉ' : 'PROJECT'} DEFENCE\n${new Date(s.finished).toLocaleString()} · mock interview${s.timeUp ? '\nThe interviewer stopped the defence when time ran out.' : ''}\n\n${line ? 'LINE' : `PROJECT (${D.kindOf(s.projectKind).label})`}\n${subject(s)}\n\n` +
      `Questions were chosen by simple rules from the words in the ${line ? 'line' : 'title'}. They cannot check whether a claim is true or an answer is good.${anyAi(s) ? AI_NOTE : ''}\n\n${rule}\n\n${qs}` +
      (line ? `\n\n${rule}\n\nREWRITTEN LINE\n${s.rewrite && s.rewrite !== s.line ? s.rewrite : s.putBack ? 'The line above is your rewritten line. You put it back into your résumé.' : 'Not rewritten yet.'}` : '') + aiText(s) + '\n';
  }

  /* ---------- Integration with the rest of Case Room ---------- */
  const priorHome = home;
  home = function () { bank(); priorHome(); if (location.hash === '#defence') setHash(''); };

  /* The key was added or cleared in Settings: update only the AI parts of the home and debrief screens, never the question screen. */
  window.addEventListener('ai-change', () => {
    if (view !== 'defence') return;
    if (screen === 'home') paintAiNote();
    else if (screen === 'debrief' && viewing) { const s = past.find(x => x.id === viewing); if (s) paintAi(s); }
  });

  window.DefenceTool = { open, openLine, resume: renderQuestion, state: () => ({ run, past, screen, viewing }) };
})();
