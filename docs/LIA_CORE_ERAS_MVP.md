# LÍA CORE + ERAS: arquitectura y criterios de aceptación

## Realidad existente
No reemplazar chat cloud, D1, puente saliente, Qwen local, roster ni motor Three.js. `cloud/lib/core/lia-runtime.mjs` gestiona identidad y contexto, pero no coordina por sí mismo acciones o escenas; `lia-inner-world.tsx` es CSS. `continuous/atlas-eras-runtime.mjs` puede renderizar snapshots `schemaVersion:1` con nodos; no existe todavía un host visual desplegado ni un avatar articulado verificado. ERAS es el motor dentro de ATLAS, no un juego independiente.

## Arquitectura propuesta
Usuario autenticado -> cola D1 -> puente -> LÍA CORE (identidad, registro de capacidades, memoria por propietario, selector ATLAS, políticas, coordinador de acciones, registro de acontecimientos) -> ejecutores existentes; salida de eventos saneados -> proyector ERAS -> adaptador de escena `schemaVersion:1` -> runtime Three.js. La capa 3D es una **proyección** de capacidades y hechos registrados, no una fuente de autoridad ni un sensor. LOR-ΩΣ conserva O,A,X,R,T,I,C,E,M,P,F,Σ, con A=ambiente y E=escala. Los personajes son perspectivas de trabajo con contrapesos, no procesos autónomos.

## MVP: mundo cognitivo
Tres espacios iniciales: biblioteca (memoria), taller (herramientas y pruebas), tribunal (procedencia y contrastes). Marcadores con cinco estados `operativa`, `experimental`, `simulada`, `no_implementada`, `desconocida`; ante señal caducada mostrar `desconocida`. Al seleccionar un marcador mostrar su capacidad, estado, prueba o motivo de ausencia; no mostrar mensajes privados, rutas ni prompts en telemetría compartida. La UI no concede permisos. Los eventos versionados permiten reproducir y comparar revisiones. El MVP no incluye cuerpo robótico ni simulación física.

## Fases y puertas de aceptación
- F0 inventario: rutas existentes documentadas, sin duplicar motores; revisión de límites de autenticación, D1, puente y Three.js. **Criterio**: contratos y dependencias identificados. **Estado**: revisión documental, sin test integral.
- F1 núcleo declarativo: catálogo único, estados validados, secuencias estrictamente crecientes, eventos únicos, procedencia etiquetada. **Criterio**: pruebas de duplicados, secuencias y estados. **Estado**: prototipo local 7/7.
- F2 privacidad y permisos: eventos privados aislados por propietario, proyección sin contenido sensible, sin ejecución implícita. **Criterio**: pruebas de acceso cruzado y denegación. **Estado**: pruebas unitarias de proyección; pendiente autenticación servidor y pruebas de integración.
- F3 ERAS visual: mapear espacios y marcadores al snapshot de nodos del renderer existente; selección, navegación, refresco, estado obsoleto. **Criterio**: pruebas de adaptador y navegador móvil/escritorio. **Estado**: pendiente; la salida `rooms/markers` no es aún un snapshot de Three.js.
- F4 personajes y acciones: selector ATLAS, LOR-ΩΣ, contrapesos y ejecutores autorizados; sin acciones directas desde 3D. **Criterio**: integración con cola y ejecutores, rechazo de acciones no autorizadas. **Estado**: pendiente.
- F5 memoria y rigor: recuperación voluntaria por propietario, evidencias enlazadas, distinción HECHO/INFERENCIA/HIPOTESIS/METAFORA/REFUTADO/DESCONOCIDO. **Criterio**: restauración y borrado probados, sin atribuir certeza falsa. **Estado**: componentes existentes parciales; integración pendiente.
- F6 calidad y evolución: pruebas CI, capturas de navegador, p95 de fotograma comparable, rollback, auditoría de propuestas de motor. **Criterio**: no hay regresión de navegación, privacidad, etiquetas ni rendimiento >5% p95; revisión humana antes de promoción. **Estado**: pendiente de benchmark real.
- F7 avatar y gemelo robótico: animación, voz, percepción y simulación de actuadores sin hardware. **Criterio**: interfaces simuladas, parada segura y límites, sin reclamar control físico. **Estado**: futuro.

## Comprobación y mejora de diseño
El primer corte es deliberadamente **sin efectos secundarios**: `createLiaCore` reconstruye un estado validado, `projectErasCognitiveWorld` entrega marcadores saneados y `requestCapability` no ejecuta ninguna acción. Los eventos de heartbeat no pueden marcar una capacidad como operativa. La marca `verified_test` del prototipo es un campo de entrada, NO una prueba criptográfica o autorización: en producción solo un verificador servidor puede emitirla. Los estados iniciales del catálogo tampoco están certificados por el prototipo; el servidor debe derivarlos de un registro de evidencias. No se debe conectar este módulo directamente a solicitudes no confiables ni publicar el estado de todos los usuarios. Falta introducir versionado persistente, timestamps/frescura, verificador de evidencias y contratos de eventos por ámbito antes de integración real.

## Relación con ERAS PR #20
No fusionar ni desplegar sobre pruebas fallidas. El banco de trabajo mutable del PR #20 debe integrarse después de estabilizar CI y adaptar el proyector a `snapshot.nodes`. No se sustituye la casa existente.
