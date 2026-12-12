import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import {createCloudQueue} from '../cloud/queue.mjs';
import {contrastPrompt,parseContrast,researchContrast,startResearchContrast} from './contrast.ts';

const source={id:'a'.repeat(64),title:'Fuente',text:'Este extracto contiene una afirmación que debe comprobarse con cuidado.',url:'https://example.org/',hash:'a'.repeat(64)};
const valid=()=>({claims:[{text:'Una afirmación provisional',assessment:'supports',citations:[{sourceId:source.id,quote:'una afirmación que debe comprobarse'}]}],unknowns:['Falta una fuente independiente.']});
test('only literal citations from supplied excerpts can appear in a provisional contrast',()=>{
 assert.ok(parseContrast(JSON.stringify(valid()),[source]));
 for(const change of [
  x=>{x.claims[0].citations[0].quote='una cita que no figura en el extracto';},
  x=>{x.claims[0].citations[0].sourceId='inventado';},
  x=>{x.claims[0].citations[0].quote='breve';},
  x=>{x.claims[0].assessment='verified';},
  x=>{x.unknowns=[];},
 ]){const value=valid();change(value);assert.equal(parseContrast(JSON.stringify(value),[source]),null);}
 assert.equal(parseContrast('not json',[source]),null);
 assert.throws(()=>contrastPrompt({run:{question:'Q'},sources:[],missingSources:0}));
 assert.throws(()=>contrastPrompt({run:{question:'Q'},sources:[source],missingSources:1}));
 const large={...source,text:'\u0000"\\'.repeat(2000),title:'"'.repeat(2000)};
 assert.ok(contrastPrompt({run:{question:'"'.repeat(500)},sources:[large,large,large],missingSources:0}).length<=6000);
});

test('contrast persists one request per run, recovers retries, and checks completed citations',async t=>{
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 for(const file of readdirSync(new URL('../../drizzle/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../../drizzle/'+file,import.meta.url),'utf8'));
 const db={prepare(sql){let params=[];const item={bind(...values){params=values;return item;},async first(){return sqlite.prepare(sql).get(...params)||null;},async all(){return {results:sqlite.prepare(sql).all(...params)};},async run(){return {meta:sqlite.prepare(sql).run(...params)};},execute(){return sqlite.prepare(sql).run(...params);}};return item;},async batch(statements){sqlite.exec('BEGIN');try{const result=statements.map(s=>s.execute());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const id=crypto.randomUUID(),run={id,question:'¿Qué se sabe?'},dossier={run,sources:[source],missingSources:0};
 sqlite.prepare('INSERT INTO research_runs(id,request_id,status,content,created_at) VALUES(?,?,?,?,?)').run(id,'run-request','Sin novedad',JSON.stringify(run),'2026');
 const queue=createCloudQueue(db),owner='owner',bridge={agentId:'pc',modelName:'Qwen local'};
 const first=await startResearchContrast(dossier,owner,queue,db,false);assert.equal(first.status,'queued');
 const saved=JSON.parse(sqlite.prepare('SELECT content FROM research_runs WHERE id=?').get(id).content);
 const restored={...dossier,run:saved};
 assert.equal((await startResearchContrast(restored,owner,queue,db,false)).jobId,first.jobId);
 const {job}=await queue.claim(bridge);assert.equal(job.id,first.jobId);assert.equal(job.kind,'research');assert.equal(job.internet,false);
 const invalid=valid();invalid.claims[0].citations[0].quote='inventado y sin relación con el texto';
 await queue.complete({jobId:job.id,leaseToken:job.leaseToken,result:{answer:JSON.stringify(invalid),model:'atlas-local',modelName:'Qwen local'}});
 assert.equal((await researchContrast(restored,owner,queue)).status,'invalid');
 const retry=await startResearchContrast(restored,owner,queue,db,true);assert.notEqual(retry.jobId,first.jobId);
 const claimed=await queue.claim(bridge);await queue.complete({jobId:claimed.job.id,leaseToken:claimed.job.leaseToken,result:{answer:JSON.stringify(valid()),model:'atlas-local',modelName:'Qwen local'}});
 const completed=await researchContrast(restored,owner,queue);assert.equal(completed.status,'completed');assert.deepEqual(completed.result,valid());
 await assert.rejects(startResearchContrast(restored,owner,queue,db,true),/no admite/);
 assert.equal((await researchContrast(restored,'otro',queue)).status,'missing');
 const otherId=crypto.randomUUID(),otherRun={id:otherId,question:'¿Qué se sabe?'};
 sqlite.prepare('INSERT INTO research_runs(id,request_id,status,content,created_at) VALUES(?,?,?,?,?)').run(otherId,'other-request','Sin novedad',JSON.stringify(otherRun),'2026');
 let release,entered;const gate=new Promise(resolve=>release=resolve),started=new Promise(resolve=>entered=resolve);
 let calls=0;const slowQueue={...queue,enqueue:async(...args)=>{calls++;entered();await gate;return queue.enqueue(...args);}};
 const firstConcurrent=startResearchContrast({run:{...otherRun},sources:[source],missingSources:0},owner,slowQueue,db,false);await started;
 const secondConcurrent=await startResearchContrast({run:{...otherRun},sources:[source],missingSources:0},owner,slowQueue,db,false);
 assert.equal(secondConcurrent.status,'enqueuing');release();const startedJob=await firstConcurrent;
 assert.equal(secondConcurrent.jobId,startedJob.jobId);assert.equal(calls,1);
});
