# LÍA CORE + ERAS: arquitectura y criterios de aceptación

## Realidad existente
No reemplazar chat cloud, D1, puente saliente, Qwen local, roster ni motor Three.js. `cloud/lib/core/lia-runtime.mjs` gestiona identidad y contexto, pero no coordina por sí mismo acciones o escenas; `lia-inner-world.tsx` es CSS. `continuous/atlas-eras-runtime.mjs` puede renderizar snapshots `schemaVersion:1` con nodos; no existe todavía un host visual desplegado ni un avatar articulado verificado. ERAS es el motor dentro de ATLAS, no un juego independiente.

## Arquitectura propuesta
Usuario autenticado -> cola D1 -> puente -> LÍA CORE (identidad, registro de capacidades, memoria por propietario, selector ATLAS, políticas, coordinador de acciones, registro de acontecimientos) -> ejecutores existentes; salida de eventos saneados -> proyector ERAS -> adaptador de escena `schemaVersion:1` -> runtime Three.js. La capa 3D es una **proyección** de capacidades y hechos registrados, no una fuente de autoridad ni un sensor. LOR-ΩΣ conserva O,A,X,R,T,I,C,E,M,P,F,Σ, con A=ambiente y E=escala. Los personajes son perspectivas de trabajo con contrapesos, no procesos autónomos.

## MVP: mundo cognitivo
Tres espacios iniciales: biblioteca (memoria), taller (herramientas y pruebas), tribunal (procedencia y contrastes). Marcadores con cinco estados `operativa`, `experimental`, `simulada`, `no_implementada`, `desconocida`; ante señal caducada mostrar `desconocida`. Al seleccionar un marcador mostrar su capacidad, estado, prueba o motivo de ausencia; no mostrar mensajes privados, rutas ni prompts en telemetría compartida. La UI no concede permisos. Los eventos versionados permiten reproducir y comparar revisiones. El MVP no incluye cuerpo robótico ni simulación física.

## Fases y puertas de aceptación
- F0 inventario: rutas existentes documentadas, sin duplicar motores; revisión de límites de autenticación, D1, puente y Three.js. **Criterio**: contratos y dependencias identificados. **Estado**: revisión documental, sin test integral.
- F1 núcleo declarativo: catálogo por ámbito, estados validados, secuencias estrictamente crecientes, eventos únicos y procedencia verificada por el host. **Criterio**: pruebas de duplicados, secuencias y estados. **Estado**: prototipo aislado; persistencia y verificador real pendientes.
- F2 privacidad y permisos: eventos privados aislados por propietario, proyección sin contenido sensible, sin ejecución implícita. **Criterio**: pruebas de acceso cruzado y denegación. **Estado**: pruebas unitarias de proyección; pendiente autenticación servidor y pruebas de integración.
- F3 ERAS visual: mapear espacios y marcadores al snapshot de nodos del renderer existente; selección, navegación, refresco, estado obsoleto. **Criterio**: pruebas de adaptador y navegador móvil/escritorio. **Estado**: adaptador declarativo con preflight probado; host visual y pruebas de navegador pendientes.
- F4 personajes y acciones: selector ATLAS, LOR-ΩΣ, contrapesos y ejecutores autorizados; sin acciones directas desde 3D. **Criterio**: integración con cola y ejecutores, rechazo de acciones no autorizadas. **Estado**: pendiente.
- F5 memoria y rigor: recuperación voluntaria por propietario, evidencias enlazadas, distinción HECHO/INFERENCIA/HIPOTESIS/METAFORA/REFUTADO/DESCONOCIDO. **Criterio**: restauración y borrado probados, sin atribuir certeza falsa. **Estado**: componentes existentes parciales; integración pendiente.
- F6 calidad y evolución: pruebas CI, capturas de navegador, p95 de fotograma comparable, rollback, auditoría de propuestas de motor. **Criterio**: no hay regresión de navegación, privacidad, etiquetas ni rendimiento >5% p95; revisión humana antes de promoción. **Estado**: pendiente de benchmark real.
- F7 avatar y gemelo robótico: animación, voz, percepción y simulación de actuadores sin hardware. **Criterio**: interfaces simuladas, parada segura y límites, sin reclamar control físico. **Estado**: futuro.

## Comprobación y mejora de diseño
El núcleo es **aislado y sin efectos secundarios**. `createLiaCore` rechaza toda declaración `operativa`, tanto en el catálogo inicial como en eventos, aunque el emisor use `verified_test`. Para aceptar un evento operativo, exclusivamente código confiable del servidor puede crear `createLiaCoreHost({verifyEvidence, now, maxHeartbeatAgeMs})` y suministrar un verificador síncrono que devuelva exactamente `true`. Recibe un evento inmutable que vincula `owner`, `capabilityId`, `seq`, `id` y `evidenceId`; debe consultar evidencia independiente y comprobar esos vínculos. La etiqueta de fuente y los campos del cliente no prueban nada. No existe aquí un verificador real ni se afirma que se haya comprobado evidencia de producción.

Cada núcleo pertenece a un único `owner`; sus eventos deben pertenecer a ese mismo ámbito y no se puede proyectar para otro. El host debe obtener ese propietario de la sesión autenticada y autorizar la consulta antes de acceder al núcleo: el parámetro `owner` no autentica por sí mismo. El catálogo también es específico de ese ámbito; sus estados iniciales no operativos son declaraciones, no pruebas. El núcleo copia los datos y congela las salidas. `requestCapability` siempre deniega y nunca ejecuta, incluso con evidencia o aprobación declarada.

Cada heartbeat requiere `observedAt` en milisegundos desde epoch; si está en el futuro se rechaza y, si ha caducado o el reloj retrocede, su estado proyectado es `desconocida`. El reloj y el umbral pertenecen al host; la telemetría no puede establecer `operativa`. La revisión es la última secuencia positiva del ámbito, no el número de eventos. Cambios debidos al paso del tiempo no incrementan la revisión: el consumidor debe refrescar la proyección también al caducar la señal. Un almacén transaccional confiable deberá asignar y conservar secuencias monotónicas por ámbito, impedir reutilización y restaurar el historial; este módulo solo valida el lote recibido. La aceptación de evidencia es una instantánea: revocación y reconstrucción requieren un host real.

**TODO antes de integración**: conectar únicamente cuando runtime, D1 y puente proporcionen identidad autenticada, aislamiento de propietario, procedencia independiente de evidencia y persistencia de revisiones; proteger también el reloj y la configuración del host. No exponer la fábrica ni el verificador como entrada remota, no tratar la proyección como autorización y no conectar ejecutores hasta contar con políticas servidor verificadas. No se ha conectado este prototipo a D1, puente ni runtime.

## Relación con ERAS PR #20
No fusionar ni desplegar sobre pruebas fallidas. El banco de trabajo mutable del PR #20 debe integrarse después de estabilizar CI y adaptar el proyector a `snapshot.nodes`. No se sustituye la casa existente.

## Incremento: contrato de inventario y trazabilidad visual (22-12-2026)

Sobre `main` 7007dad, se reproducen y corrigen cuatro regresiones del
registro ampliado de capacidades: listas con huecos aceptadas por el núcleo,
listas y salas con huecos aceptadas por ERAS, congelación accidental de listas
del llamante y estados de marcadores que no coinciden con el último evento.
Las listas del inventario son copias densas e inmutables. La ficha conserva
`id` canónico de capacidad y añade `nodeId` para resolver un clic del renderer
sin inferir identidades por posición o texto. La geometría continúa en
`snapshot.nodes`, separada del inventario, sin contenido privado.

Sin un evento, el adaptador no admite un marcador `operativa`. Cuando
existen eventos, exige que el estado visual coincida con el último del
marcador, también tras caducar una señal. Es una comprobación de coherencia,
no un segundo verificador de evidencia ni una prueba de autenticidad: el host
autorizado sigue siendo la única fuente de autoridad. No se conectan ejecutores.

### Siguiente entrega propuesta (no implementada aún)

1. Adaptador de servidor autenticado: construir la proyección desde el
   propietario de sesión y revisiones persistidas, nunca desde un owner
   declarado por el navegador. Probar restauración y separación de usuarios.
2. En la casa existente, enlazar el resultado del raycast por `nodeId` al
   inventario y mostrar estado, función y limitaciones sin conceder permisos.
   Mantener chat sin 3D y comprobar navegación táctil, escritorio y caducidad.
3. Verificar despliegue privado y puente real con Qwen, usando una conversación
   de prueba y una instancia aislada; no compartir claves ni copiar memorias.
   Si el alojamiento de Sites no está disponible, preparar primero la instancia
   local y documentar las dependencias del proveedor de identidad y D1.
4. Promover mejoras de IA, vídeo, música y rendimiento solo con comparaciones
   repetibles, recursos reales y revisión; no simular un entrenamiento ni
   presentar la geometría declarativa como render GPU verificado.
