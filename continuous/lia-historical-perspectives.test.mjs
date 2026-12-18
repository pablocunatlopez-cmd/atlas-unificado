import test from 'node:test';
import assert from 'node:assert/strict';
import { LIA_HISTORICAL_PERSPECTIVES, selectLiaPerspectives } from './lia-historical-perspectives.mjs';
test('identificadores unicos y perfiles declarativos', () => {
  assert.equal(new Set(LIA_HISTORICAL_PERSPECTIVES.map(p => p.id)).size, LIA_HISTORICAL_PERSPECTIVES.length);
  assert.ok(LIA_HISTORICAL_PERSPECTIVES.length >= 30);
  for (const p of LIA_HISTORICAL_PERSPECTIVES) {
    assert.equal(p.independiente, false);
    assert.equal(p.ejecutaHerramientas, false);
    for (const key of ['id','inspiracion','funcion','sala','objetivo','sesgo','contrapeso']) assert.ok(p[key]);
  }
});
test('seleccion limitada y determinista', () => {
  const resultado = selectLiaPerspectives(['invariantes','computabilidad'], 2);
  assert.equal(resultado.length, 2);
  assert.deepEqual(resultado.map(p => p.id), ['turing','noether']);
  assert.throws(() => selectLiaPerspectives(['invariantes'], 100));
  assert.throws(() => selectLiaPerspectives('invariantes'));
});
