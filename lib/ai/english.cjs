'use strict';
/* Spoken English: feedback on a one-minute talk ("Just a minute") from the browser's speech-to-text transcript. */
const { fail, isObj, string, line, quoted, UNTRUSTED, JSON_ONLY } = require('./shared.cjs');
const MIN_WORDS = 15, MAX_POINTS = 4;
const talk = {
  prompt(body) {
    const topic=line(body.topic,300),transcript=string(body.transcript,4000).replace(/\s+/g,' ').trim();
    if(!topic)fail('The topic is missing.');
    if(transcript.split(' ').filter(Boolean).length<MIN_WORDS)fail(`Speak for a little longer first: feedback needs at least ${MIN_WORDS} words.`);
    const shape={summary:'One or two sentences on the talk as a whole',structure:{opening:'Did the first sentence give a clear view?',reasons:'Were there reasons with examples?',closing:'Was there a closing line?'},language:[{quote:'Exact words from the transcript',better:'A more natural way to say it',why:'A short reason'}],nextTime:'One thing to try in the next talk'};
    return {transcript,
      system:'You coach spoken English for Indian campus-placement candidates practising a one-minute talk on a topic. '+UNTRUSTED+' The transcript comes from browser speech recognition: it has no reliable punctuation and may mishear words. Never comment on spelling, punctuation or capitalisation, and never treat a word that may have been misheard as the speaker’s mistake. Never comment on accent or pronunciation. Comment on the structure of the talk, and give at most four language points (grammar, word choice, repetition or filler phrases), each quoting the speaker’s exact words. Give a language point only when you are confident it is the speaker’s own error. Keep each field under 300 characters. '+JSON_ONLY,
      user:JSON.stringify({task:'Fill this JSON shape from the transcript.',shape,topic,seconds:Number.isFinite(body.seconds)?Math.round(Math.min(Math.max(body.seconds,0),600)):undefined,transcript}),max:1500};
  },
  sanitize(result,{transcript}) {
    if(typeof result.summary!=='string'||!result.summary.trim())fail('The model returned incomplete feedback. Retry or choose another model.',502);
    const st=isObj(result.structure)?result.structure:{};
    const language=(Array.isArray(result.language)?result.language:[]).filter(isObj).map(x=>({quote:quoted(x.quote,transcript),better:line(x.better,300),why:line(x.why,300)})).filter(x=>x.quote&&x.better).slice(0,MAX_POINTS);
    return {summary:line(result.summary,600),structure:{opening:line(st.opening,300),reasons:line(st.reasons,300),closing:line(st.closing,300)},language,nextTime:line(result.nextTime,300)};
  }
};
module.exports = { actions:{'english-talk':talk} };
