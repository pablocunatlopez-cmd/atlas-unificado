import test from 'node:test';
import assert from 'node:assert/strict';
import { LIA_EXPANDED_PERSPECTIVES, validateLiaPerspectiveCatalog, planLiaPerspectives } from './lia-expanded-perspectives.mjs';
test('catalogo ampliado conserva identificadores unicos y limites', () => {
 assert.equal(validateLiaPerspectiveCatalog(),true);
 assert.equal(LIA_EXPANDED_PERSPECTIVES.length,56);
 assert.ok(LIA_EXPANDED_PERSPECTIVES.every(p=>p.independiente===false&&p.ejecutaHerramientas===false));
});
test('seleccion incluye contrapesos',()=>{
 assert.deepEqual(planLiaPerspectives(['pearl','faraday']).map(p=>p.id),['pearl','galileo','faraday','vera']);
});
test('rechaza ids desconocidos, limites y duplicados',()=>{
 assert.throws(()=>planLiaPerspectives(['inventado']));
 assert.throws(()=>planLiaPerspectives(['pearl','faraday'],2));
 assert.throws(()=>validateLiaPerspectiveCatalog([LIA_EXPANDED_PERSPECTIVES[0],LIA_EXPANDED_PERSPECTIVES[0]]));
});
