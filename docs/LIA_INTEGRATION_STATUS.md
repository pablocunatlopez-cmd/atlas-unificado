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

## Parcial o desconectado

- `lia-runtime.mjs` aporta **metadatos de identidad**, no un coordinador común
  que procese el estado de la casa, memoria, herramientas y eventos.
- La información de la casa y las observaciones de sus habitantes no se envían
  al contexto del chat. El historial de conversación se entrega de forma
  acotada al puente, pero no equivale a memoria semántica verificada.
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
observaciones de residentes → D1 → vista de residente. No existe aún una
conexión demostrada de esas observaciones al contexto conversacional.

## Riesgos y no verificado

- La identidad de usuario depende de las cabeceras confiables del alojamiento;
  el frontal debe impedir su falsificación desde clientes externos.
- La UI etiqueta respuestas del asistente como Qwen aunque existan resultados
  deterministas del coordinador: ese indicador requiere revisión.
- No se ha comprobado aquí Sites, D1 de producción, sesión del navegador, PC,
  Qwen, GPU ni una conversación extremo a extremo con servicios desplegados.
- Integrar contexto del mundo requiere definir ámbito, consentimiento, frescura,
  procedencia y tratamiento como datos no confiables antes de enviarlo al
  modelo. No debe mezclarse automáticamente con memorias privadas de usuarios.
