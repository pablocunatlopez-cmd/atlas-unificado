import test from 'node:test';import assert from 'node:assert/strict';import {createLiaCore,projectErasCognitiveWorld} from './lia-core-world.mjs';import {cognitiveWorldToErasScene} from './lia-core-eras-adapter.mjs';
const catalog=[{id:'memoria',room:'biblioteca',status:'experimental'},{id:'creacion',room:'taller',status:'simulada'},{id:'verificacion',room:'tribunal',status:'no_implementada'}];
const build=()=>cognitiveWorldToErasScene(projectErasCognitiveWorld(createLiaCore({capabilities:catalog}),{owner:'usuario1'}));
test('produce snapshot valido y estable',()=>{const a=build(),b=build();assert.deepEqual(a,b);assert.equal(a.snapshot.nodes.length,3);assert.equal(a.snapshot.schemaVersion,1);});
test('inventario conserva estado fuera de geometria',()=>{const a=build();assert.equal(a.inventory[0].status,'experimental');assert.ok(!('status' in a.snapshot.nodes[0]));});
test('no expone propietario ni eventos privados',()=>{const a=build();assert.ok(!JSON.stringify(a).includes('usuario1'));});
test('rechaza marcadores duplicados o estado inventado',()=>{const p=projectErasCognitiveWorld(createLiaCore({capabilities:catalog}),{owner:'usuario1'});assert.throws(()=>cognitiveWorldToErasScene({...p,markers:[p.markers[0],p.markers[0]]}));assert.throws(()=>cognitiveWorldToErasScene({...p,markers:[{...p.markers[0],status:'magico'}]}));});
