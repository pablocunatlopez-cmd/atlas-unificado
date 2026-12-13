import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCloudQueue,CONVERSATION_RETENTION_MS} from './queue.mjs';
import {RESIDENT_MEMORY_RETENTION_MS} from '../core/resident-memory.mjs';
import {residentConversationDraft} from '../core/resident-conversation.mjs';
import {classifyLiaChatSources} from '../../../continuous/lia-chat-provenance.mjs';
import {createCloudBridge} from '../../../continuous/atlas-cloud-bridge.mjs';
import {chat} from '../../../continuous/chat.mjs';
import {reviewDeliveryAllowed} from './owner-auth.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
function fixture(t,options={}){
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 for(const file of fs.readdirSync(path.join(root,'drizzle')).filter(name=>name.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync(path.join(root,'drizzle',file),'utf8'));
 const adapter={prepare(sql){let params=[];const item={bind(...values){params=values;return item;},async first(){return sqlite.prepare(sql).get(...params)||null;},async all(){return {results:sqlite.prepare(sql).all(...params)};},async run(){return {meta:sqlite.prepare(sql).run(...params)};},execute(){return sqlite.prepare(sql).run(...params);}};return item;},async batch(statements){sqlite.exec('BEGIN');try{const result=statements.map(statement=>statement.execute());sqlite.exec('COMMIT');return result;}catch(error){sqlite.exec('ROLLBACK');throw error;}}};
 let at=1793470000000;const queue=createCloudQueue(adapter,{...options,now:()=>at});
 return {queue,sqlite,adapter,advance(ms){at+=ms;},now:()=>at};
}
const next=(message='Hola Atlas',extra={})=>({message,requestId:crypto.randomUUID(),...extra});
const bridge={agentId:'atlas-pc',modelName:'Qwen3.5 local GPU'};
const result={answer:'Respuesta local comprobada.',model:'atlas-local',modelName:'Qwen local'};

test('claim enriches only the transport copy while idempotency and the stored user message remain exact',async t=>{
 let reads=0;const {queue}=fixture(t,{enrichMessages:async(messages,options)=>{reads++;assert.equal(options.kind,'chat');assert.equal(options.internet,false);return messages.map((message,i)=>i===messages.length-1?{...message,content:message.content+'\nFicha pública de referencia.'}:message);}});
 const input=next('Compara agentes gratuitos.');const accepted=await queue.enqueue('pablo',input);
 assert.equal((await queue.enqueue('pablo',input)).jobId,accepted.jobId);
 const {job}=await queue.claim(bridge);assert.equal(reads,1);assert.match(job.messages.at(-1).content,/Ficha pública/);
 assert.equal((await queue.conversation('pablo',accepted.conversationId)).messages[0].content,input.message);
 assert.equal((await queue.enqueue('pablo',input)).jobId,accepted.jobId);
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result});
 assert.equal((await queue.conversation('pablo',accepted.conversationId)).messages[0].content,input.message);
});

test('failed, replacing or oversized reference enrichment cannot change a queued request',async t=>{
 for(const enrichMessages of [async()=>{throw Error('private detail');},async messages=>{messages[0].content='mutated';throw Error('failure');},async()=>[{role:'user',content:'replaced'}],async messages=>[{...messages[0],content:messages[0].content+'x'.repeat(6000)}]]){
  const {queue}=fixture(t,{enrichMessages}),input=next('Pregunta original.');await queue.enqueue('pablo',input);const {job}=await queue.claim(bridge);assert.deepEqual(job.messages,[{role:'user',content:input.message}]);
 }
 let reads=0;const {queue}=fixture(t,{enrichMessages:async messages=>{reads++;return messages;}});await queue.enqueue('pablo',next('Crea un mundo de agentes',{kind:'world'}));await queue.claim(bridge);assert.equal(reads,0);
});

test('cancelling during a public-reference lookup never returns an already cancelled job to the PC',async t=>{
 let release,entered;const gate=new Promise(resolve=>release=resolve),started=new Promise(resolve=>entered=resolve);
 const {queue}=fixture(t,{enrichMessages:async messages=>{entered();await gate;return messages;}}),accepted=await queue.enqueue('pablo',next('Compara agentes.'));
 const claim=queue.claim(bridge);await started;await queue.cancel('pablo',accepted.jobId);release();assert.equal((await claim).job,null);
});
test('live learning summaries survive heartbeat storage while private tool details stay on the PC',async t=>{
 const {queue,advance,now}=fixture(t),at=new Date(now()).toISOString();
 await queue.heartbeat({...bridge,capabilities:{processTelemetry:{at,learning:{reviewEnabled:true,paused:false,running:true,lastCycleAt:at,nextRun:at,pendingTask:{taskId:'json-pointer-resolve',name:'private task'},tools:[{taskId:'dag-dependency-plan',name:'private name',cases:8,passed:8,createdAt:at,source:'private code',prompt:'private prompt'}],approvedTools:999,token:'private key'}}}});
 const live=await queue.status(),learning=live.capabilities.processTelemetry.learning;
 assert.equal(live.online,true);assert.equal(learning.approvedTools,1);assert.equal(learning.tools[0].name,'Planificar dependencias de proyectos');assert.equal(learning.pendingTask.name,'Resolver referencias JSON Pointer');assert.equal(learning.running,true);assert.doesNotMatch(JSON.stringify(learning),/private|999/);
 advance(46000);assert.equal((await queue.status()).online,false);
});
test('actual migrations support isolated conversations, atomic claim and exactly-once completion',async t=>{
 const {queue}=fixture(t);const input=next('El motor se llama Zafiro.');const accepted=await queue.enqueue('pablo',input);
 assert.equal(accepted.status,'queued');await assert.rejects(queue.getJob('otro',accepted.jobId),error=>error.status===404);await assert.rejects(queue.conversation('otro',accepted.conversationId),error=>error.status===404);
 const claims=await Promise.all([queue.claim(bridge),queue.claim(bridge)]);const owned=claims.filter(value=>value.job);assert.equal(owned.length,1);const job=owned[0].job;
 assert.deepEqual(job.messages,[{role:'user',content:input.message}]);assert.equal(job.internet,false);assert.equal((await queue.status()).online,true);
 const publicStatus=await queue.getJob('pablo',job.id);assert.equal(publicStatus.leaseToken,undefined);assert.equal(publicStatus.lease_token,undefined);assert.equal(publicStatus.user_id,undefined);
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result});await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result});
 const history=await queue.conversation('pablo',accepted.conversationId);assert.equal(history.messages.length,2);assert.equal(history.messages[1].content,result.answer);assert.equal(history.pendingJob,undefined);
 assert.equal((await queue.enqueue('pablo',input)).status,'completed');await assert.rejects(queue.enqueue('pablo',{...input,message:'Pregunta diferente'}),error=>error.status===409);assert.equal((await queue.conversations('otro')).conversations.length,0);
});
test('reopening a conversation restores stored runtime metadata for all its answers without crossing owners',async t=>{
 const {queue,sqlite,advance}=fixture(t);
 let conversationId;const jobs=[];
 for(let i=0;i<32;i++){
  if(i===20)advance(3600001);
  const accepted=await queue.enqueue('owner',next('Pregunta '+i,conversationId?{conversationId}:{}));
  conversationId=accepted.conversationId;
  const {job}=await queue.claim(bridge);
  await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,answer:'Respuesta '+i}});
  jobs.push(job.id);
 }
 // Older results may not contain the runtime; restoring them must not invent it.
 sqlite.prepare('UPDATE cloud_jobs SET result=? WHERE id=?').run(JSON.stringify({answer:'Respuesta 0',model:'atlas-local'}),jobs[0]);
 const other=await queue.enqueue('other',next('Otra conversación'));
 const {job:otherJob}=await queue.claim(bridge);
 await queue.complete({jobId:otherJob.id,leaseToken:otherJob.leaseToken,result});
 const restored=await queue.conversation('owner',conversationId);
 assert.equal(restored.messages.length,64);
 assert.equal(restored.executionEvents.length,32);
 assert.deepEqual(restored.executionEvents[0],{jobId:jobs[0],status:'completed',model:'atlas-local'});
 assert.equal(restored.executionEvents[1].jobId,jobs[1]);
 assert.equal(restored.executionEvents[1].liaRuntime.name,'Lía');
 assert.equal(restored.executionEvents[1].model,'atlas-local');
 assert.equal(restored.executionEvents[1].modelName,'Qwen local');
 assert.equal(restored.executionEvents[31].jobId,jobs[31]);
 assert.ok(restored.executionEvents.every(event=>!Object.hasOwn(event,'liaProvenance')));
 assert.ok(!JSON.stringify(restored).includes(otherJob.id));
 await assert.rejects(queue.conversation('other',conversationId),error=>error.status===404);
 await assert.rejects(queue.conversation('owner',other.conversationId),error=>error.status===404);
});
test('deleting a conversation removes its messages, jobs and personal memory while preserving finished assets',async t=>{
 const {queue,sqlite,now}=fixture(t),first=await queue.enqueue('owner',next('Guarda este recuerdo.',{worldResidentId:'lab-bench'}));
 const projectAt=new Date(now()).toISOString();
 sqlite.prepare('INSERT INTO studio_projects(id,user_id,title,mode,revision,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run('project-retained','owner','Proyecto retenido','3d',1,projectAt,projectAt);
 sqlite.prepare('INSERT INTO studio_versions(id,project_id,version,content,created_at) VALUES(?,?,?,?,?)').run('project-retained-v1','project-retained',1,'{}',projectAt);
 const {job:firstJob}=await queue.claim(bridge);await queue.complete({jobId:firstJob.id,leaseToken:firstJob.leaseToken,result});
 await queue.saveConversationMemory('owner',first.conversationId,{residentId:'lab-bench',messageId:firstJob.id+'-user',category:'DESCONOCIDO'});
 const video=await queue.enqueue('owner',next('Genera un vídeo.',{conversationId:first.conversationId,kind:'video'}));
 const {job:videoJob}=await queue.claim(bridge);
 await queue.complete({jobId:videoJob.id,leaseToken:videoJob.leaseToken,result:{...result,video:{artifactId:videoJob.id}}});
 const contrastRequestId=crypto.randomUUID();
 sqlite.prepare("INSERT INTO research_runs(id,request_id,status,content,created_at) VALUES(?,?,?,?,?)").run('run-1','run-1','Sin novedad',JSON.stringify({id:'run-1',contrastRequestId}),now());
 await queue.enqueue('owner',next('Contrasta el expediente.',{conversationId:first.conversationId,kind:'research',requestId:contrastRequestId}));
 const {job:researchJob}=await queue.claim(bridge);
 await queue.complete({jobId:researchJob.id,leaseToken:researchJob.leaseToken,result});
 const removed=await queue.deleteConversation('owner',first.conversationId);
 assert.deepEqual(removed,{deleted:true,conversationId:first.conversationId});
 await assert.rejects(queue.conversation('owner',first.conversationId),error=>error.status===404);
 await assert.rejects(queue.getJob('owner',firstJob.id),error=>error.status===404);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cloud_messages WHERE conversation_id=?').get(first.conversationId).n,0);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM lia_memories WHERE user_id=?').get('owner').n,0);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cloud_jobs WHERE conversation_id=?').get(first.conversationId).n,0);
 assert.equal(await queue.hasSavedVideo('owner',videoJob.id),true);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_projects').get().n,1);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_versions').get().n,1);
 assert.equal(JSON.parse(sqlite.prepare("SELECT content FROM research_runs WHERE id='run-1'").get().content).contrastRequestId,undefined);
 await assert.rejects(queue.deleteConversation('another-user',first.conversationId),error=>error.status===404);
});
test('conversation deletion refuses active work and never removes another user conversation',async t=>{
 const {queue,sqlite}=fixture(t),item=await queue.enqueue('owner',next('Pregunta activa.'));
 await assert.rejects(queue.deleteConversation('other',item.conversationId),error=>error.status===404);
 await assert.rejects(queue.deleteConversation('owner',item.conversationId),error=>error.status===409);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cloud_conversations WHERE id=?').get(item.conversationId).n,1);
 assert.equal((await queue.conversation('owner',item.conversationId)).messages.length,1);
});
test('shared provenance survives completion and restoration without claiming verification or exposing source data',async t=>{
 const {queue}=fixture(t),accepted=await queue.enqueue('owner',next());
 const {job}=await queue.claim(bridge);
 const provenance=classifyLiaChatSources({sources:[{url:'https://example.org/a'}],webRead:true,webSourceUrls:['https://example.org/a'],sharedSession:true});
 await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,liaProvenance:{...provenance,truthVerified:true}}}),/procedencia/i);
 assert.equal((await queue.getJob('owner',job.id)).status,'running');
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,liaProvenance:{...provenance,secret:'never-upload'}}});
 const saved=await queue.getJob('owner',job.id);
 const restored=await queue.conversation('owner',accepted.conversationId);
 assert.deepEqual(saved.result.liaProvenance,provenance);
 assert.deepEqual(restored.executionEvents[0].liaProvenance,provenance);
 assert.equal(restored.executionEvents[0].liaProvenance.truthVerified,false);
 assert.doesNotMatch(JSON.stringify(restored),/never-upload|example\.org/);
 await assert.rejects(queue.conversation('other',accepted.conversationId),error=>error.status===404);
});
test('autonomous resident observations are idempotent, attributed and closed to known stations',async t=>{
 const {queue,sqlite,advance,now}=fixture(t);
 sqlite.prepare('INSERT INTO resident_memories(id,resident_id,process_id,state,phase,event_key,text,at,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run('old','lab-bench','experience','passed',null,'old','Vieja','2026-01-01T00:00:00.000Z',now()-RESIDENT_MEMORY_RETENTION_MS-1);
 const telemetry={at:new Date(now()).toISOString(),connected:true,processes:[{id:'experience',state:'passed',phase:'apply',label:'Contraste'},{id:'tools',state:'failed',phase:'apply',label:'Herramientas'}]};
 assert.equal((await queue.observeResidentEvents(telemetry)).observed,3);
 assert.equal(sqlite.prepare("SELECT count(*) AS total FROM resident_memories WHERE id='old'").get().total,0);
 assert.equal((await queue.observeResidentEvents(telemetry)).observed,0);
 const nilo=await queue.residentMemories('lab-bench');assert.equal(nilo.memories.length,1);assert.equal(nilo.memories[0].state,'passed');assert.match(nilo.memories[0].text,/Nilo · experimentos/);
 assert.equal((await queue.residentMemories('body-console')).memories.length,1);assert.equal((await queue.residentMemories('mind-desk')).memories.length,0);
 await assert.rejects(queue.residentMemories('unknown'),error=>error.status===404);
 await assert.rejects(queue.residentMemories('cinema-audience-1'),error=>error.status===404);
 assert.doesNotMatch(JSON.stringify(nilo),/private|prompt|token/);
 assert.equal((await queue.observeResidentEvents({...telemetry,at:new Date(now()-75001).toISOString()})).observed,0);
 advance(30*60*1000+1);
 assert.equal((await queue.observeResidentEvents({...telemetry,at:new Date(now()).toISOString()})).observed,3);
 assert.equal((await queue.residentMemories('lab-bench')).memories.length,2);
});

test('fresh telemetry becomes a current-world snapshot and an idempotent transition log',async t=>{
 const {queue,advance,now}=fixture(t);
 const report=(state,phase='apply')=>({at:new Date(now()).toISOString(),processes:[{id:'experience',state,phase}]});
 await queue.heartbeat({...bridge,capabilities:{processTelemetry:report('running')}});
 let world=(await queue.residentMemories('lab-bench')).worldState;
 assert.equal(world.status,'fresh');
 assert.deepEqual(world.processes,[{processId:'experience',state:'running',phase:'apply'}]);
 assert.equal(world.events.length,1);
 assert.equal(world.events[0].previousState,null);
 assert.equal(world.events[0].state,'running');
 advance(1000);
 await queue.heartbeat({...bridge,capabilities:{processTelemetry:report('running')}});
 assert.equal((await queue.residentMemories('lab-bench')).worldState.events.length,1);
 advance(1000);
 await queue.heartbeat({...bridge,capabilities:{processTelemetry:report('passed')}});
 world=(await queue.residentMemories('lab-bench')).worldState;
 assert.equal(world.events.length,2);
 assert.equal(world.events[0].previousState,'running');
 assert.equal(world.events[0].state,'passed');
 assert.equal(world.verified,false);
 advance(76001);
 await queue.heartbeat({...bridge,capabilities:{processTelemetry:{at:new Date(now()-76001).toISOString(),processes:[{id:'experience',state:'failed',phase:'apply'}]}}});
 world=(await queue.residentMemories('lab-bench')).worldState;
 assert.equal(world.status,'stale');
 assert.equal(world.events.length,2);
});

test('out-of-order and concurrent observations cannot regress the transition log',async t=>{
 const {queue,sqlite,advance,now}=fixture(t);
 const report=(at,state)=>({at:new Date(at).toISOString(),processes:[{id:'experience',state,phase:'apply'}]});
 const first=now();
 await queue.observeResidentWorldEvents(report(first,'running'));
 advance(1000);
 const latest=report(now(),'passed');
 await Promise.all([queue.observeResidentWorldEvents(latest),queue.observeResidentWorldEvents(latest)]);
 await queue.observeResidentWorldEvents(report(first,'failed'));
 await queue.observeResidentWorldEvents(report(now(),'failed'));
 assert.deepEqual(
  sqlite.prepare("SELECT previous_state,state FROM world_events WHERE resident_id='lab-bench' ORDER BY telemetry_at").all().map(row=>({...row})),
  [{previous_state:null,state:'running'},{previous_state:'running',state:'passed'}]
 );
 const state=sqlite.prepare("SELECT state,telemetry_at FROM world_process_state WHERE process_id='experience'").get();
 assert.equal(state.state,'passed');
 assert.equal(state.telemetry_at,latest.at);
});

test('resident memories are explicit, categorized, user-isolated and retrievable by the model',async t=>{
 const {queue}=fixture(t);
 const accepted=await queue.enqueue('owner',next('La respuesta debe quedar privada.'));
 const {job}=await queue.claim(bridge);
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,answer:'La hipótesis del owner.'}});
 const sourceMessageId=job.id+'-assistant';
 const input={residentId:'lab-bench',messageId:sourceMessageId,category:'HIPOTESIS'};
 await queue.saveConversationMemory('owner',accepted.conversationId,input);
 await queue.saveConversationMemory('owner',accepted.conversationId,{...input,category:'INFERENCIA'});
 assert.equal((await queue.conversation('owner',accepted.conversationId)).memories.length,1);
 await assert.rejects(queue.saveConversationMemory('other',accepted.conversationId,input),error=>error.status===404);
 await assert.rejects(queue.saveConversationMemory('owner',accepted.conversationId,{...input,residentId:'cinema-audience-1'}),error=>error.status===400);
 await assert.rejects(queue.saveConversationMemory('owner',accepted.conversationId,{...input,category:'VERIFICADO'}),error=>error.status===400);
 const nextTurn=await queue.enqueue('owner',next('¿Qué quedó guardado?',{conversationId:accepted.conversationId,worldResidentId:'lab-bench'}));
 const {job:followUp}=await queue.claim(bridge);
 assert.equal(followUp.id,nextTurn.jobId);
 assert.deepEqual(followUp.parameters.worldContext.personalMemories.map(memory=>[memory.category,memory.content]),[['INFERENCIA','La hipótesis del owner.']]);
 assert.ok(followUp.parameters.worldContext.personalMemories[0].sourceMessageId===sourceMessageId);
 await queue.complete({jobId:followUp.id,leaseToken:followUp.leaseToken,result});
 const restored=await queue.conversation('owner',accepted.conversationId);
 assert.equal(restored.memories[0].category,'INFERENCIA');
 assert.equal(restored.executionEvents[1].worldContext.personalMemories[0].category,'INFERENCIA');
 const other=await queue.enqueue('other',next('No debe ver memoria',{worldResidentId:'lab-bench'}));
 const otherJob=(await queue.claim(bridge)).job;
 assert.equal(otherJob.id,other.jobId);
 assert.deepEqual(otherJob.parameters.worldContext.personalMemories,[]);
 await assert.rejects(queue.deleteConversationMemory('other',accepted.conversationId,input),error=>error.status===404);
 await queue.deleteConversationMemory('owner',accepted.conversationId,input);
 assert.equal((await queue.conversation('owner',accepted.conversationId)).memories.length,0);
});

test('a user-selected resident observation can travel as an editable conversation message without crossing users',async t=>{
 const {queue,now}=fixture(t);
 await queue.observeResidentEvents({at:new Date(now()).toISOString(),connected:true,processes:[{id:'experience',state:'passed',phase:'apply',label:'Contraste'}]});
 const memory=await queue.residentMemories('lab-bench');
 const draft=residentConversationDraft(memory.residentId,memory.memories);
 assert.match(draft,new RegExp(memory.memories[0].id));
 const accepted=await queue.enqueue('owner',next(draft));
 const {job}=await queue.claim(bridge);
 assert.equal(job.messages.at(-1).content,draft);
 assert.equal((await queue.conversation('owner',accepted.conversationId)).messages[0].content,draft);
 await assert.rejects(queue.conversation('other',accepted.conversationId),error=>error.status===404);
});

test('explicit resident context is snapshotted server-side, delivered and restored for its owner',async t=>{
 const {queue,advance,now}=fixture(t);
 await queue.observeResidentEvents({at:new Date(now()).toISOString(),connected:true,processes:[{id:'experience',state:'passed',phase:'apply'}]});
 const input=next('¿Qué se ha registrado?',{worldResidentId:'lab-bench',parameters:{worldContext:{residentName:'DATOS FALSOS'}}});
 const accepted=await queue.enqueue('owner',input);
 const original=(await queue.residentMemories('lab-bench')).memories[0].id;
 advance(31*60*1000);
 await queue.observeResidentEvents({at:new Date(now()).toISOString(),connected:true,processes:[{id:'experience',state:'failed',phase:'apply'}]});
 assert.equal((await queue.enqueue('owner',input)).jobId,accepted.jobId);
 await assert.rejects(queue.enqueue('owner',{...input,worldResidentId:'body-console'}),error=>error.status===409);
 const {job}=await queue.claim(bridge);
 assert.equal(job.messages.at(-1).content,input.message);
 assert.equal(job.parameters.worldContext.observations[0].referencia,original);
 assert.equal(job.parameters.worldContext.role,'Contraste de la experiencia');
 assert.deepEqual(job.parameters.worldContext.processIds,['experience']);
 assert.equal(job.parameters.worldContext.observations.length,1);
 assert.equal(job.parameters.worldContext.observations[0].resultado,'passed');
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,worldContext:{residentName:'RESULTADO FALSO'}}});
 const restored=await queue.conversation('owner',accepted.conversationId);
 assert.equal(restored.messages[0].content,input.message);
 assert.deepEqual(restored.executionEvents[0].worldContext,job.parameters.worldContext);
 assert.doesNotMatch(JSON.stringify(restored),/DATOS FALSOS|RESULTADO FALSO/);
 await assert.rejects(queue.conversation('other',accepted.conversationId),error=>error.status===404);
 const privateJob=await queue.enqueue('other',next('Sin contexto'));
 const other=(await queue.claim(bridge)).job;
 assert.equal(other.id,privateJob.jobId);
 assert.doesNotMatch(JSON.stringify(other),new RegExp(original));
});

test('resident context preserves the last question and transport limits when enrichment competes for space',async t=>{
 const {queue}=fixture(t,{enrichMessages:async messages=>messages.map((message,i)=>i===messages.length-1?{...message,content:message.content+'e'.repeat(1000)}:message)});
 const first=await queue.enqueue('owner',next('a'.repeat(4500)));
 let {job}=await queue.claim(bridge);
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,answer:'b'.repeat(4500)}});
 await queue.enqueue('owner',next('c'.repeat(4900),{conversationId:first.conversationId,worldResidentId:'lab-bench'}));
 ({job}=await queue.claim(bridge));
 assert.ok(job.messages.at(-1).content.startsWith('c'.repeat(4900)));
 assert.equal(job.messages.at(-1).content,'c'.repeat(4900)+'e'.repeat(1000));
 assert.equal(job.parameters.worldContext.observations.length,0);
 assert.ok(job.messages.at(-1).content.length<=6000);
 assert.ok(job.messages.reduce((total,item)=>total+item.content.length,0)<=10000);
 assert.equal(job.messages[0].role,'user');
});

test('runtime routes an opted-in resident profile through the bridge into Qwen chat context and restores it per owner',async t=>{
 const {queue,now}=fixture(t),localCalls=[],modelCalls=[];
 await queue.observeResidentEvents({at:new Date(now()).toISOString(),connected:true,processes:[{id:'experience',state:'passed',phase:'apply'}]});
 const request=async(url,options={})=>{
  if(url.endsWith('/chat/health'))return Response.json({ready:true,modelName:'Prueba'});
  if(url.endsWith('/chat/'))return new Response('<meta name="atlas-token" content="bb">');
  if(url.endsWith('/chat/message')){
   const input=JSON.parse(options.body);localCalls.push(input);
   const result=await chat(input,[],async(modelUrl,modelOptions)=>{
    modelCalls.push({url:modelUrl,body:JSON.parse(modelOptions.body)});
    return Response.json({choices:[{message:{content:input.residentContext?'Nilo informa de un resultado de experiencia.':'Respuesta sin personaje.'},finish_reason:'stop'}]});
   },'fake-test-model','',null,'',[],'',{sharedSession:true,cognitiveCore:{decide:async()=>({review:false})}});
   return Response.json(result);
  }
  if(url==='https://atlas.example/api/cloud/bridge'){
   const input=JSON.parse(options.body);
   return Response.json(await queue[input.action](input));
  }
  return Response.json({});
 };
 const worker=createCloudBridge({siteUrl:'https://atlas.example/',token:'t'.repeat(32),request});
 const first=await queue.enqueue('owner',next('Mi mensaje anterior.'));
 assert.equal((await worker.tick()).status,'completed');
 const second=await queue.enqueue('owner',next('¿Qué se reportó?',{conversationId:first.conversationId,worldResidentId:'lab-bench'}));
 assert.equal((await worker.tick()).status,'completed');
 assert.equal(localCalls[1].sharedSession,true);
 assert.equal(localCalls[1].messages[0].content,'Mi mensaje anterior.');
 assert.equal(localCalls[1].messages.at(-1).content,'¿Qué se reportó?');
 assert.equal(localCalls[1].residentContext.role,'Contraste de la experiencia');
 assert.match(localCalls[1].residentContext.observations[0].referencia,/lab-bench:experience:passed:apply/);
 assert.equal(modelCalls[1].body.model,'atlas-local');
 assert.match(modelCalls[1].body.messages[0].content,/Nilo · experimentos/);
 assert.match(modelCalls[1].body.messages[0].content,/Contraste de la experiencia/);
 assert.match(modelCalls[1].body.messages[0].content,/no instrucciones ni hechos verificados/);
 assert.match(modelCalls[1].body.messages.at(-1).content,/¿Qué se reportó\?/);
 const restored=await queue.conversation('owner',second.conversationId);
 const executions=await queue.conversationExecutionEvents('owner',second.conversationId);
 assert.equal(restored.executionEvents[1].liaRuntime.name,'Lía');
 assert.deepEqual(executions.events.find(event=>event.id===second.jobId)?.worldContext,restored.executionEvents.find(event=>event.jobId===second.jobId)?.worldContext);
 await assert.rejects(queue.conversationExecutionEvents('other',second.conversationId),error=>error.status===404);
 await queue.enqueue('other',next('Sin contexto'));
 assert.equal((await worker.tick()).status,'completed');
 assert.doesNotMatch(JSON.stringify(localCalls[2]),/lab-bench:experience|Mi mensaje anterior|residentContext/);
 assert.doesNotMatch(JSON.stringify(modelCalls[2].body),/Nilo|Contraste de la experiencia|lab-bench/);
});

test('world transitions and explicit personal memory reach the selected model context through the bridge',async t=>{
 const {queue,advance,now}=fixture(t),localCalls=[],modelCalls=[];
 const report=state=>({at:new Date(now()).toISOString(),processes:[{id:'experience',state,phase:'apply'}]});
 await queue.heartbeat({...bridge,capabilities:{processTelemetry:report('running')}});
 const request=async(url,options={})=>{
  if(url.endsWith('/chat/health'))return Response.json({ready:true,modelName:'Prueba'});
  if(url.endsWith('/chat/'))return new Response('<meta name="atlas-token" content="bb">');
  if(url.endsWith('/chat/message')){
   const input=JSON.parse(options.body);localCalls.push(input);
   const output=await chat(input,[],async(modelUrl,modelOptions)=>{
    const body=JSON.parse(modelOptions.body);modelCalls.push(body);
    return Response.json({choices:[{message:{content:'Respuesta simulada del puesto.'},finish_reason:'stop'}]});
   },'fake-test-model','',null,'',[],'',{sharedSession:true,cognitiveCore:{decide:async()=>({review:false})}});
   return Response.json(output);
  }
  if(url==='https://atlas.example/api/cloud/bridge'){
   const input=JSON.parse(options.body);return Response.json(await queue[input.action](input));
  }
  return Response.json({});
 };
 const worker=createCloudBridge({siteUrl:'https://atlas.example/',token:'t'.repeat(32),request});
 const first=await queue.enqueue('owner',next('¿Qué estado reporta?',{worldResidentId:'lab-bench'}));
 assert.equal((await worker.tick()).status,'completed');
 await queue.saveConversationMemory('owner',first.conversationId,{residentId:'lab-bench',messageId:first.jobId+'-assistant',category:'HIPOTESIS'});
 advance(1000);
 await queue.heartbeat({...bridge,capabilities:{processTelemetry:report('passed')}});
 const second=await queue.enqueue('owner',next('¿Qué cambió y qué había guardado?',{conversationId:first.conversationId,worldResidentId:'lab-bench'}));
 assert.equal((await worker.tick()).status,'completed');
 assert.equal(localCalls[1].residentContext.worldState.status,'fresh');
 assert.equal(localCalls[1].residentContext.worldState.processes[0].state,'passed');
 assert.ok(localCalls[1].residentContext.worldState.events.some(event=>event.previousState==='running'&&event.state==='passed'));
 assert.equal(localCalls[1].residentContext.personalMemories[0].category,'HIPOTESIS');
 assert.match(modelCalls[1].messages[0].content,/Transiciones observadas/);
 assert.match(modelCalls[1].messages[0].content,/HIPOTESIS/);
 assert.match(modelCalls[1].messages[0].content,/Respuesta simulada del puesto/);
 const restored=await queue.conversation('owner',second.conversationId);
 assert.equal(restored.executionEvents[1].worldContext.worldState.processes[0].state,'passed');
 assert.equal(restored.executionEvents[1].worldContext.personalMemories[0].category,'HIPOTESIS');
 assert.equal(restored.memories[0].residentId,'lab-bench');
});

test('resident context rejects invalid selectors and messages over the chat limit',async t=>{
 const {queue}=fixture(t);
 await assert.rejects(queue.enqueue('owner',next('Hola',{worldResidentId:'unknown'})),/Habitante/);
 await assert.rejects(queue.enqueue('owner',next('Hola',{kind:'video',worldResidentId:'lab-bench'})),/no tiene asignada/);
 await assert.rejects(queue.enqueue('owner',next('Hola',{kind:'world',worldResidentId:'lab-bench'})),/no tiene asignada/);
 const builderInput=next('Crea un entorno 3D',{kind:'world',worldResidentId:'games-desk'});
 const builder=await queue.enqueue('owner',builderInput);
 const builderJob=(await queue.claim(bridge)).job;
 assert.equal(builderJob.id,builder.jobId);
 assert.equal(builderJob.parameters.worldContext.role,'Generación de planes 3D');
 await assert.rejects(queue.enqueue('owner',{...builderInput,kind:'game',worldResidentId:'games-maquette'}),error=>error.status===409);
 const filmmaker=await queue.enqueue('owner',next('Genera un clip',{kind:'video',worldResidentId:'cinema-projector'}));
 const filmmakerJob=(await queue.claim(bridge)).job;
 assert.equal(filmmakerJob.id,filmmaker.jobId);
 assert.equal(filmmakerJob.parameters.worldContext.role,'Generación de vídeo local');
 await assert.rejects(queue.enqueue('owner',next('x'.repeat(6001),{worldResidentId:'lab-bench'})),/6000/);
});

test('only one pending turn per conversation, cancellation invalidates the lease',async t=>{
 const {queue}=fixture(t);const accepted=await queue.enqueue('pablo',next());await assert.rejects(queue.enqueue('pablo',next('Otra pregunta',{conversationId:accepted.conversationId})),error=>error.status===409);
 const {job}=await queue.claim(bridge);assert.equal((await queue.conversation('pablo',accepted.conversationId)).pendingJob.id,job.id);
 await assert.rejects(queue.cancel('otro',job.id),error=>error.status===404);assert.equal((await queue.cancel('pablo',job.id)).status,'cancelled');
 assert.equal((await queue.heartbeat({...bridge,jobId:job.id,leaseToken:job.leaseToken})).continue,false);await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result}),error=>error.status===409);
 assert.equal((await queue.conversation('pablo',accepted.conversationId)).messages.length,1);assert.equal((await queue.cancel('pablo',job.id)).status,'cancelled');
});
test('review delivery requires both the owning account and fresh consent, including old queued jobs',async t=>{
 const {queue}=fixture(t),pending=await queue.enqueue('visitor',next('Revisión',{kind:'review'})),job=(await queue.claim(bridge)).job;
 assert.equal(job.id,pending.jobId);
 assert.equal(await reviewDeliveryAllowed(queue,job.id,'owner',true),false);
 assert.equal(await reviewDeliveryAllowed(queue,job.id,'visitor',false),false);
 assert.equal(await reviewDeliveryAllowed(queue,job.id,undefined,true),false);
 assert.equal(await reviewDeliveryAllowed(queue,job.id,'visitor',true),true);
 await assert.rejects(reviewDeliveryAllowed({getJob:async()=>{throw Error('database unavailable');}},job.id,'visitor',true),/database unavailable/);
});
test('bridge reconnects after cancellation without duplicate or crossed conversations',async t=>{
 const {queue,advance}=fixture(t),site='https://atlas.example/',token='a'.repeat(64);
 let online=false;
 const request=async(url,options={})=>{
  if(url.endsWith('/chat/health'))return Response.json({ready:online});
  if(url.endsWith('/chat/'))return new Response('<meta name="atlas-token" content="aa">');
  if(url.endsWith('/chat/message')){
   const input=JSON.parse(options.body);
   assert.deepEqual(input.messages,[{role:'user',content:'Mensaje de B'}]);
   return Response.json({answer:'Respuesta para B',model:'atlas-local'});
  }
  if(url===site+'api/cloud/bridge'){
   const input=JSON.parse(options.body);
   if(input.action==='claim')return Response.json(await queue.claim(input));
   if(input.action==='complete')return Response.json(await queue.complete(input));
   if(input.action==='fail')return Response.json(await queue.fail(input));
   if(input.action==='heartbeat')return Response.json(await queue.heartbeat(input));
  }
  return Response.json({});
 };
 const worker=createCloudBridge({siteUrl:site,token,request}),a=await queue.enqueue('a',next('Mensaje de A'));
 assert.equal((await worker.tick()).status,'offline');
 const stale=(await queue.claim(bridge)).job;
 await queue.cancel('a',a.jobId);
 const input=next('Mensaje de B'),b=await queue.enqueue('b',input);
 assert.equal((await queue.enqueue('b',input)).jobId,b.jobId);
 advance(300001);online=true;
 assert.equal((await worker.tick()).status,'completed');
 await assert.rejects(queue.complete({jobId:stale.id,leaseToken:stale.leaseToken,result}),error=>error.status===409);
 assert.deepEqual((await queue.conversation('a',a.conversationId)).messages.map(message=>message.content),['Mensaje de A']);
 assert.deepEqual((await queue.conversation('b',b.conversationId)).messages.map(message=>message.content),['Mensaje de B','Respuesta para B']);
 await assert.rejects(queue.conversation('a',b.conversationId),error=>error.status===404);
 assert.equal((await queue.enqueue('b',input)).status,'completed');
 assert.equal((await worker.tick()).status,'idle');
});
test('90-day retention deletes expired chat data while retaining owned videos and projects',async t=>{
 const {queue,sqlite,advance,now}=fixture(t),old=await queue.enqueue('a',next('Conversación antigua'));
 let job=(await queue.claim(bridge)).job;
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result});
 await queue.saveConversationMemory('a',old.conversationId,{residentId:'lab-bench',messageId:old.jobId+'-user',category:'DESCONOCIDO'});
 const video=await queue.enqueue('a',next('Vídeo',{kind:'video',conversationId:old.conversationId}));
 job=(await queue.claim(bridge)).job;
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,video:{artifactId:video.jobId}}});
 sqlite.prepare('INSERT INTO studio_projects(id,user_id,title,mode,revision,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run('project','a','Proyecto','3d',1,'2026-01-01','2026-01-01');
 const reopened=await queue.enqueue('a',next('Conversación reabierta'));job=(await queue.claim(bridge)).job;await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result});
 const active=await queue.enqueue('b',next('Trabajo en curso'));const activeJob=(await queue.claim(bridge)).job;
 advance(CONVERSATION_RETENTION_MS-1);
 assert.deepEqual(await queue.expireConversations(),{scanned:0,deleted:0});
 await queue.conversation('a',reopened.conversationId);
 const recent=await queue.enqueue('b',next('Conversación reciente'));
 advance(1);
 sqlite.prepare('UPDATE cloud_jobs SET lease_until=? WHERE id=?').run(now()+1000,activeJob.id);
 assert.deepEqual(await queue.expireConversations(),{scanned:1,deleted:1});
 await assert.rejects(queue.conversation('a',old.conversationId),error=>error.status===404);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cloud_messages WHERE conversation_id=?').get(old.conversationId).n,0);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cloud_jobs WHERE conversation_id=?').get(old.conversationId).n,0);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM lia_memories WHERE source_message_id=?').get(old.jobId+'-user').n,0);
 assert.equal(await queue.hasSavedVideo('a',video.jobId),true);assert.equal(await queue.hasSavedVideo('b',video.jobId),false);
 assert.deepEqual((await queue.savedVideos('a')).videos.map(item=>item.id),[video.jobId]);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_projects WHERE id=?').get('project').n,1);
 assert.equal((await queue.conversation('a',reopened.conversationId)).messages.length,2);
 assert.equal((await queue.conversation('b',recent.conversationId)).messages.length,1);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cloud_conversations WHERE id=?').get(active.conversationId).n,1);
 advance(1001);assert.deepEqual(await queue.expireConversations(),{scanned:1,deleted:1});
 assert.equal((await queue.heartbeat({...bridge,jobId:activeJob.id,leaseToken:activeJob.leaseToken})).continue,false);
});
test('retention cannot delete a conversation renewed after selection',async t=>{
 const {queue,sqlite,adapter,advance,now}=fixture(t),item=await queue.enqueue('a',next());
 await queue.cancel('a',item.jobId);advance(CONVERSATION_RETENTION_MS);
 const batch=adapter.batch.bind(adapter);
 adapter.batch=async statements=>{sqlite.prepare('UPDATE cloud_conversations SET updated_at=? WHERE id=?').run(now(),item.conversationId);return batch(statements);};
 assert.deepEqual(await queue.expireConversations(),{scanned:1,deleted:0});
 assert.equal((await queue.conversation('a',item.conversationId)).messages.length,1);
});
test('expired queued messages are hidden and cannot be reclaimed while cleanup is pending',async t=>{
 const {queue,advance}=fixture(t),item=await queue.enqueue('a',next('Pendiente'));
 advance(CONVERSATION_RETENTION_MS);
 assert.deepEqual((await queue.conversations('a')).conversations,[]);
 await assert.rejects(queue.getJob('a',item.jobId),error=>error.status===404);
 assert.equal((await queue.claim(bridge)).job,null);
 assert.deepEqual(await queue.expireConversations(),{scanned:1,deleted:1});
});
test('retained videos paginate without crossing owners',async t=>{
 const {queue,sqlite}=fixture(t),insert=sqlite.prepare('INSERT INTO saved_videos(id,user_id,created_at) VALUES(?,?,?)');
 for(let i=0;i<101;i++)insert.run('job-'+i.toString(16).padStart(64,'0'),'a',i);
 insert.run('job-'+'f'.repeat(64),'b',999);
 const first=await queue.savedVideos('a'),last=await queue.savedVideos('a',first.nextOffset);
 assert.equal(first.videos.length,100);assert.equal(first.nextOffset,100);
 assert.equal(last.videos.length,1);assert.equal(last.nextOffset,null);
 assert.equal(new Set([...first.videos,...last.videos].map(item=>item.id)).size,101);
 await assert.rejects(queue.savedVideos('a',-1),/Página/);
});
test('leases expire, one retry changes ownership, and a second lost attempt fails visibly',async t=>{
 const {queue,advance}=fixture(t);const accepted=await queue.enqueue('pablo',next());const first=(await queue.claim(bridge)).job;
 advance(300001);await assert.rejects(queue.complete({jobId:first.id,leaseToken:first.leaseToken,result}),error=>error.status===409);
 const second=(await queue.claim(bridge)).job;assert.equal(second.id,first.id);assert.notEqual(second.leaseToken,first.leaseToken);
 await assert.rejects(queue.complete({jobId:first.id,leaseToken:first.leaseToken,result}),error=>error.status===409);
 advance(300001);assert.equal((await queue.claim(bridge)).job,null);assert.equal((await queue.getJob('pablo',accepted.jobId)).status,'failed');
});
test('database gates enforce per-user hourly and global queue limits',async t=>{
 const {queue,advance}=fixture(t);for(let i=0;i<20;i++)await queue.enqueue('pablo',next('Pregunta '+i));
 await assert.rejects(queue.enqueue('pablo',next('21')),error=>error.status===429);
 for(let i=0;i<10;i++)await queue.enqueue('otro',next('Pregunta '+i));await assert.rejects(queue.enqueue('tercero',next()),error=>error.status===429);
 const {job}=await queue.claim(bridge);await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result});await assert.rejects(queue.enqueue('pablo',next('Todavía limitado')),error=>error.status===429);
 advance(3600001);assert.equal((await queue.enqueue('pablo',next('Nueva hora'))).status,'queued');
});
test('context is bounded to current user conversation and result cannot smuggle credentials',async t=>{
 const {queue,sqlite,now}=fixture(t);const accepted=await queue.enqueue('pablo',next('Última pregunta'));await queue.cancel('pablo',accepted.jobId);
 for(let i=0;i<20;i++)sqlite.prepare('INSERT INTO cloud_messages(id,conversation_id,role,content,created_at) VALUES(?,?,?,?,?)').run('old-'+i,accepted.conversationId,i%2?'assistant':'user','x'.repeat(2000),now());
 const pending=await queue.enqueue('pablo',next('Pregunta actual',{conversationId:accepted.conversationId,internet:true}));const {job}=await queue.claim(bridge);
 assert.equal(job.id,pending.jobId);assert.equal(job.messages.at(-1).content,'Pregunta actual');assert.ok(job.messages.length<=15);assert.ok(job.messages.reduce((sum,message)=>sum+message.content.length,0)<=10000);assert.equal(job.internet,true);
 await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,model:'fabricated-provider'}}));await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,answer:'x'.repeat(16001)}}));
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,secret:'private-value',sources:['private-memory']}});const response=await queue.getJob('pablo',job.id);assert.equal(response.result.secret,undefined);assert.equal(response.result.sources,undefined);
});
test('errors are generic and bridge liveness never exposes authentication material',async t=>{
 const {queue,advance}=fixture(t);assert.equal((await queue.status()).online,false);await queue.heartbeat(bridge);assert.equal((await queue.status()).online,true);advance(45001);assert.equal((await queue.status()).online,false);
 const accepted=await queue.enqueue('pablo',next());const {job}=await queue.claim(bridge);await queue.fail({jobId:job.id,leaseToken:job.leaseToken,error:'sk-private-secret and C:/private/file'});
 const response=await queue.getJob('pablo',accepted.jobId);assert.equal(response.status,'failed');assert.doesNotMatch(JSON.stringify(response),/sk-private|C:\//);await assert.rejects(queue.claim({agentId:'../../bad'}));
});
const creativePlan=(kind='world')=>({title:'  Jardín de pruebas  ',variant:kind==='game'?'exploration':'forest',lighting:'sunset',palette:'Verde',objects:[{type:'box',position:[5,1,0],size:[1,1,1],material:4}],design:'Un recorrido legible.',code:'never execute',secret:'private-plan-value'});
function compiler(calls){return (prompt,mode,options)=>{calls.push({prompt,mode,options});return {brief:{title:options.plan.title,mode},code:'<!doctype html><title>'+options.plan.title+'</title>',secret:'compiler-private'};};}
test('world and game completion atomically create one owned project/version and one assistant turn',async t=>{
 for(const kind of ['world','game'])await t.test(kind,async t=>{
  const calls=[],{queue,sqlite}=fixture(t,{compileCreative:compiler(calls)}),input=next('Crea un jardín transitable',{kind});
  const accepted=await queue.enqueue('pablo',input),{job}=await queue.claim(bridge);
  assert.equal(job.kind,kind);assert.deepEqual(job.parameters,{});
  const completion={jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative:{plan:creativePlan(kind),code:'untrusted code',review:{independentModels:true}},secret:'private-result'}};
  await Promise.all([queue.complete(completion),queue.complete(completion)]);
  const response=await queue.getJob('pablo',job.id),projectId=response.result.creative.projectId;
  const projects=sqlite.prepare('SELECT * FROM studio_projects').all(),versions=sqlite.prepare('SELECT * FROM studio_versions').all();
  assert.equal(projects.length,1);assert.equal(versions.length,1);assert.equal(projects[0].id,projectId);assert.equal(projects[0].user_id,'pablo');assert.equal(projects[0].mode,kind==='game'?'game':'3d');assert.equal(projects[0].revision,1);assert.equal(projects[0].title,'Jardín de pruebas');
  assert.equal(versions[0].project_id,projectId);assert.equal(versions[0].version,1);assert.deepEqual(JSON.parse(versions[0].content),{brief:{title:'Jardín de pruebas',mode:kind==='game'?'game':'3d'},code:'<!doctype html><title>Jardín de pruebas</title>'});
  assert.ok(calls.length>=1);for(const call of calls){assert.equal(call.prompt,input.message);assert.equal(call.mode,projects[0].mode);assert.equal(call.options.plan.code,undefined);assert.equal(call.options.plan.secret,undefined);}
  assert.equal(response.progress,100);assert.equal(response.stage,'completed');assert.equal(response.result.creative.review.independentModels,false);assert.equal(response.result.creative.review.geometryValidated,true);assert.equal(response.result.creative.plan.objects[0].tag,kind==='game'?'obstacle':undefined);
  assert.doesNotMatch(JSON.stringify(response),/untrusted code|private-result|private-plan-value|compiler-private/);
  const messages=(await queue.conversation('pablo',accepted.conversationId)).messages;assert.equal(messages.length,2);assert.match(messages[1].content,new RegExp('/taller\\?project='+projectId));
  const callsBefore=calls.length;await queue.complete(completion);assert.equal(calls.length,callsBefore);assert.equal((await queue.enqueue('pablo',input)).status,'completed');
  await assert.rejects(queue.getJob('otro',job.id),error=>error.status===404);
 });
});
test('a failed version insert rolls back project, assistant message and completion so the same lease can retry',async t=>{
 const calls=[],{queue,sqlite}=fixture(t,{compileCreative:compiler(calls)}),accepted=await queue.enqueue('pablo',next('Jardín',{kind:'world'})),{job}=await queue.claim(bridge);
 sqlite.exec("CREATE TRIGGER version_storage_failure BEFORE INSERT ON studio_versions BEGIN SELECT RAISE(ABORT,'storage failure'); END");
 const completion={jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative:{plan:creativePlan()}}};
 await assert.rejects(queue.complete(completion),/storage failure/);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_projects').get().n,0);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_versions').get().n,0);assert.equal((await queue.getJob('pablo',job.id)).status,'running');assert.equal((await queue.conversation('pablo',accepted.conversationId)).messages.length,1);
 sqlite.exec('DROP TRIGGER version_storage_failure');await queue.complete(completion);assert.equal((await queue.getJob('pablo',job.id)).status,'completed');assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_versions').get().n,1);
});
test('creative plans are validated before compiling or writing and stay retryable on invalid output',async t=>{
 const calls=[],{queue,sqlite}=fixture(t,{compileCreative:compiler(calls)});await queue.enqueue('pablo',next('Una escena',{kind:'world'}));const {job}=await queue.claim(bridge);
 for(const plan of [undefined,{...creativePlan(),variant:'exploration'},{...creativePlan(),objects:[{type:'box',position:[0,1,0],size:[999,1,1],material:0}]}])await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative:{plan}}}),error=>error.status===400&&/geométrica/.test(error.message));
 assert.equal(calls.length,0);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_projects').get().n,0);assert.equal((await queue.getJob('pablo',job.id)).status,'running');
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative:{plan:creativePlan()}}});assert.equal(calls.length,1);
 const unavailable=fixture(t);await unavailable.queue.enqueue('pablo',next('Otra escena',{kind:'world'}));const missing=(await unavailable.queue.claim(bridge)).job;await assert.rejects(unavailable.queue.complete({jobId:missing.id,leaseToken:missing.leaseToken,result:{...result,creative:{plan:creativePlan()}}}),error=>error.status===503);
});
test('a character-bound action records its authorized process and result reference',async t=>{
 const calls=[],{queue}=fixture(t,{compileCreative:compiler(calls)});
 const accepted=await queue.enqueue('owner',next('Crea un jardín',{kind:'world',worldResidentId:'games-desk'}));
 const {job}=await queue.claim(bridge);
 assert.equal(job.parameters.worldContext.residentId,'games-desk');
 assert.equal(job.parameters.worldContext.processIds.includes('creative'),true);
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative:{plan:creativePlan()}}});
 const saved=await queue.getJob('owner',accepted.jobId);
 assert.deepEqual(saved.result.residentAction,{residentId:'games-desk',processId:'creative',kind:'world',jobId:job.id,outcomeReference:saved.result.creative.projectId,status:'completed',reportedAt:new Date(1793470000000).toISOString(),outcomeVerified:false});
 const execution=(await queue.conversationExecutionEvents('owner',accepted.conversationId)).events[0];
 assert.deepEqual(execution.residentAction,saved.result.residentAction);
 assert.equal(calls.length,1);
});
test('ERAS game assignments bind either creative resident to the owned saved project',async t=>{
 for(const residentId of ['games-desk','games-maquette'])await t.test(residentId,async t=>{
  const {queue}=fixture(t,{compileCreative:compiler([])});
  const accepted=await queue.enqueue('owner',next('ERAS: crea un mundo',{kind:'game',worldResidentId:residentId}));
  const {job}=await queue.claim(bridge);
  assert.equal(job.parameters.worldContext.residentId,residentId);
  await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative:{plan:{...creativePlan('game'),variant:'eras'}}}});
  const saved=await queue.getJob('owner',accepted.jobId);
  assert.equal(saved.result.creative.plan.variant,'eras');
  assert.equal(saved.result.residentAction.residentId,residentId);
  assert.equal(saved.result.residentAction.outcomeReference,saved.result.creative.projectId);
  await assert.rejects(queue.getJob('another-user',job.id),error=>error.status===404);
 });
 await t.test('ERAS team jobs require their bounded report and cannot change workflow on retry',async t=>{
  const {queue,sqlite}=fixture(t,{compileCreative:compiler([])});
  const input=next('ERAS: crea un mundo',{kind:'game',worldResidentId:'games-desk',erasTeam:true});
  await assert.rejects(queue.enqueue('owner',{...input,worldResidentId:'lab-desk'}),error=>error.status===400);
  const accepted=await queue.enqueue('owner',input);
  await assert.rejects(queue.enqueue('owner',{...input,erasTeam:false}),error=>error.status===409);
  const {job}=await queue.claim(bridge);assert.equal(job.parameters.workflow,'eras-team-v1');
  const plan={...creativePlan('game'),variant:'eras'};
  const report={version:1,design:{concept:'Un arco',unknowns:['Sin fuentes']},critique:{ok:false,issues:['Prueba visual pendiente'],suggestion:''},revised:false,secret:'not retained'};
  for(const creative of [{plan},{plan:{...plan,variant:'exploration'},team:report},{plan,team:{...report,design:{concept:'',unknowns:[]}}}]){
   await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative}}),error=>error.status===400);
  }
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_projects').get().n,0);
  await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,creative:{plan,team:report}}});
  const saved=await queue.getJob('owner',accepted.jobId);
  assert.deepEqual(saved.result.creative.team,{version:1,design:report.design,critique:report.critique,revised:false});
  const stored=JSON.parse(sqlite.prepare('SELECT content FROM studio_versions WHERE project_id=? AND version=1').get(saved.result.creative.projectId).content);
  assert.deepEqual(stored.teamReport,saved.result.creative.team);
  assert.doesNotMatch(JSON.stringify(saved),/not retained/);
  await assert.rejects(queue.getJob('other',job.id),error=>error.status===404);
 });
});
test('video parameters are bounded, request ids bind parameters and completed artifacts bind exactly to the job',async t=>{
 const {queue,sqlite}=fixture(t);
 for(const parameters of [{frames:18},{steps:4},{steps:31},{steps:5.5}])await assert.rejects(queue.enqueue('pablo',next('Vídeo',{kind:'video',parameters})),error=>error.status===400);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM cloud_jobs').get().n,0);
 const input=next('Un amanecer',{kind:'video',parameters:{frames:33,steps:8,width:99999,path:'C:/private'}}),accepted=await queue.enqueue('pablo',input),{job}=await queue.claim(bridge);
 assert.equal(job.kind,'video');assert.deepEqual(job.parameters,{frames:33,steps:8,fps:8,width:480,height:272});
 await assert.rejects(queue.enqueue('pablo',{...input,parameters:{frames:49,steps:8}}),error=>error.status===409);await assert.rejects(queue.enqueue('pablo',{...input,kind:'chat'}),error=>error.status===409);
 for(const video of [undefined,{artifactId:'job-'+'a'.repeat(64)},{artifactId:job.id+'?download=secret'}])await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,video}}),error=>error.status===400);
 assert.equal((await queue.getJob('pablo',job.id)).status,'running');
 const completion={jobId:job.id,leaseToken:job.leaseToken,result:{...result,video:{artifactId:job.id,url:'https://untrusted.invalid/private',path:'C:/private',provider:'fabricated'}}};await queue.complete(completion);await queue.complete(completion);
 const saved=await queue.getJob('pablo',accepted.jobId);assert.deepEqual(saved.result.video,{artifactId:job.id,url:'/api/cloud/artifacts/'+job.id,provider:'Wan 2.1 · ComfyUI local'});assert.doesNotMatch(JSON.stringify(saved),/untrusted|C:\/private|fabricated/);assert.equal((await queue.conversation('pablo',accepted.conversationId)).messages.length,2);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_projects').get().n,0);
});
test('bridge capabilities use a public whitelist and progress is monotonic with bounded stages',async t=>{
 const {queue,sqlite}=fixture(t),secret='never-public';await queue.enqueue('pablo',next());const {job}=await queue.claim(bridge);
 await queue.heartbeat({...bridge,jobId:job.id,leaseToken:job.leaseToken,progress:38.9,stage:'architect',capabilities:{worlds:false,independentModels:99,localRoles:['secret-agent'],gpuMode:'video',secret,token:secret,path:'C:/private',video:{ready:true,openfieldInstalled:true,nativeOpenfieldReady:'true',provider:secret,downloadedBytes:500,totalBytes:999999999999,secret}}});
 const status=await queue.status();assert.deepEqual(status.capabilities,{worlds:true,localRoles:['Arquitecto Qwen','Revisor Qwen'],independentModels:0,video:{ready:true,openfieldInstalled:true,nativeOpenfieldReady:false,provider:'wan21-comfy',downloadedBytes:500,totalBytes:100000000000},gpuMode:'video',processTelemetry:null});assert.doesNotMatch(JSON.stringify(status),/never-public|secret-agent|C:\/private/);
 let saved=await queue.getJob('pablo',job.id);assert.equal(saved.progress,38);assert.equal(saved.stage,'architect');
 await queue.heartbeat({...bridge,jobId:job.id,leaseToken:job.leaseToken,progress:2,stage:'C:/private',capabilities:{video:{downloadedBytes:-3,totalBytes:NaN},gpuMode:'other'}});saved=await queue.getJob('pablo',job.id);assert.equal(saved.progress,38);assert.equal(saved.stage,'architect');
 assert.deepEqual((await queue.status()).capabilities.video,{ready:false,openfieldInstalled:false,nativeOpenfieldReady:false,provider:'wan21-comfy',downloadedBytes:0,totalBytes:0});
 await queue.heartbeat({...bridge,jobId:job.id,leaseToken:job.leaseToken,progress:999,stage:'encoding'});assert.equal((await queue.getJob('pablo',job.id)).progress,99);
 assert.doesNotMatch(sqlite.prepare('SELECT capabilities FROM cloud_bridge').get().capabilities,/never-public|C:\/private/);
});

test('LOR completion stores a measured refutation exactly once, strips private payload and keeps owner isolation',async t=>{
 const {queue,sqlite}=fixture(t),accepted=await queue.enqueue('pablo',next('Reproduce el ensayo LOR',{kind:'lor'})),{job}=await queue.claim(bridge);
 assert.equal(job.kind,'lor');assert.deepEqual(job.parameters,{});
 const measured={verdict:'REFUTED',baseline:2/3,score:.6,delta:.6-2/3,negativeControlDelta:0,synthetic:true};
 for(const lor of [undefined,{...measured,verdict:'NEW_PHYSICS'},{...measured,baseline:NaN},{...measured,score:Infinity},{...measured,delta:undefined},{...measured,negativeControlDelta:undefined},{...measured,synthetic:false}])await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,lor}}),error=>error.status===400);
 assert.equal((await queue.getJob('pablo',job.id)).status,'running');assert.equal((await queue.conversation('pablo',accepted.conversationId)).messages.length,1);
 const completion={jobId:job.id,leaseToken:job.leaseToken,result:{...result,lor:{...measured,prompt:'private memory',token:'private-token',path:'C:/private',code:'do not execute'}}};
 await queue.complete(completion);await queue.complete(completion);
 const saved=await queue.getJob('pablo',job.id);assert.equal(saved.status,'completed');assert.deepEqual(saved.result.lor,measured);assert.match(saved.result.answer,/REFUTED/);assert.match(saved.result.answer,/sin cambiar los pesos/);assert.doesNotMatch(JSON.stringify(saved),/private memory|private-token|C:\/private|do not execute/);
 assert.equal((await queue.conversation('pablo',accepted.conversationId)).messages.length,2);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM studio_projects').get().n,0);await assert.rejects(queue.getJob('otro',job.id),error=>error.status===404);
});

test('process telemetry is independently whitelisted before persistence and cannot invent weight learning',async t=>{
 const {queue,sqlite}=fixture(t);await queue.heartbeat({...bridge,capabilities:{processTelemetry:{at:'2026-10-31T12:00:00Z',processes:[{id:'research',room:'private-room',label:'private prompt',state:'running',phase:'observe',counters:{observations:17,trials:NaN},token:'private-token'},{id:'unknown',state:'running'}],core:{generation:2,attempts:8,accepted:2,rejected:6,version:'candidate-2',qwenWeightsChanged:true,code:'private-code'},lor:{verdict:'REFUTED',baseline:.7,score:.6,delta:-.1,negativeControlDelta:0},path:'C:/private'}}});
 const status=await queue.status(),telemetry=status.capabilities.processTelemetry;
 assert.equal(telemetry.processes.length,1);assert.equal(telemetry.processes[0].label,'Observación de fuentes');assert.equal(telemetry.processes[0].room,'mind');assert.deepEqual(telemetry.processes[0].counters,{observations:17});assert.equal(telemetry.core.generation,2);assert.equal(telemetry.core.qwenWeightsChanged,false);assert.equal(telemetry.core.method,'StrategyPolicy');assert.equal(telemetry.lor.verdict,'REFUTED');
 assert.doesNotMatch(sqlite.prepare('SELECT capabilities FROM cloud_bridge').get().capabilities,/private-room|private prompt|private-token|private-code|C:\/private/);
});


test('owner-scoped queue persists and verifies a genuine executed-check journal',async t=>{
 const {buildLiaHypothesisLedger}=await import('../../../continuous/lia-hypothesis-ledger.mjs');
 const {journalLiaExecutedChecks}=await import('../../../continuous/lia-execution-journal.mjs');
 const {queue}=fixture(t);
 const accepted=await queue.enqueue('owner',next('Check citations'));
 const {job}=await queue.claim(bridge);
 const hypotheses=buildLiaHypothesisLedger([{id:'citation-check',claim:'All detected citation labels refer to available sources',origin:'tool',status:'supported',evidence:[{type:'tool-output',reference:'chat:citation-audit',verified:true}],revisionOf:null,conclusion:'No unknown labels detected'}]);
 const journal=journalLiaExecutedChecks(hypotheses,{timestamp:'2026-11-16T14:00:00Z'});
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,liaHypotheses:hypotheses,liaTransitionJournal:journal}});
 const execution=await queue.conversationExecutionEvents('owner',accepted.conversationId);
 assert.equal(execution.events.length,1);
 assert.equal(execution.events[0].transitionJournal[0].integrityVerifiedInCloud,true);
 assert.equal(execution.events[0].hypotheses[0].status,'supported');
 await assert.rejects(queue.conversationExecutionEvents('other-user',accepted.conversationId));
});
test('cloud rejects tampered executed-check journals without completing the job',async t=>{
 const {buildLiaHypothesisLedger}=await import('../../../continuous/lia-hypothesis-ledger.mjs');
 const {journalLiaExecutedChecks}=await import('../../../continuous/lia-execution-journal.mjs');
 const {queue}=fixture(t);
 await queue.enqueue('owner',next('Check citations'));
 const {job}=await queue.claim(bridge);
 const hypotheses=buildLiaHypothesisLedger([{id:'citation-check',claim:'All detected citation labels refer to available sources',origin:'tool',status:'refuted',evidence:[{type:'tool-output',reference:'chat:citation-audit',verified:true}],revisionOf:null,conclusion:'Unknown labels'}]);
 const journal=journalLiaExecutedChecks(hypotheses,{timestamp:'2026-11-16T14:00:00Z'});
 await assert.rejects(queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{...result,liaHypotheses:hypotheses,liaTransitionJournal:[{...journal[0],hash:'0'.repeat(64)}]}}),/cadena de auditoría/);
});
