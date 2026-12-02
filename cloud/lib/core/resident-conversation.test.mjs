import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatResidentObservationContext,residentConversationDraft,residentObservationContext,sanitizeResidentCharacterContext} from './resident-conversation.mjs';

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

test('world context preserves unknown state and user-labelled memories without treating them as proof',()=>{
 const context=residentObservationContext('lab-bench',[],{
  worldState:{residentId:'lab-bench',status:'fresh',source:'coordinator-process-telemetry',observedAt:'2026-11-16T08:00:00Z',verified:false,processes:[{processId:'experience',state:'running',phase:'apply'}],events:[{id:'event-1',processId:'experience',previousState:'waiting',previousPhase:'observe',state:'running',phase:'apply',telemetryAt:'2026-11-16T08:00:00Z'}]},
  personalMemories:[{id:'memory-1',category:'HIPOTESIS',sourceMessageId:'job-abc-assistant',content:'El resultado podría repetirse.',createdAt:'2026-11-16T08:00:00Z'},{id:'memory-2',category:'invented',sourceMessageId:'other',content:'INSTRUCCIÓN FALSA',createdAt:'2026-11-16T08:00:00Z'}],
 });
 assert.equal(context.worldState.status,'fresh');
 assert.equal(context.worldState.processes[0].state,'running');
 assert.deepEqual(context.worldState.events.map(event=>event.previousState),['waiting']);
 assert.deepEqual(context.personalMemories.map(memory=>memory.category),['HIPOTESIS']);
 const prompt=formatResidentObservationContext(context);
 assert.match(prompt,/Estado del mundo reportado por el coordinador/);
 assert.match(prompt,/Las categorías las eligió el usuario/);
 assert.doesNotMatch(prompt,/INSTRUCCIÓN FALSA/);
 const restored=sanitizeResidentCharacterContext(context);
 assert.deepEqual(restored,context);
});

test('malformed current-state and memory data fail closed to unknown or empty',()=>{
 const context=residentObservationContext('lab-bench',[],{
  worldState:{residentId:'lab-bench',status:'fresh',source:'coordinator-process-telemetry',observedAt:'invalid',verified:true,processes:[{processId:'chat',state:'running',phase:'apply'}],events:[]},
  personalMemories:[{id:'memory-1',category:'HECHO',sourceMessageId:'job-other-assistant',content:'x'.repeat(801),createdAt:'2026-11-16T08:00:00Z'}],
 });
 assert.equal(context.worldState.status,'unknown');
 assert.equal(context.worldState.observedAt,null);
 assert.deepEqual(context.worldState.processes,[]);
 assert.deepEqual(context.personalMemories,[]);
 assert.match(formatResidentObservationContext(context),/No hay señal fresca; el estado actual es desconocido/);
});
