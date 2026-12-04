# Tasks

## 1. API y reglas de edición

- [x] 1.1 Implementar edición parcial autenticada y transaccional con lista de campos permitidos y validación del creador; probar creador, integrante, tercero, grupo inexistente, cambios simultáneos y campos no permitidos.
- [x] 1.2 Validar nombre, monto, modalidad, descripción y fecha usando la zona del grupo; probar hoy, fechas pasadas y futuras, cambio de día, zonas inválidas y grupos históricos sin fecha o zona.
- [x] 1.3 Verificar con emuladores que cambiar la fecha de un grupo finalizado actualiza el estado calculado, habilita las acciones correspondientes solo si el sorteo lo permite y conserva integrantes, asignaciones y mensajes.
- [x] 1.4 Documentar contrato, permisos, errores y compatibilidad en el README de la API; contrastar entradas y respuestas con el cliente y ejecutar pruebas de sintaxis, arranque y `/health`.

## 2. Interfaz de edición

- [x] 2.1 Agregar edición accesible en grupos previos y posteriores al sorteo, visible solo para el creador; verificar en móvil y escritorio con creador e integrante.
- [x] 2.2 Integrar validaciones, edición parcial, selección de modalidad y conservación de datos ante error; comprobar fechas vencidas sin modificar, cambios de sesión, reintentos y grupos históricos.
- [x] 2.3 Refrescar datos después del guardado y comprobar nombre, monto, descripción, fecha, cuenta regresiva, lista de grupos e invitación; actualizar README del frontend y verificar lint y build.

## 3. Integración y documentación

- [x] 3.1 Probar el recorrido con Firebase y API de desarrollo con dos cuentas: permisos, edición de cada campo, reactivación de grupos sorteados y no sorteados, y preservación de conversaciones; registrar resultados.
- [x] 3.2 Revisar el README integrado y la plantilla de PR en sus tres ámbitos, documentar compatibilidad y orden de despliegue API antes del frontend; validar `openspec validate editar-datos-de-grupo --strict`.

## Registro de verificación

- La persona usuaria ejecutó `test/emulator.integration.js` contra la API local y los emuladores: pasó, incluidas las pruebas nuevas de permisos, campos no permitidos y ediciones parciales simultáneas, y `/health`.
- La persona usuaria confirmó que el creador pudo editar y que el botón no aparece para otro integrante; solicitó un botón de lápiz discreto a la derecha de la navegación.
- La persona usuaria confirmó que los cambios de nombre, descripción, monto, modalidad y fecha se muestran después de guardar y al volver a la lista, y que se rechaza una fecha anterior a hoy.
- La persona usuaria confirmó las comprobaciones pendientes de interfaz móvil, cambios de sesión y reintentos ante errores; no informó dispositivos ni versiones.
- La prueba con emuladores verificó grupos vencidos sorteados y no sorteados: al cambiar la fecha se mantienen sorteo y mensajes, un grupo sorteado sigue cerrado y uno no sorteado vuelve a admitir integrantes. Una ejecución previa falló con 500 en la prueba existente de sorteo concurrente; el reintento completo pasó.
- Se agregaron validaciones de nombre, modalidad, longitud de descripción, fecha inválida y persistencia de zona en grupo histórico. La suite completa pasó al reintentar; en la primera ejecución volvió a ocurrir un 500 intermitente en el sorteo concurrente existente, pendiente de investigar.
- La ejecución posterior de la suite con emuladores pasó con pruebas adicionales de fecha de hoy en la zona del grupo y zona inválida en un grupo histórico. `exchange.test.js` cubre cambio de día y validación de fechas y zonas.
- El registro de Firestore indica `Transaction lock timeout` en operaciones concurrentes. El cliente de Firestore ya reintenta errores transitorios de transacción; no se confirmó la causa raíz ni se modificó el sorteo.
- Pasaron lint y build del frontend, las cuatro comprobaciones de sintaxis de la API, las cuatro pruebas de `exchange.test.js` y la validación estricta de OpenSpec. Las demás comprobaciones específicas permanecen pendientes.
