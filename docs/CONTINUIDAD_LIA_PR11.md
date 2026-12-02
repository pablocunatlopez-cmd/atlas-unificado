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

## Comprobaciones sobre `fee0e47`

| Comprobación | Resultado |
| --- | --- |
| `npm test` en la raíz | 1.246 correctas, 9 omitidas |
| `pnpm exec tsc --noEmit` en `cloud` | Correcto |
| `pnpm run build` en `cloud` | Correcto |
| `pnpm exec eslint . --ignore-pattern dist --ignore-pattern .next --quiet` en `cloud` | 0 errores; los avisos no se comprobaron con `--quiet` |
| `node --test lib tests` en `cloud` | 232 correctas, 1 fallo pendiente |
| [Actions 46890295211](https://github.com/pablocunatlopez-cmd/atlas-unificado/actions/runs/46890295211) | Correcto para `fee0e47` |

El workflow `.github/workflows/atlas-tests.yml` comprueba sintaxis, pruebas raíz
y tres archivos de pruebas cloud concretos; **no** ejecuta el lint, TypeScript,
el build ni toda la suite cloud. Se lanzó con `workflow_dispatch`; su éxito no
demuestra que los checks automáticos del PR estén aprobados. Revisa los checks
del SHA actual por separado.

## Pendiente conocido

`cloud/tests/atlas-spiral.test.mts`, prueba «historical Q continuity is preserved
as a dated snapshot, separate from C», espera que `conversationUrl` termine en
`6acc3757-6920-83ed-948e-7ea0a7c08722`, pero
`cloud/data/continuity.json` contiene `#origen`. El valor ya era `#origen` en
`bbdf689`, antes de los cambios de lint. La suite ampliada falla por esta
discrepancia; no se ha determinado cuál de los dos valores es el correcto.

Para investigarlo:

```sh
cd cloud
node --test tests/atlas-spiral.test.mts
```

Revisar el historial y el uso de la URL antes de cambiar datos históricos o
ajustar la prueba; no hacer pasar el test ocultando la discrepancia. Después
repetir `node --test lib tests` desde `cloud` y las verificaciones relevantes.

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
