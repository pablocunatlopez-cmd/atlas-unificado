import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSPECTIVAS, proyectarCambioHipotesis } from './lia-cognitive-theatre.mjs';
const base = { hipotesisId: 'h1', evidenciaId: 'e1', estadoAnterior: 'HIPOTESIS', estadoNuevo: 'REFUTADO', revision: 2, autorizado: true };
test('refutacion simbolica con procedencia', () => {
  const evento = proyectarCambioHipotesis(base);
  assert.equal(evento.escena.efecto, 'transformacion_por_refutacion');
  assert.equal(evento.origen, 'registro_explicito');
  assert.equal(evento.evidenciaId, 'e1');
});
test('sin cambio no hay evento', () => assert.equal(proyectarCambioHipotesis({ ...base, estadoNuevo: 'HIPOTESIS' }), null));
test('sin autorizacion se rechaza', () => assert.throws(() => proyectarCambioHipotesis({ ...base, autorizado: false }), /autorizacion/));
test('rechaza entradas invalidas', () => {
  for (const cambio of [{ evidenciaId: '../privado' }, { estadoNuevo: 'HECHO' }, { revision: 0 }, { estadoAnterior: 'DESCONOCIDO' }]) {
    assert.throws(() => proyectarCambioHipotesis({ ...base, ...cambio }));
  }
});
test('personajes son funciones declarativas', () => assert.equal(PERSPECTIVAS.sombra, 'autocritica'));
