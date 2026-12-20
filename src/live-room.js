/* The live interview room: the one screen every mock interview runs in (the HR round, the résumé and project
   defence, and a full case). It looks like a conversation, not a form: a named interviewer, the conversation so far
   as a thread, and a dock at the bottom with the microphone, the live transcript and one button to finish the answer.
   Nothing else is on screen while the interview runs; the main navigation and footer are hidden.

   Each tool keeps its own state and calls:
     LiveRoom.mount(opts)          draws the room into #app (see below for opts)
     LiveRoom.ask(text, {listen})  reads the interviewer's words aloud, then counts down 3 s and starts listening
     LiveRoom.clock(msLeft)        paints the time left on the overall clock
     LiveRoom.status(text)         the one line of status above the answer box
     LiveRoom.greeting(kind, o)    the interviewer's opening words
     LiveRoom.howItWorks(topic)    the one place that explains how feedback and checks work
   The microphone uses attachDictation() from cases.js, so the words appear in the answer box as the student talks.
   Uses esc(), modal(), speak(), stopMedia(), recognition and voiceOn() from core.js and cases.js. */
const LiveRoom = (() => {
  const PEOPLE = {
    hr: { name: 'Priya', role: 'HR manager' },
    defence: { name: 'Rahul', role: 'Hiring manager' },
    case: { name: 'Meera', role: 'Engagement manager' }
  };
  const person = kind => PEOPLE[kind] || PEOPLE.hr;
  const LOW_MS = 2 * 60 * 1000; // the clock turns amber with two minutes left
  let countdown = null, thinking = null;

  const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const minutesOf = ms => Math.max(1, Math.round(ms / 60000));

  /* ---------- Markup ---------- */
  /** One turn of the conversation. from: 'them' (the interviewer), 'me' (the student) or 'aside' (a quiet line such as
      "About five minutes left"). text is escaped; html is trusted markup from the tool (exhibit cards and the like). */
  function turn(t, kind, isNow) {
    const body = (t.text ? `<p>${esc(t.text)}</p>` : '') + (t.html || '');
    if (t.from === 'aside') return `<li class="lr-aside">${body}</li>`;
    if (t.from === 'me') return `<li class="lr-turn lr-me"><div class="lr-bubble">${t.tag ? `<span class="lr-tag">${esc(t.tag)}</span>` : ''}${body}</div></li>`;
    const p = person(kind);
    return `<li class="lr-turn lr-them${isNow ? ' lr-now' : ''}"><span class="lr-avatar" aria-hidden="true">${esc(p.name[0])}</span><div class="lr-bubble"><span class="lr-who">${esc(t.who || p.name)}${t.tag ? ` · ${esc(t.tag)}` : ''}</span>${body}</div></li>`;
  }
  /**
   * opts: { kind: 'hr'|'defence'|'case', title, step: 'Question 2 of 5', progress: {done, total} (optional),
   *   leftMs, thread: [turns], headExtra (html, e.g. a "Case facts" button),
   *   dock: { value, placeholder, extra (html above the answer box), secondary (html links), primaryLabel,
   *           thinkSeconds (0 or absent hides "Take a moment"), thinkUsed, maxLength, typedOnly (no microphone) } }
   * Ids the tools bind: #lrAnswer, #lrMic, #lrStatus, #lrDone, #lrEnd, #lrThink, #lrClock.
   */
  function html(o) {
    const p = person(o.kind), d = o.dock || {}, thread = o.thread || [];
    const lastThem = thread.map(t => t.from).lastIndexOf('them');
    const bar = o.progress && o.progress.total > 1 ? `<ol class="lr-progress" aria-hidden="true">${Array.from({ length: o.progress.total }, (_, k) => `<li class="${k < o.progress.done ? 'done' : k === o.progress.done ? 'now' : ''}"></li>`).join('')}</ol>` : '';
    return `<section class="live-room" aria-label="Interview with ${esc(p.name)}">
      <header class="lr-head"><div class="lr-person"><span class="lr-avatar" aria-hidden="true">${esc(p.name[0])}</span><div><b>${esc(p.name)}</b><span>${esc(p.role)} · ${esc(o.title || '')}</span></div></div>
        <div class="lr-head-side">${o.headExtra || ''}<span class="lr-step">${esc(o.step || '')}</span><span class="lr-clock" id="lrClock" role="timer" aria-label="Time left">${o.leftMs == null ? '' : fmt(o.leftMs) + ' left'}</span><button class="wu-link" id="lrEnd">End interview</button></div>${bar}</header>
      <ol class="lr-thread" id="lrThread" aria-live="polite">${thread.map((t, i) => turn(t, o.kind, i === lastThem)).join('')}</ol>
      <div class="lr-dock" id="lrDock">
        <p class="lr-status" id="lrStatus" role="status"></p>
        ${d.extra || ''}
        <div class="dictation-box"><textarea id="lrAnswer" aria-label="Your answer" ${d.maxLength ? `maxlength="${d.maxLength}"` : ''} placeholder="${esc(d.placeholder || 'Your words appear here as you speak. Click here to type instead.')}">${esc(d.value || '')}</textarea></div>
        <div class="lr-actions">
          ${d.typedOnly ? '' : '<button id="lrMic" class="mic mic-hero lr-mic">🎙 Speak your answer</button>'}
          ${d.thinkSeconds && !d.thinkUsed ? `<button id="lrThink" class="lr-think">Take ${d.thinkSeconds} s to think</button>` : ''}
          <span class="lr-secondary">${d.secondary || ''}</span>
          <button id="lrDone" class="primary lr-done">${esc(d.primaryLabel || 'Done answering →')}</button>
        </div>
      </div></section>`;
  }

  /** Draws the room, scrolls to the newest turn and wires "Take a moment". The tool binds its own buttons afterwards. */
  function mount(o) {
    cancelCountdown(); cancelThinking();
    $('#app').innerHTML = html(o);
    sync();
    // The dock is the last thing on the page, so scrolling to the very bottom puts the newest turn just above it.
    setTimeout(() => { const h = document.documentElement.scrollHeight; if (window.scrollTo) window.scrollTo({ top: h, behavior: 'smooth' }); }, 30);
    const area = $('#lrAnswer');
    // Clicking into the answer box means "I will type": stop the countdown to listening.
    area.addEventListener('focus', () => { if (countdown) { cancelCountdown(); status('Type your answer, or press the microphone to speak.'); } });
    if ($('#lrThink')) $('#lrThink').onclick = () => think(o.dock.thinkSeconds, o.dock.onThink, o.dock.onReady);
    if (o.leftMs != null) clock(o.leftMs);
  }

  /* ---------- The clock ---------- */
  function clock(msLeft) {
    const c = $('#lrClock'); if (!c) return;
    c.textContent = fmt(msLeft) + ' left';
    c.classList.toggle('low', msLeft > 0 && msLeft <= LOW_MS);
    c.classList.toggle('out', msLeft <= 0);
  }
  function status(text) { const s = $('#lrStatus'); if (s) s.textContent = text || ''; }

  /* ---------- Speaking and listening ---------- */
  const canListen = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition) && !!$('#lrMic') && !$('#lrMic').disabled;
  /** Starts the microphone, as if the student had pressed it. */
  function listen() { cancelCountdown(); if (canListen() && !recognition) $('#lrMic').click(); }
  function cancelCountdown() { if (countdown) { clearInterval(countdown); countdown = null; } }
  /** After the interviewer has spoken: "Listening in 3…", then the microphone starts. Typing or thinking cancels it. */
  function startCountdown() {
    if (thinking || recognition) return;
    if (!canListen()) return status(window.SpeechRecognition || window.webkitSpeechRecognition ? 'Your turn. Speak or type your answer.' : 'Your turn. Type your answer (dictation is not available in this browser).');
    let n = 3; cancelCountdown();
    status(`Your turn. Listening in ${n}… (click the answer box to type instead)`);
    countdown = setInterval(() => {
      n--;
      if (!$('#lrMic')) return cancelCountdown();
      if (n > 0) status(`Your turn. Listening in ${n}… (click the answer box to type instead)`);
      else listen();
    }, 1000);
  }
  /** Reads the interviewer's words aloud (when sound is on), then hands the turn to the student. */
  function ask(text, opts = {}) {
    const then = () => { if (opts.listen !== false) startCountdown(); };
    if (text && voiceOn()) { status(`${opts.who || 'The interviewer'} is speaking…`); speak(text, () => { if ($('#lrAnswer')) then(); }); }
    else then();
  }

  /* ---------- Thinking time ---------- */
  function cancelThinking() { if (thinking) { clearInterval(thinking); thinking = null; } }
  /** A short pause before answering, as candidates ask for in real interviews. The overall clock keeps running. */
  function think(seconds, onThink, onReady) {
    cancelCountdown(); stopMedia(); cancelThinking();
    const btn = $('#lrThink'); if (btn) btn.remove();
    if (typeof onThink === 'function') onThink();
    let left = seconds;
    const dock = $('#lrDock'); if (dock) dock.classList.add('lr-thinking');
    const ready = document.createElement('button'); ready.id = 'lrReady'; ready.className = 'lr-think'; ready.textContent = "I'm ready";
    const actions = document.querySelector('.lr-actions'); if (actions) actions.insertBefore(ready, actions.querySelector('.lr-secondary'));
    const end = () => { cancelThinking(); ready.remove(); if (dock) dock.classList.remove('lr-thinking'); if (typeof onReady === 'function') onReady(); else startCountdown(); };
    ready.onclick = end;
    status(`Thinking time: ${left} s. Jot notes in the box if it helps.`);
    thinking = setInterval(() => {
      left--;
      if (!$('#lrDock')) return cancelThinking();
      if (left <= 0) end(); else status(`Thinking time: ${left} s. Jot notes in the box if it helps.`);
    }, 1000);
  }

  /* ---------- The interviewer's words ---------- */
  function greeting(kind, o = {}) {
    const p = person(kind), mins = o.ms ? minutesOf(o.ms) : null;
    if (kind === 'defence') return `Hi, I'm ${p.name}. I'd like to go deep on one thing you've done: ${o.subject ? `“${o.subject}”` : 'your project'}. We have about ${mins} minutes. I'll keep asking until I understand what you did yourself.`;
    if (kind === 'case') return `Hi, I'm ${p.name}. We have about ${mins} minutes for a case. I'll describe the client's situation, then we'll work through it together. Ask me for information whenever you need it, and take a moment to structure your thoughts if you want one.`;
    return `Hi, I'm ${p.name}, and I look after hiring here. ${o.target ? `Thanks for coming in for the ${o.target} interview.` : 'Thanks for coming in.'} We have about ${mins} minutes. I'll ask ${o.count || 'a few'} questions and may follow up on your answers. Take a moment before you answer if you need one.`;
  }
  const TIME_UP = {
    hr: "We're out of time, so let's stop there. Thank you for coming in.",
    defence: "We're out of time, so let's stop there. Thank you.",
    case: "We're out of time. Thank you, that's where we'll stop."
  };
  const FIVE_LEFT = 'We have about five minutes left.';

  /* ---------- How feedback works: the one place for every caveat ---------- */
  const HOW = [
    ['interviews', 'Mock interviews (HR, résumé defence, case)', [
      'The interview runs like the real one: one attempt at each question, no help on screen, and feedback only at the end. In the HR interview, leaving the page counts as leaving the room, and the feedback says how many times you left.',
      'The interviewer reads each question aloud when sound is on, then listens. Your words appear in the answer box as you speak. Click the box to type instead.',
      'The whole interview has a time limit. The clock keeps running during thinking time. When time is up the interviewer stops the interview and you go to the feedback.',
      'Without an AI key, the interviewer’s follow-ups come from simple rules: how long the answer was, “I” against “we”, whether a number, a result or a lesson was mentioned. Each follow-up says why it was asked in the feedback. None of them judges whether your answer was good.',
      'With your own AI key (Settings), the follow-ups and feedback come from the AI and quote your words. AI can be wrong. A judgement without a matching quote is marked tentative.'
    ]],
    ['hr', 'HR interview feedback', [
      'The checks are heuristics, not a score: word count, estimated speaking time, pace (when you dictate), filler words, hedging phrases, “I” versus “we”, and long pauses measured from gaps in the browser’s speech results. They spot habits. They cannot tell whether your story is convincing.',
      'The STAR check uses the parts you tag yourself. Use the “listen for” cues, or a friend, to judge the content.'
    ]],
    ['defence', 'Résumé and project defence feedback', [
      'The questions come from the words in your line or project: a claimed change draws “how was it measured”, team words draw “which part was yours”, and so on.',
      'Nothing is scored. The rules cannot check whether a claim is true or an answer is good. The ticks in the debrief are yours to fill in.',
      'A suggested rewrite with a number that is not in your line or your answers carries a warning.'
    ]],
    ['case', 'Case interview feedback', [
      'There is no overall interview score. The checks assess arithmetic only, within each case’s stated tolerance. Estimates are recorded, not graded. Delivery is not assessed.',
      'When you ask for data or clarification, the app matches the words of your request to what the client has. It does not understand the request. Asking for everything earns nothing, and asking for a lot is not scored.',
      'The reference reasoning is one defensible approach. Other evidence-based conclusions can be valid.',
      'All figures in the cases are fictional teaching assumptions, not industry benchmarks.'
    ]],
    ['voice', 'Speech and privacy', [
      'Dictation uses your browser’s speech service, which may process audio online. No recording is kept. Check numbers and names in the transcript.',
      'Everything you answer stays in this browser unless you turn on AI, which sends only what each AI feature names to the provider you chose.'
    ]]
  ];
  function howItWorks(topic) {
    stopMedia();
    modal(`<h2>How feedback works</h2>${HOW.map(([id, title, lines]) => `<details class="lr-how" id="how-${id}" ${!topic || topic === id || (id === 'interviews' && ['hr', 'defence', 'case'].includes(topic)) ? 'open' : ''}><summary>${esc(title)}</summary><ul>${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>`).join('')}`);
  }
  /** A small link to the explanation, for set-up pages and debriefs. */
  const howLink = topic => `<button class="wu-link lr-how-link" data-how="${esc(topic || '')}">How feedback works</button>`;
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-how]'); if (b) { e.preventDefault(); howItWorks(b.dataset.how); } });

  /* While the room is on screen, hide the navigation and footer so there is nothing else to choose. */
  function sync() { document.body.classList.toggle('live-on', !!document.querySelector('#app .live-room')); }
  if (window.MutationObserver && $('#app')) new MutationObserver(sync).observe($('#app'), { childList: true });

  return { mount, html, clock, status, ask, listen, think, greeting, howItWorks, howLink, fmt, person, TIME_UP, FIVE_LEFT, cancel: () => { cancelCountdown(); cancelThinking(); } };
})();
