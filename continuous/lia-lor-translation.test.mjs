import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLiaLorTranslation } from './lia-lor-translation.mjs';
const propuesta = { source: 'relatividad', target: 'cuantica', preserves: ['estructura de estados'], loses: ['metrica especifica'], distorts: ['interpretacion de observacion'], validScale: 'comparacion conceptual', breakTest: 'fallo al preservar relaciones bajo traduccion' };
test('traduccion declarada no demuestra equivalencia ni nueva fisica', () => {
  const resultado = validateLiaLorTranslation(propuesta);
  assert.equal(resultado.epistemicStatus, 'HIPOTESIS');
  assert.equal(resultado.equivalenceEstablished, false);
  assert.equal(resultado.physicalTheoryEstablished, false);
});
test('rechaza traduccion sin falsador, perdidas o escala', () => {
  for (const cambio of [{ breakTest: '' }, { loses: [] }, { validScale: '' }, { target: 'relatividad' }]) {
    assert.throws(() => validateLiaLorTranslation({ ...propuesta, ...cambio }));
  }
});
test('no permite pasar un registro LOR incompleto', () => {
  assert.throws(() => validateLiaLorTranslation({ ...propuesta, sourceRecord: { S: {} } }));
});
