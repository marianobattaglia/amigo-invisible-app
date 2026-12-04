# Tasks

## 1. Estado compartido e indicadores

- [x] 1.1 Compartir la consulta autorizada de notificaciones entre encabezado y grupo, conservar el sondeo y controlar cambios de sesión y respuestas tardías; verificar llegada, actualización y recuperación ante errores.
- [x] 1.2 Agregar a cada tarjeta de chat pendiente un indicador visual y texto accesible sin revelar identidades; verificar ambos roles, chats sin pendientes, historial archivado, móvil y escritorio.
- [x] 1.3 Sincronizar ambos accesos tras la lectura confirmada sin borrar avisos de otros chats ni mensajes más recientes; verificar lectura desde la campana y la tarjeta, concurrencia y cambios en otra pestaña.
- [x] 1.4 Revisar los README integrado, frontend y API, actualizar los afectados y registrar en el PR los tres ámbitos y cualquier impacto de contratos o despliegue.

## 2. Verificación integrada

- [x] 2.1 Ejecutar lint y build del frontend, comprobaciones de sintaxis y arranque de API con `/health`, y `openspec validate sincronizar-notificaciones-de-chat --strict`; registrar resultados.
- [x] 2.2 Probar con Firebase y API de desarrollo, dos cuentas y más de un chat o grupo: recepción, lectura desde ambos accesos, persistencia de otros avisos, actualización entre pestañas y fallos; registrar resultados y limitaciones.

## Registro de implementación

- Se implementó un estado compartido de notificaciones, indicadores accesibles en las tarjetas y actualización tras la respuesta de lectura.
- Documentación: se actualizaron los README integrado, frontend y API y el ejemplo de entorno del frontend para explicar la ejecución local con emuladores. No se modifican contratos ni configuración de despliegue. La descripción preparada del PR registra los tres ámbitos; no requiere orden especial de despliegue.
- Pasaron `npm run lint`, `npm run build`, las cuatro comprobaciones `node --check` documentadas y `node --test test/exchange.test.js` (4 pruebas), además de `openspec validate sincronizar-notificaciones-de-chat --strict`.
- La persona usuaria confirmó la prueba integrada con dos cuentas y emuladores: ambos chats, lectura desde tarjeta y campana, conservación de otros avisos, actualización entre pestañas, mensaje durante la lectura, errores de conexión, vistas móvil y escritorio, y respuesta de `/health`. No informó dispositivos ni versiones concretos.
