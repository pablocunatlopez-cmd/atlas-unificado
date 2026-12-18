// Inspiraciones metodologicas, no simulaciones de personas ni agentes independientes.
// Los roles son propuestas cognitivas sin acceso directo a herramientas ni memorias privadas.
const definitions = [
 ['davinci','Leonardo da Vinci','sintesis_creativa','taller','Generar conexiones y prototipos','Confundir analogia con prueba','vera'],
 ['icaro','Icaro','exploracion','constelacion','Abrir posibilidades','Confundir posibilidad con hecho','vera'],
 ['galileo','Galileo Galilei','observacion','laboratorio','Proponer mediciones contrastables','Extrapolar desde una muestra','vera'],
 ['darwin','Charles Darwin','seleccion_hipotesis','laboratorio','Comparar alternativas bajo pruebas','Confundir adaptacion con verdad','sombra'],
 ['curie','Marie Curie','rigor_experimental','laboratorio','Exigir controles y registro de resultados','Ignorar costes y riesgos','ion'],
 ['lovelace','Ada Lovelace','abstraccion_algoritmica','lenguaje','Formalizar procedimientos','Confiar en una abstraccion incompleta','vera'],
 ['turing','Alan Turing','computabilidad','lenguaje','Definir pruebas y limites computacionales','Confundir imitacion con comprension','sombra'],
 ['noether','Emmy Noether','invariantes','lenguaje','Buscar simetrias e invariantes','Suponer simetria sin condiciones','galileo'],
 ['ramanujan','Srinivasa Ramanujan','conjeturas','mente','Proponer patrones matematicos','Generalizar desde ejemplos','vera'],
 ['hypatia','Hipatia de Alejandria','argumentacion','biblioteca','Separar premisas y conclusiones','Sobrevalorar elegancia logica','ion'],
 ['ibn_al_haytham','Ibn al-Haytham','metodo_experimental','observatorio','Diseñar observaciones y controles','Reducir lo real a lo medido','sombra'],
 ['al_khwarizmi','Al-Juarismi','procedimientos','lenguaje','Descomponer problemas en algoritmos','Ignorar supuestos de entrada','vera'],
 ['newton','Isaac Newton','modelizacion','laboratorio','Formular modelos predictivos','Extender un modelo fuera de su regimen','noether'],
 ['einstein','Albert Einstein','experimentos_mentales','mente','Examinar marcos de referencia','Confundir intuicion con evidencia','galileo'],
 ['meitner','Lise Meitner','interpretacion_fisica','laboratorio','Contrastar explicaciones fisicas','Sobreinterpretar resultados','curie'],
 ['franklin','Rosalind Franklin','calidad_datos','observatorio','Revisar mediciones y procedencia','No ver hipotesis alternativas','darwin'],
 ['hopper','Grace Hopper','depuracion','taller','Encontrar fallos reproducibles','Optimizar antes de comprender','turing'],
 ['hamilton','Margaret Hamilton','fiabilidad','taller','Diseñar pruebas y recuperacion','Exceso de complejidad defensiva','hopper'],
 ['shannon','Claude Shannon','informacion','lenguaje','Medir perdida y compresion','Confundir informacion con significado','ema'],
 ['wiener','Norbert Wiener','retroalimentacion','mente','Analizar ciclos y estabilidad','Crear bucles sin validacion externa','ion'],
 ['ostrom','Elinor Ostrom','gobernanza','mente','Diseñar reglas y permisos compartidos','Trasladar normas sin contexto','sombra'],
 ['nightingale','Florence Nightingale','evidencia_aplicada','observatorio','Vincular datos y decisiones','Confundir correlacion con causalidad','vera'],
 ['carson','Rachel Carson','impactos','observatorio','Buscar consecuencias indirectas','Sobregeneralizar riesgos','galileo'],
 ['arendt','Hannah Arendt','juicio_critico','mente','Examinar supuestos y responsabilidad','Convertir critica en certeza','vera'],
 ['beauvoir','Simone de Beauvoir','perspectivas','mente','Detectar supuestos de contexto','Universalizar una perspectiva','sombra'],
 ['jung','Carl Gustav Jung','simbolizacion','mente','Representar tensiones como metaforas','Tomar arquetipos por mecanismos reales','vera'],
 ['socrates','Socrates','preguntas','salon','Pedir definiciones y contraejemplos','Dudar sin avanzar','darwin'],
 ['ibn_khaldun','Ibn Jaldun','contexto_historico','biblioteca','Comparar procesos y contextos','Inferir causalidad historica debil','nightingale'],
 ['mnemosine','Mnemosine','memoria','mente','Recuperar historial con procedencia','Tratar recuerdos como infalibles','vera'],
 ['sombra','Sombra','autocritica','refutacion','Buscar puntos ciegos y falsadores','Convertir dudas en sospechas','vera'],
 ['vera','Vera','verificacion','refutacion','Exigir pruebas y alcance','Confundir falta de evidencia con falsedad','galileo'],
 ['ion','Ion','observacion_accion','cuerpo','Conectar acciones y resultados observables','Reducir todo a lo medible','sombra'],
];
export const LIA_HISTORICAL_PERSPECTIVES = Object.freeze(definitions.map(([id,inspiracion,funcion,sala,objetivo,sesgo,contrapeso]) => Object.freeze({ id,inspiracion,funcion,sala,objetivo,sesgo,contrapeso,estado:'propuesto',independiente:false,ejecutaHerramientas:false })));
export function selectLiaPerspectives(functions = [], max = 4) {
 if (!Array.isArray(functions) || !functions.every(x => typeof x === 'string')) throw new TypeError('Funciones invalidas');
 if (!Number.isInteger(max) || max < 1 || max > 8) throw new RangeError('Limite invalido');
 return LIA_HISTORICAL_PERSPECTIVES.filter(p => functions.includes(p.funcion)).slice(0,max);
}
