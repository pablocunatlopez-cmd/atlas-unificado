# Auditoría de integración de Atlas y Lía

Para retomar el trabajo del PR 11, consulta
[CONTINUIDAD_LIA_PR11.md](CONTINUIDAD_LIA_PR11.md).

## Alcance

Inspección del código en la rama que incluye `cloud/lib/core/lia-runtime.mjs`.
La presencia de código y las pruebas locales no prueban un despliegue en Sites,
la disponibilidad del puente ni una respuesta real del modelo local.

## Implementado y conectado

- El chat principal `cloud/app/cloud-chat.tsx` envía mensajes a
  `cloud/app/api/cloud/chat/route.ts`. La cola `cloud/lib/cloud/queue.mjs`
  guarda mensajes y trabajos en D1, asociándolos al usuario autenticado.
  El puente saliente `continuous/atlas-cloud-bridge.mjs` reclama trabajos y
  llama al coordinador local con `sharedSession: true`.
- Una respuesta completada puede guardar metadatos de identidad del runtime,
  hipótesis y auditoría de ejecución. La procedencia compartida del chat se
  limita a clasificaciones sin texto, URL ni rutas privadas. Restaurar el
  historial recupera metadatos de runtime y el origen/modelo registrado; la UI
  no etiqueta como Qwen respuestas producidas por herramientas deterministas.
  Las respuestas históricas sin esos datos no los adquieren retroactivamente.
- `/api/lia-world/conversations/[id]` autentica y consulta la conversación
  propia y sus trabajos; `lia-inner-world.tsx` proyecta mensajes, ejecuciones,
  hipótesis y estados de conocimiento para la conversación seleccionada. Un
  resultado almacenado no demuestra que su contenido sea verdadero.
- La casa lee telemetría reciente de `/api/cloud/status`; `residents.js`
  relaciona puestos existentes con procesos. `resident-memory.mjs` produce
  observaciones acotadas de resultados reportados y la cola las conserva. No
  son pensamientos, recuerdos personales ni verificación independiente. La
  vista atribuye resultados terminales solo a puestos de la fase correspondiente
  y oculta estados y contadores actuales al perder frescura o conexión. El 3D
  recibe la hora original de la señal; distingue conexión de frescura y solo
  anima trabajo para procesos y fases correspondientes con señal reciente.
- El panel Habitantes se abre desde la barra de la casa y permite visitar un
  puesto; el enlace prepara una pregunta y la inclusión de contexto sigue siendo
  voluntaria. El taller de videojuegos ofrece una idea editable de exploración
  de barrio: el generador admite un escenario procedural de edificios con ocho
  objetivos y recorrido central protegido; no incluye interiores ni es un
  simulador de vida.
- Cada heartbeat fresco actualiza el estado actual por proceso y registra
  transiciones observadas en `world_events`; el chat puede incluir la
  instantánea fresca y los eventos del puesto elegido. Ausencia, desconexión
  o caducidad se representa como estado desconocido. El log solo conserva los
  cambios que el puente reporta; no puede recuperar transitorios que nunca
  llegaron en una muestra. Para un mismo proceso se descartan muestras con
  fecha igual o anterior a la última procesada, incluso si difieren en estado.
- Desde un puesto, el usuario puede abrir un borrador editable y optar por
  usar su perfil conversacional. El perfil se deriva del roster cerrado
  (`name`, `role`, `processIds` y fases); no se aceptan funciones enviadas por
  el cliente. Si se autoriza el contexto, el servidor captura hasta tres
  referencias históricas y las guarda con el trabajo; el puente las pasa al
  coordinador, que valida el perfil e incorpora instrucciones delimitadas al
  prompt de sistema de Qwen. La vista previa puede cambiar antes del envío.
  La instantánea se recupera al reabrir la conversación. Solo el ID público
  del puesto pasa en la URL; no se transmite texto arbitrario.
- Si el usuario también solicita una acción reconocida por el chat, la cola
  comprueba su `processId`: `creative` autoriza creación 3D/juego y `video`
  solo generación de vídeo. Las acciones conservan sus propios validadores,
  límites y ejecución local; elegir un perfil no ejecuta nada por sí solo.
  Los puestos sin proceso asociado siguen siendo solo contexto conversacional.
  El planificador 3D recibe el perfil en el prompt Qwen; el generador de vídeo
  recibe la pregunta original, no el perfil como condicionamiento del modelo.
  Los trabajos completados guardan el proceso autorizado y la referencia de
  resultado junto al turno; esto es ejecución solicitada por el usuario, no
  autonomía del personaje, y la exactitud del artefacto no queda verificada.
- En el chat se pueden guardar explícitamente mensajes de una conversación
  como referencias de memoria de un habitante, clasificadas como
  `HECHO`, `INFERENCIA`, `HIPOTESIS`, `METAFORA`, `REFUTADO` o `DESCONOCIDO`.
  D1 conserva una referencia al mensaje fuente, propietario, puesto y etiqueta,
  no una copia del texto. La recuperación verifica el propietario, limita el
  contexto y solo ocurre cuando el usuario vuelve a elegir ese perfil.
  El usuario puede borrar la memoria sin borrar el mensaje original.
  La clasificación por defecto es `DESCONOCIDO`; guardarla como `HECHO`
  requiere que el usuario seleccione esa etiqueta.

## Parcial o desconectado

- `lia-runtime.mjs` conserva identidad/metadatos. La cola autentica y guarda
  el snapshot; el puente lo entrega a `continuous/chat.mjs`, que lo valida
  contra el roster y lo añade al contexto de sistema antes de la llamada al
  endpoint local de inferencia. Este es un recorrido probado con un modelo
  simulado, no con pesos Qwen activos. El runtime no coordina todavía
  herramientas ni cambios de estado del mundo por sí mismo; el puente y la
  cola realizan esas conexiones. La clasificación de recuerdos es aportada
  explícitamente por el usuario, no inferida automáticamente ni verificada.
- La casa no envía automáticamente observaciones al chat: cada inclusión
  requiere selección explícita. Las instantáneas de turnos anteriores se
  restauran en el chat y en la vista de ejecuciones de Lía, pero no se incorporan automáticamente a nuevos
  turnos. El historial acotado no equivale a memoria semántica verificada ni
  acredita que el modelo haya interpretado correctamente los datos.
- Las observaciones de proceso siguen siendo globales y compartidas porque
  describen telemetría del coordinador; las memorias personales sí están
  separadas por usuario y habitante. Ninguna de las dos constituye memoria
  semántica verificada. `lia-inner-world.tsx` es una visualización CSS, no un
  sensor del mundo 3D.
- La función registrada de un personaje se usa para encuadrar una respuesta
  conversacional y asociar un trabajo autorizado a su proceso del roster. No
  existe un agente independiente por personaje ni control físico/específico
  del mundo 3D; las capacidades continúan en ejecutores globales con sus
  propias validaciones. Tampoco hay integración con acciones externas de NPC,
  animación o voz por personaje.
- La clasificación de procedencia es información reportada sobre las fuentes,
  no verificación factual. No se inventa procedencia para resultados antiguos.
- La definición anterior del repositorio identificaba a Lía con el sistema
  completo. La definición actual del autor sitúa a Lía dentro de Atlas; los
  metadatos históricos persistidos no se reescriben.

## Ruta real y límites

Usuario → chat cloud → autenticación y cola D1 → puente HTTPS saliente →
`/chat/message` local → resultado y procedencia acotada → trabajo D1 →
restauración del chat. En paralelo, heartbeat → telemetría saneada →
estado por proceso y transiciones observadas en D1 → instantánea del puesto
elegido → puente, solo si el usuario lo solicita. Memoria personal:
usuario → referencia explícita a un mensaje y etiqueta → D1 aislada por
usuario/habitante → recuperación acotada al volver a elegir el puesto →
instantánea del trabajo. Las acciones admitidas se validan por proceso y su
resultado se registra en la misma ejecución. Ninguno de estos registros
verifica por sí solo la veracidad del resultado ni que Qwen lo haya entendido.

## Riesgos y no verificado

- La identidad de usuario depende de las cabeceras confiables del alojamiento;
  el frontal debe impedir su falsificación desde clientes externos.
- La UI etiqueta respuestas del asistente como Qwen aunque existan resultados
  deterministas del coordinador: corregido en esta integración; historial
  antiguo sin modelo registrado se marca como origen desconocido.
- No se ha comprobado aquí Sites, D1 de producción, sesión del navegador, PC,
  Qwen, GPU ni una conversación extremo a extremo con servicios desplegados.
- El historial del estado físico es una muestra del heartbeat; si un proceso
  cambia varias veces entre muestras, las transiciones intermedias no quedan
  registradas.
- Las memorias privadas requieren sesión confiable del alojamiento. Su texto
  fuente permanece en el mensaje original y la categoría es una etiqueta del
  usuario, no una prueba epistemológica. Al borrar una referencia de memoria
  deja de incluirse en turnos posteriores, pero las instantáneas de trabajos
  anteriores pueden conservar el contenido que ya recibieron.

## Comparación técnica de referencia

Comparación acotada de diseños públicos, no una clasificación absoluta:

- **NVIDIA ACE / Game Agent SDK:** une chat/RAG con estado del juego y
  function-calling en clientes de juego; mantiene voz/animación como
  subsistemas. Atlas tiene roster, telemetría de procesos, chat local y
  ejecutores existentes, y ahora limita 3D/juegos a puestos con proceso
  `creative` y vídeo a puestos con `video`; aún no incorpora percepción 3D ni
  un dispatcher de acciones propio por personaje.
  [NVIDIA ACE](https://developer.nvidia.com/ace-for-games) ·
  [Game Agent SDK](https://developer.nvidia.com/blog/build-on-device-ai-companions-with-the-nvidia-ace-game-agent-sdk-and-unreal-engine-5-plugins/)
- **Convai Character Actions:** documenta acciones autorizadas y vinculadas a
  objetos/personajes, con resolución de destino y respuesta explícita de
  ejecución. Atlas no expone actualmente objetivos del entorno ni acciones
  físicas dirigidas por personaje.
  [Acciones de personaje](https://docs.convai.com/api-docs/plugins-and-integrations/convai-unity-sdk/features/character-actions/configuring-actions)
- **Inworld Memory:** distingue estado de sesión de memoria persistente y
  exige que el integrador persista/restaure estado al abrir nuevas sesiones.
  Atlas añade referencias persistentes por usuario/habitante que se recuperan
  de forma explícita; aún no ofrece extracción semántica automática,
  reconciliación de recuerdos ni verificación factual.
  [Memoria de largo plazo](https://docs.inworld.ai/realtime/usage/long-term-memory)

**Conclusión:** el cambio conecta el perfil real del roster con el prompt de
Qwen para conversación contextual y deriva solicitudes 3D/vídeo a ejecutores
compatibles, sin fingir agentes autónomos. No iguala la integración de
percepción/acciones/memoria persistente de esos sistemas.
