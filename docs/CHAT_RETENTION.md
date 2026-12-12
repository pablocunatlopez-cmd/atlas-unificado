# Retención del chat cloud

Las conversaciones caducan a los 90 días de su última apertura o mensaje
enviado o completado. Dejan de figurar en el historial y no se entregan trabajos
caducados al puente. La limpieza física es diaria, por lo que puede ocurrir
después del vencimiento; si la tarea falla o no está configurada, no ocurre.
Las reservas en ejecución aún vigentes se omiten hasta que terminen o caduquen.

La limpieza elimina mensajes, solicitudes y memorias ligadas a sus mensajes.
El historial permite borrar manualmente una conversación. La acción elimina
esos mismos datos y no está permitida mientras haya trabajo en cola o en
ejecución. Los proyectos del taller y vídeos terminados se conservan; los
vídeos cuya conversación se borró aparecen en **Cine → Vídeos conservados**.
Los expedientes de investigación, instantáneas ya copiadas en otras
conversaciones y copias de seguridad del proveedor no se borran con la
conversación. El borrado no puede retirar datos que ya se enviaron al PC.

## Preparación antes de activarla

1. Aplicar primero la migración D1 `0008_worthless_catseye.sql` al alojamiento
   y desplegar el código actualizado. Comprobar que la cuenta propietaria accede
   al chat y que los vídeos siguen disponibles.
2. Crear un secreto aleatorio independiente `ATLAS_RETENTION_TOKEN` de 32 a 200
   caracteres alfanuméricos, `_` o `-`; configurarlo en el Worker y como secreto
   homónimo en GitHub Actions. No reutilizar el token del puente.
3. Configurar el secreto de Actions `ATLAS_CLOUD_SITE_URL` con el origen HTTPS
   del Site. Si Sites requiere una credencial de acceso adicional, configurar
   `ATLAS_SITES_AUTH` con su token de servicio permitido. No guardar credenciales
   en el repositorio ni en logs.
4. Tras revisar y respaldar los datos, activar la limpieza configurando la
   variable de repositorio de Actions `ATLAS_RETENTION_ENABLED` a `true`.
   Sin ella, tanto las ejecuciones programadas como las manuales se omiten.
   El workflow se ejecuta diariamente y también admite ejecución manual. Un
   fallo de credenciales, despliegue o red se refleja como fallo de Actions;
   los datos no se eliminan por ello.

Al activarla, la primera ejecución puede borrar conversaciones **ya** inactivas
durante 90 días. Revisar y respaldar antes los datos que se deban conservar.
La limpieza procesa hasta 1.000 conversaciones por ejecución; si alcanza ese
límite, falla visiblemente para señalar que puede quedar trabajo pendiente.
Las comprobaciones locales con SQLite no prueban que Actions tenga acceso al
Site real ni la recuperación de copias del proveedor.
