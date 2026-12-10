# Proposal

## Why

Los participantes pueden recibir un resumen diario por correo para ponerse al día con los mensajes de sus grupos.

## What Changes

- Agregar un interruptor en la edición del grupo, disponible solo para el organizador y apagado inicialmente.
- Programar un envío diario global con hasta ocho mensajes recibidos ese día entre ambos roles y todos los grupos habilitados. Omitir el correo si no hay mensajes elegibles.
- Diseñar un correo adaptable con el estilo del chat y etiquetas de rol que preserven el anonimato.

## Capabilities

### New Capabilities

- `resumen-diario-mensajes`: preferencias por grupo, selección, envío programado y presentación del resumen por correo.

### Modified Capabilities

## Impact

Edición del grupo en el frontend, actualización del grupo en la API, Firestore, Firebase Auth, un job programado en Render, un servicio transaccional de correo y documentación de operación.
