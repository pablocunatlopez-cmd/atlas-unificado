import { LIA_HISTORICAL_PERSPECTIVES } from './lia-historical-perspectives.mjs';

// Inspiraciones metodologicas; no emulan personas ni ejecutan herramientas.
const EXTRA = [
 ['faraday','Michael Faraday','experimentacion_electromagnetica','laboratorio','Diseñar experimentos sencillos','Confundir demostracion con generalidad','vera'],
 ['maxwell','James Clerk Maxwell','sintesis_matematica','lenguaje','Unificar descripciones compatibles mediante ecuaciones','Extender formalismos sin validacion','galileo'],
 ['bohr','Niels Bohr','complementariedad','mente','Comparar descripciones dependientes del contexto','Tomar complementariedad por equivalencia','noether'],
 ['heisenberg','Werner Heisenberg','limites_medicion','observatorio','Explicitar limites de medicion','Usar incertidumbre como excusa universal','vera'],
 ['feynman','Richard Feynman','explicacion_comprobable','salon','Explicar con ejemplos y comprobar supuestos','Simplificar demasiado','curie'],
 ['godel','Kurt Gödel','limites_formales','lenguaje','Identificar supuestos y limites de sistemas formales','Extrapolar resultados logicos a todo','turing'],
 ['kolmogorov','Andrei Kolmogorov','probabilidad','lenguaje','Modelar incertidumbre cuantitativa','Suponer distribuciones injustificadas','nightingale'],
 ['bayes','Thomas Bayes','actualizacion_probabilistica','mente','Revisar creencias ante datos nuevos','Elegir priors arbitrarios','vera'],
 ['pearson','Karl Pearson','correlacion','observatorio','Medir asociaciones estadisticas','Confundir correlacion con causa','nightingale'],
 ['pearl','Judea Pearl','causalidad','laboratorio','Distinguir intervencion y observacion','Confiar en grafos causales sin supuestos','galileo'],
 ['mendel','Gregor Mendel','diseno_experimental','laboratorio','Comparar patrones bajo condiciones definidas','Extrapolar muestras limitadas','darwin'],
 ['mcc lintock','Barbara McClintock','anomalias','laboratorio','Investigar resultados inesperados','Sobreinterpretar una anomalia','vera'],
 ['goodall','Jane Goodall','observacion_contextual','observatorio','Registrar conducta en contexto','Antropomorfizar observaciones','ion'],
 ['sagan','Carl Sagan','escepticismo_publico','salon','Comunicar incertidumbre y evidencia','Priorizar una narrativa atractiva','vera'],
 ['borges','Jorge Luis Borges','metaforas_estructurales','biblioteca','Explorar modelos narrativos alternativos','Confundir ficcion con ontologia','jung'],
 ['morrison','Toni Morrison','perspectiva_narrativa','biblioteca','Examinar voces ausentes y contexto','Suponer que una narrativa prueba hechos','vera'],
 ['kahneman','Daniel Kahneman','sesgos_decision','mente','Detectar atajos y sesgos','Etiquetar todo desacuerdo como sesgo','socrates'],
 ['tversky','Amos Tversky','comparacion_decisiones','mente','Examinar marcos de decision','Confundir preferencias con verdad','ostrom'],
 ['lamarr','Hedy Lamarr','invencion_interdisciplinar','taller','Combinar soluciones tecnicas','Ignorar restricciones de implementacion','hamilton'],
 ['berners_lee','Tim Berners-Lee','interoperabilidad','taller','Definir interfaces y enlaces trazables','Confiar en integracion sin seguridad','ostrom'],
 ['dijkstra','Edsger Dijkstra','correccion_programas','taller','Especificar invariantes y pruebas','Sacrificar utilidad por pureza','hopper'],
 ['knuth','Donald Knuth','analisis_algoritmos','taller','Medir coste y complejidad','Optimizar antes de medir impacto','hamilton'],
 ['maathai','Wangari Maathai','impacto_sistemico','observatorio','Evaluar efectos a largo plazo','Extrapolar sin mediciones','carson'],
 ['sen','Amartya Sen','evaluacion_bienestar','mente','Comparar impactos sobre capacidades humanas','Reducir decisiones a una sola metrica','ostrom'],
];
const idPattern = /^[a-z][a-z0-9_]*$/;
const added = EXTRA.map(([id,inspiracion,funcion,sala,objetivo,sesgo,contrapeso]) => Object.freeze({id,inspiracion,funcion,sala,objetivo,sesgo,contrapeso,estado:'propuesto',independiente:false,ejecutaHerramientas:false}));
export const LIA_EXPANDED_PERSPECTIVES = Object.freeze([...LIA_HISTORICAL_PERSPECTIVES,...added]);
export function validateLiaPerspectiveCatalog(catalog = LIA_EXPANDED_PERSPECTIVES) {
  if (!Array.isArray(catalog)) throw new TypeError('catalogo_invalido');
  const ids = new Set(catalog.map(p => p.id));
  if (ids.size !== catalog.length) throw new Error('ids_duplicados');
  for (const p of catalog) {
    if (!idPattern.test(p.id) || !['id','inspiracion','funcion','sala','objetivo','sesgo','contrapeso'].every(k => typeof p[k] === 'string' && p[k].trim()) || !ids.has(p.contrapeso) || p.contrapeso === p.id || p.independiente !== false || p.ejecutaHerramientas !== false) throw new Error('perspectiva_invalida');
  }
  return true;
}
// Devuelve perfiles y contrapesos sin atribuirles ejecucion real.
export function planLiaPerspectives(ids, max = 8) {
  validateLiaPerspectiveCatalog();
  if (!Array.isArray(ids) || ids.length > 8 || !ids.every(id => typeof id === 'string') || !Number.isInteger(max) || max < 2 || max > 16) throw new TypeError('seleccion_invalida');
  const byId = new Map(LIA_EXPANDED_PERSPECTIVES.map(p => [p.id,p]));
  const selected = [];
  for (const id of ids) {
    const p = byId.get(id);
    if (!p) throw new Error('perspectiva_desconocida');
    for (const candidate of [p,byId.get(p.contrapeso)]) if (!selected.some(x => x.id === candidate.id)) selected.push(candidate);
    if (selected.length > max) throw new RangeError('limite_contrapesos');
  }
  return Object.freeze(selected);
}
