// Blind cases (no title, summary, icon or stage names until the debrief) and typed data requests at the evidence stage.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { fixture } = require('./dom.cjs');
const CaseRequests = require('../src/case-requests.js');
const MODULE = fs.readFileSync(path.join(__dirname, '..', 'src', 'case-requests.js'), 'utf8');
const CASES = new Function(fs.readFileSync(path.join(__dirname, '..', 'content', 'cases.js'), 'utf8') + ';return CASES')();
const byId = id => CASES.find(c => c.id === id);
const DIRTY = /undefined|\bnull\b|NaN|\[object/;

/* The page as index.html builds it, with the request module added when index.html does not load it yet. */
function page(options) { const f = fixture(options); if (!f.w.CaseRequests) f.run(MODULE); return f; }
const doc = f => f.w.document, text = f => f.$('app').textContent;
const type = (f, id, v) => { const e = f.$(id); assert(e, id + ' exists'); e.value = v; e.dispatchEvent(new f.w.Event('input', { bubbles: true })); };
const setBlind = (f, on) => { const t = f.$('blindToggle'); t.checked = on; t.dispatchEvent(new f.w.Event('change', { bubbles: true })); };
const clean = (f, label) => { const t = text(f); assert(!DIRTY.test(t), label + ' has a gap: ' + (t.match(/.{30}(undefined|\bnull\b|NaN|\[object).{20}/) || [])[0]); };
const precise = c => 'I would like the ' + c.exhibits[0].title + ' broken down by period, to see what changed and what it would tell me';
const done = id => ({ id, version: 3, step: 7, started: 1, finished: 2, uid: 'u-' + id, opened: [], answers: {}, probes: [] });
const stored = f => ({ 'cr-session': f.w.localStorage.getItem('cr-session'), 'cr-history': f.w.localStorage.getItem('cr-history'), 'cr-case-blind': f.w.localStorage.getItem('cr-case-blind') });

/* Asks for the first exhibit with a precise request at stage 2; every stage gets a plain answer and, where needed, the right number or a path. */
function stage(f, c, branch) {
  const step = f.run('session.step');
  if (step === 1) { type(f, 'lrAnswer', precise(c)); f.$('lrAskData').click(); }
  type(f, 'lrAnswer', 'Test reasoning');
  if (step === 3) doc(f).querySelector(`[data-path="${branch}"]`).click();
  if ([2, 4, 5].includes(step)) type(f, 'lrNumber', String(f.run('richCalc().openEstimate?1500000:richCalc().answer')));
}
const next = f => f.$('lrDone').click();

test('CaseRequests: a precise request matches the exhibits that share its words, closest first', () => {
  const cement = byId('cement').exhibits;
  let a = CaseRequests.assess('Break fuel and power costs by year, to see which cost line moved', cement);
  assert.equal(a.broad, false); assert.deepEqual(a.matches, ['economics']); assert(a.words >= 6);
  a = CaseRequests.assess('Show me the shipping costs per region over the last year, and what changed', byId('distribution').exhibits);
  assert.equal(a.broad, false); assert.deepEqual(a.matches, ['freight', 'volume']);
  a = CaseRequests.assess('Funnel conversion for the latest week against the previous week, by platform', byId('metricdrop').exhibits);
  assert.equal(a.broad, false); assert.deepEqual(a.matches, ['funnel', 'platform', 'orders'].filter(id => a.matches.includes(id)));
  assert(a.matches.includes('funnel') && a.matches.includes('platform'));
  a = CaseRequests.assess('Which customer segments take the discount, and who is price sensitive here', byId('pricing').exhibits);
  assert.equal(a.broad, false); assert(a.matches.includes('segments'));
  a = CaseRequests.assess('How many customers do we keep each month, and what does retention tell us', byId('market').exhibits);
  assert.deepEqual(a.matches.slice(0, 2).sort(), ['acquisition', 'demand'].sort()); assert(a.matches.includes('segments'));
});

test('CaseRequests: ordered by shared words, then catalogue order', () => {
  const ex = [{ id: 'a', title: 'Cost summary', category: 'Finance' }, { id: 'b', title: 'Market cost drivers', category: 'Market' }, { id: 'c', title: 'Cost and market sizing', category: 'Market' }];
  const r = CaseRequests.assess('What are the market cost drivers in the latest year please', ex);
  assert.deepEqual(r.matches, ['b', 'c', 'a'], 'b shares market, cost and drivers; c shares market and cost; a shares cost');
});

test('CaseRequests: plurals, endings and common synonyms match; filler and generic words do not', () => {
  const ex = [{ id: 'p', title: 'Pricing history', category: 'Commercial' }, { id: 'r', title: 'Revenue by product', category: 'Financials' }, { id: 'k', title: 'Retention curve', category: 'Users' }];
  assert.deepEqual(CaseRequests.assess('I need prices over the last few years for our products', ex).matches.slice(0, 2).sort(), ['p', 'r'].sort());
  assert.deepEqual(CaseRequests.assess('Show me the sales numbers for each product line this year', ex).matches, ['r']);
  assert.deepEqual(CaseRequests.assess('How many users churn after the first month of using it', ex).matches, ['k']);
  assert.deepEqual(CaseRequests.assess('I would like all the data and information and numbers and details please', ex).matches, [], 'generic words match nothing');
  assert.deepEqual(CaseRequests.assess('what the that with from have would could about into there their', ex).matches, [], 'stop words match nothing');
});

test('CaseRequests: broad requests say why, in words a student can act on', () => {
  const cement = byId('cement').exhibits;
  let a = CaseRequests.assess('any data on costs?', cement);
  assert.equal(a.broad, true); assert(a.words < 6); assert.match(a.reason, /six words/i);
  a = CaseRequests.assess('Could you give me all the data you have about the company please', cement);
  assert.equal(a.broad, true); assert.deepEqual(a.matches, []); assert.match(a.reason, /catch-all/i);
  for (const t of ['everything you have on this client, as much as possible, thank you', 'I would like more details about what is happening here', 'What data do you have for me to look at today, please', 'Whatever you have is fine, I will work with it as it comes'])
    assert.equal(CaseRequests.assess(t, cement).broad, true, t);
  a = CaseRequests.assess('I would like the weather forecast for monsoon months in the region', cement);
  assert.equal(a.broad, false); assert.deepEqual(a.matches, []); assert.match(a.reason, /no word/i, 'off-target is not broad, it just matches nothing');
  assert.deepEqual(CaseRequests.assess('', cement), { words: 0, broad: true, reason: 'No request was typed.', matches: [] });
  assert.deepEqual(CaseRequests.assess('   ', cement), { words: 0, broad: true, reason: 'No request was typed.', matches: [] });
  assert.deepEqual(CaseRequests.assess(null, cement).matches, []);
  assert.deepEqual(CaseRequests.assess('fuel costs by year and what they show', undefined).matches, []);
});

test('CaseRequests: every case has a precise request that matches and a catch-all that does not', () => {
  for (const c of CASES) {
    const a = CaseRequests.assess(precise(c), c.exhibits);
    assert.equal(a.broad, false, c.id); assert.equal(a.matches[0], c.exhibits[0].id, c.id + ' matches its first exhibit first');
    assert.equal(CaseRequests.assess('all the data you have on the company, please, and everything else', c.exhibits).matches.length, 0, c.id);
  }
});

test('blind library: no title, company, summary or icon while on; restored exactly when off; remembered', () => {
  const f = page(); try {
    f.run('casesPage()');
    const cards = () => doc(f).querySelector('#library .cards').innerHTML, guided = cards();
    assert(guided.includes(CASES[0].title), 'guided cards name the case');
    assert.equal(f.$('blindToggle').checked, false);
    setBlind(f, true);
    assert.equal(f.w.localStorage.getItem('cr-case-blind'), 'true');
    const lib = f.$('library').textContent;
    for (const c of CASES) for (const bit of [c.title, c.company, c.summary]) assert(!lib.includes(bit), 'blind library shows: ' + bit);
    assert.equal(doc(f).querySelectorAll('#library .case-icon').length, 0, 'no icons');
    CASES.forEach((c, i) => assert(lib.includes('Case ' + String(i + 1).padStart(2, '0')), 'catalogue number ' + (i + 1)));
    assert(lib.includes('Consulting') && lib.includes('Product & analytics')); assert(lib.includes('Foundation') || lib.includes(CASES[0].level)); assert(lib.includes(CASES[0].minutes + ' MIN'));
    assert(![...doc(f).querySelectorAll('#library .card-top')].some(e => /background/.test(e.getAttribute('style') || '')), 'neutral card colour');
    assert(![...doc(f).querySelectorAll('#library [data-blind-start],#library .card')].some(e => /cement|pricing/.test(e.outerHTML.replace(/product|consulting/g, ''))), 'no case id in the blind cards');
    clean(f, 'blind library');
    // The track filter still works.
    doc(f).querySelector('[data-track-filter="product"]').click();
    const shown = [...doc(f).querySelectorAll('#library .card')].filter(c => !c.hidden);
    assert.equal(shown.length, CASES.filter(c => c.track === 'product').length); assert(shown.every(c => /Product & analytics/i.test(c.textContent)));
    doc(f).querySelector('[data-track-filter="all"]').click();
    setBlind(f, false);
    assert.equal(cards(), guided, 'the guided cards come back exactly'); assert.equal(f.w.localStorage.getItem('cr-case-blind'), 'false');
    setBlind(f, true);
    // Remembered after a reload.
    const g = page({ storage: { 'cr-case-blind': 'true' } }); try {
      g.run('casesPage()'); assert.equal(g.$('blindToggle').checked, true); assert(!g.$('library').textContent.includes(CASES[0].title));
      assert.deepEqual(g.errors, []);
    } finally { g.dom.window.close(); }
    // A damaged value counts as off.
    const h = page({ storage: { 'cr-case-blind': '"yes"' } }); try { h.run('casesPage()'); assert.equal(h.$('blindToggle').checked, false); } finally { h.dom.window.close(); }
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('blind cards start the case blind', () => {
  const f = page({ storage: { 'cr-case-blind': 'true' } }); try {
    f.run('casesPage()'); doc(f).querySelector('[data-blind-start="3"]').click();
    assert.equal(f.run('session.id'), CASES[3].id); assert.equal(f.run('session.blind'), true); assert.equal(f.run('view'), 'session');
    // With the switch off a card starts a guided session, which carries no blind flag.
    f.run('session=null;persist();casesPage()'); setBlind(f, false); doc(f).querySelector(`[data-start="${CASES[3].id}"]`).click();
    assert.equal(f.run('session.blind'), undefined); assert(text(f).includes(CASES[3].title));
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('#blindRandom starts a blind case that is not in the history; any case when all are done', () => {
  const ids = CASES.map(c => c.id), left = ids[5];
  const f = page({ storage: { 'cr-history': JSON.stringify(ids.filter(i => i !== left).map(done)) } }); try {
    f.run('casesPage()'); assert(f.$('blindRandom').textContent.includes('Give me a case I have not done'));
    f.$('blindRandom').click(); assert.equal(f.run('session.id'), left); assert.equal(f.run('session.blind'), true); assert.equal(f.run('session.version'), 3);
    assert(!text(f).includes(byId(left).title)); assert(f.w.document.querySelector('.lr-person').textContent.includes('Blind case'));
    // The track filter limits the pool: two product cases done, one left.
    f.run('session=null;persist();history=' + JSON.stringify(CASES.filter(c => c.track === 'product').slice(0, 2).map(c => done(c.id))) + ';casesPage()');
    doc(f).querySelector('[data-track-filter="product"]').click(); f.$('blindRandom').click();
    assert.equal(f.run('session.id'), CASES.filter(c => c.track === 'product')[2].id);
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
  const g = page({ storage: { 'cr-history': JSON.stringify(ids.map(done)) } }); try {
    g.run('casesPage()'); g.$('blindRandom').click(); assert(ids.includes(g.run('session.id'))); assert.equal(g.run('session.blind'), true);
  } finally { g.dom.window.close(); }
});

test('a blind session never shows the title, company, summary, icon or stage names, in any case, until the report', () => {
  const f = page(); try {
    for (const c of CASES) {
      const r = JSON.parse(f.run(`JSON.stringify(RICH['${c.id}'])`)), names = r.stageNames || f.run('richStages'), branch = r.branches[0].id;
      f.run('session=null'); f.run(`start('${c.id}',true)`);
      for (let i = 0; i < 8; i++) {
        const t = text(f), where = `${c.id} stage ${i + 1}`;
        for (const [what, bit] of [['title', c.title], ['summary', c.summary], ['company', c.company]]) assert(!t.includes(bit), `${where} shows the ${what}`);
        assert(!f.w.document.title.includes(c.title), 'browser title');
        const head = doc(f).querySelector('.lr-head').textContent;
        assert(doc(f).querySelector('.lr-person').textContent.includes('Blind case'), where); assert(head.includes(`Part ${i + 1} of 8`), where);
        names.forEach(n => assert(!text(f).includes('Stage ' + n) && !head.includes(n), `${where} shows stage name "${n}"`));
        assert.equal(doc(f).querySelectorAll('.sidebar .step').length, 0, 'no stage list in the room');
        // The "what you know so far" window gives the brief and what was asked, nothing that names the case.
        f.$('lrFacts').click(); const m = f.$('modalContent').textContent;
        for (const bit of [c.title, c.summary, c.company, ...names.filter(n => n.length > 6 && !c.brief.includes(n) && !r.branches.some(b => b.title.includes(n)))]) assert(!m.includes(bit), `${where} modal shows "${bit}"`);
        assert(m.includes('What you know so far') && m.includes(c.brief)); f.$('closeModal').click();
        clean(f, where);
        stage(f, c, branch); next(f);
      }
      assert.equal(f.run('view'), 'report'); assert.equal(f.run('report.blind'), true);
      const t = text(f);
      assert(t.includes(`This was a blind attempt. The case was: ${c.title}.`), c.id + ' reveals the case'); assert(t.includes(c.title));
      names.forEach(n => assert(t.includes(n), c.id + ' report names stage ' + n));
      assert(doc(f).querySelector('#app .subtle .attempt-label').textContent === 'Blind');
      assert(f.run('reportText(report)').includes(`This was a blind attempt. The case was: ${c.title}.`));
      clean(f, c.id + ' report');
    }
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('blind and guided attempts are labelled in the report, the history and the text download', () => {
  const f = page(); try {
    const c = byId('cement'), run = blind => { f.run('session=null'); f.run(`start('cement',${blind})`); for (let i = 0; i < 8; i++) { stage(f, c, 'fuel'); next(f); } };
    run(false);
    assert.equal(doc(f).querySelector('#app .subtle .attempt-label').textContent, 'Guided'); assert(!doc(f).querySelector('#blindReveal'));
    assert.match(f.run('reportText(report)'), /^CASE ROOM — The disappearing margin \(Guided\)\n/); assert(!/blind attempt/.test(f.run('reportText(report)')));
    run(true);
    assert.equal(doc(f).querySelector('#app .subtle .attempt-label').textContent, 'Blind'); assert(doc(f).querySelector('#blindReveal'));
    const dl = f.run('reportText(report)'); assert.match(dl, /^CASE ROOM — The disappearing margin \(Blind\)\n/); assert(dl.includes('This was a blind attempt. The case was: The disappearing margin.'));
    assert(f.run('aiPacket(report)').includes('ATTEMPT: Blind')); assert(f.run('aiPacket(history[1])').includes('ATTEMPT: Guided'));
    f.$('historyNav').click(); const labels = [...doc(f).querySelectorAll('.history-row .attempt-label')].map(e => e.textContent);
    assert.deepEqual(labels, ['Blind', 'Guided']); clean(f, 'history');
    // An attempt saved before any of this existed reads as guided.
    f.run("history.push({id:'cement',version:2,step:3,started:1000,finished:2000,opened:[],answers:{number:30},probes:[],uid:'old'});showHistory()");
    assert.equal([...doc(f).querySelectorAll('.history-row .attempt-label')].pop().textContent, 'Guided');
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('caseLabel names a session without giving a blind one away', () => {
  const f = page(); try {
    assert.equal(f.run("caseLabel({id:'cement'})"), 'The disappearing margin');
    assert.equal(f.run("caseLabel({id:'cement',blind:true})"), 'Blind case');
    assert.equal(f.run("caseLabel({id:'cement',blind:true,finished:5})"), 'The disappearing margin');
    assert.equal(f.run("caseLabel({id:'cement',blind:false})"), 'The disappearing margin');
  } finally { f.dom.window.close(); }
});

test('a blind session resumes blind after a reload; a stored session without the flag is guided; legacy sessions cannot be blind', () => {
  const f = page(); try {
    f.run("start('pricing',true)"); type(f, 'lrAnswer', 'My structure'); next(f); assert.equal(f.run('session.step'), 1);
    const keep = stored(f), g = page({ storage: keep }); try {
      assert.equal(g.run('session.blind'), true); assert.equal(g.run('session.step'), 1);
      g.run('casesPage()'); g.$('resume').click();
      assert(doc(g).querySelector('.lr-person').textContent.includes('Blind case')); assert(!text(g).includes(byId('pricing').title));
      assert.equal(g.$('lrAnswer').value, '', 'stage 2 starts empty'); assert.deepEqual(g.errors, []);
    } finally { g.dom.window.close(); }
    const old = JSON.parse(keep['cr-session']); delete old.blind;
    const h = page({ storage: { 'cr-session': JSON.stringify(old) } }); try {
      h.run('renderSession()'); assert(doc(h).querySelector('.lr-person').textContent.includes(byId('pricing').title)); assert.equal(h.run('session.blind'), undefined);
    } finally { h.dom.window.close(); }
    for (const bad of [{ version: 2, blind: true }, { version: 3, blind: 'yes' }, { version: 3, blind: 1 }]) {
      const s = { ...old, ...bad, step: 0, answers: {} }, k = page({ storage: { 'cr-session': JSON.stringify(s) } }); try {
        assert.equal(k.run('session.blind'), undefined, JSON.stringify(bad)); k.run('renderSession()'); assert(text(k).includes(bad.version === 2 ? 'four-stage' : byId('pricing').title));
      } finally { k.dom.window.close(); }
    }
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

const thread = f => f.$('lrThread').textContent;
const turns = f => JSON.parse(f.run('JSON.stringify(session.log)'));
const tick = (f, minutes) => f.run(`session.activeMs=${Math.round(minutes * 60000)};session.runningSince=null;liveTick()`);
const RICH_ALL = new Function(fs.readFileSync(path.join(__dirname, '..', 'content', 'cases.js'), 'utf8') + ';return RICH')();
const RICH_CEMENT = RICH_ALL.cement.clarifications, RICH_BRANCH_EVIDENCE = RICH_ALL.cement.branches[0].evidence;

test('a new case opens like a live interview: greeting, the brief, then the first question, read aloud once', () => {
  const f = page(); try {
    f.run("start('cement')");
    const log = turns(f); assert.deepEqual(log.slice(0, 3).map(t => [t.from, t.kind]), [['them', 'greeting'], ['them', 'brief'], ['them', 'question']]);
    assert(log[0].text.startsWith('Hi, I\'m Meera. We have about 40 minutes for a case.')); assert.equal(log[1].tag, 'The case'); assert.equal(log[1].text, byId('cement').brief);
    assert(thread(f).includes('Part 1 of 8') === false, 'the step is in the header, not the thread'); assert(text(f).includes('Part 1 of 8'));
    assert.equal(f.w.__spoken.length, 1, 'the new turns are read once'); assert(f.w.__spoken[0].includes(byId('cement').brief));
    assert.equal(f.run('session.spokenTo'), 3); f.run('renderSession()'); assert.equal(f.w.__spoken.length, 1, 'a redraw with nothing new reads nothing');
    assert.match(f.$('lrStatus').textContent, /Your turn/);
    // The room is uncluttered: no stage list, no previous link, no follow-up or evidence rows, no caveats.
    for (const bit of ['Previous stage', 'Review known facts', 'Request more evidence', 'Practise a follow-up', 'not scored', 'Opening every exhibit', 'This choice determines']) assert(!text(f).includes(bit), bit);
    assert.equal(doc(f).querySelectorAll('.sidebar').length, 0); assert(f.$('lrFacts') && f.$('lrEnd') && f.$('lrAsk'));
    assert.equal(f.$('lrAskData'), null, 'asking for data starts at stage 2'); assert.equal(f.$('lrHint'), null);
    assert.equal(f.$('lrThink').textContent, 'Take 60 s to think'); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('"Ask a clarifying question" answers from the case when the words match, and says so plainly when they do not', () => {
  const f = page(); try {
    f.run("start('cement')");
    f.$('lrAsk').click(); assert.match(f.$('lrStatus').textContent, /Say or type your question first/); assert.equal(f.run('session.log.length'), 3);
    type(f, 'lrAnswer', 'What does success look like for the client?'); f.$('lrAsk').click();
    const r = RICH_CEMENT; assert(thread(f).includes('What does success look like for the client?')); assert(thread(f).includes(r[0][1]));
    assert.deepEqual([...f.run('session.clarified')], [0]); assert(f.run('session.events.some(e=>e.type==="clarification")'));
    assert.equal(f.$('lrAnswer').value, '', 'the box is handed back empty'); assert.equal(f.run('session.answers.structure'), '');
    assert(f.w.__spoken.at(-1).includes(r[0][1]), 'the reply is read aloud');
    type(f, 'lrAnswer', 'Who is the chairman of the board?'); f.$('lrAsk').click();
    assert(thread(f).includes("I don't have more on that. Make a sensible assumption, say it out loud, and carry on."));
    assert.deepEqual([...f.run('session.clarified')], [0]); assert(doc(f).querySelectorAll('.lr-me .lr-tag').length >= 2);
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('"Ask for data": a precise request opens the closest exhibit as a card; a broad one is asked to be sharper; a miss offers what exists', () => {
  const f = page(); try {
    const c = byId('cement'); f.run("start('cement')"); type(f, 'lrAnswer', 'Structure'); next(f);
    assert.equal(f.run('session.step'), 1); assert.equal(f.$('dataRequest'), null); assert.equal(doc(f).querySelectorAll('[data-open]').length, 0, 'nothing on offer yet');
    for (const e of c.exhibits) assert(!text(f).includes(e.title), 'not listed: ' + e.title);
    type(f, 'lrAnswer', 'My hypothesis is fuel'); next(f); assert.equal(f.run('session.step'), 1);
    assert.equal(f.$('lrStatus').textContent, 'Ask me for the data you need first: say or type your request, then press “Ask for data”.');
    type(f, 'lrAnswer', ''); f.$('lrAskData').click(); assert.match(f.$('lrStatus').textContent, /Say or type your request first/);
    type(f, 'lrAnswer', 'any data on costs?'); f.$('lrAskData').click();
    assert(thread(f).includes('That is broad. Which data, cut how (by product, region, period or cost line), and what would it tell you?')); assert.equal(f.run('session.opened.length'), 0);
    assert.equal(f.run('session.dataRequest.revealed'), false); assert.equal(f.run('session.dataRequest.attempts[0].broad'), true);
    type(f, 'lrAnswer', 'Please break fuel and power costs down by year, to see which cost line moved'); f.$('lrAskData').click();
    assert(thread(f).includes("Here's what the client has on that.")); const card = doc(f).querySelector('.lr-card'); assert.equal(card.querySelector('b').textContent, 'Revenue & cost bridge'); assert(card.textContent.includes(c.exhibits[0].text));
    assert.deepEqual([...f.run('session.opened')], ['economics']); assert.equal(f.$('lrAnswer').value, '');
    assert(f.w.__spoken.at(-1).includes('Revenue & cost bridge'), 'the card is read aloud');
    assert.deepEqual(JSON.parse(f.run('JSON.stringify(session.dataRequest)')), { attempts: [{ text: 'any data on costs?', broad: true, matched: ['economics'] }, { text: 'Please break fuel and power costs down by year, to see which cost line moved', broad: false, matched: ['economics'] }], skipped: false, revealed: true, draft: '' });
    type(f, 'lrAnswer', 'Please break fuel and power costs down by year again'); f.$('lrAskData').click();
    assert(thread(f).includes('You already have that: Revenue & cost bridge.')); assert.equal(f.run('session.opened.length'), 1);
    type(f, 'lrAnswer', 'I would like the weather forecast for the monsoon months in this region'); f.$('lrAskData').click();
    assert(thread(f).includes("I don't have that cut. What the client can share:")); const left = [...doc(f).querySelectorAll('.lr-opts [data-open]')].map(b => b.textContent);
    assert.deepEqual(left, c.exhibits.slice(1).map(e => e.title)); doc(f).querySelector('.lr-opts [data-open]').click();
    assert.deepEqual([...f.run('session.opened')], ['economics', 'operations']); assert(doc(f).querySelector('.lr-card b') && thread(f).includes(c.exhibits[1].text));
    assert.equal(doc(f).querySelectorAll('.lr-opts [data-open]').length, c.exhibits.length - 2, 'the buttons list only what is still unopened');
    assert(f.run('session.events.filter(e=>e.type==="data request").length') === 4);
    clean(f, 'conversation'); assert.deepEqual(f.errors, []);
    // Reload: the conversation comes back as it was and reads nothing again.
    const g = page({ storage: stored(f) }); try { g.run('renderSession()'); assert.equal(g.$('lrThread').textContent, thread(f)); assert.equal((g.w.__spoken || []).length, 0); assert.deepEqual(g.errors, []); } finally { g.dom.window.close(); }
  } finally { f.dom.window.close(); }
});

test('a wrong number is pushed back once and accepted on the second try; a right number is acknowledged', () => {
  const f = page(); try {
    f.run("start('cement')"); for (let i = 0; i < 2; i++) { stage(f, byId('cement'), 'fuel'); next(f); }
    assert.equal(f.run('session.step'), 2);
    type(f, 'lrAnswer', 'My working'); type(f, 'lrNumber', '99'); next(f);
    assert.equal(f.run('session.step'), 2, 'not advanced'); assert(thread(f).includes('Are you sure? Take another look at that number.')); assert.deepEqual([...f.run('session.pushedBack')], [2]);
    assert(f.run('session.events.some(e=>e.type==="pushback")')); assert.equal(f.$('lrNumber').value, '99', 'the number is kept to be corrected'); assert.equal(f.$('lrAnswer').value, 'My working');
    assert.equal([...doc(f).querySelectorAll('.lr-me')].filter(e => !e.querySelector('.lr-tag')).length, 3, 'the answer appears once in the thread');
    // The revised attempt is a new turn after the push-back; the first attempt stays as it was said.
    type(f, 'lrAnswer', 'Rechecked working'); type(f, 'lrNumber', '98');
    next(f); assert.equal(f.run('session.step'), 3); assert(thread(f).includes("Let's move on. We'll come back to it in the debrief."));
    const mine = [...doc(f).querySelectorAll('.lr-me')].filter(e => !e.querySelector('.lr-tag')).map(e => e.textContent);
    const first = mine.findIndex(t => t.includes('My working') && t.includes('99')), second = mine.findIndex(t => t.includes('Rechecked working') && t.includes('98'));
    assert(first >= 0 && second > first, 'both attempts are in the thread, in order');
    assert(thread(f).indexOf('Are you sure?') < thread(f).indexOf('Rechecked working'), 'the push-back comes between them');
    assert(f.run('transcript(session)').includes('98')); assert(!thread(f).includes("That's the number I get too."));
    // A right number the first time.
    f.run("session=null;start('cement')"); for (let i = 0; i < 3; i++) { stage(f, byId('cement'), 'fuel'); next(f); }
    assert.equal(f.run('session.step'), 3); assert(thread(f).includes("That's the number I get too.")); assert(thread(f).includes('Number: 30'));
    assert(!thread(f).includes('Are you sure?')); assert(thread(f).includes('Good. Let\'s put a number on it.'));
    // Choosing a path: the interviewer answers with the evidence for it.
    doc(f).querySelector('[data-path="fuel"]').click(); type(f, 'lrAnswer', 'Fuel is the bigger lever'); next(f);
    assert.equal(f.run('session.step'), 4); assert(thread(f).includes('Fuel and procurement. Fine, here\'s what the client has on that.'));
    assert.equal(doc(f).querySelectorAll('.lr-card').length > 0, true); assert(thread(f).includes(RICH_BRANCH_EVIDENCE));
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('time running out before the recommendation jumps there with a path chosen; the final window then ends the case', () => {
  const f = page(); try {
    f.run("start('cement')"); type(f, 'lrAnswer', 'Half an answer about the structure');
    tick(f, 36); assert.equal(f.run('session.warned5'), true); assert(thread(f).includes('We have about five minutes left.')); assert.equal(f.run('session.step'), 0);
    assert.equal(f.$('lrAnswer').value, 'Half an answer about the structure', 'typed words are kept');
    assert.match(f.$('lrClock').textContent, /^[0-4]:\d\d left$/); tick(f, 38.5); assert(f.$('lrClock').classList.contains('low'), 'amber with two minutes left'); assert.equal(doc(f).querySelectorAll('.lr-aside').length, 1, 'the five-minute line comes once');
    tick(f, 40.02);
    assert.equal(f.run('session.step'), 6); assert.equal(f.run('session.overtime'), true); assert.equal(f.run('session.branch'), 'fuel');
    assert(f.run('session.events.some(e=>e.type==="path"&&e.detail==="auto")'));
    assert(thread(f).includes("We're short on time. Let's go straight to your recommendation.")); assert(thread(f).includes('Half an answer about the structure'));
    assert(f.$('lrClock').classList.contains('out')); assert.equal(f.run('view'), 'session');
    tick(f, 41); assert.equal(f.run('session.step'), 6); assert.equal(f.run('view'), 'session', 'the three-minute window is still open');
    type(f, 'lrAnswer', 'Recommend the fuel route'); tick(f, 43.1);
    assert.equal(f.run('view'), 'report'); assert.equal(f.run('history[0].timeUp'), true); assert.equal(f.run('session'), null);
    assert(text(f).includes('The interviewer stopped the case when time ran out.')); assert(text(f).includes('You went to your recommendation early because time was short.'));
    assert(!text(f).includes('No overall interview score')); assert(!text(f).includes('One defensible approach'));
    assert.equal(doc(f).querySelectorAll('.lr-how-link').length, 1); assert(doc(f).querySelector('details[open] summary').textContent === 'Compare with reference reasoning' || [...doc(f).querySelectorAll('details')].some(d => d.open && d.textContent.startsWith('Compare with reference reasoning')));
    assert(text(f).includes('Not reached')); assert(text(f).includes('No response')); clean(f, 'report after a time-out');
    assert(f.run('reportText(report)').includes('The interviewer stopped the case when time ran out.')); clean({ run: f.run, $: () => ({ textContent: f.run('reportText(report)') }) }, 'download');
    assert(f.run('aiPacket(report)').length > 100); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('"End interview" asks first, then goes to the debrief with what was answered; a case ended at the start still reports cleanly', () => {
  const f = page(); try {
    f.run("start('cement')"); type(f, 'lrAnswer', 'Only this'); let asked = '';
    f.w.confirm = m => { asked = m; return false; }; f.$('lrEnd').click(); assert.equal(asked, 'End the case now? You go straight to the debrief on what you have answered.'); assert.equal(f.run('view'), 'session');
    f.w.confirm = () => true; f.$('lrEnd').click();
    assert.equal(f.run('view'), 'report'); assert.equal(f.run('history[0].endedEarly'), true); assert(text(f).includes('You ended the case early.')); assert(!text(f).includes('stopped the case when time ran out'));
    clean(f, 'early report'); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('a version 3 session saved without a conversation log gets one from its answers and renders without errors', () => {
  const f = page(); try {
    const base = { id: 'cement', version: 3, step: 4, branch: 'fuel', started: Date.now(), opened: ['economics', 'ghost'], answers: { structure: 'S', diagnosis: 'D', working: 'W', number: '30', pathReason: 'P' }, probes: [], hints: [], clarified: [], events: [] };
    f.run(`session=${JSON.stringify(base)};renderSession()`);
    const t = thread(f); assert(t.includes(byId('cement').brief)); assert(t.includes('Revenue & cost bridge')); assert(t.includes('Number: 30')); assert(t.includes(RICH_BRANCH_EVIDENCE));
    assert.equal(f.w.__spoken ? f.w.__spoken.length : 0, 0, 'a restored conversation is not read again'); assert.match(f.$('lrStatus').textContent, /Your turn/);
    for (const partial of [{ step: 7, answers: {} }, { step: 3, branch: undefined, answers: { structure: 'S' } }, { step: 5, opened: [], answers: { deepNumber: 'x' } }, { step: 2, log: [null, 5, { from: 'x' }, { from: 'me', kind: 'answer', ref: 99 }] }]) {
      f.run(`session=${JSON.stringify({ ...base, ...partial })};cleanLog(session);renderSession()`); assert(f.$('lrDock'), JSON.stringify(partial)); clean(f, 'partial');
    }
    // Stored on disk the same way, then loaded.
    const g = page({ storage: { 'cr-session': JSON.stringify(base) } }); try { g.run('renderSession()'); assert(g.$('lrThread').textContent.includes('Number: 30')); assert.deepEqual(g.errors, []); } finally { g.dom.window.close(); }
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('hints and thinking time: the hint is a turn from the interviewer, thinking time is offered once per stage', () => {
  const f = page(); try {
    f.run("start('cement')"); for (let i = 0; i < 2; i++) { stage(f, byId('cement'), 'fuel'); next(f); }
    assert.equal(f.$('lrThink').textContent, 'Take 60 s to think'); f.$('lrThink').click(); assert.deepEqual([...f.run('session.thought')], [2]); assert.equal(f.$('lrThink'), null); assert(f.$('lrReady'));
    f.$('lrReady').click(); f.run('renderSession()'); assert.equal(f.$('lrThink'), null, 'once per stage');
    f.$('lrHint').click(); assert(thread(f).includes(byId('cement').calc.hint)); assert.equal(f.run('session.hint'), true); assert.deepEqual([...f.run('session.hints')], [2]);
    f.$('lrHint').click(); assert.equal(doc(f).querySelectorAll('.lr-them').length, f.run('session.log.filter(t=>t.from==="them").length'), 'no second copy');
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('the request and its outcome appear in the report, the download and the AI package', () => {
  const f = page(); try {
    const c = byId('cement'); f.run("start('cement')");
    for (let i = 0; i < 8; i++) { if (i === 1) { type(f, 'lrAnswer', 'any data on costs?'); f.$('lrAskData').click(); type(f, 'lrAnswer', 'Please break fuel and power costs down by year, to see which cost line moved'); f.$('lrAskData').click(); doc(f).querySelector('[data-open="operations"]') && doc(f).querySelector('[data-open="operations"]').click(); type(f, 'lrAnswer', 'I want customer economics'); f.$('lrAskData').click(); } stage(f, c, 'fuel'); next(f); }
    assert.equal(f.run('view'), 'report'); const sec = f.$('dataRequestReport'); assert(sec, 'report section');
    assert(sec.textContent.includes('any data on costs?') && sec.textContent.includes('Please break fuel and power costs'));
    assert(sec.textContent.includes('the interviewer called it broad')); assert(sec.textContent.includes('Matched: Revenue & cost bridge'));
    assert(sec.textContent.includes('Actually opened, in order: Revenue & cost bridge'), 'what was opened is shown against what matched');
    assert(sec.textContent.includes('Did your request name the cut you wanted and what it would tell you?'));
    assert(!sec.textContent.includes('does not understand the request'), 'the caveat lives in "How feedback works"');
    const dl = f.run('reportText(report)'); for (const bit of ['YOUR DATA REQUEST', 'Request 1 (the interviewer called it broad): any data on costs?', 'Matched: Revenue & cost bridge', 'Actually opened, in order: Revenue & cost bridge', 'Self-check question: Did your request name the cut you wanted and what it would tell you?']) assert(dl.includes(bit), 'download: ' + bit);
    const pk = f.run('aiPacket(report)'); for (const bit of ['CANDIDATE DATA REQUEST', 'any data on costs?', 'Matched: Revenue & cost bridge', 'did not understand the request']) assert(pk.includes(bit), 'package: ' + bit);
    f.run('showReport(history[0])'); clean(f, 'report');
    // A session without any request has no section.
    f.run("history[0].dataRequest=undefined;showReport(history[0])"); assert.equal(f.$('dataRequestReport'), null); assert(!f.run('reportText(history[0])').includes('YOUR DATA REQUEST'));
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('legacy and older sessions: the exhibit menu stays for version 2, and damaged stored requests are cleaned on load', () => {
  const f = page(); try {
    f.run("session={id:'cement',version:2,step:1,started:Date.now(),opened:[],answers:{},probes:[]};renderSession()");
    assert.equal(f.$('dataRequest'), null); assert.equal(f.$('lrDock'), null); assert(doc(f).querySelectorAll('[data-open]').length > 0); assert.doesNotMatch(text(f), /Closest to what you asked/);
    const bad = { id: 'cement', version: 3, step: 1, started: 1, opened: [], answers: {}, probes: [], dataRequest: { attempts: [{ text: 'fuel costs by year please now', broad: 'maybe', matched: ['economics', 'nope', 7] }, { text: '' }, 5, null, { text: 'a' }, { text: 'b' }], skipped: 'yes', revealed: 'x', draft: 9 } };
    const g = page({ storage: { 'cr-session': JSON.stringify(bad) } }); try {
      assert.deepEqual(JSON.parse(g.run('JSON.stringify(session.dataRequest)')), { attempts: [{ text: 'fuel costs by year please now', broad: false, matched: ['economics'] }, { text: 'a', broad: false, matched: [] }], skipped: false, revealed: true, draft: '' });
      g.run('renderSession()'); assert(g.$('lrDock')); assert.deepEqual(g.errors, []);
    } finally { g.dom.window.close(); }
    const v2 = page({ storage: { 'cr-session': JSON.stringify({ ...bad, version: 2 }) } }); try { assert.equal(v2.run('session.dataRequest'), undefined); } finally { v2.dom.window.close(); }
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('without the request module the interviewer offers what the client has', () => {
  const f = fixture(); try {
    f.run('delete window.CaseRequests'); f.run("start('cement')"); type(f, 'lrAnswer', 'Structure'); next(f);
    type(f, 'lrAnswer', 'fuel costs by year'); f.$('lrAskData').click();
    assert(thread(f).includes("I don't have that cut.")); assert.equal(doc(f).querySelectorAll('.lr-opts [data-open]').length, byId('cement').exhibits.length); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('the optional AI panels sit above the dock, and asking for data does not call the server', async () => {
  const f = page(); try {
    let calls = 0; f.w.fetch = () => { calls++; throw Error('Unexpected request'); };
    f.$('aiSettings').click(); f.$('aiModel').value = 'test-model'; f.$('aiKey').value = 'test-key-not-a-real-key'; f.$('aiConsent').checked = true; f.$('aiSave').click();
    f.run("start('cement')"); type(f, 'lrAnswer', 'Structure'); next(f);
    assert(f.$('liveCoach') && f.$('naturalQuestion') && f.$('askInformation'), 'the AI panel is on the screen'); assert.equal(f.$('liveCoach').nextElementSibling, f.$('lrDock'), 'immediately above the dock');
    type(f, 'lrAnswer', 'any data on costs?'); f.$('lrAskData').click(); type(f, 'lrAnswer', 'all the data'); f.$('lrAskData').click();
    assert.equal(calls, 0); assert(f.$('naturalQuestion')); assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('the case library has one "How feedback works" link, which opens the case section', () => {
  const f = page(); try {
    f.run('casesPage()'); const links = doc(f).querySelectorAll('#library .lr-how-link'); assert.equal(links.length, 1); assert(f.$('library').querySelector('.row').contains(links[0]));
    links[0].click(); assert(f.$('modal').open); assert(f.$('modalContent').textContent.includes('Case interview feedback')); assert(f.$('how-case').open);
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('the peer guide and the printable sheet tell the interviewer to ask what data the candidate wants', () => {
  const f = page(); try {
    const want = 'Ask what data they want before you offer anything. A broad request (“any data on costs?”) earns the names of what exists. A precise one (the cut they want and what it would tell them) earns the exhibit.';
    f.run("PeerMock.start('cement')"); doc(f).querySelector('[data-peer-stage="1"]').click();
    assert(f.$('app').textContent.includes(want), 'guide, stage 2'); clean(f, 'peer guide');
    doc(f).querySelector('[data-peer-stage="0"]').click(); assert(!f.$('app').textContent.includes('Ask what data they want'), 'only at the exhibit stage');
    for (const c of CASES) { f.run(`PeerMock.sheet('${c.id}')`); const t = f.$('app').textContent; assert(t.includes(want), c.id + ' sheet'); assert(!doc(f).querySelector('.peer-handout').textContent.includes('Ask what data'), 'not on the candidate handout'); clean(f, c.id + ' sheet'); }
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});

test('outside the case screen: the home page does not name an unfinished blind case, and a case named by the plan or the warm-up is never blind', () => {
  const f = page(); try {
    const c = byId('cement');
    f.w.confirm = () => true; f.run("start('cement', true)"); assert.equal(f.run('session.blind'), true);
    f.$('homeNav').click(); const row = [...doc(f).querySelectorAll('#app button, #app li, #app a')].find(x => /Stage 1 of 8/.test(x.textContent));
    assert(row, 'the unfinished case is listed under Continue'); assert.match(row.textContent, /Blind case/); assert(!text(f).includes(c.title), 'the home page does not give the title away');
    // With blind mode switched on, a case the plan names by its title still starts guided.
    f.w.localStorage.setItem('cr-case-blind', 'true');
    const g = page({ storage: { 'cr-case-blind': 'true' } }); try {
      g.w.confirm = () => true; assert.equal(g.run('blindPref'), true);
      const item = Object.entries(g.run('NextRound.ITEMS')).find(([, v]) => v.open && v.open.tool === 'case'); assert(item, 'the planner has a full-case item');
      g.run(`NextRoundTool.open('case')`); g.run(`(() => { const N = NextRound, o = N.ITEMS[${JSON.stringify(item[0])}].open; start(o.caseId, false); })()`);
      assert.equal(g.run('session.blind'), undefined, 'guided when asked for by name');
      assert.match(fs.readFileSync(path.join(__dirname, '..', 'src', 'next-round.js'), 'utf8'), /start\(o\.caseId, false\)/); assert.match(fs.readFileSync(path.join(__dirname, '..', 'src', 'warmup.js'), 'utf8'), /start\(W\.fullCase\.id, false\)/);
      g.run("start('market')"); assert.equal(g.run('session.blind'), true, 'the library default still follows the switch');
      assert.deepEqual(g.errors, []);
    } finally { g.dom.window.close(); }
    assert.deepEqual(f.errors, []);
  } finally { f.dom.window.close(); }
});
