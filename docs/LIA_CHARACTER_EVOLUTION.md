# LÍA · Bosque de funciones y evolución

## Bosque funcional: personajes, modelos y nuevas espirales

El catálogo de habitantes existente conserva IDs, puestos y procesos reales.
`liaCharacterForest()` añade ramas de modelos candidatos asignadas a 18
personajes funcionales, sin atribuir agencia a los seis espectadores. La
selección es consultiva: pesos publicados no significa instalados, gratuitos
sin costes de hardware o superiores a la alternativa local. Las referencias
upstream y los criterios por rama están en `continuous/lia-neural-branches.mjs`.
Para 12 GB de VRAM, ejecutar candidatos secuencialmente y medir el pico real.

Cada espiral mantiene hipótesis y predicción (Atlas/Mundo Mental),
observación y acción pendiente (Ion/Mundo Físico), y sorpresa (Dios/Suceso).
Ada (`refutation-candidate`) es contrapeso; solo una decisión basada en
evidencia y revisión humana puede promover una candidata. El código reutiliza
`atlasReviewPlan` y `spiralEvent`/`spiralRevision`; una revisión conserva los
sucesos y produce una tangente temporal sin reescribir lo anterior. No
modifica pesos ni añade permisos.

Endpoints locales:
- `GET /lia/character-forest`: catálogo y ramas, sin memoria privada.
- `POST /lia/spiral/plan`: mismo origen y token local, JSON acotado con
  `characterId` y `branchId`. Devuelve una propuesta exportable con archivos
  de referencia fijos y criterios de aceptación. No ejecuta, persiste, escribe
  en GitHub ni autentica recibos de pruebas aportados externamente.

Siguiente integración: enlazar el resultado a la cola D1/puente bajo identidad
autenticada; reproducir pruebas con un modelo disponible, comprobar evidencia
según el contrato existente y someter cambios de código a revisión y CI.
El árbol visual y la actividad del universo no acreditan mejora de pesos.
