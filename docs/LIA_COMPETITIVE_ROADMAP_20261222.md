# LÍA: auditoría de capacidades y camino de mejora comprobable

## Identidad y criterio

Lía es la IA completa; ATLAS es su sistema interno. El círculo que contiene
el mundo sensorial comprende tres vértices: Mundo Mental (Atlas, lo que sé),
Mundo Físico (Ion, lo que veo y hago) y Dios / Suceso (lo inesperado que obliga
a revisar el sistema). La pirámide y las espirales anidadas representan
perspectiva, límites de observación y aprendizaje permanente. Jung inspira
la integración de perspectivas y las preguntas de la sombra, no una
afirmación de conciencia, un diagnóstico ni una ley física. LOR-ΩΣ conserva
O,A,X,R,T,I,C,E,M,P,F,Σ (A ambiente, E escala); clasificar una hipótesis
y explicitar sus falsadores es esencial.

La casa representa procesos reales; Lía no es una trabajadora independiente
del resto. Los cambios aprobados pueden modificar el estado y la
representación del universo, pero una animación no es evidencia de actividad
ni de cambio de pesos. ERAS es el motor gráfico interno y el oráculo una
herramienta de construcción, exploración histórica y escenarios hipotéticos.

## Puntos débiles de main 7007dad

| Prioridad / área | Hallazgo y evidencia | Incremento y aceptación |
|---|---|---|
| P0 Red y privacidad | `cloud/lib/research/chat.ts`: el interruptor web podía ignorarse ante palabras clave; `cloud/app/api/chat/route.ts` usa esta decisión. | Cambio local de esta rama: exigir permiso web explícito incluso con URL o palabras clave. Casos sin red cuando está desactivado; más adelante minimización de la consulta frente a texto privado y 0 fugas en corpus adversario. |
| P0 Conversación real | La ruta `cloud/app/api/chat/route.ts` usa `makeReply` / `guidedReply` y recuperación extractiva; no ejecuta Qwen. El coordinador local y puente son otra ruta. | Integrar chat autenticado con el puente y motor Qwen; informar procedencia, modelo, estado sin simulación. Medir exactitud, español, seguimiento de instrucciones, citas, latencia y fallos; probar 0 acceso cruzado. |
| P0 Seguridad y promoción | `continuous/atlas-agent-change-gate.mjs`: preparación de revisión no es autorización; banderas declaradas no acreditan evidencia. `bounded-agent-workflow.mjs`: abortar cooperativamente no aísla un proceso que ignora la señal. | Verificador confiable servidor vinculado a SHA/digest, atestaciones de prueba, autorización no reutilizable y rollback; ejecutar candidatos en worker/proceso aislado, probar ausencia de escrituras posteriores a cancelación. |
| P1 Memoria | `continuous/scoped-memory-index.mjs`: búsqueda literal y ámbito en memoria; no prueba recuperación semántica persistente. | Combinar índice léxico con embeddings y reranker (BGE-M3/Qwen3-Embedding pequeño) después de examen de licencia y disponibilidad. Medir recall@5/MRR, latencia, borrado y separación de propietarios con paráfrasis reservadas. |
| P1 Medir antes de declarar inteligencia | `continuous/ollama-benchmark-runner.mjs`: comparación textual exacta; una excepción interrumpía toda la serie; TTFT no observado en no-streaming. | Cambio de esta rama: validar configuración y casos antes de inferir; conservar fallos y detener explícitamente por cancelación. Próximo: evaluadores tipados (JSON, unit tests, RAG, voz, herramientas) y corpus independiente idéntico, seguimiento de rendimiento/hardware y no promoción por fallo oculto. |
| P1 Selección de agentes/personajes | `continuous/agent-research.mjs`: catálogo y puntuación de candidatos; Aider/smol/nativo comparten Qwen; no se ha demostrado mejor agente general. El selector neuronal de Sites v69 no consta en el main actual. | Establecer benchmark reproducible de herramientas con al menos 20 casos de cada familia y variantes adversarias. Comparar éxito, permisos, latencia, VRAM. Recuperar el selector original si su fuente está disponible, probar selección Ritmo/Brisa y no presentar el grafo como MLP entrenado. |
| P1 Aprendizaje | `continuous/COGNITIVE_CORE.md` y `QWEN_WEIGHT_EVOLUTION.md`: el núcleo prueba políticas acotadas; un LoRA entrenado no acredita mejora general ni activación. | Ramas por personaje → hipótesis → experimentos → Ada intenta refutar → aprobación humana → cambiar código con snapshot y rollback. Comparar en el mismo modelo, entorno y corpus reservado; evaluación periódica de especialistas. |
| P2 Mundo y herramientas | `cloud/app/eras-demo.tsx` y `cloud/lib/studio/`: mundos procedurales interpretativos, no AAA, ni reconstrucción histórica verificada. Render GPU y Qwen real no verificados en esta sesión. | Reutilizar Three.js/ERAS, Blender, OpenUSD/glTF, activos CC0 de Poly Haven y modelos candidatos adecuados. Medir render móvil, p95, RAM y colisiones. Importar assets con licencia y hash; exigir fuentes históricas, reconstrucciones con tolerancias y fidelidad medida. |
| P2 Oráculo | Índice histórico y escenarios condicionales no permiten conocer cualquier hecho ni el futuro; resultados de búsquedas son referencias para contrastar. | Para series numéricas reales usar Chronos-Bolt-Tiny/TimesFM candidatos frente a naïve, holdout y calibración de intervalos. No afirmar aciertos de apuestas o beneficios, ni conectar operaciones monetarias; las simulaciones son pruebas, no recomendaciones. |

## Condiciones para afirmar una ventaja

1. Definir tareas y recursos: conversación en español, recuperación con
   fuentes identificadas, programación con contratos, herramientas y
   creación multimedia acotada. Comparar con referencias reproducibles.
2. Mantener el conjunto reservado independiente del entrenamiento, mismo
   protocolo y muestras; registrar éxitos, fallos y ejemplos contrarios.
3. Medir hardware real: RTX 3060 12 GB, RAM, tokens/s, latencia p95 y
   consumo VRAM, sin asumir que una familia se ejecuta por el nombre.
4. Si una capacidad no mejora, conservar baseline y registrar refutación.
   Una mejora en una tarea no acredita superioridad general.
5. Conservar autorización, privacidad, reversión y evidencia de ejecución.

El catálogo de modelos y agentes es un punto de partida, no instalaciones.
Esta rama no acredita nueva inferencia real, aprendizaje de pesos, calidad
gráfica AAA ni despliegue cloud. No vincular propuestas a ejecución o
producción sin demostrar identidad de servidor y puerta de evidencia.
