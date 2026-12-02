import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attachLiaRuntime,liaRuntimeMetadata,LIA_RUNTIME_VERSION} from './lia-runtime.mjs';

test('Lía runtime exposes one canonical identity without claiming consciousness',()=>{
 const meta=liaRuntimeMetadata();
 assert.equal(meta.version,LIA_RUNTIME_VERSION);
 assert.equal(meta.name,'Lía');
 assert.equal(meta.wholeSystem,false);
 assert.equal(meta.system,'Atlas');
 assert.deepEqual(meta.vertices.map(v=>v.component),['Atlas','Ion','Constelación']);
 assert.equal(meta.consciousnessClaim,false);
 assert.equal(meta.autonomousActionClaim,false);
});

test('completed results carry the canonical Lía runtime contract',()=>{
 const result=attachLiaRuntime({answer:'ok',model:'atlas-local'});
 assert.equal(result.answer,'ok');
 assert.equal(result.liaRuntime.name,'Lía');
 assert.equal(result.liaRuntime.vertices[2].meaning,'Lo que no puedo ver o saber');
});
