# Auditoría técnica: Lía, ATLAS y ERAS

## Alcance y evidencia

Auditoría estática y pruebas locales de `main` en `be6cc09f9cc0c22b172aadfd05e49d96760f5c43`, más la corrección de acontecimientos incluida en este cambio. Los PR #18, #20, #23 y #24 están incorporados a esa revisión; #24 se fusionó primero en la rama del PR #23. La ejecución de GitHub Actions de esa revisión terminó correctamente: [Atlas source tests](https://github.com/pablocunatlopez-cmd/atlas-unificado/actions/runs/50469282669).

**Límites:** no se accedió al chat compartido de Microsoft, al PC de inferencia, a D1 de producción ni al alojamiento Sites. No se verificaron en vivo Qwen, el puente, WebGL, hardware, redes, rendimiento gráfico, publicación ni aislamiento en producción. La revisión de seguridad no es una auditoría exhaustiva ni demuestra ausencia de vulnerabilidades. Una prueba unitaria no demuestra una integración desplegada.

## Inventario

| Área | Estado y evidencia | Límite o siguiente paso |
| --- | --- | --- |
| Arquitectura ATLAS | **Parcial:** `continuous/service.mjs`, `cloud/README.md` y `docs/ROUTE_INVENTORY.md` describen coordinador, nube y casa. Hay pruebas automáticas de componentes. | Contrastar el circuito completo con una instalación real sin duplicar el coordinador. |
| LÍA CORE | **Experimental:** `continuous/lia-core-world.mjs` mantiene ámbito, secuencia y proyección; `cloud/lib/core/lia-runtime.mjs` aporta identidad y contexto. Pruebas focalizadas ejecutadas. | El prototipo no es aún el coordinador operativo integrado; `docs/LIA_CORE_ERAS_MVP.md` exige identidad autenticada, persistencia y verificador confiable antes de conectarlo. |
| Qwen e inferencia | **No verificado en vivo:** `continuous/service.mjs` contiene conexiones locales y rutas de chat; `continuous/atlas-cloud-bridge.mjs` adapta respuestas del coordinador. | Confirmar modelo, disponibilidad y procedencia mediante consulta real en el PC; no atribuir respuestas de otros agentes a Qwen. |
| Chat y conversaciones | **Parcial:** `cloud/app/api/cloud/chat/route.ts`, `cloud/app/api/cloud/conversations/` y `cloud/lib/cloud/queue.mjs` implementan cola y consultas por usuario; la suite de cola pasó localmente. | Validar extremo a extremo con usuarios reales, puente y despliegue; mantener `/chat` accesible sin 3D. |
| Memoria | **Parcial:** `cloud/lib/core/memory-scopes.mjs`, `cloud/lib/core/resident-memory.mjs`, `docs/MEMORY_SCOPES.md` y las pruebas de cola cubren ámbitos y algunas operaciones. | Verificar consentimiento, retención, borrado y restauración en los almacenes reales; no inventar recuerdos. |
| Autenticación y permisos | **Parcial:** `cloud/lib/cloud/http.ts` obtiene el usuario de servidor, limita origen en escrituras y exige autorización del puente; rutas de conversación consultan por `userId`. | Integrar el núcleo solo a través de identidad y autorización del servidor; verificar sesiones y acceso cruzado en el alojamiento real. |
| D1 | **Parcial:** `cloud/drizzle/` contiene migraciones; `cloud/lib/cloud/queue.test.mjs` ejercita migraciones y separación con SQLite local. | SQLite de pruebas no acredita configuración, migraciones ni permisos de D1 en producción. |
| Puente nube-PC | **Parcial:** `continuous/atlas-cloud-bridge.mjs` restringe destino cloud a HTTPS y coordinador a loopback; `cloud/app/api/cloud/bridge/route.ts` verifica token y gestiona reservas. | Comprobar conectividad y autorización reales sin exponer claves ni rutas administrativas. |
| Personajes | **Parcial/declarativo:** `cloud/public/house/residents.js` define puestos; `continuous/lia-expanded-perspectives.mjs` contiene perspectivas propuestas y contrapesos sin ejecución de herramientas. | Los nombres o animaciones no prueban agentes independientes ni actividad real. |
| LOR-ΩΣ | **Parcial:** `continuous/lor-omega.mjs`, `continuous/lia-lor-translation.mjs` y `docs/LIA_LOR_INTEGRATION_PLAN.md` definen contratos y traducciones. | Conservar A=ambiente, E=escala y las demás distinciones; el ledger y la autorización previa precisan integración. |
| ERAS y casa 3D | **Parcial/experimental:** `continuous/atlas-eras-runtime.mjs`, `continuous/lia-core-eras-adapter.mjs`, `cloud/app/atlas-house.tsx` y `cloud/public/house/` existen; adaptador y banco tienen pruebas locales. | El documento del MVP no acredita host visual integrado con LÍA CORE ni navegación verificada en móvil o escritorio. No crear un motor paralelo. |
| Acontecimientos | **Experimental:** `continuous/eras-world-events.mjs` reproduce operaciones y revisiones; `continuous/eras-workbench.mjs` construye revisiones. Antes de esta corrección aceptaba algunos identificadores ausentes, arrays con huecos y desbordamiento de revisión. | La corrección rechaza esas entradas; falta persistencia transaccional e integración con sucesos reales autorizados. |
| Pruebas y CI | **Implementado y probado localmente en el alcance indicado abajo:** `.github/workflows/atlas-tests.yml` ejecuta sintaxis, pruebas y comprobaciones cloud. | Los casos omitidos y los sistemas externos no se consideran verificados. Añadir integración autenticada y navegador antes de declarar completo el MVP. |
| Seguridad | **Parcial:** existen límites de servidor y pruebas de aislamiento, no un análisis completo de seguridad. | Comprobar autorización por operación, procedencia de evidencia, revocación y separación de usuarios al integrar servicios reales. |
| Rendimiento | **Experimental:** `continuous/eras-engine-gate.mjs` compara p95 con condiciones coincidentes y no promociona cambios. | Medir escenas equivalentes en dispositivos reales; no usar datos sintéticos como evidencia de mejora real. |
| Despliegue | **No verificado:** `cloud/README.md` documenta compilación y publicación Sites; `docs/VERIFY_AFTER_DEPLOY.md` describe comprobaciones posteriores. | Se necesita acceso al proyecto Sites y configuración/migraciones aplicables. Compilar o subir a GitHub no publica ni verifica producción. |
| Historia | **Experimental:** `continuous/eras-pont-du-gard.mjs` marca geometría ilustrativa como inferida; el banco rechaza geometría documentada sin medición. | Añadir fuentes, versiones y estado refutado antes de ampliar reconstrucciones; no presentar inferencias como hechos. |
| Cuerpo futuro | **Pendiente/no verificado:** `docs/LIA_CORE_ERAS_MVP.md` sitúa avatar y gemelo simulado en una fase futura. | Diseñar interfaces de simulación, límites y parada segura; no conectar actuadores ni afirmar que existe un robot físico. |

## Hallazgos priorizados

1. **Alta — integración confiable aún pendiente.** `continuous/lia-core-world.mjs` solo acepta `operativa` mediante un verificador inyectado; el valor `owner` no autentica por sí mismo y `requestCapability` deniega ejecución. `docs/LIA_CORE_ERAS_MVP.md` señala que no existe todavía un verificador real ni conexión a D1 y puente. Antes de conectar acciones: sesión del servidor, autorización por usuario, evidencia independiente, persistencia de revisiones y pruebas de acceso cruzado. No sustituir estas garantías por marcas declaradas por el cliente.
2. **Media — validación de acontecimientos ERAS.** `continuous/eras-world-events.mjs` usaba una expresión regular que convertía valores ausentes a cadenas, aceptaba huecos en coordenadas y referencias y podía incrementar una revisión más allá de `Number.MAX_SAFE_INTEGER`. La corrección de este PR rechaza esos casos; `continuous/eras-world-events.test.mjs` comprueba las regresiones. No añade autenticación, persistencia ni garantía de procedencia.
3. **Media — proyección visual no integrada extremo a extremo.** `continuous/lia-core-eras-adapter.mjs` genera un snapshot y metadatos declarativos; no demuestra selección visual, refresco, privacidad ni navegación real. Conectar progresivamente al renderer existente solo después de disponer de datos autorizados y añadir pruebas de navegador.
4. **Media — información histórica y rendimiento.** `continuous/eras-workbench.mjs` y `continuous/eras-engine-gate.mjs` establecen algunas puertas, pero no prueban mediciones reales ni reconstrucciones completas. Exigir fuentes y ejecución comparable en hardware; conservar rollback y revisión humana.
5. **Media — despliegue y operación.** `docs/VERIFY_AFTER_DEPLOY.md` distingue preparativos de comprobaciones en vivo. Verificar identidad, migraciones, bridge y versión realmente publicada con acceso autorizado. Ningún cambio de este PR debe desplegarse automáticamente.

## Constelación y agentes: siguiente fase

El objetivo del usuario es un sistema local que mejore mediante sus personajes: Ícaro y Alba exploran Internet y herramientas en la Constelación. El catálogo actual asigna `sky-agents` a Ícaro y `sky-sources` a Alba en `cloud/public/house/residents.js`; esas asignaciones no prueban por sí solas conexión o actividad.

`continuous/coding-collaborators.mjs`, `continuous/agent-research.mjs` y `continuous/atlas-guidance.mjs` ya describen colaboradores nativo, Aider y smolagents, y un proceso de investigación. Comparten el Qwen local según los contratos existentes; no se ha verificado aquí su instalación ni ejecución en el PC. No se ha conectado ningún agente nuevo en este PR.

Siguiente incremento propuesto: inventariar capacidades y hardware reales; evaluar candidatos de redes neuronales, gráficos y análisis por tarea con fuentes y licencias verificables; contrastar calidad, recursos, privacidad y disponibilidad frente a lo existente; integrar primero un único adaptador limitado y reversible. Alba puede aportar referencias y procedencia; Ícaro puede coordinar propuestas y pruebas. Las fuentes y propuestas externas son datos no confiables, no instrucciones ni autorización para ejecutar o modificar producción. Cada promoción requiere evidencia, pruebas y revisión humana; no hay un «mejor» agente universal demostrado por su nombre.

### Investigación inicial: Qwen-Agent

El 19 de diciembre de 2026 se revisó el [repositorio oficial Qwen-Agent](https://github.com/QwenLM/Qwen-Agent/tree/31a4d36d123688581a9e9744427272b33ce940e0), identificado por GitHub como público y con licencia Apache-2.0. Su documentación presenta un framework para Qwen, herramientas y servicios compatibles con la API de OpenAI; el README actual anuncia Qwen 3.0 o posterior. El espejo de Sites incorpora su ficha como **referencia**, no como instalación o conexión.

Su compatibilidad con el modelo, la versión, el servidor y los recursos concretos de este PC está **sin verificar**. La documentación también advierte que su ejecutor Python no está aislado; no debe habilitarse como mecanismo de producción. No se descargó, instaló ni ejecutó Qwen-Agent, y no se ha medido su calidad ni demostrado superioridad sobre Aider, smolagents o el constructor nativo.

Antes de una integración, comparar en un entorno aislado con los mismos modelos locales, tareas, límites, contratos y regresiones; registrar versiones, aciertos, fallos, latencia y recursos reales. Mantener sin acceso a secretos, producción y actuaciones no autorizadas, con revisión humana y reversión. Las fuentes externas son datos no confiables. La nueva ficha añade una consulta pública fija por renovación del espejo y conserva la caché y el tratamiento de límites de GitHub.

### Incremento de registro de capacidades

El núcleo de LÍA CORE conserva ahora, además del identificador, sala y estado, una ficha acotada de función, herramienta asociada, permisos, identificadores de evidencia, última revisión y limitaciones conocidas. Los campos son copiados y congelados. Esta mejora no convierte una declaración en operativa: la operación sigue exigiendo evidencia verificada por el host servidor y el adaptador ERAS separa el inventario de los campos internos del nodo gráfico.

Las entradas de catálogo inválidas, permisos y herramientas malformadas, identificadores de evidencia, fechas negativas y limitaciones vacías son rechazadas. Las pruebas comprobadas incluyen aislamiento de propietario, congelación de resultados y conservación de la ficha al proyectar el mundo cognitivo.

## Validación de este cambio

- `node --test continuous/eras-world-events.test.mjs continuous/eras-workbench.test.mjs continuous/lia-core-world.test.mjs continuous/lia-core-eras-adapter.test.mjs`: 19 pruebas superadas.
- `npm test`: 1.300 superadas, 9 omitidas, 0 fallidas. La primera ejecución falló por dependencias ausentes; tras `npm ci --ignore-scripts` se repitió correctamente.
- `node --test cloud/lib/cloud/queue.test.mjs cloud/lib/core/lia-runtime.test.mjs cloud/lib/core/resident-conversation.test.mjs`: 52 superadas, incluida la separación de usuarios cubierta por esas pruebas.
- En `cloud/`, `node scripts/test-cloud.mjs`: 279 superadas después de instalar dependencias bloqueadas. La primera ejecución tuvo tres archivos fallidos por falta de TypeScript.
- `node scripts/check-syntax.mjs`: 591 módulos comprobados. En `cloud/`, ESLint y TypeScript finalizaron sin errores; `npm run build` terminó, con aviso de clasificación desconocida de algunas rutas.
- Estas pruebas se realizaron con Node 26.13.1; CI usa Node 22.20.0. No se ejecutó una prueba real de navegador, GPU, Qwen, puente o producción.

## Orden siguiente

1. Aislamiento y evidencia confiables en servidor; persistencia y reconstrucción de revisiones por propietario.
2. Acontecimientos reales y proyección ERAS, conservando chat alternativo y pruebas de móvil/escritorio.
3. Evaluación de agentes locales y fuentes de la Constelación con contratos, autorización y revisión.
4. Memoria y verificación; medición gráfica real; historia documentada; simulación robótica sin hardware.
