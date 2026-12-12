# Trabajo en vivo ligado a sesión (P3)

## Objetivo

Que Atlas **no** mejore Lía por sí solo solo porque el PC está encendido.
Una revisión autónoma “en vivo” solo tiene sentido cuando:

1. El servidor declara `liveCycleEnabled: true` vía **`ATLAS_LIVE_CYCLE_ENABLED=1`** (por defecto **apagado**).
2. `ATLAS_OWNER_USER_ID` identifica a la cuenta propietaria en el servidor.
3. Esa cuenta solicita la revisión y mantiene una pestaña con opt-in activo y visible (latido fresco).

## Piezas

| Capa | Archivo | Rol |
| --- | --- | --- |
| Flag servidor | `cloud/lib/live-cycle-flag.ts` | Lee `ATLAS_LIVE_CYCLE_ENABLED` (default false) |
| Contrato | `cloud/lib/session-heartbeat.ts` | Payload v1; fail-closed si pestaña oculta u opt-out |
| API | `/api/cloud/session-heartbeat` | GET estado; POST latido; **no** encola trabajo |
| UI | `LiveWorkOptIn`, `SessionHeartbeatStatus` | Interruptor + lectura honesta |
| Puerta PC | `continuous/session-live-work-gate.mjs` | Interpreta el GET; `mayStartLiveWork` |
| Puente | `continuous/atlas-cloud-bridge.mjs` | Reporta `sessionLiveWork` en cada tick |

## Comportamiento del puente

- **Siempre** consulta el GET de latidos y lo escribe en `cloud-bridge-status.json` (`sessionLiveWork`).
- Chat, vídeo, LOR, mundos: **no** dependen del opt-in (siguen el claim normal).
- Trabajos `review` (revisión autónoma): tanto el servidor al entregar como el
  puente al iniciar exigen un latido fresco y el ciclo activo. El servidor solo
  acepta revisiones de la cuenta propietaria y rechaza trabajos antiguos de
  otras cuentas al reclamarlos.

## Cómo activar el ciclo (decisión explícita)

1. Publicar Sites con la API de latidos y la UI de opt-in.
2. En el entorno de Sites / Worker: configurar `ATLAS_OWNER_USER_ID` con el ID
   de usuario autenticado del propietario y `ATLAS_LIVE_CYCLE_ENABLED=1`.
3. Reiniciar el puente actualizado.
4. Con la cuenta propietaria, abrir la casa o `/actividad/`, activar **Trabajo en vivo · on** y dejar la pestaña visible.

Hasta el paso 2, `mayStartLiveWork` será siempre false: el sistema falla cerrado.

## Qué no hace este contrato

- No prueba que una mejora esté integrada (eso es evidencia tipada).
- No sustituye el lease del puente ni el token del coordinador.
- No almacena latidos de forma durable (memoria por isolate).
- El control se comprueba al iniciar cada revisión, no durante su ejecución.
  Una retirada de consentimiento puede tardar hasta 30 segundos en reflejarse;
  distintos isolates pueden impedir ver el latido y bloquear la revisión.
- **No enciende el ciclo por sí solo** al desplegar código: hace falta la variable de entorno.
