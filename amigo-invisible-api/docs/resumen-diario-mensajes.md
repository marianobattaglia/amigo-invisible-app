# Resumen diario de mensajes

El job consulta los grupos sorteados cuyo organizador activó el resumen. Cada cuenta recibe hasta ocho mensajes de ese día, desde la medianoche de Buenos Aires hasta el corte, incluidos los ya leídos. Si no hay mensajes elegibles o la cuenta carece de un correo verificado en Firebase Auth, se omite el envío. Los mensajes posteriores al corte quedan fuera del correo.

## Configurar Render y Gmail

1. Creá un **Cron Job** separado por entorno, con el repositorio de la API, directorio raíz `amigo-invisible-api`, Build Command `npm ci` y Command `npm run digest:send`.
2. Elegí el horario UTC en **Schedule**. Por ejemplo, `0 0 * * *` equivale a las 21:00 de Buenos Aires y requiere `DIGEST_CUTOFF_UTC=00:00`. Si movés el horario, actualizá ambos valores. Guardá y desplegá el cambio antes del próximo corte. [Cron Jobs de Render](https://render.com/docs/cronjobs)
3. Cargá las credenciales Firebase del entorno en `FIREBASE_SERVICE_ACCOUNT` o `FIREBASE_SERVICE_ACCOUNT_BASE64`. Configurá `DIGEST_ENVIRONMENT` en `staging` o `production`, `DIGEST_TIME_ZONE=America/Argentina/Buenos_Aires` y `DIGEST_APP_URL` con la URL general de la app en ese entorno.
4. En el proyecto Google Cloud que administra al remitente, habilitá **Gmail API** y autorizá la cuenta con OAuth usando el permiso `https://www.googleapis.com/auth/gmail.send` y acceso offline. Guardá en el job `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` y el correo de esa misma cuenta en `DIGEST_FROM`. En un cliente externo en estado **Testing**, Google vence el refresh token a los siete días. Revisá el estado de publicación y los requisitos de verificación antes de habilitar el envío permanente. [Autorización de Gmail](https://developers.google.com/workspace/gmail/api/auth/web-server) · [Vencimiento de tokens](https://developers.google.com/identity/protocols/oauth2#expiration)
5. En staging, configurá `DIGEST_TEST_EMAILS` con las direcciones de prueba verificadas en Firebase, separadas por comas. Solo se envía a esas cuentas. Una vez verificados los valores del job, desplegá con `DIGEST_ENABLED=true`. Mantené las credenciales fuera del repo y cargalas solo en el job.

## Probar y operar

- En staging, activá el interruptor en un grupo sorteado y enviá mensajes de prueba a una cuenta de la lista. Programá el corte para después de esos mensajes. Verificá el correo en celular y escritorio, que solo aparezcan los roles **Amigo Invisible** y **Destinatario** y que el segundo intento para el mismo corte no envíe duplicados. Probá también un grupo apagado o una fecha sin mensajes.
- El job normal calcula el último corte UTC previsto. Para un reintento manual usá el corte original en formato ISO UTC, por ejemplo `npm run digest:send -- 2030-12-10T00:00:00.000Z`. El primer corte registrado en Firestore para cada fecha local y ambiente queda fijo, aun si cambia el horario después.
- En Firestore, `dailyDigestRuns` guarda el corte y su subcolección `deliveries` conserva el estado por cuenta. `sent` queda cerrado. `failed` permite reintentar el rechazo confirmado con los mismos mensajes de los grupos que sigan habilitados. `uncertain` y una reserva que quedó en `sending` requieren revisar el correo enviado del remitente antes de cualquier reenvío. Un reinicio del job respeta la reserva. Los logs muestran recuentos y estados, sin textos ni correos.
- Para pausar el servicio, suspendé el Cron Job o desplegá con `DIGEST_ENABLED=false`.

Para pruebas locales, corré `node --test test/daily-digest.test.js` y el script de integración con los [emuladores de Firebase](../README.md). La integración usa un transporte simulado.
