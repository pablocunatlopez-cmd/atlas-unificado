// Representacion simbolica, nunca una transcripcion de razonamiento privado.
export const PERSPECTIVAS = Object.freeze({
  atlas: 'coordinacion', da_vinci: 'creacion', icaro: 'exploracion',
  ion: 'observacion', sombra: 'autocritica', suceso: 'desconocido',
});
const ESTADOS = new Set(['HIPOTESIS', 'REFUTADO', 'DESCONOCIDO']);
const ID = /^[a-zA-Z0-9_-]{1,80}$/;
export function proyectarCambioHipotesis({ hipotesisId, evidenciaId, estadoAnterior, estadoNuevo, revision, autorizado = false } = {}) {
  // La autorizacion debe comprobarse previamente en el servidor; no aceptar este indicador del cliente.
  if (autorizado !== true) throw new Error('autorizacion_requerida');
  if (typeof hipotesisId !== 'string' || !ID.test(hipotesisId) || typeof evidenciaId !== 'string' || !ID.test(evidenciaId)) throw new Error('referencia_invalida');
  if (!ESTADOS.has(estadoAnterior) || !ESTADOS.has(estadoNuevo)) throw new Error('estado_invalido');
  if (!Number.isSafeInteger(revision) || revision < 1) throw new Error('revision_invalida');
  if (estadoAnterior === estadoNuevo) return null;
  if (estadoNuevo === 'REFUTADO' && estadoAnterior !== 'HIPOTESIS') throw new Error('transicion_invalida');
  return Object.freeze({
    version: 1, tipo: 'cambio_epistemico', origen: 'registro_explicito',
    representacion: 'metafora_no_literal', hipotesisId, evidenciaId,
    revision, estadoAnterior, estadoNuevo,
    escena: Object.freeze({ habitacion: 'hipotesis', efecto: estadoNuevo === 'REFUTADO' ? 'transformacion_por_refutacion' : 'revision_de_modelo' }),
  });
}
