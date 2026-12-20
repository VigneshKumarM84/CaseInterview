'use strict';
/* Résumé and project defence: an interviewer follow-up to one answer, and feedback on the whole defence.
   Sent: the one résumé line or project title, its kind, and the questions and answers. Never the résumé. */
const { fail, isObj, string, line, quoted, newNumbers, UNTRUSTED, JSON_ONLY } = require('./shared.cjs');
const MAX_TURNS = 10, MAX_ANSWER = 6000;
const SYSTEM = 'You are an interviewer in an Indian campus-placement interview. The candidate is defending one line of their own résumé, or one project they did. '+UNTRUSTED+' You cannot check whether a claim is true, so never say it is false or made up. Do not judge accent, confidence, personality or delivery. '+JSON_ONLY;

function subjectOf(body) {
  const kind=body.kind==='project'?'project':body.kind==='line'?'line':fail('Say whether this is a résumé line or a project.');
  const subject=line(body.subject,300);if(!subject)fail(kind==='line'?'The résumé line is missing.':'The project title is missing.');
  return {kind,subject,projectKind:kind==='project'?line(body.projectKind,80):''};
}
/** Earlier questions and answers: [{question, answer, followUp?, reply?}], answered ones only. */
function turnsOf(value) {
  if(value!==undefined&&!Array.isArray(value))fail('The earlier answers are not in the expected form.');
  return (value||[]).slice(0,MAX_TURNS).filter(isObj).map(t=>{
    const followUp=line(t.followUp,700),reply=string(t.reply,MAX_ANSWER).trim();
    return {question:line(t.question,700),answer:string(t.answer,MAX_ANSWER).trim(),...(followUp&&reply?{followUp,reply}:{})};
  }).filter(t=>t.question&&t.answer);
}

const followup = {
  prompt(body) {
    const s=subjectOf(body),question=line(body.question,700),answer=string(body.answer,MAX_ANSWER).trim();
    if(!question)fail('The question being answered is missing.');
    if(!answer)fail('Answer the question before the interviewer follows up.');
    return {system:SYSTEM+' Ask exactly one short follow-up question, at most 30 words, about the answer just given. Probe its weakest point: what the candidate did personally as against the team, how a number was measured and against what baseline, why they chose one approach over another, what went wrong, or how they know it worked. Do not repeat or rephrase an earlier question. Do not praise, score, coach, hint, or answer it yourself. If the answer is already specific on every point, return an empty question.',
      user:JSON.stringify({task:'Return {"question":"one follow-up question, or empty","why":"one short sentence naming the gap in the answer it probes"}.',...s,earlier:turnsOf(body.earlier),question,answer}),max:300};
  },
  sanitize(result) {
    if(typeof result.question!=='string')fail('No follow-up was returned. Retry.',502);
    const question=line(result.question,300);
    return {question,why:question?(line(result.why,300)||'Asked by the AI interviewer from your answer.'):''};
  }
};

const feedback = {
  prompt(body) {
    const s=subjectOf(body),turns=turnsOf(body.turns);
    if(!turns.length)fail('Answer at least one question before asking for feedback.');
    const isLine=s.kind==='line';
    const shape={summary:'Two or three sentences on how well the claim was defended overall',answers:turns.map((_,index)=>({index,didWell:'What this answer did well, or empty',missing:'What an interviewer would still want to hear',quote:'An exact excerpt from the answer or reply that you are referring to, or empty'})),...(isLine?{suggestedLine:'One rewritten résumé line'}:{})};
    return {turns,kind:s.kind,subject:s.subject,
      system:SYSTEM+' Give feedback on how well the candidate defended it. For each answered question say in one or two sentences what the answer did well and what an interviewer would still want to hear, such as their own part, a baseline, how a number was measured, a trade-off or a lesson. Quote the candidate exactly when you point to something they said. Never give a score, a grade or a hiring verdict.'+(isLine?' Then suggest one rewritten résumé line of at most 30 words that starts with an action verb and uses only facts the candidate stated in the line or in their answers. Never add a number, tool, result or claim they did not state.':'')+' Keep each field under 400 characters.',
      user:JSON.stringify({task:'Fill this JSON shape from the candidate’s answers.',shape,...s,turns}),max:2200};
  },
  sanitize(result,{turns,kind,subject}) {
    if(typeof result.summary!=='string'||!result.summary.trim())fail('The model returned incomplete feedback. Retry or choose another model.',502);
    const items=Array.isArray(result.answers)?result.answers.filter(isObj):[];
    const answers=turns.map((t,index)=>{
      const d=items.find(x=>x.index===index)||items[index]||{};
      return {index,didWell:line(d.didWell,500),missing:line(d.missing,500),quote:quoted(d.quote,t.answer+'\n'+(t.reply||''))};
    });
    const out={summary:line(result.summary,900),answers};
    if(kind==='line'){
      const suggested=line(result.suggestedLine,300);
      out.suggestedLine=suggested&&suggested!==subject?suggested:'';
      out.newNumbers=out.suggestedLine?newNumbers(out.suggestedLine,subject,...turns.flatMap(t=>[t.answer,t.reply||''])):[];
    }
    return out;
  }
};
module.exports = { actions:{'defence-followup':followup,'defence-feedback':feedback} };
