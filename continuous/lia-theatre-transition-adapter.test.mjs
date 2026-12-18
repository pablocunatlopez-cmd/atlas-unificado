import test from 'node:test';
import assert from 'node:assert/strict';
import { proyectarChequeoRegistrado } from './lia-theatre-transition-adapter.mjs';
const base = { hipotesisId: 'h1', evidenciaId: 'e1', revision: 1, previousStatus: 'proposed', autorizado: true };
const check = { kind: 'deterministic-tool', executed: true, outcome: 'fail', reference: 'ruta-privada-no-publicable' };
test('refutacion de contrato crea evento simbolico sin publicar referencia original', () => {
  const { evaluacion, evento } = proyectarChequeoRegistrado({ ...base, check });
  assert.equal(evento.estadoNuevo, 'REFUTADO');
  assert.equal(evento.evidenciaId, 'e1');
  assert.equal(evaluacion.factualAccuracyVerified, false);
  assert.equal(JSON.stringify(evento).includes(check.reference), false);
});
test('revision de modelo no confirma verdad', () => {
  const { evento } = proyectarChequeoRegistrado({ ...base, check: { ...check, kind: 'model-review', outcome: 'pass' } });
  assert.equal(evento.estadoNuevo, 'DESCONOCIDO');
});
test('sin cambio epistemico no se inventa evento', () => {
  const { evento } = proyectarChequeoRegistrado({ ...base, previousStatus: 'testing', check: { ...check, outcome: 'pass' } });
  assert.equal(evento, null);
});
test('rechaza ausencia de autorizacion, evidencia opaca invalida y prueba no ejecutada', () => {
  assert.throws(() => proyectarChequeoRegistrado({ ...base, autorizado: false, check }));
  assert.throws(() => proyectarChequeoRegistrado({ ...base, evidenciaId: '../privado', check }));
  assert.throws(() => proyectarChequeoRegistrado({ ...base, check: { ...check, executed: false } }));
});
