import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiaCore,createLiaCoreHost,projectErasCognitiveWorld,requestCapability} from './lia-core-world.mjs';

const capabilities=[{id:'memoria',room:'biblioteca',status:'experimental'},{id:'motor',room:'taller',status:'simulada'}];
const event={id:'evento1',seq:7,capabilityId:'memoria',status:'experimental',knowledgeLabel:'DESCONOCIDO',source:'heartbeat',owner:'usuario1',observedAt:1000};
const input=(events=[])=>({owner:'usuario1',capabilities,events});
const project=core=>projectErasCognitiveWorld(core,{owner:'usuario1'});

test('solo un verificador servidor vinculado acepta evidencia operativa',()=>{
 const claim={...event,source:'verified_test',status:'operativa',evidenceId:'prueba1'};
 assert.throws(()=>createLiaCore(input([claim])),/unverified/);
 assert.throws(()=>createLiaCore(input([{...claim,verified:true}])),/unverified/);
 assert.throws(()=>createLiaCore(input([{...event,status:'operativa'}])));
 assert.throws(()=>createLiaCore(input([]).capabilities));
 assert.throws(()=>createLiaCore({...input(),capabilities:[{...capabilities[0],status:'operativa'}]}));
 const host=createLiaCoreHost({now:()=>1000,verifyEvidence:e=>e.owner==='usuario1'&&e.capabilityId==='memoria'&&e.seq===7&&e.evidenceId==='prueba1'});
 const core=host.createCore(input([claim]));
 assert.equal(project(core).markers[0].status,'operativa');
 assert.deepEqual(requestCapability(core,{owner:'usuario1',capabilityId:'memoria',approved:true}),{allowed:false,executed:false,reason:'not_authorized_or_unavailable'});
 assert.throws(()=>host.createCore(input([{...claim,seq:8}])),/unverified/);
 assert.throws(()=>host.createCore(input([{...claim,source:'heartbeat'}])),/unverified/);
 assert.throws(()=>createLiaCoreHost({now:()=>1000,verifyEvidence:()=>Promise.resolve(true)}).createCore(input([claim])),/unverified/);
});

test('ambito de propietario impide fuga de marcadores y eventos',()=>{
 const host=createLiaCoreHost({now:()=>1000});
 const core=host.createCore(input([{...event,status:'simulada'}]));
 assert.equal(project(core).markers[0].status,'simulada');
 assert.throws(()=>projectErasCognitiveWorld(core,{owner:'usuario2'}),/invalid_projection/);
 assert.throws(()=>host.createCore({...input([event]),owner:'usuario2'}),/invalid_event/);
 const other=host.createCore({owner:'usuario2',capabilities});
 assert.equal(projectErasCognitiveWorld(other,{owner:'usuario2'}).markers[0].status,'experimental');
 assert.deepEqual(projectErasCognitiveWorld(other,{owner:'usuario2'}).events,[]);
 assert.throws(()=>requestCapability(core,{owner:'usuario2',capabilityId:'memoria'}));
 assert.throws(()=>projectErasCognitiveWorld({revision:7},{owner:'usuario1'}));
});

test('heartbeat caduca y reloj atrasado o fecha futura falla de forma segura',()=>{
 let time=1000;
 const host=createLiaCoreHost({now:()=>time,maxHeartbeatAgeMs:100});
 const core=host.createCore(input([event]));
 assert.equal(project(core).markers[0].status,'experimental');
 time=1100;assert.equal(project(core).markers[0].status,'experimental');
 time=1101;assert.equal(project(core).markers[0].status,'desconocida');
 assert.equal(project(core).events[0].status,'desconocida');
 time=999;assert.equal(project(core).markers[0].status,'desconocida');
 assert.throws(()=>host.createCore(input([event])),/invalid_event/);
 assert.throws(()=>host.createCore(input([{...event,observedAt:undefined}])),/invalid_event/);
});

test('revisiones reflejan secuencias estables, no cantidad de eventos',()=>{
 const host=createLiaCoreHost({now:()=>1000});
 assert.equal(host.createCore(input()).revision,0);
 assert.equal(host.createCore(input([event])).revision,7);
 const next={...event,id:'evento2',seq:42};
 assert.equal(host.createCore(input([event,next])).revision,42);
 assert.equal(host.createCore(input([next])).revision,42);
 assert.throws(()=>host.createCore(input([event,{...next,seq:7}])));
 assert.throws(()=>host.createCore(input([event,{...next,id:event.id}])));
 assert.throws(()=>host.createCore({...input(),capabilities:[...capabilities,capabilities[0]]}));
 assert.throws(()=>host.createCore({...input(),capabilities:[{...capabilities[0],room:'otra'}]}));
 assert.throws(()=>host.createCore({...input(),capabilities:[{...capabilities[0],id:'a'.repeat(61)}]}));
});

test('copia entradas y congela resultados anidados',()=>{
 const caps=structuredClone(capabilities),e={...event};
 const host=createLiaCoreHost({now:()=>1000});
 const core=host.createCore({owner:'usuario1',capabilities:caps,events:[e]});
 caps[0].room='taller';e.status='operativa';
 const p=project(core);
 assert.equal(p.markers[0].room,'biblioteca');
 assert.equal(p.markers[0].status,'experimental');
 assert.throws(()=>{p.markers[0].status='operativa';},TypeError);
 assert.throws(()=>{p.events.push({});},TypeError);
 assert.throws(()=>{core.revision=999;},TypeError);
 assert.ok(!JSON.stringify(p).includes('owner'));
 assert.ok(!JSON.stringify(p).includes('source'));
});

test('registra ficha verificable de capacidades sin declarar operativas',()=>{
 const catalog=[{
  id:'memoria',
  room:'biblioteca',
  status:'experimental',
  functionName:'Conservar observaciones autorizadas',
  toolId:'memory_store',
  permissions:['memory_read','memory_write'],
  evidenceIds:['evidencia1'],
  lastCheckedAt:900,
  limitations:['Retencion limitada al usuario']
 }];
 const host=createLiaCoreHost({now:()=>1000});
 const core=host.createCore({owner:'usuario1',capabilities:catalog});
 const p=project(core);
 assert.deepEqual(p.markers[0],{
  id:'memoria',room:'biblioteca',status:'experimental',
  functionName:'Conservar observaciones autorizadas',toolId:'memory_store',
  permissions:['memory_read','memory_write'],evidenceIds:['evidencia1'],
  lastCheckedAt:900,limitations:['Retencion limitada al usuario']
 });
 assert.throws(()=>host.createCore({owner:'usuario1',capabilities:[{...catalog[0],toolId:'bad tool'}]}),/invalid_capability/);
 assert.throws(()=>host.createCore({owner:'usuario1',capabilities:[{...catalog[0],permissions:['bad tool']}]}),/invalid_capability/);
 assert.throws(()=>host.createCore({owner:'usuario1',capabilities:[{...catalog[0],limitations:['']}]}),/invalid_capability/);
 assert.throws(()=>host.createCore({owner:'usuario1',capabilities:[{...catalog[0],lastCheckedAt:-1}]}),/invalid_capability/);
 catalog[0].functionName='Modificado fuera';
 assert.equal(project(core).markers[0].functionName,'Conservar observaciones autorizadas');
});

test('rechaza huecos y entradas indefinidas en los metadatos de capacidades',()=>{
 const host=createLiaCoreHost({now:()=>1000});
 const capability=capabilities[0];
 for(const key of ['permissions','evidenceIds','limitations']){
  for(const value of [Array(1),['valid',,'valid'],[undefined],[null]]){
   assert.throws(()=>host.createCore({owner:'usuario1',capabilities:[{...capability,[key]:value}]}),/invalid_capability/,key);
  }
  const sparse=['valid','valid'];delete sparse[0];
  assert.throws(()=>host.createCore({owner:'usuario1',capabilities:[{...capability,[key]:sparse}]}),/invalid_capability/,key);
  const projected=project(host.createCore({owner:'usuario1',capabilities:[{...capability,[key]:['valid']}]}));
  assert.deepEqual(projected.markers[0][key],['valid']);
 }
});
