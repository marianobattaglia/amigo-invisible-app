# Tasks

## 1. Encabezado y navegación

- [ ] 1.1 Fijar el encabezado global reservando su espacio; verificar desplazamiento en vistas públicas y autenticadas, acceso al contenido y navegación por teclado.
- [ ] 1.2 Ajustar capas y paneles de cuenta y notificaciones; verificar su apertura, desplazamiento y cierre junto a diálogos y contenido de página.

## 2. Disposición e historial del chat

- [ ] 2.1 Adaptar el contenedor del chat y su compositor al viewport, incluyendo cargas, errores y chats archivados; verificar en móvil y escritorio que solo el historial se desplace y los controles sean accesibles.
- [ ] 2.2 Ajustar la posición inicial del historial para cada conversación y preservar la lectura durante sondeos; verificar historiales vacíos y extensos, cambio de hilo, envío y llegada de mensajes cerca y lejos del final.
- [ ] 2.3 Verificar orientación, áreas seguras, títulos largos, estados de error y zoom; corregir desbordes o controles inaccesibles detectados.

## 3. Teclado móvil

- [ ] 3.1 Investigar el comportamiento del viewport y del foco con teclado nativo y aplicar la solución compatible; verificar el compositor y campos de formularios y diálogos, con apertura y cierre del teclado.
- [ ] 3.2 Probar iOS Safari y Android Chrome con teclado real cuando estén disponibles; registrar dispositivo, versión, resultados y limitaciones, distinguiendo pruebas pendientes de resultados obtenidos.

## 4. Integración y documentación

- [ ] 4.1 Revisar el impacto en los README integrado, frontend y API, actualizar los afectados y registrar en la plantilla de PR los archivos cambiados o motivos de ausencia de cambios.
- [x] 4.2 Ejecutar `npm run lint` y `npm run build` en frontend, y las comprobaciones de sintaxis y arranque con `GET /health` de la guía de API; registrar resultados y bloqueos de entorno.
- [ ] 4.3 Verificar el recorrido afectado con Firebase y API de desarrollo, registrar resultados y validar el cambio desde la raíz con `openspec validate fijar-navegacion-y-chat-movil --strict`.

## Registro de implementación

- Documentación: `amigo-invisible-frontend/README.md` describe la navegación, el chat y el teclado; no cambian los contratos, configuración ni despliegue integrados o de la API. La plantilla de PR conserva sus campos reutilizables para registrar este impacto al abrir el PR.
- Verificaciones ejecutadas: `npm run lint` y `npm run build` en frontend; `node --check` de los cuatro archivos indicados en la guía de API y `node --test test/exchange.test.js` (4 pruebas); arranque de API y `GET /health` en el puerto configurado; `openspec validate fijar-navegacion-y-chat-movil --strict`.
- La persona usuaria confirmó las pruebas anteriores en Chrome de escritorio. No informó versión ni resultados por caso; quedan sin acreditar orientación móvil, áreas seguras, zoom y estados de error específicos.
- Pruebas con teclado nativo en iOS Safari y Android Chrome: pendientes después del despliegue por decisión de la persona usuaria; no bloquean el archivo ni el PR.

## 5. Enlaces en deseos

- [x] 5.1 Mostrar enlaces web en deseos propios y del destinatario sin alterar el texto editable; verificar texto mixto, puntuación, enlaces múltiples y protocolos no admitidos.
- [x] 5.2 Actualizar la documentación afectada y verificar lint, build y validación estricta de OpenSpec.

Pruebas de enlaces: `node --test test/wishLinks.test.ts` con Node 26, dos pruebas aprobadas; `npm run lint`, `npm run build` y validación estricta aprobados. Falta la comprobación visual de los enlaces con un deseo real.

- [x] 5.3 Admitir direcciones HTTP y HTTPS sin www, incluido localhost, y quitar la vista previa del editor; verificar ejemplos y conservar enlaces en el deseo guardado.

## 6. Enlaces en mensajes

- [x] 6.1 Reutilizar el renderizado de enlaces en mensajes enviados, recibidos y archivados; verificar la detección, la conservación del texto y los estilos de ambas burbujas.
- [x] 6.2 Actualizar la documentación afectada y verificar lint, build y validación estricta de OpenSpec.

La detección compartida pasó tres pruebas automatizadas, lint y build. La persona usuaria confirmó los enlaces en mensajes enviados, recibidos y archivados en Chrome de escritorio.
