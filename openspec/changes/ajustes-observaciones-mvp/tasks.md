# Tareas

## 1. Invitación

- [x] 1.1 Requerir sesión antes de cargar la vista de incorporación. Probar apertura directa, cancelación y reintento de login, regreso al mismo código, cambio de cuenta y acceso a un grupo del que ya se forma parte.
- [x] 1.2 Precargar el nombre de Google como valor editable. Probar modificación parcial, envío sin cambios y cuenta sin nombre.
- [x] 1.3 Verificar en Chrome con altura de viewport reducida que se pueda editar el nombre y alcanzar el botón de incorporación. Registrar la comprobación con teclado nativo de Safari en iPhone como seguimiento posterior al merge.

## 2. Sala previa, inicio y encabezado

- [x] 2.1 Agrupar nombre, datos y descripción debajo de «Volver», con el estilo del hero del grupo sorteado.
- [x] 2.2 Mostrar al organizador el enlace y el botón compacto de copia a la derecha. Mostrar al participante el mensaje de espera. Validar ambos roles, copiado y sala finalizada.
- [x] 2.3 Cambiar las etiquetas del rol a «Organizador» y los estados del inicio a «En curso» y «Finalizado» cuando corresponda. Probar grupo pendiente, vigente, con entrega hoy y vencido.
- [x] 2.4 Quitar el borde decorativo de los botones circulares del encabezado y verificar foco, cuenta y notificaciones.

## 3. Sorteo

- [x] 3.1 Colocar la leyenda dentro del panel manteniendo la agrupación accesible de las opciones. Verificar en móvil y escritorio.
- [x] 3.2 Simplificar la explicación con el ejemplo de una exclusión recíproca. Verificar sorteo directo, con exclusiones y sin solución.

## 4. Grupo sorteado y deseos

- [x] 4.1 Ubicar debajo del hero la tarjeta del destinatario con sus deseos y la del amigo invisible con el deseo propio y sus acciones. Integrar el chat de cada rol y sus avisos en la tarjeta correspondiente. Mostrar los chats archivados cuando existan y el contador al final.
- [x] 4.2 Reemplazar el texto auxiliar del diálogo. Verificar alta, edición, borrado, enlaces y estados de ausencia, carga o error con dos integrantes.

## 5. Chats

- [x] 5.1 Agregar separación y radios inferiores con el compositor fijo y subtítulos de una línea según el rol. Comprobar chats activos y archivados en Chrome con altura normal y reducida.
- [x] 5.2 Reducir tamaño y énfasis de la hora. Mostrar «Enviando…» de forma estable y probar envío lento, éxito y error.
- [x] 5.3 Ocultar la barra del historial si mantiene el desplazamiento por gestos, rueda y teclado. Si no es viable, evitar su superposición. Verificar apertura en el último mensaje, historial largo y conservación de la posición de lectura.

## 6. Verificación y documentación

- [ ] 6.1 Confirmar el impacto en README integrado, frontend y API. Actualizar las guías afectadas y registrar comandos, resultados y comprobaciones manuales en el PR.
- [x] 6.2 Ejecutar lint y build del frontend, comprobaciones de sintaxis y arranque de la API y el recorrido integrado con Firebase de desarrollo. Validar OpenSpec en modo estricto.

## Verificación de esta implementación

- Pasaron `npm run lint`, `npm run build`, los cuatro controles `node --check` de la API, `GET /health`, `test/emulator.integration.js` con Auth y Firestore en localhost y `openspec validate ajustes-observaciones-mvp --strict`.
- En Chrome con perfil nuevo, abrir la URL de invitación mostró «Continuar con Google», conservó la ruta y no solicitó el endpoint de invitación.
- Con dos cuentas de Firebase Auth Emulator se comprobó en Chrome la precarga y edición parcial del nombre, la incorporación, el enlace visible solo al organizador, la leyenda y la explicación de exclusiones, y las tarjetas y el diálogo del grupo sorteado. A 390 px el chat conservó el compositor, los radios inferiores, el subtítulo y el historial enfocable sin barra visible.
- La guía integrada y la del frontend describen el nuevo flujo. El contrato HTTP de la API sigue documentado en su guía y el cambio no requiere despliegue coordinado. Queda asentar estas comprobaciones en el PR cuando se abra.
- En una segunda prueba de Chrome con Firebase Auth Emulator pasaron el envío del nombre sin editar, la cuenta sin nombre, la apertura por un integrante ya inscrito y el copiado de la URL. Un chat con 22 mensajes abrió al final, se desplazó con rueda y teclado y conservó la posición al recibir otro mensaje.
- En Chrome con Firebase Auth Emulator, se abrieron y cerraron dos veces los popups de Google desde la invitación. En ambos intentos se rehabilitó el botón de acceso y se conservó la URL. El acceso autenticado se comprobó con cuentas del emulador.
- Con datos de prueba en Firestore, la sala previa finalizada mostró el cierre y ocultó invitación y sorteo. A 390 px, el chat archivado abrió en el último de 18 mensajes, ocultó el compositor y se desplazó con un gesto táctil simulado.
- En Chrome con Firebase local, al reducir la vista de 390 × 740 a 390 × 430 px, el campo de nombre enfocado y el botón de incorporación quedaron visibles, el chat activo mantuvo el compositor accesible y el archivado quedó dentro del área visible.

- Se comprobó en Chrome con Firebase local que las dos tarjetas se apilan a 390 px, se alinean a 1100 px y enlazan al chat del rol correcto. También se abrió el chat archivado desde su sección. Lint, build y validación estricta pasaron con el rediseño.

## Seguimiento posterior al merge

- Probar con teclado nativo de Safari en iPhone desde la URL desplegada. Comprobar el nombre y el botón de incorporación con el teclado abierto, el compositor y el desplazamiento por gestos. Registrar dispositivo, versión y cualquier limitación.
