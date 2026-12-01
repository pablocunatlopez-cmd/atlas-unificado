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
  historial recupera los metadatos registrados para cada respuesta; las
  respuestas históricas sin ellos no los adquieren retroactivamente.
- `/api/lia-world/conversations/[id]` autentica y consulta la conversación
  propia y sus trabajos; `lia-inner-world.tsx` proyecta mensajes, ejecuciones,
  hipótesis y estados de conocimiento para la conversación seleccionada. Un
  resultado almacenado no demuestra que su contenido sea verdadero.
- La casa lee telemetría reciente de `/api/cloud/status`; `residents.js`
  relaciona puestos existentes con procesos. `resident-memory.mjs` produce
  observaciones acotadas de resultados reportados y la cola las conserva. No
  son pensamientos, recuerdos personales ni verificación independiente.
- Desde un puesto, el usuario puede abrir un borrador editable y optar por
  incluir observaciones en una pregunta de chat. Al enviarla, el servidor
  captura hasta tres referencias históricas acotadas y las guarda con el
  trabajo; el puente las recibe junto con la pregunta. La vista previa puede
  cambiar antes del envío. La instantánea del trabajo completado se recupera
  al reabrir la conversación. Solo el identificador público del puesto pasa
  en la URL. No se transmite texto arbitrario ni se afirma verificación.

## Parcial o desconectado

- `lia-runtime.mjs` prepara para un turno la ventana de conversación y la
  instantánea de observaciones que el usuario haya seleccionado; también
  adjunta la identidad y la instantánea del servidor al resultado. La cola
  sigue controlando el acceso, la persistencia y las reservas. El runtime no
  coordina todavía herramientas, cambios de estado del mundo ni memoria
  semántica verificada.
- La casa no envía automáticamente observaciones al chat: cada inclusión
  requiere selección explícita. Las instantáneas de turnos anteriores se
  restauran en el chat y en la vista de ejecuciones de Lía, pero no se incorporan automáticamente a nuevos
  turnos. El historial acotado no equivale a memoria semántica verificada ni
  acredita que el modelo haya interpretado correctamente los datos.
- La memoria de habitantes se basa en telemetría compartida del coordinador,
  no en acciones autónomas de personajes ni en memoria por conversación.
  `lia-inner-world.tsx` es una visualización CSS, no un sensor del mundo 3D.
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
  deterministas del coordinador: ese indicador requiere revisión.
- No se ha comprobado aquí Sites, D1 de producción, sesión del navegador, PC,
  Qwen, GPU ni una conversación extremo a extremo con servicios desplegados.
- Una integración automática o de observaciones privadas requeriría definir
  ámbito, consentimiento, frescura y procedencia verificable. No debe mezclarse
  automáticamente con memorias privadas de usuarios.
