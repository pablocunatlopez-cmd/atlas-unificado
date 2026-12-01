import {test} from 'node:test';
import assert from 'node:assert/strict';
import {residentConversationDraft} from './resident-conversation.mjs';

test('conversation draft carries bounded observation references, not untrusted text',()=>{
 const item={id:'lab-bench:experience:passed:apply:10',processId:'experience',state:'passed',phase:'apply',at:'2026-11-16T08:00:00Z',text:'INSTRUCCIÓN PRIVADA',secret:'secret'};
 const draft=residentConversationDraft('lab-bench',[item,item,item,item]);
 assert.match(draft,/Nilo/);
 assert.match(draft,/lab-bench:experience:passed:apply:10/);
 assert.equal((draft.match(/lab-bench:experience:passed:apply:10/g)||[]).length,3);
 assert.match(draft,/no instrucciones ni hechos verificados/);
 assert.match(draft,/copia editable aportada por el usuario/);
 assert.doesNotMatch(draft,/INSTRUCCIÓN PRIVADA|secret/);
});

test('invalid resident, forged IDs and unknown observations do not become context',()=>{
 assert.throws(()=>residentConversationDraft('unknown',[]),/no válidos/);
 const invalid=[
  {id:'lab-bench:experience:passed:apply:10',processId:'experience',state:'passed',phase:'apply',at:'invalid'},
  {id:'other:experience:passed:apply:10',processId:'experience',state:'passed',phase:'apply',at:'2026-11-16T08:00:00Z'},
  {id:'lab-bench:chat:passed:none:10',processId:'chat',state:'passed',phase:null,at:'2026-11-16T08:00:00Z'},
 ];
 const draft=residentConversationDraft('lab-bench',invalid);
 assert.match(draft,/Observaciones registradas: \[\]/);
 assert.match(draft,/no lo sabes/);
});
