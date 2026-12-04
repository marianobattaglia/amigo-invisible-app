# Design

## Context

La API mantiene una notificación por usuario y conversación, con el identificador del último mensaje recibido. `GET /notifications` devuelve los avisos por grupo y chat; la lectura elimina el aviso en una transacción solo si coincide el mensaje informado. El encabezado consulta cada 20 segundos y escucha `chat-read`; el chat emite ese evento cuando la API confirma la eliminación. La vista del grupo obtiene por separado sus chats.

## Goals / Non-Goals

**Goals:** Compartir el estado de notificaciones entre encabezado y tarjetas de chat, conservando privacidad, actualización periódica y protección ante mensajes concurrentes.

**Non-Goals:** Notificaciones push, contadores de mensajes individuales, avisos en la lista general de grupos o cambios a la semántica existente de lectura.

## Decisions

- Reutilizar el listado autorizado de notificaciones como fuente común en el frontend y asociar por `groupId` y `chatId`. Un estado compartido evita sondeos independientes que produzcan discrepancias; no se necesita ampliar el contrato de chats.
- Mantener el sondeo periódico existente y refrescar al confirmar la lectura. Mantener los avisos hasta que la API confirme su eliminación; no eliminarlos solo por pulsar el enlace. Ante lecturas en otra pestaña o dispositivo, la convergencia ocurre en el siguiente sondeo exitoso.
- El indicador acompaña a la tarjeta correspondiente, con una descripción accesible que no dependa exclusivamente del color. No se muestran identidades adicionales ni se generan avisos para historiales archivados.
- Descartar respuestas obsoletas al cambiar de sesión y evitar que respuestas anteriores sobrescriban una actualización más reciente; preservar el estado conocido y comunicar fallos sin afirmar que no hay pendientes.

## Risks / Trade-offs

- [Sondeo] → Los cambios externos pueden tardar hasta el próximo sondeo exitoso; no se promete actualización instantánea entre dispositivos.
- [Mensaje nuevo durante la lectura] → Mantener la comparación transaccional del identificador del mensaje en la API y volver a consultar el estado confirmado.
- [Respuesta tardía o fallo de red] → Gestionar contexto y orden de solicitudes, conservar el último resultado válido y permitir recuperación.

## Migration Plan

El frontend usa los contratos existentes, por lo que no hay migración ni orden coordinado de despliegue previsto. Revertir el frontend restaura la presentación anterior sin modificar las notificaciones guardadas.
