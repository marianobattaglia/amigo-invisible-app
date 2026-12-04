# Proposal

## Why

Abrir una ruta directa debe tener el mismo resultado que llegar desde la interfaz, con permisos aplicados por la API y una salida clara ante sesión vencida, recursos inaccesibles o servicios lentos. El secreto del sorteo depende de los datos que el servidor entrega, porque el navegador permite inspeccionar cualquier dato recibido.

## What Changes

- Definir la navegación para enlaces directos, recargas, cambio de cuenta y retorno tras iniciar sesión. Conservar el ingreso por código y enlace.
- Verificar permisos por cuenta, grupo, conversación y estado. Mantener el sorteo, la eliminación de grupos y la remoción de integrantes como acciones del organizador. La finalización por fecha sigue siendo automática.
- Revisar respuestas, errores, notificaciones, cachés y archivos publicados para reducir datos privados y preservar el alias del amigo invisible. Quitar diagnósticos de la consola de la SPA en producción y sanear los registros operativos de la API.
- Centralizar disponibilidad, carga lenta, tiempos de espera y recuperación en el cliente HTTP. Evitar duplicados cuando se corta una respuesta después de enviar una acción.
- Agregar pruebas de autorización, privacidad y recuperación, y documentar la operación en los tres README del monorepo.

## Capabilities

### New Capabilities

- `resiliencia-api` — Disponibilidad, espera, recuperación y entrega segura de acciones desde la SPA.

### Modified Capabilities

- `flujo-grupos-navideno` — Complementar el flujo existente con requisitos de autorización, navegación y privacidad en producción.

## Impact

SPA React, API Express, reglas de Firestore, pruebas con Firebase de desarrollo y despliegues de Vercel y Render. La planificación toma como base el rediseño navideño del PR #1.
