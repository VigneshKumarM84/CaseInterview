'use strict';
/* Behavioural (HR) interview: an interviewer follow-up under interview conditions, and feedback on one answer.
   The competency's title, frame and "listen for" points come from the authored content, not from the browser. */
const B = require('../../src/behavioural-content.js');
const { fail, isObj, string, line, quoted, strings, UNTRUSTED, JSON_ONLY } = require('./shared.cjs');
const MAX_ANSWER = 8000, MAX_FOLLOWUPS = 3;
const VERDICTS = ['shown','partly','not shown'];
const SYSTEM = 'You are the interviewer in the HR (behavioural) round of an Indian campus-placement interview. '+UNTRUSTED+' The answer may come from browser speech recognition, so ignore punctuation, spelling and words that look misheard. Do not judge accent, confidence, personality or delivery. '+JSON_ONLY;

function answerOf(body) {
  const c=B.competency(body.competency);if(!c)fail('Unknown interview question type.');
  const question=line(body.question,600),answer=string(body.answer,MAX_ANSWER).trim();
  if(!question)fail('The question being answered is missing.');
  if(!answer)fail('Answer the question first.');
  if(body.followUps!==undefined&&!Array.isArray(body.followUps))fail('The follow-ups are not in the expected form.');
  const followUps=(body.followUps||[]).slice(0,MAX_FOLLOWUPS).filter(isObj).map(f=>({question:line(f.question,300),answer:string(f.answer,MAX_ANSWER).trim()})).filter(f=>f.question&&f.answer);
  return {c,question,answer,followUps,context:{competency:c.title,structure:B.FRAMES[c.frame]?.title||c.frame,question,answer,listenFor:c.listenFor}};
}

const followup = {
  prompt(body) {
    const a=answerOf(body);
    if(a.followUps.length>=MAX_FOLLOWUPS)fail('Three follow-ups is the most for one question.');
    return {system:SYSTEM+' Ask exactly one short follow-up question, at most 30 words, that probes the weakest part of the answer so far against what the interviewer listens for: what the candidate did personally, a specific moment, the result and how they know it, the other person’s view, or what they now do differently. Build on the earlier follow-ups and never repeat one. Do not praise, score, coach or hint. If nothing important is missing, return an empty question.',
      user:JSON.stringify({task:'Return {"question":"one follow-up question, or empty","why":"one short sentence naming what is missing from the answer"}.',...a.context,earlierFollowUps:a.followUps}),max:300};
  },
  sanitize(result) {
    if(typeof result.question!=='string')fail('No follow-up was returned. Retry.',502);
    const question=line(result.question,300);
    return {question,why:question?(line(result.why,300)||'Asked by the AI interviewer from your answer.'):''};
  }
};

const feedback = {
  prompt(body) {
    const a=answerOf(body);
    const shape={summary:'Two or three sentences on how convincing the answer is',points:a.c.listenFor.map((point,index)=>({index,point,verdict:'shown, partly or not shown',quote:'An exact excerpt from the candidate that shows it, or empty',tip:'One specific improvement, or empty when shown'})),improvements:['Two or three specific changes for next time']};
    return {listenFor:a.c.listenFor,evidence:[a.answer,...a.followUps.map(f=>f.answer)].join('\n'),
      system:SYSTEM+' Judge the answer, and the replies to any follow-ups, against each point the interviewer listens for: shown, partly or not shown. Quote the candidate exactly when you say a point is shown or partly shown. Base every judgement on what the candidate actually said, never on what they might mean. Never give a score, a grade or a hiring verdict. Keep each field under 400 characters.',
      user:JSON.stringify({task:'Fill this JSON shape from the candidate’s answer.',shape,...a.context,followUps:a.followUps}),max:2200};
  },
  sanitize(result,{listenFor,evidence}) {
    if(typeof result.summary!=='string'||!result.summary.trim()||!Array.isArray(result.points))fail('The model returned incomplete feedback. Retry or choose another model.',502);
    const items=result.points.filter(isObj);
    const points=listenFor.map((point,index)=>{
      const d=items.find(x=>x.index===index)||items.find(x=>x.point===point)||{};
      const verdict=VERDICTS.includes(String(d.verdict).toLowerCase().trim())?String(d.verdict).toLowerCase().trim():'not judged';
      const quote=verdict==='shown'||verdict==='partly'?quoted(d.quote,evidence):'';
      return {point,verdict,quote,tentative:(verdict==='shown'||verdict==='partly')&&!quote,tip:line(d.tip,500)};
    });
    return {summary:line(result.summary,900),points,improvements:strings(result.improvements,3,500)};
  }
};
module.exports = { actions:{'behavioural-followup':followup,'behavioural-feedback':feedback} };
