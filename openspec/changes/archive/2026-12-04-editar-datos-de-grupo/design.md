# Design

## Context

La creación ya valida nombre, monto, modalidad, descripción y fecha; `calendarDays` compara días en la zona del grupo. El estado del sorteo se guarda por separado de la finalización, que se calcula a partir de la fecha. La vista previa y la posterior al sorteo tienen componentes distintos; la API verifica pertenencia y creador mediante `organizer`.

## Goals / Non-Goals

**Goals:** Autorizar y validar en servidor, reutilizar reglas existentes y reflejar la nueva fecha en todos los recorridos, incluidos grupos históricos.

**Non-Goals:** Cambiar integrantes, asignaciones, zona horaria de grupos existentes o historial de conversaciones; enviar notificaciones por edición.

## Decisions

- Agregar una operación de edición autenticada en la API, con lista explícita de campos y comprobación transaccional de membresía y creador. No confiar en ocultar controles ni permitir modificar propiedades administrativas desde el cliente.
- Aceptar cambios parciales para que la edición de otro campo no obligue a cambiar una fecha histórica vencida. Validar una fecha únicamente cuando se modifica, usando la zona guardada y el día actual al confirmar. Para grupos antiguos sin zona, adoptar y guardar la zona del navegador del creador al establecer una fecha; validar que sea una zona IANA. Mantener una zona existente sin cambios.
- Reutilizar límites de creación: nombre obligatorio de hasta 100 caracteres, monto numérico positivo y finito, modalidad existente y descripción opcional de hasta 2000 caracteres. Validar en UI y API; conservar los campos no enviados.
- Ofrecer edición en ambas variantes del grupo solo al creador. Tras guardar, actualizar o recargar los datos del grupo; las listas, invitaciones y demás vistas obtienen los valores guardados al consultarlas. El cálculo existente determina si el grupo está finalizado y si están permitidos ingreso o sorteo.
- Actualizar solo campos solicitados dentro de una transacción para evitar sobrescribir cambios ajenos. Controlar respuestas tardías, errores de validación, cambio de sesión y pérdida de respuesta, sin afirmar que un guardado incierto se confirmó.

## Risks / Trade-offs

- [Fecha vencida en una sesión sin sortear] → Al moverla al presente o futuro, las reglas existentes pueden volver a habilitar incorporaciones y sorteo; verificar explícitamente que un grupo sorteado siga cerrado.
- [Grupos históricos sin zona] → Persistir la zona seleccionada al fijar la fecha para que los cálculos no dependan del navegador de quien consulte después.
- [Cambios simultáneos] → Actualizaciones parciales y transacción evitan sobrescribir campos no editados; confirmar permisos y fecha vigente al escribir.

## Migration Plan

No se requiere migración masiva. Publicar primero la API compatible con clientes anteriores y luego el frontend que usa la operación nueva. Ante rollback, desactivar la edición en frontend antes de revertir la API; los datos guardados siguen usando el modelo existente.
