import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';
import ts from 'typescript';

test('dossiers recover older runs and linked source versions, including incomplete legacy records',async t=>{
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 sqlite.exec(readFileSync(new URL('../../drizzle/0003_happy_trauma.sql',import.meta.url),'utf8'));
 const db={prepare(sql){let values=[];return {bind(...args){values=args;return this;},async first(){return sqlite.prepare(sql).get(...values)||null;}};}};
 const modules={'cloudflare:workers':{env:{DB:db}},'./storage-sql':{},'./engine':{},'./topics':{},'./web':{},'./repository':{}},exports={};
 const source=ts.transpileModule(readFileSync(new URL('./server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(source,{exports,require(name){if(name in modules)return modules[name];throw Error('Unexpected import: '+name);},JSON,Promise});
 const id='12345678-1234-4234-8234-123456789abc',old='12345678-1234-4234-8234-123456789abd';
 const insertRun=sqlite.prepare('INSERT INTO research_runs(id,request_id,status,content,created_at) VALUES(?,?,?,?,?)');
 const insertSource=sqlite.prepare('INSERT INTO research_sources(id,url,title,hash,content,fetched_at,run_id) VALUES(?,?,?,?,?,?,?)');
 insertSource.run('hash','https://example.org','Source','hash',JSON.stringify({id:'hash',text:'original'}),'2020',old);
 insertRun.run(id,'recent','Sin novedad',JSON.stringify({id,sourceIds:[],referencedSourceIds:['hash','missing']}),'2026');
 insertRun.run(old,'old','Sin novedad',JSON.stringify({id:old,sourceIds:['hash']}),'2020');
 for(let i=0;i<20;i++)insertRun.run(crypto.randomUUID(),'new'+i,'Sin novedad','{}','2027');
 const result=await exports.researchDossier(id);assert.equal(result.run.id,id);assert.equal(result.sources[0].text,'original');assert.equal(result.missingSources,1);
 const legacy=await exports.researchDossier(old);assert.equal(legacy.sources[0].id,'hash');assert.equal(legacy.missingSources,0);
 assert.equal(await exports.researchDossier('not-a-uuid'),null);
 assert.equal(await exports.researchDossier('12345678-1234-4234-8234-123456789abe'),null);
});
