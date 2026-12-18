import { evaluateLiaHypothesisTransition } from './lia-hypothesis-transition.mjs';
import { proyectarCambioHipotesis } from './lia-cognitive-theatre.mjs';

/** Proyección pura tras autorización del servidor; no prueba verdad factual. */
export function proyectarChequeoRegistrado({ hipotesisId, evidenciaId, revision, previousStatus, check, autorizado = false } = {}) {
  if (autorizado !== true) throw new Error('autorizacion_requerida');
  const evaluacion = evaluateLiaHypothesisTransition({ previousStatus, check });
  const estados = { proposed: 'HIPOTESIS', testing: 'HIPOTESIS', supported: 'HIPOTESIS', refuted: 'REFUTADO', inconclusive: 'DESCONOCIDO' };
  const anterior = estados[previousStatus];
  const nuevo = estados[evaluacion.nextStatus];
  if (anterior === nuevo) return Object.freeze({ evaluacion, evento: null });
  // evidenciaId es un identificador opaco del servidor; check.reference puede ser URL o texto privado.
  const evento = proyectarCambioHipotesis({ hipotesisId, evidenciaId, estadoAnterior: anterior, estadoNuevo: nuevo, revision, autorizado: true });
  return Object.freeze({ evaluacion, evento });
}
