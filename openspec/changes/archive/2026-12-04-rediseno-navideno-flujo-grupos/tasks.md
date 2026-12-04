# Tareas

## 1. Referencia y sistema visual

- [x] 1.1 Contrastar las pantallas mobile con UXPilot cuando se disponga de acceso o capturas y registrar la correspondencia por vista. Documentar la adaptación propia para escritorio y comprobar composiciones a 390, 768 y 1440 px.
- [x] 1.2 Aplicar tokens, componentes compartidos y estilos de bienvenida, login e inicio. Actualizar la guía del frontend y verificar estado vacío, sesiones activas y vencidas, contraste, foco y navegación por teclado.

## 2. Creación e ingreso

- [x] 2.1 Implementar el contrato de creación y lectura con nombre, monto y modalidad, fecha de intercambio y descripción. Documentar el contrato en la API y comprobar validación y lectura de grupos anteriores.
- [x] 2.2 Implementar resolución de invitaciones y alta autenticada e idempotente. Documentar permisos y datos visibles. Probar código y enlace, grupos cerrados, repetición del alta e invitación a un grupo anterior.
- [x] 2.3 Implementar formulario, ruta de invitación y sala previa con listado y copia de enlace. Documentar los recorridos en la raíz y el frontend. Verificar ingreso tras login, carga directa de URL, errores de formulario y navegación a la configuración.

## 3. Sorteo

- [x] 3.1 Implementar sorteo transaccional con exclusiones recíprocas opcionales y autorización de organizador. Documentar contrato y probar solución válida, configuración imposible, confirmaciones concurrentes y carrera con incorporación.
- [x] 3.2 Implementar pantalla de participantes, selección de exclusiones y confirmación. Documentar el recorrido en raíz y frontend. Verificar sorteo directo, corrección de errores con selección preservada y transición posterior al éxito.

## 4. Experiencia posterior al sorteo

- [x] 4.1 Implementar bienvenida, contador y Finalizado, con valores límite ayer, hoy y mañana, grupo sin fecha y cambio de día según zona del grupo. Documentar la semántica de fechas.
- [x] 4.2 Implementar diálogo de deseo y acceso privado en API. Documentar contratos y uso en las tres guías aplicables y probar persistencia, edición, borrado y permisos entre autor, amigo invisible y terceros.
- [x] 4.3 Implementar chats por rol, conservar historiales anteriores y cerrar rutas y lecturas que exponen identidades. Documentar proyecciones, reglas y compatibilidad. Verificar ambos hilos, pares recíprocos, acceso de terceros y anonimato en respuestas, rutas y mensajes.

## 5. Verificación integrada

- [x] 5.1 Ejecutar lint y build del frontend, sintaxis y health de la API, y recorrido completo con Firebase de desarrollo en mobile y desktop. Incluir grupos históricos, invitación por URL directa y cierre de fecha.
- [x] 5.2 Registrar resultados y revisión de las tres guías en la plantilla del PR. Verificar el orden de despliegue y reversión para Render, Vercel y Firestore.

## 6. Ajustes posteriores a la prueba local

- [x] 6.1 Restituir el chat de alto completo con compositor al pie y verificar posiciones y desplazamiento a 390 y 1440 px.
- [x] 6.2 Mostrar el deseo del destinatario incluso cuando todavía está vacío y verificar ambos estados.
- [x] 6.3 Adaptar los controles del encabezado de UXPilot y probar el menú de cuenta, la campana, la apertura del chat y la lectura de mensajes con Firebase Emulator.

## Registro para el PR

### Cambio

Interfaz mobile-first para el intercambio, API autenticada y acceso a Firestore a través del servidor.

### Impacto documental

| Ámbito | Archivos y cambios |
| --- | --- |
| Raíz | `README.md` documenta el recorrido coordinado y la publicación. `firestore.rules` cierra el acceso directo desde el SDK cliente. |
| Frontend | `amigo-invisible-frontend/README.md` registra la correspondencia con UXPilot, los breakpoints, las rutas y la sesión. `amigo-invisible-frontend/env.example` documenta el emulador opcional para desarrollo. |
| API | `amigo-invisible-api/README.md` documenta contratos autenticados, validación, fechas, sorteo, historial, permisos y pruebas. |

### Coordinación

Probar juntos API, SPA y reglas. En la ventana de publicación, aplicar las reglas de Firestore, publicar la API en Render y publicar la SPA compatible en Vercel. Confirmar CORS, `/health` y los recorridos tras recargar la SPA. Para recuperación, mantener las reglas privadas y redeplegar una pareja compatible de API y SPA. La guía integrada describe la transición para clientes de la versión anterior.

### Verificaciones

- Frontend y API con Firebase Auth y Firestore locales bajo el proyecto de demostración `demo-amigo-invisible`. Dos cuentas ficticias probaron login, estado vacío, validación de formulario, creación, ingreso directo por enlace tras el login, sala previa, exclusión imposible, corrección, sorteo, diálogo de deseo y envío en los dos hilos. Se verificaron las vistas de grupos vencidos e históricos.
- El navegador confirmó una columna a 390 px y dos a 768 y 1440 px sin desborde horizontal. El diálogo abrió mediante teclado y enfocó el campo de texto. Las combinaciones principales de texto pasaron una relación de contraste mínima de 4,5:1.
- La API pasó la comprobación de salud y las pruebas con emuladores para parámetros inválidos, pertenencia, incorporación idempotente, confirmaciones concurrentes, carrera entre incorporación y sorteo, privacidad de deseos y mensajes, historial recíproco y bloqueo de lectura directa por reglas.
- Pasaron `npm run lint`, `npm run build`, la sintaxis de la API, `node --test test/exchange.test.js` y `openspec validate rediseno-navideno-flujo-grupos --strict`.
- La comprobación contra los servicios desplegados corresponde a la ventana de publicación.
