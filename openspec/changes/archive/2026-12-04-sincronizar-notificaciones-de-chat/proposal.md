# Proposal

## Why

La campana informa que hay mensajes sin leer, pero la lista de chats de cada grupo no permite identificar cuál conversación tiene novedades. Ambos accesos deben reflejar la misma lectura para evitar avisos contradictorios.

## What Changes

- Mostrar un indicador visible y accesible en cada tarjeta de chat con mensajes recibidos sin leer, dentro del grupo correspondiente.
- Sincronizar el indicador y la campana al recibir y leer mensajes, independientemente del acceso usado para abrir el chat.
- Mantener los avisos de otros chats y proteger los mensajes nuevos que lleguen durante la lectura.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `flujo-grupos-navideno`: indicadores de mensajes sin leer en las tarjetas de chat y sincronización con las notificaciones del encabezado.

## Impact

Frontend: lista de chats, estado de notificaciones compartido y accesibilidad. Se espera reutilizar `GET /notifications` y el mecanismo existente de lectura de la API sin cambios de contrato ni migración de datos. Se verificará el recorrido con Firebase de desarrollo y se revisarán los tres ámbitos de documentación.
