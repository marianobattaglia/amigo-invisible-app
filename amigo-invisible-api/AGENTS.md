# Instrucciones de la API

Ejecutá los comandos desde el directorio de esta aplicación. El [README](README.md) documenta configuración, scripts utilizables, contratos HTTP, Firestore y Vercel. Instalá con `npm ci`, verificá la sintaxis con los comandos del README y comprobá `GET /health` al probar el arranque. Usá un proyecto Firebase de desarrollo para validar operaciones con datos.

## Revisión por PR

- Actualizá el README cuando cambien endpoints, formatos, modelos, permisos, configuración, comandos o despliegue. Mantené `env.example` alineado con la configuración y usá valores de ejemplo.
- Cotejá cambios de métodos, rutas, estado HTTP y respuestas con el cliente del frontend. Para cambios de Firestore o acceso, revisá el modelo documentado, las consultas directas de la SPA y `firestore.rules` en el workspace cuando corresponda.
- Revisá siempre los tres ámbitos de la [plantilla](../.github/pull_request_template.md). Seguí el [AGENTS.md de la raíz](../AGENTS.md) y actualizá su guía integrada y la documentación del frontend cuando las afecte el cambio.
- Registrá las rutas y verificaciones en el PR, y el orden de despliegue si afecta a ambas aplicaciones.
