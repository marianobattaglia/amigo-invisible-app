# Proposal

## Why

Los datos de un intercambio pueden cambiar después de crear el grupo. En particular, una fecha vencida no siempre significa que ya se entregaron los regalos y el organizador necesita poder corregirla.

## What Changes

- Permitir solo al creador editar nombre, descripción, monto y modalidad, y fecha de entrega desde la pantalla del grupo.
- Validar que la fecha modificada sea hoy o posterior, según la zona horaria del grupo.
- Permitir editar grupos antes o después del sorteo, incluso finalizados; al cambiar una fecha vencida por hoy o una fecha futura, el grupo deja de figurar como finalizado.
- Reflejar los datos guardados en las vistas correspondientes sin alterar participantes, asignaciones ni conversaciones.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `flujo-grupos-navideno`: edición autorizada de los datos del grupo y actualización de su estado según la fecha.

## Impact

Frontend: formulario de edición, permisos y actualización de vistas. API: nueva operación autenticada, validación y autorización del creador, con escritura segura en Firestore. Se revisarán documentación integrada, frontend y API, pruebas con Firebase y compatibilidad de despliegue.
