# Design

## Context

La API de Express administra la edición de grupos. Firebase Auth identifica a las cuentas y Firestore guarda asignaciones, conversaciones y mensajes. La API ya resuelve los roles de cada conversación y distingue el historial compartido. El resumen puede reutilizar esas reglas al seleccionar los mensajes.

## Goals / Non-Goals

**Goals:** Ejecutar el envío fuera del ciclo de vida del servidor web. Mantener una ventana diaria fija y proteger la identidad de las contrapartes en el correo.

**Non-Goals:** Pantalla de resúmenes, envío a demanda desde la app y configuración de horarios por grupo.

## Decisions

- **Horario.** Configurar la hora global en el campo Schedule de un Cron Job separado en Render. Render usa UTC. La zona del día de negocio se define en el job mediante `DIGEST_TIME_ZONE=America/Argentina/Buenos_Aires`. Por ejemplo, para 21:00 de Buenos Aires usar `0 0 * * *` y tomar como fecha de negocio el día local del corte. Documentar cómo pasar el corte previsto al proceso y cómo repetirlo explícitamente ante fallos, incluso si el reintento cruza medianoche. El horario efectivo se decide al configurar el ambiente.
- **Ejecución.** Ejecutar un comando Node del proyecto API que acceda a Firebase y al proveedor transaccional. El proceso arranca, procesa y termina en forma independiente del servicio web de Render y del frontend en Vercel. Las credenciales viven en el entorno del job. Mantener producción y staging separados y usar destinatarios de prueba en staging.
- **Remitente.** Para el piloto, usar `Amigo Invisible <tuamigoinvisible.info@gmail.com>` mediante la API de Gmail con OAuth. Configurar la dirección del remitente y las credenciales de OAuth en el entorno del job de Render. La cuenta remitente se autoriza para enviar. El destinatario sigue siendo el correo verificado de Firebase Auth.
- **Selección.** Consultar grupos habilitados con sorteo, resolver los dos roles con las mismas reglas de acceso que el chat y filtrar mensajes por fecha y autor. Deduplicar por identidad interna del mensaje y ordenar por fecha con desempate estable. Aplicar el límite después de combinar los grupos. Buscar el correo verificado de la cuenta en Firebase Auth. Si falta o la cuenta está deshabilitada, omitir el envío.
- **Entrega.** Persistir en Firestore el estado por cuenta, fecha de negocio y ambiente. Reservar el envío de forma atómica y mantener la selección estable al reintentar. Si el proceso pierde la respuesta de Gmail o se interrumpe después de iniciar el envío, marcar el resultado como incierto para revisión operativa antes de volver a enviar. Registrar recuentos y estados sin cuerpos de mensajes ni direcciones.
- **Plantilla.** Usar HTML de una columna con estilos en línea, ancho fluido, colores de los dos chats y alternativa en texto plano. Mostrar los mensajes seleccionados en orden cronológico dentro de cada conversación. Escapar el texto escrito por los participantes. Los nombres que un participante escriba voluntariamente en un mensaje forman parte de ese contenido. El enlace para abrir la app usa una URL general.

## Risks / Trade-offs

- Los mensajes posteriores al corte quedan fuera del resumen de ese día y tampoco aparecen al día siguiente. Elegir el corte teniendo en cuenta esa ventana.
- El proveedor de correo procesa el contenido seleccionado. Verificar las condiciones de retención y desactivar el seguimiento de mensajes y clics cuando el proveedor lo permita.
- Clientes de correo con soporte CSS desigual. Usar una estructura que conserve la legibilidad con estilos limitados y verificar en clientes móviles y de escritorio.

## Migration Plan

Desplegar la API con la preferencia compatible con grupos existentes, después el control en el frontend y finalmente el job. Probar con datos y direcciones de staging antes de habilitar producción. Para detener envíos, suspender el job.
