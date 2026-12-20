'use strict';
/* The AI proxy behind /api/ai. This file checks the request, rate-limits each key, calls the chosen provider and
   hands the reply to the feature that asked. Each feature lives in lib/ai/<feature>.cjs and exports actions:
   { name: { prompt(body) -> {system, user, max, ...context}, sanitize(result, prompt) -> safe result } }.
   To add a feature, write its module and add it to FEATURES below. */
const { createHash } = require('node:crypto');
const { AppError, fail, string, JSON_ONLY } = require('./ai/shared.cjs');
const cases = require('./ai/case.cjs');
const PROVIDERS = {
  groq: { base: 'https://api.groq.com/openai/v1', name: 'Groq' },
  openai: { base: 'https://api.openai.com/v1', name: 'OpenAI' },
  gemini: { base: 'https://generativelanguage.googleapis.com/v1beta/openai', name: 'Google Gemini' },
  anthropic: { base: 'https://api.anthropic.com/v1', name: 'Anthropic Claude', kind: 'anthropic' },
  deepseek: { base: 'https://api.deepseek.com', name: 'DeepSeek' },
  openrouter: { base: 'https://openrouter.ai/api/v1', name: 'OpenRouter' }
};
const connectionTest = {
  prompt: () => ({ system: 'You check that an API connection works. '+JSON_ONLY, user: 'Return {"ok":true}.', max: 80 }),
  sanitize(result) { if(result.ok!==true)fail('The model did not complete the connection test. Try another model.',502); return {ok:true}; }
};
const FEATURES = [cases, require('./ai/resume.cjs'), require('./ai/defence.cjs'), require('./ai/behavioural.cjs'), require('./ai/english.cjs')];
const ACTIONS = Object.assign(Object.create(null), { test: connectionTest }, ...FEATURES.map(f => f.actions));
function actionOf(name) { if(typeof name!=='string'||!ACTIONS[name])fail('Unknown AI action.'); return ACTIONS[name]; }

function providerConfig(id, env=process.env) {
  if (Object.hasOwn(PROVIDERS, id)) return PROVIDERS[id];
  if (id !== 'custom' || !env.CUSTOM_AI_BASE_URL) fail('This provider is not configured. Choose a listed provider or ask the site owner to configure a custom endpoint.');
  let url; try { url = new URL(env.CUSTOM_AI_BASE_URL); } catch { fail('The custom provider configuration is invalid.'); }
  if (url.protocol!=='https:' || url.username || url.password || url.search || url.hash || (url.port && url.port!=='443') || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) || /(^|\.)(localhost|local|internal)$/.test(url.hostname)) fail('Custom providers require an administrator-configured public HTTPS endpoint.');
  return { base: url.href.replace(/\/$/,''), name: 'Custom compatible provider' };
}
function parseJSON(text) {
  const clean = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { const result=JSON.parse(clean); if(result && typeof result==='object' && !Array.isArray(result)) return result; } catch {}
  fail('The model returned an unsupported response. Retry or choose a model that follows JSON instructions.',502);
}
/** The prompt for a request body, validated by the feature that owns the action. */
function promptFor(body) { return actionOf(body?.action).prompt(body); }
/** The model's reply made safe by the feature that owns the action. context is the object promptFor returned;
    the older form sanitizeResult(action, result, session, bullets) still works. */
function sanitizeResult(action, result, context, bullets) {
  const ctx = context && typeof context === 'object' && ('system' in context) ? context : { s: context, bullets };
  return actionOf(action).sanitize(result, ctx);
}
async function callProvider({provider,model,key,prompt,workspace},fetchImpl=fetch,env=process.env) {
  const config=providerConfig(provider,env),headers={'Content-Type':'application/json'};
  let url,body;
  if(config.kind==='anthropic') {
    url=config.base+'/messages';headers['x-api-key']=key;headers['anthropic-version']='2023-06-01';
    if(workspace)headers['anthropic-workspace-id']=workspace;
    body={model,max_tokens:prompt.max,system:prompt.system,messages:[{role:'user',content:prompt.user}]};
  } else {
    url=config.base+'/chat/completions';headers.Authorization='Bearer '+key;
    body={model,messages:[{role:'system',content:prompt.system},{role:'user',content:prompt.user}],stream:false};
    body[provider==='openai'||provider==='groq'?'max_completion_tokens':'max_tokens']=prompt.max;
    /* Groq's free gpt-oss models reason before answering: keep that short, leave it out of the reply, and give it room. */
    if(provider==='groq'&&/^openai\/gpt-oss-/.test(model)){body.reasoning_effort='low';body.include_reasoning=false;body.max_completion_tokens=prompt.max+1024;}
  }
  let res;try {res=await fetchImpl(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(45000)});}catch{fail('Could not reach the AI provider, or the request timed out. Your answers are saved. Retry when ready.',504);}
  if(!res.ok){const status=res.status;
    if(status===401||status===403)fail('The provider rejected this key or its permissions. Check your key, model access and any required workspace ID.',401);
    if(status===429)fail('Provider usage or rate limit reached. Wait and check your provider quota before retrying.',429);
    if(status===400||status===404)fail('The provider rejected this request. Check the exact model ID and whether it supports chat or messages.',400);
    fail('The provider is temporarily unavailable. Your answers are saved; try again later.',502);
  }
  let data;try{data=await res.json()}catch{fail('The provider returned an unreadable response.',502)}
  if(data.choices?.[0]?.finish_reason==='length'||data.stop_reason==='max_tokens')fail('The response reached its output limit. Try a smaller non-reasoning model or retry.',502);
  const text=config.kind==='anthropic'?(data.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('\n'):data.choices?.[0]?.message?.content;
  if(typeof text!=='string'||text.length>50000)fail('The provider returned no usable text response.',502);
  const usage=data.usage||{};
  return {result:parseJSON(text),usage:{input:Number(usage.prompt_tokens??usage.input_tokens)||0,output:Number(usage.completion_tokens??usage.output_tokens)||0},provider:config.name,model};
}
const buckets=new Map();
function rateLimit(key,now=Date.now()) {
  const hash=createHash('sha256').update(key).digest('hex');
  if(buckets.size>1000)for(const [k,b] of buckets)if(now-b.start>60000)buckets.delete(k);
  const b=buckets.get(hash);if(!b||now-b.start>60000){buckets.set(hash,{start:now,count:1});return}
  if(b.count>=15)fail('Too many AI requests in a minute. Wait a moment before trying again.',429);b.count++;
}
async function handle(body,key,options={}) {
  if(!body||typeof body!=='object'||Array.isArray(body))fail('Invalid request.');
  if(typeof key!=='string'||key.length<8||key.length>1024||/[\s\x00-\x1f]/.test(key))fail('Enter a valid API key in AI settings.',401);
  const action=actionOf(body.action);
  const model=string(body.model,160).trim();if(!model||!/^[a-zA-Z0-9_.:/@+-]+$/.test(model))fail('Enter a valid model ID from your provider.');
  const workspace=string(body.workspace,100);if(workspace&&!/^wrkspc_[a-zA-Z0-9_-]+$/.test(workspace))fail('Invalid Anthropic workspace ID.');
  providerConfig(body.provider,options.env);if(!options.skipRateLimit)rateLimit(key);
  const prompt=action.prompt(body);
  const response=await callProvider({provider:body.provider,model,key,prompt,workspace},options.fetchImpl,options.env);
  return {result:action.sanitize(response.result,prompt),provider:response.provider,model,usage:response.usage,generatedAt:new Date().toISOString()};
}
module.exports={handle,AppError,ACTIONS:Object.keys(ACTIONS),prepareSession:cases.prepareSession,availableFacts:cases.availableFacts,knownFacts:cases.knownFacts,promptFor,sanitizeResult,parseJSON,providerConfig,callProvider,DIMENSIONS:cases.DIMENSIONS};
