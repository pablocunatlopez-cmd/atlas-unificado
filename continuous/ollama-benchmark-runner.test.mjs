import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateOllamaCases} from './ollama-benchmark-runner.mjs';

test('compares local output with externally supplied expected answers',async()=>{
 const request=async(url,init)=>{
   const prompt=JSON.parse(init.body).prompt;
   return Response.json({response:prompt==='2+2'?'4':'incorrect',done:true});
 };
 const runs=await evaluateOllamaCases({model:'qwen2.5:7b',request,cases:[
   {id:'math',prompt:'2+2',expected:'4'},
   {id:'other',prompt:'hello',expected:'world'},
 ]});
 assert.equal(runs.length,2);
 assert.equal(runs[0].passed,true);
 assert.equal(runs[1].passed,false);
 assert.ok(runs.every(run=>run.ttftMs===null));
});
test('duplicate IDs fail before any inference',async()=>{
 let calls=0;
 await assert.rejects(evaluateOllamaCases({model:'qwen',request:async()=>{calls++;throw Error('unexpected');},cases:[
   {id:'x',prompt:'a',expected:'b'},{id:'x',prompt:'c',expected:'d'},
 ]}));
 assert.equal(calls,0);
});

test('a failed inference is retained and cannot discard later benchmark cases',async()=>{
 const runs=await evaluateOllamaCases({model:'qwen',request:async(url,init)=>{
  if(JSON.parse(init.body).prompt==='fails')return Response.json({error:'private text'}, {status:503});
  return Response.json({response:'ok',done:true});
 },cases:[{id:'early',prompt:'fails',expected:'yes'},{id:'later',prompt:'works',expected:'ok'}]});
 assert.equal(runs.length,2);
 assert.equal(runs[0].passed,false);
 assert.equal(runs[0].status,'inference-error');
 assert.equal(runs[1].passed,true);
 assert.equal(runs[1].status,'evaluated');
 assert.ok(Number.isFinite(runs[0].durationMs));
 assert.ok(!JSON.stringify(runs).includes('private text'));
});
test('explicit cancellation stops the benchmark rather than being scored as inference failure',async()=>{
 const controller=new AbortController();let calls=0;
 await assert.rejects(evaluateOllamaCases({model:'qwen',signal:controller.signal,request:async()=>{
  calls++;controller.abort(Error('user cancellation'));throw Error('request stopped');
 },cases:[{id:'a',prompt:'test',expected:'ok'},{id:'b',prompt:'test',expected:'ok'}]}),/user cancellation/);
 assert.equal(calls,1);
});
test('invalid model, origin or options fail preflight instead of becoming poor benchmark results',async()=>{
 let calls=0;const request=async()=>{calls++;return Response.json({response:'ok',done:true});};
 const basic={model:'qwen',request,cases:[{id:'a',prompt:'test',expected:'ok'}]};
 for(const extra of [{origin:'https://example.com'},{model:''},{options:{unsafe:true}}])
   await assert.rejects(evaluateOllamaCases({...basic,...extra}));
 assert.equal(calls,0);
});
