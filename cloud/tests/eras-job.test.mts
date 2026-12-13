import test from 'node:test';
import assert from 'node:assert/strict';
import {ERAS_BUILDERS,erasJobRequest,type ErasBuilder} from '../lib/studio/eras-job.ts';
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
