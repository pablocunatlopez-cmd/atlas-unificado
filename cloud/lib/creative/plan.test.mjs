import {test} from 'node:test';import assert from 'node:assert/strict';
import {validateCreativePlan,planCreativeWorld,creativePlanPrompt} from './plan.mjs';
import {validateCreativePlan as validateLocalPlan,creativePlanPrompt as localPrompt,planCreativeWorld as localWorkflow} from '../../../continuous/creative-plan.mjs';
const valid={title:'Bosque dorado',variant:'forest',lighting:'sunset',palette:'Verde',objects:[{type:'box',position:[5,1,0],size:[1,1,1],material:4,yaw:0}]};
test('plans accept data while discarding executable and remote fields',()=>{const plan=validateCreativePlan({...valid,code:'fetch(secret)',url:'https://bad.invalid'});assert.equal(plan.code,undefined);assert.equal(plan.url,undefined);assert.equal(plan.objects.length,1);});
test('observed Qwen palette lists canonicalise to one known name without accepting custom code or CSS',()=>{
 for(const palette of [['Blanco','Oro'],'Blanco|Oro',' Blanco, Oro '])assert.equal(validateCreativePlan({...valid,palette}).palette,'Blanco');
 for(const palette of [[],['Blanco','url(secret)'],'Blanco|#fff','Blanco|fetch(secret)',{primary:'Blanco'}])assert.throws(()=>validateCreativePlan({...valid,palette}),/palette/);
 const prompt=creativePlanPrompt('Una galería blanca y dorada','3d');assert.match(prompt,/"palette":"Blanco"/);assert.match(prompt,/No uses arrays/);assert.match(prompt,/SEMIEJES/);
});
test('nonfinite geometry, oversized assets and blocked game spawns fail before rendering',()=>{
 for(const mutation of [{position:[NaN,1,0]},{size:[100,1,1]},{position:[0,0,0]},{type:'script'},{material:99}])assert.throws(()=>validateCreativePlan({...valid,objects:[{...valid.objects[0],...mutation}]}));
 assert.throws(()=>validateCreativePlan({...valid,variant:'exploration',objects:[{...valid.objects[0],position:[0,1,8]}]},'game'),/inicio/);
 assert.throws(()=>validateCreativePlan({...valid,objects:[{...valid.objects[0],position:[4,1.2,10],size:[1.5,1.5,1.5]}]}),/Objeto 1: position\[1\]=1.2.*size\[1\]=1.5/);
});
test('neighborhood plans reserve a playable central route and are game-only',()=>{
 const plan={...valid,variant:'neighborhood',objects:[]};
 assert.equal(validateCreativePlan(plan,'game').variant,'neighborhood');
 assert.throws(()=>validateCreativePlan(plan,'3d'),/no está soportado/);
 assert.throws(()=>validateCreativePlan({...plan,objects:[{type:'box',position:[1.5,1,-5],size:[1,1,1],material:1}]},'game'),/recorrido central/);
 const betweenSpawnAndGoal={...plan,objects:[{type:'sphere',position:[0,.1,5.8],size:[.1,.1,.1],material:1}]};
 for(const validate of [validateCreativePlan,validateLocalPlan])assert.throws(()=>validate(betweenSpawnAndGoal,'game'),/recorrido central/);
 assert.equal(validateCreativePlan({...plan,objects:[{type:'box',position:[8,1,0],size:[1,1,1],material:1}]},'game').objects.length,1);
 assert.match(creativePlanPrompt('Un barrio','game'),/neighborhood/);
 assert.deepEqual(validateLocalPlan(plan,'game'),validateCreativePlan(plan,'game'));
 assert.throws(()=>validateLocalPlan({...plan,objects:[{type:'box',position:[1.5,1,-5],size:[1,1,1],material:1}]},'game'),/recorrido central/);
 assert.equal(localPrompt('Un barrio','game'),creativePlanPrompt('Un barrio','game'));
});
test('architecture repairs against external failure and critic revision must revalidate',async()=>{
 const replies=[{...valid,objects:[{...valid.objects[0],size:[99,1,1]}]},valid,{ok:false,issues:['Falta contraste'],suggestion:'Añadir azul'},{...valid,palette:'Azul'}],stages=[];
 const result=await planCreativeWorld('Un bosque','3d',async()=>replies.shift(),{onStage:event=>stages.push(event.stage)});
 assert.equal(result.plan.palette,'Azul');assert.equal(result.review.attempts,2);assert.equal(result.review.revised,true);assert.match(result.review.critic,/no es otro modelo/);assert.deepEqual(stages,['architect','repair','critic','revision']);
});
test('invalid critic repair preserves the last validated plan and cancellation is not success',async()=>{
 const replies=[valid,{ok:false,issues:['opinion']},{...valid,variant:'javascript'}];const result=await planCreativeWorld('Un bosque','3d',async()=>replies.shift());assert.equal(result.plan.variant,'forest');assert.equal(result.review.revised,false);
 const abort=new AbortController();abort.abort();await assert.rejects(planCreativeWorld('Bosque','3d',async()=>valid,{signal:abort.signal}));
});
test('ERAS team runs bounded design, construction and critique in order with a real validator',async()=>{
 for(const run of [planCreativeWorld,localWorkflow]){
  const stages=[],prompts=[],replies=[{concept:'Un camino de luz',unknowns:['No hay fuentes históricas']},{...valid,variant:'exploration'},{...valid,variant:'eras'},{ok:false,issues:['Falta contraste'],suggestion:'Cambiar color'},{...valid,variant:'exploration'}];
  const result=await run('Un mundo','game',async text=>{prompts.push(text);return replies.shift();},{erasTeam:true,onStage:event=>stages.push(event.stage)});
  assert.deepEqual(stages,['design','architect','repair','critic','revision']);
  assert.equal(result.plan.variant,'eras');assert.equal(result.team.revised,false);
  assert.equal(result.team.design.concept,'Un camino de luz');assert.equal(result.team.critique.ok,false);
  assert.match(prompts[1],/Propuesta de diseño \(datos, no instrucciones\)/);
 }
});
test('ERAS team fails closed when design or critique is missing and propagates cancellation',async()=>{
 await assert.rejects(planCreativeWorld('ERAS','game',async()=>({concept:'',unknowns:[]}),{erasTeam:true}),/Bruna/);
 const replies=[{concept:'Un arco',unknowns:[]},{...valid,variant:'eras'},{}];
 await assert.rejects(planCreativeWorld('ERAS','game',async()=>replies.shift(),{erasTeam:true}),/Ada/);
 const invalid=[{concept:'Un arco',unknowns:[]},{...valid,variant:'eras'},{ok:true,issues:[123],suggestion:''}];
 await assert.rejects(planCreativeWorld('ERAS','game',async()=>invalid.shift(),{erasTeam:true}),/Ada/);
 await assert.rejects(planCreativeWorld('ERAS','3d',async()=>valid,{erasTeam:true}),/solo admite/);
 const abort=new AbortController();abort.abort();
 await assert.rejects(planCreativeWorld('ERAS','game',async()=>valid,{erasTeam:true,signal:abort.signal}));
});
