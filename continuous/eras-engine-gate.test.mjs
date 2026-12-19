import test from 'node:test';import assert from 'node:assert/strict';import {evaluateEngineTrial as evaluate} from './eras-engine-gate.mjs';
// Synthetic inputs test only gate logic, not GPU performance.
const base={revision:'base',scene:'fixture',route:'route',environment:'test',run:'one',framesMs:Array(120).fill(20)};const candidate={...base,revision:'next',run:'two',framesMs:Array(120).fill(18)};const checks={revision:'next',render:true,navigation:true,historicalLabels:true,rollback:true};
test('mejora abre revision sin promocion',()=>{const r=evaluate('performance',base,candidate,checks);assert.equal(r.status,'eligible_for_review');assert.equal(r.promoted,false);});
test('regresion de procedencia rechazada',()=>assert.equal(evaluate('performance',base,candidate,{...checks,historicalLabels:false}).status,'rejected'));
test('entorno diferente inconcluso',()=>assert.equal(evaluate('performance',base,{...candidate,environment:'other'},checks).reason,'unmatched_runs'));
test('medidas ausentes y checks caducados',()=>{assert.equal(evaluate('performance',base,{...candidate,framesMs:Array(120)},checks).reason,'missing_measurements');assert.equal(evaluate('performance',base,candidate,{...checks,revision:'base'}).reason,'missing_checks');});
test('p95 detecta fotogramas lentos',()=>assert.equal(evaluate('performance',base,{...candidate,framesMs:[...Array(110).fill(10),...Array(10).fill(30)]},checks).reason,'frame_time_regression'));
test('tiempos no prueban mejora visual',()=>assert.equal(evaluate('materials',base,candidate,checks).status,'inconclusive'));
