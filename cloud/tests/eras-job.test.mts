import test from 'node:test';
import assert from 'node:assert/strict';
import {ERAS_BUILDERS,erasJobRequest,type ErasBuilder} from '../lib/studio/eras-job.ts';
import {ERAS_EPOCHS,type ErasEpochId} from '../lib/studio/eras-epochs.ts';
import {residentById} from '../public/house/residents.js';

test('ERAS assignments target only existing creative stations and retain the user request',()=>{
 for(const builder of ERAS_BUILDERS){
  assert.ok(residentById(builder.id)?.processIds.includes('creative'));
  const request=erasJobRequest(' Un jardín azul ',builder.id,'request-1');
  assert.equal(request.kind,'game');assert.equal(request.worldResidentId,builder.id);
  assert.equal(request.erasTeam,true);
  assert.equal(request.requestId,'request-1');assert.match(request.message,/escenario eras/);assert.match(request.message,/Un jardín azul$/);
 }
 assert.throws(()=>erasJobRequest(' ','games-desk','id'));
 assert.throws(()=>erasJobRequest('x'.repeat(3001),'games-desk','id'));
 assert.throws(()=>erasJobRequest('Algo','lab-desk' as ErasBuilder,'id'));
});

test('selected temporal context reaches the team with its source and bounded request size',()=>{
 for(const epoch of ERAS_EPOCHS){
  const request=erasJobRequest('x'.repeat(3000),'games-desk','id',epoch.id);
  assert.ok(request.message.includes(epoch.context));
  assert.ok(request.message.includes(epoch.url));
  assert.ok(request.message.length<=4000);
  assert.match(request.message,/no una reconstrucción verificada/);
 }
 assert.doesNotMatch(erasJobRequest('Libre','games-desk','id').message,/Referencia seleccionada/);
 assert.throws(()=>erasJobRequest('Libre','games-desk','id','unknown' as ErasEpochId),/Referencia temporal/);
});
