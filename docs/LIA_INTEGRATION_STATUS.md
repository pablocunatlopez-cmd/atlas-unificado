# Auditoría de integración de Atlas y Lía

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
  son pensamientos, recuerdos personales ni verificación independiente.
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

## Parcial o desconectado

- `lia-runtime.mjs` conserva identidad/metadatos. La cola autentica y guarda
  el snapshot; el puente lo entrega a `continuous/chat.mjs`, que lo valida
  contra el roster y lo añade al contexto de sistema antes de la llamada al
  endpoint local de inferencia. Este es un recorrido probado con un modelo
  simulado, no con pesos Qwen activos. El runtime no coordina todavía
  herramientas, cambios de estado del mundo ni memoria semántica verificada.
- La casa no envía automáticamente observaciones al chat: cada inclusión
  requiere selección explícita. Las instantáneas de turnos anteriores se
  restauran en el chat y en la vista de ejecuciones de Lía, pero no se incorporan automáticamente a nuevos
  turnos. El historial acotado no equivale a memoria semántica verificada ni
  acredita que el modelo haya interpretado correctamente los datos.
- La memoria de habitantes se basa en telemetría compartida del coordinador,
  no en acciones autónomas de personajes ni en memoria por conversación.
  `lia-inner-world.tsx` es una visualización CSS, no un sensor del mundo 3D.
- La función registrada de un personaje se usa para encuadrar una respuesta
  conversacional. No existe aún un agente independiente por personaje ni
  despacho de acciones físicas/específicas a través del personaje; las
  capacidades continúan en los ejecutores globales y sus propias
  autorizaciones. No se conectan automáticamente a un sistema externo de
  acciones de NPC ni a animaciones/voz por personaje. La revisión/vídeo
  ejecutada por otros procesos tampoco usa aún el perfil como condicionamiento
  específico de esos modelos.
- La clasificación de procedencia es información reportada sobre las fuentes,
  no verificación factual. No se inventa procedencia para resultados antiguos.
- La definición anterior del repositorio identificaba a Lía con el sistema
  completo. La definición actual del autor sitúa a Lía dentro de Atlas; los
  metadatos históricos persistidos no se reescriben.

## Ruta real y límites

Usuario → chat cloud → autenticación y cola D1 → puente HTTPS saliente →
`/chat/message` local → resultado y procedencia acotada → trabajo D1 →
restauración del chat. En paralelo, casa → telemetría reportada →
observaciones de residentes → D1 → selección opcional → instantánea D1 del
trabajo → puente, solo si el usuario lo solicita. Es telemetría reportada,
no una prueba independiente ni una garantía de que el modelo la interprete.

## Riesgos y no verificado

- La identidad de usuario depende de las cabeceras confiables del alojamiento;
  el frontal debe impedir su falsificación desde clientes externos.
- La UI etiqueta respuestas del asistente como Qwen aunque existan resultados
  deterministas del coordinador: corregido en esta integración; historial
  antiguo sin modelo registrado se marca como origen desconocido.
- No se ha comprobado aquí Sites, D1 de producción, sesión del navegador, PC,
  Qwen, GPU ni una conversación extremo a extremo con servicios desplegados.
- Una integración automática o de observaciones privadas requeriría definir
  ámbito, consentimiento, frescura y procedencia verificable. No debe mezclarse
  automáticamente con memorias privadas de usuarios.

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
  Atlas guarda conversaciones por usuario y restaura la instantánea de cada
  trabajo, pero no mantiene todavía memoria duradera y aislada por personaje.
  [Memoria de largo plazo](https://docs.inworld.ai/realtime/usage/long-term-memory)

**Conclusión:** el cambio conecta el perfil real del roster con el prompt de
Qwen para conversación contextual y deriva solicitudes 3D/vídeo a ejecutores
compatibles, sin fingir agentes autónomos. No iguala la integración de
percepción/acciones/memoria persistente de esos sistemas.
