# Lía y ATLAS: contrato del mundo cognitivo

## Propósito

**Lía** es la interfaz de inteligencia general con la que conversa la persona usuaria: conversa, crea, investiga, contrasta y puede representar conceptos. **ATLAS** es su sistema interno de organización, representación, memoria, razonamiento y autocrítica. La **casa** es una representación visual y narrativa de estados y procesos de ATLAS, no un lugar donde Lía viva literalmente.

Este documento expresa el objetivo de diseño, no certifica que todas estas capacidades estén implementadas ni que exista inteligencia general demostrada.

## Ontología de la representación

- **Casa:** representación del sistema interno.
- **Habitaciones:** procesos o dominios de trabajo; pueden cambiar con la evolución del modelo.
- **Objetos:** recuerdos, conceptos, hipótesis, evidencias o información, con procedencia y permisos cuando corresponda.
- **Puertas:** relaciones entre conceptos, con posibilidad de revisión o eliminación.
- **Personajes:** perspectivas o funciones cognitivas narradas, nunca personas reales ni agentes independientes por defecto.
- **Espiral:** modelo revisable de evolución, cambio, tiempo y acontecimientos.
- **Tormenta:** conflicto o incertidumbre; **habitación vacía:** falta de información; **habitación transformada:** revisión de un modelo.

La representación nunca debe confundirse con una afirmación literal sobre la mente artificial o con un registro fiel de razonamiento privado. La visualización debe derivarse de estados y eventos explícitos, no de una dramatización presentada como telemetría real.

## Personajes y perspectivas

- **ATLAS:** estructura y coordinación del sistema.
- **Da Vinci:** curiosidad, creación, ingeniería y búsqueda de soluciones.
- **Ícaro:** exploración, ambición y examen de límites y riesgos.

Los personajes pueden dialogar para presentar un **resumen explicativo de perspectivas**, separado de la respuesta final de Lía. Sus funciones pueden cambiar de forma versionada. Nunca se atribuirá a un personaje una consulta, acción, memoria o conclusión que el sistema no haya registrado. Una conversación dramatizada se etiquetará como **representación narrativa**, no como transcripción de razonamiento interno.

## Tres vértices

- **Mundo Mental:** modelos, ideas, recuerdos e hipótesis.
- **Mundo Físico:** observaciones, mediciones y acontecimientos contrastables.
- **Dios / Suceso / Desconocido:** límite del conocimiento y posibilidad de acontecimientos no anticipados; no implica afirmación religiosa ni causalidad sobrenatural.

## Contrato de evidencia

Cada afirmación relevante debe poder etiquetarse como:

1. **HECHO:** respaldado por evidencia identificable, con alcance y fecha cuando proceda.
2. **INFERENCIA:** conclusión derivada de hechos o premisas explícitas.
3. **HIPÓTESIS:** propuesta contrastable, con predicción y posible falsador.
4. **METÁFORA:** recurso expresivo, no prueba factual.
5. **DESCONOCIDO:** información insuficiente o sin verificar.

El sistema debe registrar contradicciones y revisiones sin borrar silenciosamente el historial. Una hipótesis refutada debe cambiar de estado y, si afecta a la casa, generar un evento de transformación atribuible. La ausencia de evidencia no se convierte en confirmación.

## Flujo funcional propuesto

1. Lía recibe una petición y determina el alcance y permisos.
2. ATLAS recupera solo memorias y evidencias autorizadas, con procedencia.
3. Formula alternativas y perspectivas, separando hechos, inferencias, hipótesis y metáforas.
4. Contrasta evidencia y posibles refutaciones; conserva incertidumbres.
5. Produce una respuesta útil y calibrada, independiente de que se abra el mundo 3D.
6. Publica un **resumen observable** de eventos y cambios de estado para la casa, sin revelar razonamiento privado ni información sensible.
7. Una corrección posterior actualiza versiones, relaciones y visualización con trazabilidad.

## Requisitos para implementar

- Identificadores estables y versiones para conceptos, relaciones, escenas y eventos.
- Proveniencia y nivel de confianza/estado epistémico explícitos; no presentar puntuaciones arbitrarias como certeza.
- Memoria aislada por usuario, consentimiento para recuperar o guardar, controles de borrado y tratamiento de instantáneas históricas.
- Eventos observables separados de animaciones y de narraciones inventadas.
- Respuestas utilizables sin 3D, con accesibilidad y explicación textual equivalente.
- Pruebas para clasificación epistémica, refutación, permisos, aislamiento, sincronización y reconstrucción de escenas.
- Autonomía limitada por permisos y aprobación para acciones externas o irreversibles.

## Primer incremento verificable propuesto

Construir un contrato JSON versionado para `concepto`, `relación`, `evidencia`, `perspectiva` y `evento_de_casa`, con validación y pruebas. Mostrar en una habitación una hipótesis, su evidencia contraria y el cambio de estado a refutada. Medir que la escena refleja eventos reales y que no filtra datos de otra conversación. No llamar a esto aprendizaje del modelo si solo se actualiza el estado simbólico.

## Compatibilidad

Antes de integrar, comparar con `docs/LIA_INTEGRATION_STATUS.md`, `docs/LIA_TRIAD_RUNTIME.md`, `docs/ATLAS_GENERATIVE_SPIRAL_CANON.md`, `docs/CHARACTER_CATALOG.md` y los contratos de memoria y evidencia. No reemplazar sus implementaciones sin pruebas ni fusionar automáticamente esta propuesta.
