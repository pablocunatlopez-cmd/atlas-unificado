# Primer incremento del teatro cognitivo de Lía

## Auditoría y compatibilidad

`docs/LIA_INTEGRATION_STATUS.md` documenta un chat conectado a una cola autenticada, un puente local, referencias de memoria clasificadas explícitamente y una vista del mundo interno. No demuestra inferencia real de Qwen ni aprendizaje automático de las etiquetas. El runtime de Lía todavía no controla por sí mismo el 3D. El contrato del teatro debe complementar esos componentes, no duplicarlos.

## Incremento añadido

`continuous/lia-cognitive-theatre.mjs` es una función pura que transforma un cambio de estado de hipótesis, ya autorizado y documentado por evidencia, en un evento de escena. No comprueba la verdad, no persiste, no llama a Qwen y no modifica la casa activa. Las seis perspectivas son funciones narrativas, no agentes independientes. `continuous/lia-cognitive-theatre.test.mjs` incluye pruebas focalizadas; no se afirma que se hayan ejecutado.

## Integración pendiente

1. Conectar el registro de hipótesis real con este proyector, validando usuario, conversación y evidencia en el servidor. El argumento `autorizado` nunca debe proceder directamente del cliente ni sustituir un control de acceso.
2. Evitar eventos repetidos u obsoletos con una revisión monotónica por hipótesis y una transición explícita.
3. Proyectar eventos saneados al 3D y a una alternativa textual accesible, distinguiendo siempre metáfora de hecho.
4. Probar aislamiento entre usuarios, correcciones, refutación, reconstrucción y eliminación de memorias.
5. Verificar por separado la inferencia Qwen real y el despliegue Sites. No equiparar una actualización simbólica a aprendizaje neuronal.

No se ha modificado la ruta activa del chat ni la casa; no se ha desplegado nada.
