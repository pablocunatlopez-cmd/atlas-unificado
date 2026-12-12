# Continuidad de Lía: PR 11

Instantánea de trabajo del 2 de diciembre de 2026. Este documento describe una
rama de trabajo, no un despliegue ni una integración fusionada. Antes de actuar,
comprueba el estado actual del repositorio y no descartes cambios existentes.

## Dónde continuar

- Repositorio: `pablocunatlopez-cmd/atlas-unificado`.
- PR: [#11 — Connect resident world, memory, and conversation](https://github.com/pablocunatlopez-cmd/atlas-unificado/pull/11).
- Rama: `lia-world-runtime`. La última versión de código verificada era
  `fee0e4737ccf5e66253541582afd87cb49ddef45`; puede haber commits posteriores,
  incluido el que añade esta nota.
- El PR estaba abierto y no se fusionó. Comprueba de nuevo su estado y los
  checks antes de tomar decisiones.
- La arquitectura, lo implementado y sus límites están en
  [LIA_INTEGRATION_STATUS.md](LIA_INTEGRATION_STATUS.md).

En VS Code, abre un clon del repositorio y selecciona la rama del PR:

```sh
git fetch origin
git switch lia-world-runtime
git status --short --branch
git log -5 --oneline
```

Si la rama aún no existe localmente, usa
`git switch --track origin/lia-world-runtime` en lugar de `git switch lia-world-runtime`.
Para continuar desde GPT, facilita la URL del PR y pide que lea este archivo y
`docs/LIA_INTEGRATION_STATUS.md` en la rama del PR. Debe consultar el estado
actual en GitHub: una sesión nueva no recibe automáticamente el historial
anterior ni acceso al ordenador, las credenciales o el repositorio.

## Cambios realizados

- `bbdf689`: completa correcciones de tipos y compilación cloud, estrecha el
  resultado de cancelación del chat, actualiza expectativas de dos pruebas de
  UI y excluye del lint Three.js vendorizado.
- `fee0e47`: corrige los errores de lint cloud mediante enlaces internos,
  tipos, componentes y sincronización de estado; actualiza una expectativa de
  la vista de conocimiento. Quedan avisos de lint, fuera del alcance acordado.
  Hay supresiones puntuales de la regla de efectos, no una desactivación global.
- Cambios posteriores: botón de habitantes operativo, memorias nuevas
  clasificadas por defecto como `DESCONOCIDO` y prototipo de exploración de
  barrio con ocho objetivos. El recorrido protege también el tramo desde el
  inicio; los validadores cloud y local deben mantenerse sincronizados.

El barrio no tiene interiores, necesidades, relaciones, rutinas ni guardado
de partida. La prueba simula el runtime y completa los ocho objetivos, pero no
sustituye la comprobación visual en navegador ni prueba que Qwen real seleccione
la variante. La selección local por texto y la selección por el plan del modelo
son rutas distintas.

## Comprobaciones

Las comprobaciones de código listadas abajo se ejecutaron sobre `fee0e47`. La
guía actual se añadió después, en `4aee1d7`.

| Comprobación | Resultado |
| --- | --- |
| `npm test` en la raíz | 1.246 correctas, 9 omitidas |
| `pnpm exec tsc --noEmit` en `cloud` | Correcto |
| `pnpm run build` en `cloud` | Correcto |
| `pnpm exec eslint . --ignore-pattern dist --ignore-pattern .next --quiet` en `cloud` | 0 errores; los avisos no se comprobaron con `--quiet` |
| `node --test lib tests` en `cloud` | 232 correctas, 1 fallo conocido |
| [Actions 46890295211](https://github.com/pablocunatlopez-cmd/atlas-unificado/actions/runs/46890295211) | Correcto para `fee0e47` |

Tras corregir la expectativa del enlace, se verificó localmente:

| Comprobación | Resultado |
| --- | --- |
| `npm test` en la raíz | 1.246 correctas, 9 omitidas |
| `node --test lib tests` en `cloud` | 233 correctas |
| `pnpm exec tsc --noEmit` en `cloud` | Correcto |
| `pnpm exec eslint . --ignore-pattern dist --ignore-pattern .next --quiet` en `cloud` | 0 errores |
| `pnpm run build` en `cloud` | Correcto |

Con el prototipo de barrio y la corrección del recorrido se repitieron las
comprobaciones locales: 1.248 pruebas raíz correctas (9 omitidas), 235 pruebas
cloud correctas, TypeScript y compilación correctos, y lint sin errores con
`--quiet`. La prueba del barrio ejecuta un plan validado con ocho objetos
adicionales en un runtime simulado y comprueba la recogida y el reinicio.

El workflow `.github/workflows/atlas-tests.yml` se amplió para ejecutar la suite
cloud completa (`node scripts/test-cloud.mjs`), TypeScript y el build además de
las pruebas raíz. No ejecuta lint. El resultado histórico de `workflow_dispatch`
no demuestra que los checks automáticos del PR ni los workflows actuales estén
aprobados: revisa los checks del SHA actual por separado.

## Continuidad: privacidad y chat móvil

La dirección del proyecto sigue siendo desarrollar a Lía con personajes y un
universo interior 3D, relacionando ese mundo con funciones de código. Pablo
describe el marco como su análisis jungiano de la mente y la metáfora de la
mente como espacio habitado de *Inside Out*. El chat móvil privado y la
investigación refuerzan esa visión: no sustituyen la casa ni convierten sus
personajes en agentes autónomos por sí mismos. Mantener personajes propios y
distinguir las conexiones reales de las que aún son objetivos.

En la rama `atlas-private-chat-hardening` se prepararon controles de propietario
y consentimiento para investigación y revisiones, retención de conversaciones,
conservación de vídeos y métricas diferenciadas del constructor. Consulta
`docs/CHAT_RETENTION.md` antes de desplegar o activar la limpieza: requiere
migración y configuración, y permanece omitida hasta establecer explícitamente
`ATLAS_RETENTION_ENABLED=true` en Actions.

Con Node 22.20 se ejecutaron 1.257 pruebas raíz correctas (9 omitidas), 255
pruebas cloud correctas, tipos, lint con `--quiet` y compilación. Las pruebas
cloud aplican las migraciones a SQLite local; no prueban D1 desplegado. Consulta
`git status` para comprobar los cambios locales antes de continuar.

El workflow manual de Actions para el commit `cd8f9fb` terminó correctamente
en sus dos trabajos. Los eventos automáticos del PR quedaron en
`action_required`; el resultado manual no verifica automáticamente commits
posteriores ni el despliegue. La casa deja de presentar resultados antiguos
como estado actual y limita la atribución terminal a la fase del puesto.

La rama añade borrado manual de conversaciones desde el historial: exige sesión
del mismo origen, solo elimina datos del propietario, rechaza conversaciones
con trabajos activos y conserva vídeos y proyectos terminados. También retira
la referencia al contraste de investigación asociado; los expedientes, copias
en otros turnos y copias de seguridad permanecen aparte. La limpieza física
programada sigue siendo opt-in y no se ha habilitado en producción.

La ficha de investigación recupera una ejecución y sus extractos por enlace
privado, incluso fuera de los 18 intentos recientes. Al recibir una URL compatible
de GitHub intenta resolver el commit sin afirmar que ese código se haya leído o
probado. El propietario puede solicitar un contraste provisional al modelo
principal local: las citas se verifican literalmente contra extractos enviados,
pero su significado y la independencia de las fuentes no quedan verificados.
Refutación muestra los últimos expedientes y sus propuestas; véase
`cloud/docs/autonomy.md` para los límites y la retención del chat.

Quedan pendientes el recorrido real desde navegador móvil con dos cuentas,
puente y Qwen, la prueba de Windows limpio, la comprobación de Actions del SHA
publicado y comprobar el contraste con Qwen real y revisión humana. No se
ha configurado ni activado la limpieza real, y las pruebas simuladas no demuestran
inferencia real.

## Discrepancia de continuidad resuelta

La prueba cloud ampliada esperaba que `conversationUrl` terminase en un UUID
privado, mientras que `scripts/export-cloud.mjs` redacta deliberadamente el
enlace como `#origen` para la copia pública. La prueba ahora exige esa
redacción; la suite completa pasó con 233 pruebas. Para repetir:

```sh
cd cloud
node --test tests/atlas-spiral.test.mts
```

## Preparación y límites

Las comprobaciones de esta sesión se hicieron con dependencias instaladas en la
raíz y en `cloud`, Node compatible con los requisitos del proyecto y
`pnpm@11.25.0`. Si faltan dependencias, desde la raíz se puede ejecutar
`npm ci --ignore-scripts` y, desde `cloud`,
`pnpm install --frozen-lockfile --ignore-scripts`. No incluir credenciales,
memoria privada, bases de datos, pesos ni configuraciones locales en Git.

Las pruebas con modelos simulados y la compilación no demuestran despliegue en
Sites, disponibilidad del puente ni inferencia real con Qwen. No fusionar el PR
sin una decisión explícita del usuario.
