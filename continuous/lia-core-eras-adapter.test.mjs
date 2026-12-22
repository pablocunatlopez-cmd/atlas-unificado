import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiaCore,createLiaCoreHost,projectErasCognitiveWorld} from './lia-core-world.mjs';
import {cognitiveWorldToErasScene} from './lia-core-eras-adapter.mjs';
import {validateErasRenderSnapshot} from './eras-render-preflight.mjs';

const catalog=[{id:'memoria',room:'biblioteca',status:'experimental'},{id:'creacion',room:'taller',status:'simulada'},{id:'verificacion',room:'tribunal',status:'no_implementada'}];
const projection=()=>projectErasCognitiveWorld(createLiaCore({owner:'usuario1',capabilities:catalog}),{owner:'usuario1'});
const build=()=>cognitiveWorldToErasScene(projection());
test('produce snapshot valido, estable e inmutable para preflight real',()=>{
 const a=build();assert.deepEqual(a,build());
 assert.deepEqual(validateErasRenderSnapshot(a.snapshot,{validateReferences:()=>({valid:true,missing:[]})}),{valid:true,nodeCount:3});
 assert.equal(a.inventory[0].status,'experimental');
 assert.deepEqual(a.inventory.map(item=>item.nodeId),a.snapshot.nodes.map(node=>node.id));
 assert.equal(a.inventory.find(item=>item.nodeId===a.snapshot.nodes[0].id).id,'memoria');
 assert.ok(!('status' in a.snapshot.nodes[0]));
 assert.throws(()=>{a.snapshot.nodes[0].position[0]=100;},TypeError);
 assert.ok(!JSON.stringify(a).includes('usuario1'));
});
test('rechaza proyecciones y nodos malformados',()=>{
 const p=projection();
 for(const bad of [
  {...p,markers:[p.markers[0],p.markers[0]]},
  {...p,markers:[{...p.markers[0],status:'magico'}]},
  {...p,markers:[{...p.markers[0],id:'a'.repeat(61)}]},
  {...p,rooms:['taller']},
  {...p,events:null},
  {...p,revision:1},
  {...p,events:[{id:'a',seq:1,capabilityId:'memoria',status:'experimental',knowledgeLabel:'HECHO'}]},
 ])assert.throws(()=>cognitiveWorldToErasScene(bad));
});

test('conserva la ficha de capacidad solo como inventario de ERAS',()=>{
 const p=structuredClone(projection());
 p.markers[0].functionName='Conservar memoria';
 p.markers[0].toolId='memory_store';
 p.markers[0].permissions=['memory_read'];
 p.markers[0].evidenceIds=['prueba1'];
 p.markers[0].lastCheckedAt=1000;
 p.markers[0].limitations=['Solo datos autorizados'];
 const result=cognitiveWorldToErasScene(p);
 assert.deepEqual(result.inventory[0],{
  id:'memoria',nodeId:'cap_memoria',room:'biblioteca',status:'experimental',
  functionName:'Conservar memoria',toolId:'memory_store',
  permissions:['memory_read'],evidenceIds:['prueba1'],
  lastCheckedAt:1000,limitations:['Solo datos autorizados']
 });
 assert.ok(!('functionName' in result.snapshot.nodes[0]));
 assert.throws(()=>cognitiveWorldToErasScene({...p,markers:p.markers.map((m,i)=>i===0?{...m,permissions:['bad tool']}:m)}),/invalid_marker/);
 assert.throws(()=>cognitiveWorldToErasScene({...p,markers:p.markers.map((m,i)=>i===0?{...m,lastCheckedAt:-1}:m)}),/invalid_marker/);
});

test('rechaza huecos de metadatos y salas en la frontera del renderer',()=>{
 const p=projection();
 for(const key of ['permissions','evidenceIds','limitations']){
  for(const value of [Array(1),['valid',,'valid'],[undefined],[null]]){
   assert.throws(()=>cognitiveWorldToErasScene({...p,markers:p.markers.map((m,i)=>i===0?{...m,[key]:value}:m)}),/invalid_marker/,key);
  }
 }
 const rooms=[...p.rooms];delete rooms[1];
 assert.throws(()=>cognitiveWorldToErasScene({...p,rooms}),/invalid_projection/);
});

test('la proyeccion no congela los datos del llamante, ni comparte sus listas',()=>{
 const p=structuredClone(projection());
 p.markers[0].permissions=['memory_read'];
 p.markers[0].evidenceIds=['prueba1'];
 p.markers[0].limitations=['Solo datos autorizados'];
 const result=cognitiveWorldToErasScene(p);
 for(const key of ['permissions','evidenceIds','limitations']){
  assert.notEqual(result.inventory[0][key],p.markers[0][key]);
  assert.ok(Object.isFrozen(result.inventory[0][key]));
  p.markers[0][key].push('otra');
  assert.equal(result.inventory[0][key].length,1);
 }
});

test('los estados visuales deben coincidir con el ultimo evento de la capacidad',()=>{
 const p=structuredClone(projection());
 const event={id:'evento1',seq:1,capabilityId:'memoria',status:'simulada',knowledgeLabel:'HIPOTESIS'};
 assert.throws(()=>cognitiveWorldToErasScene({...p,revision:1,events:[event]}),/invalid_projection/);
 assert.throws(()=>cognitiveWorldToErasScene({...p,markers:p.markers.map((m,i)=>i===0?{...m,status:'operativa'}:m)}),/invalid_projection/);
 p.markers[0].status='simulada';
 const valid=cognitiveWorldToErasScene({...p,revision:1,events:[event]});
 assert.equal(valid.inventory[0].status,'simulada');
});

test('del host confiable a ERAS: evidencia, caducidad y aislamiento sin alterar el snapshot',()=>{
 let time=1000;
 const host=createLiaCoreHost({now:()=>time,maxHeartbeatAgeMs:100,verifyEvidence:event=>event.owner==='usuario1'&&event.capabilityId==='memoria'&&event.evidenceId==='prueba1'});
 const core=host.createCore({owner:'usuario1',capabilities:catalog,events:[
  {id:'evento1',seq:1,capabilityId:'memoria',status:'operativa',knowledgeLabel:'HECHO',source:'verified_test',owner:'usuario1',evidenceId:'prueba1'},
  {id:'evento2',seq:2,capabilityId:'creacion',status:'experimental',knowledgeLabel:'DESCONOCIDO',source:'heartbeat',owner:'usuario1',observedAt:1000}
 ]});
 const scene=()=>cognitiveWorldToErasScene(projectErasCognitiveWorld(core,{owner:'usuario1'}));
 const first=scene();
 assert.equal(first.inventory.find(x=>x.id==='memoria').status,'operativa');
 assert.equal(first.inventory.find(x=>x.id==='creacion').status,'experimental');
 time=1101;
 const expired=scene();
 assert.equal(expired.inventory.find(x=>x.id==='creacion').status,'desconocida');
 assert.deepEqual(expired.snapshot,first.snapshot);
 assert.equal(expired.revision,first.revision);
 assert.equal(validateErasRenderSnapshot(expired.snapshot,{validateReferences:()=>({valid:true,missing:[]})}).valid,true);
 assert.throws(()=>projectErasCognitiveWorld(core,{owner:'usuario2'}),/invalid_projection/);
 assert.ok(!JSON.stringify(expired).includes('usuario1'));
});
