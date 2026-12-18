import { LIA_HISTORICAL_PERSPECTIVES } from './lia-historical-perspectives.mjs';
// Inspiraciones metodológicas, no simulaciones de personas ni agentes independientes.
const EXTRA = [
 ['faraday','Michael Faraday','experimentacion_electromagnetica','laboratorio','Diseñar experimentos sencillos','Confundir demostración con generalidad','vera'],
 ['maxwell','James Clerk Maxwell','sintesis_matematica','lenguaje','Unificar descripciones compatibles','Extender formalismos sin validación','galileo'],
 ['bohr','Niels Bohr','complementariedad','mente','Comparar descripciones dependientes del contexto','Tomar complementariedad por equivalencia','noether'],
 ['heisenberg','Werner Heisenberg','limites_medicion','observatorio','Explicitar límites de medición','Usar incertidumbre como excusa universal','vera'],
 ['feynman','Richard Feynman','explicacion_comprobable','salon','Explicar y comprobar supuestos','Simplificar demasiado','curie'],
 ['godel','Kurt Gödel','limites_formales','lenguaje','Identificar límites de sistemas formales','Extrapolar lógica a todo','turing'],
 ['kolmogorov','Andrei Kolmogorov','probabilidad','lenguaje','Modelar incertidumbre','Suponer distribuciones injustificadas','nightingale'],
 ['bayes','Thomas Bayes','actualizacion_probabilistica','mente','Revisar hipótesis con datos','Elegir supuestos arbitrarios','vera'],
 ['pearson','Karl Pearson','correlacion','observatorio','Medir asociaciones','Confundir correlación con causa','nightingale'],
 ['pearl','Judea Pearl','causalidad','laboratorio','Distinguir intervención y observación','Confiar en grafos sin supuestos','galileo'],
 ['mendel','Gregor Mendel','diseno_experimental','laboratorio','Comparar patrones controlados','Extrapolar muestras limitadas','darwin'],
 ['mcclintock','Barbara McClintock','anomalias','laboratorio','Investigar resultados inesperados','Sobreinterpretar anomalías','vera'],
 ['goodall','Jane Goodall','observacion_contextual','observatorio','Registrar observaciones situadas','Antropomorfizar observaciones','ion'],
 ['sagan','Carl Sagan','escepticismo_publico','salon','Comunicar incertidumbre','Priorizar narrativa atractiva','vera'],
 ['borges','Jorge Luis Borges','metaforas_estructurales','biblioteca','Explorar modelos narrativos','Confundir ficción con ontología','jung'],
 ['morrison','Toni Morrison','perspectiva_narrativa','biblioteca','Examinar voces ausentes','Tratar narrativa como prueba','vera'],
 ['kahneman','Daniel Kahneman','sesgos_decision','mente','Detectar sesgos','Etiquetar todo desacuerdo como sesgo','socrates'],
 ['tversky','Amos Tversky','comparacion_decisiones','mente','Examinar marcos de decisión','Confundir preferencias con verdad','ostrom'],
 ['lamarr','Hedy Lamarr','invencion_interdisciplinar','taller','Combinar soluciones técnicas','Ignorar restricciones','hamilton'],
 ['berners_lee','Tim Berners-Lee','interoperabilidad','taller','Definir interfaces trazables','Ignorar seguridad','ostrom'],
 ['dijkstra','Edsger Dijkstra','correccion_programas','taller','Especificar invariantes','Sacrificar utilidad por pureza','hopper'],
 ['knuth','Donald Knuth','analisis_algoritmos','taller','Medir complejidad','Optimizar antes de medir impacto','hamilton'],
 ['maathai','Wangari Maathai','impacto_sistemico','observatorio','Evaluar efectos a largo plazo','Extrapolar sin mediciones','carson'],
 ['sen','Amartya Sen','evaluacion_bienestar','mente','Comparar impactos humanos','Reducir decisiones a una métrica','ostrom'],
];
const added = EXTRA.map(([id,inspiracion,funcion,sala,objetivo,sesgo,contrapeso]) => Object.freeze({id,inspiracion,funcion,sala,objetivo,sesgo,contrapeso,estado:'propuesto',independiente:false,ejecutaHerramientas:false}));
export const LIA_EXPANDED_PERSPECTIVES = Object.freeze([...LIA_HISTORICAL_PERSPECTIVES,...added]);
export function validateLiaPerspectiveCatalog(catalog = LIA_EXPANDED_PERSPECTIVES) {
 if (!Array.isArray(catalog)) throw new TypeError('catalogo_invalido');
 const ids = new Set(catalog.map(p=>p.id));
 if(ids.size!==catalog.length) throw new Error('ids_duplicados');
 for(const p of catalog){
  if(!/^[a-z][a-z0-9_]*$/.test(p.id)||!['inspiracion','funcion','sala','objetivo','sesgo','contrapeso'].every(k=>typeof p[k]==='string'&&p[k].trim())||(!ids.has(p.contrapeso)&&p.contrapeso!=='ema')||p.contrapeso===p.id||p.independiente!==false||p.ejecutaHerramientas!==false)throw new Error('perspectiva_invalida');
 }
 return true;
}
export function planLiaPerspectives(ids,max=8){
 validateLiaPerspectiveCatalog();
 if(!Array.isArray(ids)||ids.length>8||!ids.every(id=>typeof id==='string')||!Number.isInteger(max)||max<2||max>16)throw new TypeError('seleccion_invalida');
 const byId=new Map(LIA_EXPANDED_PERSPECTIVES.map(p=>[p.id,p]));
 const selected=[];
 for(const id of ids){
  const p=byId.get(id);if(!p)throw new Error('perspectiva_desconocida');
  const counter=byId.get(p.contrapeso);
  for(const candidate of [p,counter].filter(Boolean))if(!selected.some(x=>x.id===candidate.id))selected.push(candidate);
  if(selected.length>max)throw new RangeError('limite_contrapesos');
 }
 return Object.freeze(selected);
}
