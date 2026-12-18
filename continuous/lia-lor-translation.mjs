import { validateLorRecord } from './lor-omega.mjs';
const validText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 500;
const validList = value => Array.isArray(value) && value.length > 0 && value.length <= 20 && value.every(validText);
/** Traducción declarativa; valida el alcance, no la verdad de una equivalencia. */
export function validateLiaLorTranslation({ source, target, preserves, loses, distorts, validScale, breakTest, sourceRecord, targetRecord } = {}) {
  if (![source, target, validScale, breakTest].every(validText) || source === target) throw new TypeError('Dominios, escala y prueba de ruptura obligatorios');
  if (![preserves, loses, distorts].every(validList)) throw new TypeError('Declarar preservaciones, pérdidas y distorsiones');
  if (sourceRecord !== undefined) validateLorRecord(sourceRecord);
  if (targetRecord !== undefined) validateLorRecord(targetRecord);
  return Object.freeze({ version: 1, kind: 'lor-translation-proposal', source, target,
    preserves: Object.freeze([...preserves]), loses: Object.freeze([...loses]), distorts: Object.freeze([...distorts]),
    validScale, breakTest, epistemicStatus: 'HIPOTESIS', equivalenceEstablished: false,
    physicalTheoryEstablished: false, sourceRecordValidated: sourceRecord !== undefined,
    targetRecordValidated: targetRecord !== undefined });
}
