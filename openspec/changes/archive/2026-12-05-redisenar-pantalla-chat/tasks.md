# Tareas

## 1. Apariencia e identidad del chat

- [x] 1.1 Aplicar las dos paletas de la referencia a cabecera, avisos, burbujas, separadores y compositor. Revisar textos por rol, contraste y nombres largos.
- [x] 1.2 Mostrar avatar circular en cabecera y mensajes recibidos. Usar inicial del destinatario, incógnito para el Amigo Invisible y avatar genérico para archivados. Validar anonimato y ausencia de avatar en enviados.

## 2. Cabecera y navegación

- [x] 2.1 Implementar la cabecera fija móvil con regreso al grupo, identidad, aviso, campana y perfil. Conservar el encabezado global en escritorio y evitar duplicados.
- [x] 2.2 Verificar apertura desde el grupo, la campana y un enlace directo, estados de carga y error, cierre de sesión y actualización de avisos.

## 3. Compositor e historial

- [x] 3.1 Implementar el botón circular con ícono de envío y estado gris deshabilitado. Probar envío lento, bloqueo de solicitudes duplicadas, éxito y error con borrador conservado.
- [x] 3.2 Implementar el campo compacto y autoajustable hasta el doble de altura. Probar escritura, pegado, borrado, desplazamiento del campo al alcanzar el límite y compositor fijo con viewport reducido.
- [x] 3.3 Verificar historial largo, apertura en el último mensaje, posición durante la lectura y cambios de altura, enlaces y chat archivado sin compositor.

## 4. Verificación y documentación

- [x] 4.1 Probar ambos roles en Chrome con dos cuentas de Firebase de desarrollo, en anchos móvil y escritorio.
- [x] 4.2 Revisar los tres ámbitos de documentación y actualizar las guías afectadas. Ejecutar lint y build, comprobar sintaxis y arranque de la API y validar OpenSpec en modo estricto.


## Resultados

- En Chrome con dos cuentas de Firebase Emulator se verificaron ambos roles, los avatares solo en recibidos, el nombre largo a 320 px, la cabecera móvil y la global en escritorio, la navegación desde grupo y campana, la URL directa, el error de ruta y el cierre de sesión.
- A 390 × 430 px se verificaron el campo de 44 a 88 px, su desplazamiento interno, el compositor fijo y el estado de envío. El botón conservó el ícono, se bloqueó el envío duplicado y se preservó el borrador ante un error simulado. El reintento envió el mensaje.
- Se verificaron enlaces, apertura al último mensaje, conservación de la posición al leer durante un cambio de altura y la llegada de otro mensaje, y el chat archivado de solo lectura.
- Pasaron lint, build, la sintaxis y el arranque de la API, y OpenSpec en modo estricto. Se actualizaron las guías integrada y del frontend. El contrato de API documentado sigue aplicando.
- La suite de integración de API pasó al repetirla. La primera corrida obtuvo HTTP 500 en el caso concurrente de sorteo e incorporación.

## Seguimiento posterior al merge

- Comprobar en un teléfono real el teclado nativo, el botón de envío y el desplazamiento del historial desde la aplicación desplegada. La preview no permitió iniciar sesión durante la prueba, y se acordó hacer esta comprobación después del merge.
