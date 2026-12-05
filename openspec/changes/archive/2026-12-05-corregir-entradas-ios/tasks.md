# Tareas

## 1. Código o enlace

- [x] 1.1 Ajustar el foco de «Código o enlace» para mantener el campo y el botón dentro del viewport visible. Verificar con ocultación simulada en Chrome.
- [x] 1.2 Comprobar en Chrome con viewport reducido que se conserva el código al recuperar espacio, que se puede usar un enlace completo y que el nombre de invitación sigue accesible.

## 2. Compositor del chat

- [x] 2.1 Investigar las sugerencias de contraseñas, tarjetas y ubicación en Chrome para iOS. Probar la indicación de desactivar autocompletado y registrar qué controles siguen bajo gestión del navegador o de iOS.
- [x] 2.2 Agrupar los reajustes de viewport del chat y verificar en Chrome el campo expandido, el envío y la conservación del historial al cambiar la altura visible.

## 3. Fecha de intercambio

- [x] 3.1 Corregir el desborde del control nativo en crear y editar grupo. Probar fecha vacía, precargada y seleccionada, alineación y ausencia de scroll horizontal.
- [x] 3.2 Verificar que la selección y las validaciones existentes funcionan en ambos formularios.

## 4. Verificación y documentación

- [x] 4.1 Automatizar y ejecutar las comprobaciones de geometría y viewport reducido en Chrome.
- [x] 4.2 Ejecutar lint y build, verificar sintaxis y arranque de API y el recorrido integrado con Firebase de desarrollo. Revisar las tres guías, actualizar las afectadas y validar OpenSpec en modo estricto.


## Resultados en Chrome y Firebase de desarrollo

- Con foco y ocultación del viewport simulados, «Código o enlace» y su botón quedaron visibles a 260 px de altura. También se verificaron la conservación del código al recuperar espacio, la navegación con un enlace completo y el campo con nombre precargado de la invitación.
- A 320 px se verificaron la alineación de ambos campos de fecha y la ausencia de desplazamiento horizontal. Se comprobó el error de fecha requerida al crear, el rechazo de una fecha anterior al editar, la creación y el guardado de una fecha futura.
- El compositor declara texto libre y solicita desactivar el autocompletado. Con viewport reducido, el campo expandido y el envío quedaron accesibles. La regresión de Chrome con Firebase pasó para historial, envío, errores y ambos roles.
- Pasaron lint, build, comprobaciones de sintaxis y arranque de API y validación estricta de OpenSpec. Se revisaron las tres guías y se actualizó la del frontend. El recorrido integrado y los contratos de API siguen siendo los documentados.
- La suite completa de integración local de API devolvió HTTP 500 en dos corridas en el caso concurrente de sorteo e incorporación. Las comprobaciones de salud y el recorrido de estos cambios en Chrome con Firebase pasaron.
- Queda verificar en Chrome y Safari para iOS el teclado y el selector nativos, las sugerencias que pueda seguir mostrando Chrome y el movimiento al abrir o cerrar el teclado. La emulación valida la geometría ante la reducción del viewport.


## Revalidación

- Pasaron lint, build, validación estricta de OpenSpec, controles de sintaxis y las cuatro pruebas unitarias de fechas y sorteo.
- Se repitieron las pruebas de Chrome con Firebase local. Pasaron el foco de «Código o enlace», la invitación, la alineación y el guardado de fechas, el compositor con viewport reducido y las regresiones de historial y envío.
- La suite completa de API pasó en emuladores limpios e independientes, con una API temporal. El log de Firestore del entorno original registra `Transaction lock timeout`; el fallo previo apareció en la prueba simultánea de sorteo e incorporación.
- Chromium iOS implementa los accesos a contraseñas, tarjetas y direcciones como controles nativos de su barra de autocompletado. En Chrome se verificaron `autocomplete="off"` e `inputmode="text"`. Queda comprobar qué botones se muestran efectivamente en iPhone y cómo afectan el área visible. [Código de Chromium iOS](https://chromium.googlesource.com/chromium/src/ios/+/1c974b21c3517a394f87b88aaf55a7ac98b6bc68/chrome/browser/autofill/form_input_accessory/ui/form_input_accessory_view_controller.mm)
## Seguimiento posterior al despliegue

- La validación de esta feature se cierra con Chrome y Firebase local. En la aplicación desplegada, comprobar «Código o enlace», la barra de sugerencias, el movimiento y la posición del compositor al abrir el teclado y el selector de fecha de creación y edición en Chrome y Safari para iPhone.
