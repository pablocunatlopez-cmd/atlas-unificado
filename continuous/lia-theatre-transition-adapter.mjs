import { evaluateLiaHypothesisTransition } from './lia-hypothesis-transition.mjs';
import { proyectarCambioHipotesis } from './lia-cognitive-theatre.mjs';

/** Adaptador puro. Solo debe llamarse tras autorizar la conversación en servidor. */
export function proyectarChequeoRegistrado({ hipotesisId, revision, previousStatus, check, autorizado = false } = {}) {
  if (autorizado !== true) throw new Error('autorizacion_requerida');
  const evaluacion = evaluateLiaHypothesisTransition({ previousStatus, check });
  if (!evaluacion.changed) return Object.freeze({ evaluacion, evento: null });
  // Un check fallido es una refutación del criterio comprobado, no de la realidad universal.
  const estados = { proposed: 'HIPOTESIS', testing: 'HIPOTESIS', supported: 'HIPOTESIS', refuted: 'REFUTADO', inconclusive: 'DESCONOCIDO' };
  const evento = proyectarCambioHipotesis({
    hipotesisId,
    evidenciaId: check.reference,
    estadoAnterior: estados[previousStatus],
    estadoNuevo: estados[evaluacion.nextStatus],
    revision,
    autorizado: true,
  });
  return Object.freeze({ evaluacion, evento });
}
