# Instrucciones del frontend

Ejecutá los comandos desde el directorio de esta aplicación. El [README](README.md) cubre instalación, Firebase Auth, rutas, datos y Vercel. Instalá con `npm ci` y verificá con `npm run lint` y `npm run build`. Para cambios de comportamiento, probá las vistas afectadas con Firebase y la API de desarrollo.

## Revisión por PR

- Actualizá el README y `env.example` cuando cambien las rutas, configuración, sesión, comandos o despliegue que explican. Mantené las instrucciones utilizables desde este checkout.
- Si cambia el consumo HTTP, cotejá rutas, parámetros, respuestas y errores de `src/api/` con la implementación de la API. Si cambia el acceso directo a Firestore, revisá las reglas de la raíz y el modelo documentado por la API.
- Revisá siempre los tres ámbitos de la [plantilla](../.github/pull_request_template.md). Seguí también el [AGENTS.md de la raíz](../AGENTS.md) y actualizá su guía integrada y la documentación de la API cuando las afecte el cambio.
- Registrá las rutas y verificaciones en el PR, y el orden de despliegue si afecta a ambas aplicaciones.
