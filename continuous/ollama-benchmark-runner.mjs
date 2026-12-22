import {runOllamaPrompt,validateOllamaRequestOptions} from './local-ollama-evaluation.mjs';

/**
 * Deterministic evaluation harness. A test's expected text is controlled by
 * the benchmark author; model output never supplies its own verdict.
 */
export async function evaluateOllamaCases({model,cases,origin,request,signal,options}={}){
 if(!Array.isArray(cases)||cases.length===0||cases.length>100)
   throw Error('Expected 1..100 benchmark cases');
 const ids=new Set(),runs=[];
 for(const item of cases){
   if(!item||typeof item.id!=='string'||!item.id.trim()||ids.has(item.id)||
     typeof item.prompt!=='string'||!item.prompt.trim()||
     typeof item.expected!=='string'||!item.expected.trim())
     throw Error('Invalid or duplicate benchmark case');
   validateOllamaRequestOptions({model,prompt:item.prompt,origin,options});
   ids.add(item.id);
 }
 for(const item of cases){
   signal?.throwIfAborted();
   const started=performance.now();
   try{
    const output=await runOllamaPrompt({model,prompt:item.prompt,origin,request,signal,options});
    signal?.throwIfAborted();
    // Non-streaming inference has no observed first-token timestamp.
    runs.push({id:item.id,passed:output.response.trim()===item.expected.trim(),status:'evaluated',
      durationMs:output.durationMs,ttftMs:null});
   }catch(error){
    signal?.throwIfAborted();
    // Preserve failure as a failed evaluation; never silently drop hard cases or
    // log provider response text (which could contain private prompt contents).
    runs.push({id:item.id,passed:false,status:'inference-error',durationMs:performance.now()-started,ttftMs:null});
   }
 }
 return runs;
}
