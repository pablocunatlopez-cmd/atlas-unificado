import test from 'node:test';import assert from 'node:assert/strict';import {replayErasScene} from './eras-world-events.mjs';
const base={id:'eras',revision:0,objects:[{id:'obj',status:'inferido',position:[0,0,0]}]};const e={eventId:'event1',sceneId:'eras',baseRevision:0,operation:'move',objectId:'obj',position:[1,2,3],evidenceRefs:[]};
test('replay determinista no muta la base',()=>{assert.deepEqual(replayErasScene(base,[e]).objects[0].position,[1,2,3]);assert.deepEqual(base.objects[0].position,[0,0,0]);});
test('rechaza revision obsoleta',()=>assert.throws(()=>replayErasScene({...base,revision:1},[e])));
test('rechaza duplicados',()=>assert.throws(()=>replayErasScene(base,[e,{...e,baseRevision:1}])));
test('rechaza coordenadas no finitas',()=>assert.throws(()=>replayErasScene(base,[{...e,position:[Infinity,0,0]}])));
