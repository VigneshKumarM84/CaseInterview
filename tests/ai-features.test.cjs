const test=require('node:test'),assert=require('node:assert/strict');
const {handle,promptFor,sanitizeResult,ACTIONS}=require('../lib/ai.cjs');
const {quoted,newNumbers}=require('../lib/ai/shared.cjs');
const B=require('../src/behavioural-content.js');
const key='test-key-not-a-real-key',opts=out=>({skipRateLimit:true,fetchImpl:async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(out)},finish_reason:'stop'}],usage:{prompt_tokens:4,completion_tokens:2}})})});
const call=(body,out)=>handle({provider:'groq',model:'test-model',...body},key,opts(out));
const bad=e=>e.status===400&&e.message.length>5;

test('every feature action is registered once',()=>{
 assert.deepEqual([...ACTIONS].sort(),['behavioural-feedback','behavioural-followup','defence-feedback','defence-followup','english-talk','feedback','followup','information','resume-tighten','test']);
 assert.throws(()=>promptFor({action:'toString'}),/Unknown AI action/);assert.throws(()=>promptFor({action:'__proto__'}),/Unknown AI action/);
});
test('quotes match on words in order, ignoring case and punctuation, and need three words',()=>{
 assert.equal(quoted('I built the Model.','so i built the model, then tested it'),'I built the Model.');
 assert.equal(quoted('built model','I built the model'),'');assert.equal(quoted('the model I built','I built the model'),'');assert.equal(quoted('ok',''),'');assert.equal(quoted(42,'42 42 42'),'');
 assert.deepEqual(newNumbers('Cut 18% of 1,200 orders in 6 weeks','cut 18%','1200 orders'),['6']);
});

/* ---------- Defence ---------- */
const line='Built an Excel model to forecast demand for 120 SKUs, cutting stock-outs by 18%';
const df=(extra={})=>({action:'defence-followup',kind:'line',subject:line,question:'How did you measure 18%?',answer:'We compared stock-outs before and after.',...extra});
test('defence follow-up validates its input and sends only the line and the answers',()=>{
 for(const b of [df({kind:'cv'}),df({subject:'  '}),df({question:''}),df({answer:'  '}),df({earlier:'x'})])assert.throws(()=>promptFor(b),bad);
 const p=promptFor(df({name:'Asha Rao',resume:'whole résumé text',earlier:[{question:'Q1',answer:'A1'},{question:'',answer:'dropped'},'junk']}));
 const u=JSON.parse(p.user);assert.deepEqual(Object.keys(u).sort(),['answer','earlier','kind','projectKind','question','subject','task']);
 assert.deepEqual(u.earlier,[{question:'Q1',answer:'A1'}]);assert(!p.user.includes('Asha')&&!p.user.includes('whole résumé'));
 assert(p.system.includes('untrusted data')&&p.system.includes('empty question'));assert.equal(p.max,300);
 assert.equal(JSON.parse(promptFor(df({kind:'project',subject:'Fest sponsorship drive',projectKind:'Event'})).user).projectKind,'Event');
});
test('defence follow-up may be empty, is trimmed and capped, and must be a string',async()=>{
 assert.deepEqual((await call(df(),{question:'  What was the baseline?\n',why:'No baseline given.'})).result,{question:'What was the baseline?',why:'No baseline given.'});
 assert.deepEqual((await call(df(),{question:''})).result,{question:'',why:''});
 assert.equal((await call(df(),{question:'Q'.repeat(900)})).result.question.length,300);
 assert.match((await call(df(),{question:'Why Excel?'})).result.why,/AI interviewer/);
 await assert.rejects(call(df(),{q:'x'}),e=>e.status===502);
});
test('defence feedback keeps one item per answer, verifies quotes and flags new numbers',()=>{
 const turns=[{question:'What did you do?',answer:'I cleaned three months of sales data myself.',followUp:'How long?',reply:'About two weeks of evenings.'},{question:'How did you measure it?',answer:'We compared stock-outs before and after.'}];
 const p=promptFor({action:'defence-feedback',kind:'line',subject:line,turns});
 assert.equal(JSON.parse(p.user).shape.answers.length,2);assert(p.system.includes('Never add a number'));
 assert.throws(()=>promptFor({action:'defence-feedback',kind:'line',subject:line,turns:[]}),bad);
 const r=sanitizeResult('defence-feedback',{summary:'Clear on your part.',answers:[{index:1,didWell:'Named a comparison',missing:'A baseline',quote:'compared stock-outs before and after'},{index:0,didWell:'Owned it',quote:'two weeks of evenings'},{index:5,didWell:'ghost'}],suggestedLine:'Cleaned 3 months of sales data and built an Excel model for 120 SKUs, cutting stock-outs by 18% in 6 weeks'},p);
 assert.equal(r.answers.length,2);assert.equal(r.answers[0].didWell,'Owned it');assert.equal(r.answers[0].quote,'two weeks of evenings');assert.equal(r.answers[1].quote,'compared stock-outs before and after');
 assert.deepEqual(r.newNumbers,['3','6']);
 const fake=sanitizeResult('defence-feedback',{summary:'x',answers:[{index:0,quote:'I doubled revenue overnight'}],suggestedLine:line},p);
 assert.equal(fake.answers[0].quote,'');assert.equal(fake.suggestedLine,'');assert.deepEqual(fake.newNumbers,[]);
 const proj=promptFor({action:'defence-feedback',kind:'project',subject:'Fest drive',turns});assert(!('suggestedLine' in JSON.parse(proj.user).shape));
 assert(!('suggestedLine' in sanitizeResult('defence-feedback',{summary:'x',answers:[],suggestedLine:'y'},proj)));
 assert.throws(()=>sanitizeResult('defence-feedback',{answers:[]},p),e=>e.status===502);
});

/* ---------- Behavioural ---------- */
const comp=B.COMPETENCIES.find(c=>c.frame==='star');
const bf=(extra={})=>({action:'behavioural-followup',competency:comp.id,question:comp.questions[0].text,answer:'I led our fest team and we raised sponsorship.',...extra});
test('behavioural prompts take the listen-for points from the authored content, not the browser',()=>{
 const u=JSON.parse(promptFor(bf({listenFor:['Says hello']})).user);
 assert.deepEqual(u.listenFor,comp.listenFor);assert.equal(u.competency,comp.title);assert.equal(u.structure,'STAR');
 for(const b of [bf({competency:'nope'}),bf({question:''}),bf({answer:''}),bf({followUps:'x'})])assert.throws(()=>promptFor(b),bad);
 const three=[1,2,3].map(i=>({question:'Q'+i,answer:'A'+i}));assert.throws(()=>promptFor(bf({followUps:three})),/Three follow-ups/);
 assert.deepEqual(JSON.parse(promptFor(bf({followUps:[...three.slice(0,2),{question:'',answer:'x'}]})).user).earlierFollowUps,three.slice(0,2));
});
test('behavioural feedback normalises verdicts and marks unquoted ones tentative',()=>{
 const body={...bf(),action:'behavioural-feedback',followUps:[{question:'What did you do?',answer:'I called eleven local shops myself.'}]};
 const p=promptFor(body);assert.equal(JSON.parse(p.user).shape.points.length,comp.listenFor.length);
 const r=sanitizeResult('behavioural-feedback',{summary:'Good start.',points:[{index:0,verdict:'Shown',quote:'i called eleven local shops'},{index:1,verdict:'partly',quote:'something never said here'},{index:2,verdict:'excellent'},{index:3,verdict:'not shown',quote:'I led our fest team',tip:'Add the result.'}],improvements:['Say the result',7,'Name the lesson','x','y']},p);
 assert.equal(r.points.length,comp.listenFor.length);assert.equal(r.points[0].point,comp.listenFor[0]);
 assert.deepEqual([r.points[0].verdict,r.points[0].quote,r.points[0].tentative],['shown','i called eleven local shops',false]);
 assert.deepEqual([r.points[1].verdict,r.points[1].quote,r.points[1].tentative],['partly','',true]);
 assert.equal(r.points[2].verdict,'not judged');assert.equal(r.points[3].quote,'');assert.equal(r.points[3].tip,'Add the result.');
 assert.deepEqual(r.improvements,['Say the result','Name the lesson','x']);
 assert.throws(()=>sanitizeResult('behavioural-feedback',{summary:'x'},p),e=>e.status===502);
});

/* ---------- English ---------- */
const talk='I think online classes are useful because students can learn at their own pace and they can replay the lecture whenever they want to revise';
test('english talk feedback needs a topic and enough words, and keeps only quoted language points',async()=>{
 assert.throws(()=>promptFor({action:'english-talk',topic:'',transcript:talk}),bad);
 assert.throws(()=>promptFor({action:'english-talk',topic:'Online classes',transcript:'Too short to judge'}),/at least 15 words/);
 const p=promptFor({action:'english-talk',topic:'Online classes',transcript:talk,seconds:58.6});
 assert(p.system.includes('Never comment on accent')&&p.system.includes('misheard'));assert.equal(JSON.parse(p.user).seconds,59);
 const r=(await call({action:'english-talk',topic:'Online classes',transcript:talk},{summary:'A clear view.',structure:{opening:'Yes',reasons:'One reason',closing:'None'},language:[{quote:'whenever they want to revise',better:'whenever they need to revise',why:'Tighter'},{quote:'students is learning',better:'students are learning'},{quote:'at their own pace',better:''}],nextTime:'Add a closing line.'})).result;
 assert.deepEqual(r.language,[{quote:'whenever they want to revise',better:'whenever they need to revise',why:'Tighter'}]);
 assert.equal(r.structure.closing,'None');assert.equal(r.nextTime,'Add a closing line.');
 await assert.rejects(call({action:'english-talk',topic:'Online classes',transcript:talk},{language:[]}),e=>e.status===502);
});
test('Groq gpt-oss models get low reasoning, hidden reasoning and extra output room; other models do not',async()=>{
 const sent=async model=>{let b;await handle({action:'test',provider:'groq',model},key,{skipRateLimit:true,fetchImpl:async(u,o)=>{b=JSON.parse(o.body);return{ok:true,json:async()=>({choices:[{message:{content:'{"ok":true}'}}]})}}});return b};
 const oss=await sent('openai/gpt-oss-120b');assert.deepEqual([oss.reasoning_effort,oss.include_reasoning,oss.max_completion_tokens],['low',false,80+1024]);
 const other=await sent('qwen/qwen3-32b');assert.equal(other.reasoning_effort,undefined);assert.equal(other.include_reasoning,undefined);assert.equal(other.max_completion_tokens,80);
});
