# Instrucciones del workspace Amigo Invisible

Ejecutá Git y OpenSpec desde esta raíz y los scripts npm dentro de cada aplicación. Aplicá también las instrucciones del [frontend](amigo-invisible-frontend/AGENTS.md) y la [API](amigo-invisible-api/AGENTS.md).

## Documentación por PR

1. Revisá el impacto en los tres ámbitos. El [README integrado](README.md) cubre arquitectura, recorridos, configuración conjunta, reglas y despliegues coordinados. El README del frontend cubre la interfaz, sesión, cliente HTTP y ejecución local. El README de la API cubre contratos HTTP, datos, permisos y operación.
2. Actualizá en el mismo cambio todas las guías afectadas. Contrastá cambios de endpoints, formatos, permisos, reglas, configuración y despliegue con el consumidor y su documentación. Mantené cada guía utilizable desde su propio checkout.
3. Registrá en la [plantilla del monorepo](.github/pull_request_template.md) los archivos modificados en cada ámbito o el motivo por el que quedó sin cambios.
4. Coordiná cambios del frontend y la API en el mismo PR cuando corresponda. Indicá el orden de despliegue o cómo conviven las versiones durante la transición.
5. Registrá comandos, resultados y comprobaciones que requirieron un entorno configurado. Usá valores de ejemplo y mantené las credenciales fuera de la documentación y los PRs.

## Verificación

Ejecutá `npm run lint` y `npm run build` en el frontend y las comprobaciones de sintaxis y arranque descritas en la guía de la API. Para cambios integrados, verificá el recorrido del README con Firebase de desarrollo. Verificá los cambios OpenSpec desde la raíz con `openspec validate <cambio> --strict`.
