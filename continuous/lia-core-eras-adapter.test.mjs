import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiaCore,projectErasCognitiveWorld} from './lia-core-world.mjs';
import {cognitiveWorldToErasScene} from './lia-core-eras-adapter.mjs';
import {validateErasRenderSnapshot} from './eras-render-preflight.mjs';

const catalog=[{id:'memoria',room:'biblioteca',status:'experimental'},{id:'creacion',room:'taller',status:'simulada'},{id:'verificacion',room:'tribunal',status:'no_implementada'}];
const projection=()=>projectErasCognitiveWorld(createLiaCore({owner:'usuario1',capabilities:catalog}),{owner:'usuario1'});
const build=()=>cognitiveWorldToErasScene(projection());
test('produce snapshot valido, estable e inmutable para preflight real',()=>{
 const a=build();assert.deepEqual(a,build());
 assert.deepEqual(validateErasRenderSnapshot(a.snapshot,{validateReferences:()=>({valid:true,missing:[]})}),{valid:true,nodeCount:3});
 assert.equal(a.inventory[0].status,'experimental');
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
  id:'memoria',room:'biblioteca',status:'experimental',
  functionName:'Conservar memoria',toolId:'memory_store',
  permissions:['memory_read'],evidenceIds:['prueba1'],
  lastCheckedAt:1000,limitations:['Solo datos autorizados']
 });
 assert.ok(!('functionName' in result.snapshot.nodes[0]));
 assert.throws(()=>cognitiveWorldToErasScene({...p,markers:p.markers.map((m,i)=>i===0?{...m,permissions:['bad tool']}:m)}),/invalid_marker/);
 assert.throws(()=>cognitiveWorldToErasScene({...p,markers:p.markers.map((m,i)=>i===0?{...m,lastCheckedAt:-1}:m)}),/invalid_marker/);
});
