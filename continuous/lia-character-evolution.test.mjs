import test from 'node:test';
import assert from 'node:assert/strict';
import {liaCharacterForest,proposeLiaCharacterSpiral,reviseLiaCharacterSpiral,exportLiaCharacterSpiral} from './lia-character-evolution.mjs';
const catalog=liaCharacterForest();
const char=catalog.find(c=>c.id==='mind-desk');
const request={characterId:char.id,branchId:char.branches[0].id,id:'test-1',time:1000};
test('18 functional character trees and 6 decorative residents preserve canonical IDs and process bindings',()=>{
 assert.equal(catalog.length,24);
 assert.equal(catalog.filter(x=>x.branches.length>0).length,18);
 assert.ok(catalog.filter(x=>x.cosmetic).every(x=>x.branches.length===0));
 assert.ok(catalog.every(x=>x.independentModel===false));
 assert.ok(catalog.flatMap(x=>x.branches).every(x=>x.state==='candidate'&&!x.evidenceVerified&&!x.installed));
 assert.throws(()=>char.branches.push({}),TypeError);
});
test('a branch produces a bounded code proposal, not authority to execute',()=>{
 const p=proposeLiaCharacterSpiral({...request,targets:['arbitrary'],model:'injected',autoPromote:true,executionAuthorized:true});
 assert.equal(p.character,'mind-desk');assert.equal(p.model,char.branches[0].model);
 assert.ok(p.targets.includes('continuous/neural-hybrid-retrieval.mjs'));
 assert.equal(p.autoPromote,false);assert.equal(p.executionAuthorized,false);
 assert.equal(p.roles.counterweight,'refutation-candidate');assert.equal(p.roles.unexpected,'suceso');
 assert.equal(p.events[0].status,'user-supplied-unverified');
 assert.throws(()=>proposeLiaCharacterSpiral({...request,branchId:'unknown'}));
 assert.throws(()=>proposeLiaCharacterSpiral({...request,characterId:'cinema-audience-1'}));
});
test('unexpected events create new tangents and keep hypotheses append-only',()=>{
 const p=proposeLiaCharacterSpiral(request);
 const q=reviseLiaCharacterSpiral(p,{id:'test-2',time:1010,unexpected:'Recall cae en un subconjunto reservado'});
 assert.equal(p.events.length,1);assert.equal(q.events.length,2);
 assert.equal(q.events[1].revisionOf,'test-1');
 assert.equal(exportLiaCharacterSpiral(q).timeline.tangents[0].dt,10);
 assert.equal(q.state,'proposed');assert.equal(q.executionAuthorized,false);
 assert.throws(()=>reviseLiaCharacterSpiral(q,{id:'test-2',time:1020,unexpected:'duplicado'}));
 assert.throws(()=>reviseLiaCharacterSpiral(q,{id:'test-3',time:1000,unexpected:'retroceso'}));
 assert.throws(()=>exportLiaCharacterSpiral({...q,executionAuthorized:true}));
});
