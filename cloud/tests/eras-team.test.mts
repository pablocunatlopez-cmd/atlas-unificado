import test from 'node:test';
import assert from 'node:assert/strict';
import {ERAS_TEAM} from '../lib/studio/eras-team.ts';
import {residentById} from '../public/house/residents.js';

test('ERAS project roles link only to real non-decorative stations; proposed profiles have no station',()=>{
 assert.equal(new Set(ERAS_TEAM.map(role=>role.id)).size,ERAS_TEAM.length);
 for(const role of ERAS_TEAM){
  assert.ok(role.name&&role.responsibility&&role.deliverable);
  if(role.status!=='puesto existente')assert.equal(role.residentId,undefined);
  else{assert.ok(role.residentId);const resident=residentById(role.residentId);assert.ok(resident);assert.equal(resident.cosmetic,false);}
 }
 assert.equal(ERAS_TEAM.find(role=>role.id==='bruna')?.status,'función Qwen sin avatar');
});
