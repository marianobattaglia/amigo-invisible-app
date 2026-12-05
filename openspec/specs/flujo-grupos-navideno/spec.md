# Flujo de grupos navideño

## Purpose

Permitir que cada persona organice y siga su intercambio de regalos desde el teléfono o la computadora, preservando el secreto del sorteo.

## Requirements

### Requirement: Identidad navideña y diseño adaptativo
La aplicación SHALL usar verde pino y pasteles claros, con diseño mobile-first basado en la referencia UXPilot y una composición propia para escritorio que preserve todas las funciones.

#### Scenario: Recorrido adaptable
- **WHEN** una persona usa el flujo en un teléfono o en una computadora
- **THEN** navegación, formularios, listas, diálogo y chats son utilizables sin desbordes horizontales
- **AND** en escritorio se aprovecha el ancho con contenido centrado y paneles cuando corresponda
- **AND** las acciones tienen contraste, foco visible y soporte de teclado

### Requirement: Bienvenida e inicio
La aplicación SHALL mantener la bienvenida con login de Google y mostrar al usuario autenticado sus sesiones de intercambio o un estado vacío con acceso a crear y unirse por código o enlace. Esas acciones siguen disponibles si ya tiene grupos.

#### Scenario: Sesiones existentes y vencidas
- **WHEN** el usuario autenticado tiene grupos
- **THEN** ve cada grupo y puede abrirlo
- **AND** los grupos cuya fecha de intercambio pasó aparecen en gris con la etiqueta «Finalizado»
- **AND** los grupos vigentes dicen «En curso» si están sorteados y «Pendiente» si todavía esperan el sorteo

### Requirement: Creación de grupo
El formulario SHALL pedir nombre del grupo, nombre del organizador, monto positivo con selector Máximo o Aproximado, fecha de intercambio mediante un selector de fecha y descripción opcional.

#### Scenario: Grupo creado
- **WHEN** el organizador envía los campos requeridos válidos
- **THEN** se guarda el grupo, se incorpora al organizador con el nombre ingresado y se abre la sala previa

#### Scenario: Campos inválidos
- **WHEN** el formulario contiene datos inválidos
- **THEN** se muestran errores por campo y se conservan los valores ingresados

### Requirement: Sala previa al sorteo
La sala previa SHALL reunir nombre, datos y descripción en un panel con el estilo del grupo sorteado y mostrar sus integrantes, incluido el usuario. El rol del creador SHALL identificarse como «Organizador». Solo el organizador SHALL ver el enlace de invitación, la acción para copiarlo y el acceso al sorteo mientras el grupo siga vigente.

#### Scenario: Compartir y continuar
- **WHEN** el organizador abre una sala sin sortear vigente
- **THEN** puede copiar el enlace con un botón compacto a su derecha y continuar a una pantalla de sorteo independiente
- **AND** continuar deja el sorteo pendiente hasta que se confirme su ejecución

#### Scenario: Sala previa finalizada
- **WHEN** la sala sin sortear ya finalizó
- **THEN** se muestra el estado finalizado

#### Scenario: Participante a la espera
- **WHEN** un participante abre una sala vigente sin sortear
- **THEN** ve «El sorteo está pendiente. Cuando el organizador lo haga, vas a ver a quién te toca regalarle.»

### Requirement: Ingreso por invitación
El enlace y el código SHALL resolver la misma invitación. La vista de incorporación SHALL requerir sesión antes de consultar o mostrar los datos y SHALL mostrar el nombre del grupo, integrantes y la acción correspondiente.

#### Scenario: Invitado sin sesión
- **WHEN** una persona sin sesión abre el enlace
- **THEN** ve el inicio de sesión
- **AND** al autenticarse vuelve a la misma invitación y decide si quiere unirse

#### Scenario: Invitación sin cupo de incorporación
- **WHEN** un nuevo integrante intenta unirse a un grupo sorteado, vencido o inexistente
- **THEN** se muestra el estado correspondiente y se impide la incorporación
- **AND** un integrante ya inscrito conserva acceso al grupo existente

#### Scenario: Nombre de Google editable
- **WHEN** la cuenta tiene nombre de Google y puede incorporarse
- **THEN** el nombre se presenta como texto editable, listo para corregir parcialmente o confirmar

### Requirement: Sorteo con exclusiones opcionales
El organizador SHALL poder revisar el listado, sortear directamente o seleccionar pares de participantes que no puedan regalarse entre sí en ninguna dirección. Cada integrante SHALL regalar a uno distinto y recibir de uno, respetando los pares excluidos.

#### Scenario: Sorteo exitoso
- **WHEN** el organizador confirma Realizar sorteo y existe una asignación válida
- **THEN** se publica un único resultado completo y se abre el grupo posterior al sorteo

#### Scenario: Restricciones incompatibles
- **WHEN** hay menos de dos integrantes o las exclusiones impiden una asignación completa
- **THEN** se explica el problema y el organizador puede ajustar la configuración sin resultados parciales

#### Scenario: Presentación de la modalidad
- **WHEN** el organizador configura el sorteo en móvil o escritorio
- **THEN** la leyenda queda dentro del panel, etiqueta las opciones y un ejemplo explica que ninguna de las dos personas elegidas puede sacar a la otra

### Requirement: Grupo posterior al sorteo
La aplicación SHALL mostrar una bienvenida con el nombre del grupo, los días calendario restantes hasta la entrega y el texto Finalizado después de la fecha. Para un grupo antiguo sin fecha de intercambio explícita SHALL mostrar Fecha de intercambio sin definir.

#### Scenario: Fecha de entrega
- **WHEN** se abre el grupo el mismo día de la entrega
- **THEN** muestra que el intercambio es hoy
- **AND** al día siguiente aparece Finalizado

#### Scenario: Tarjetas y orden
- **WHEN** un integrante abre su grupo sorteado
- **THEN** debajo del hero ve una tarjeta clara con «Te tocó regalarle a», el nombre de su destinatario, «Sus deseos» en una superficie verde y el acceso a su chat
- **AND** sigue una tarjeta amarilla basada en el color de la bienvenida con «Quiere conocer tus deseos» como etiqueta, «Tu Amigo Invisible» junto al avatar de incógnito, «Mis deseos», los controles para agregar o editar su deseo y el acceso al chat anónimo
- **AND** los accesos a los chats activos indican los mensajes sin leer con el mismo estado que la campana
- **AND** debajo se muestran las conversaciones archivadas cuando existen y al final el contador de entrega

### Requirement: Deseo editable
Cada integrante SHALL poder guardar, modificar o borrar su propio deseo como texto libre en un diálogo. Solo su autor y la persona asignada para regalarle SHALL poder leer el deseo. Al mostrarlo, la aplicación SHALL presentar las direcciones web válidas como vínculos utilizables sin modificar el texto almacenado.

#### Scenario: Destinatario sin deseo
- **WHEN** un integrante abre el grupo sorteado y su destinatario aún no guardó un deseo
- **THEN** la tarjeta de deseo del destinatario muestra un estado vacío explícito

#### Scenario: Edición del deseo
- **WHEN** un integrante guarda el texto
- **THEN** al volver a abrir el diálogo ve el deseo guardado
- **AND** su amigo invisible puede consultarlo sin revelar su identidad

#### Scenario: Deseo con enlaces
- **WHEN** un deseo contiene direcciones HTTP, HTTPS o dominios web sin esquema junto con texto libre
- **THEN** el autor y la persona que le regala pueden abrir cada dirección como vínculo
- **AND** se conservan el texto, los espacios, la puntuación y el contenido original al editar
- **AND** los esquemas no web no se convierten en enlaces

#### Scenario: Texto del diálogo
- **WHEN** se abre el diálogo de deseos
- **THEN** el único texto auxiliar del campo dice «Solamente tu amigo invisible podrá leerlo.»

### Requirement: Conversaciones por asignación
Cada integrante SHALL poder abrir un chat con su amigo invisible bajo un alias y otro con su destinatario identificado. La aplicación SHALL proteger las asignaciones ajenas y omitir datos que identifiquen al remitente anónimo en API, rutas y mensajes. El chat SHALL mantener visibles sus controles y permitir consultar el historial sin desplazar el resto de la pantalla en móviles.

#### Scenario: Dos conversaciones
- **WHEN** un integrante accede al grupo sorteado
- **THEN** puede escribir por separado a su amigo invisible y a su destinatario
- **AND** solo las dos cuentas de la conversación pueden leer o enviar mensajes

#### Scenario: Asignaciones recíprocas
- **WHEN** el remitente y destinatario de un usuario son la misma persona por el resultado del sorteo
- **THEN** existen hilos separados por rol y el hilo anónimo conserva el alias

#### Scenario: Escritura con el historial desplazable
- **WHEN** un participante abre una conversación habilitada para escribir
- **THEN** el campo y el botón de envío permanecen al pie de la ventana
- **AND** el historial ocupa el espacio libre y se desplaza sin mover el campo de escritura

#### Scenario: Vista de chat en teléfono
- **WHEN** un participante abre un chat en un teléfono
- **THEN** el encabezado, el regreso, el título y, en un chat editable, el compositor permanecen visibles
- **AND** solo el historial de mensajes se desplaza en la vista de chat
- **AND** los estados vacíos, de carga y de error siguen siendo legibles y operables

#### Scenario: Apertura de historial extenso
- **WHEN** se abre una conversación y termina la carga de mensajes que exceden el espacio disponible
- **THEN** el historial muestra el mensaje más reciente
- **AND** el participante puede desplazarse para leer mensajes anteriores

#### Scenario: Actualización durante la lectura
- **WHEN** llegan mensajes mientras el participante lee mensajes anteriores
- **THEN** la aplicación conserva su posición de lectura
- **AND** si ya estaba cerca del final, puede ver los mensajes nuevos al final

#### Scenario: Conversación archivada
- **WHEN** se abre una conversación archivada
- **THEN** el historial es desplazable y se muestra el mensaje más reciente al cargar
- **AND** no se muestra el compositor de envío

#### Scenario: Mensajes de varios días
- **WHEN** un participante consulta el historial
- **THEN** los mensajes se agrupan por día en la zona horaria del navegador con separadores como Hoy y Ayer
- **AND** cada burbuja muestra el mensaje y la hora en formato de 24 horas

#### Scenario: Enlaces en mensajes
- **WHEN** un mensaje enviado, recibido o archivado contiene direcciones HTTP, HTTPS o dominios web sin esquema
- **THEN** las direcciones aparecen como vínculos accesibles y distinguibles en las burbujas
- **AND** se conserva el texto original y los esquemas no web no se convierten en enlaces

#### Scenario: Presentación y envío
- **WHEN** un participante abre un chat
- **THEN** el compositor queda fijo al pie cuando está habilitado
- **AND** la hora conserva menor énfasis visual y contraste legible, y la barra de desplazamiento no tapa las burbujas
- **AND** durante el envío el botón circular conserva el ícono de envío, queda gris y deshabilitado e indica el estado a tecnologías de asistencia
- **AND** una acción adicional de envío mientras la solicitud está pendiente no crea otra solicitud y, ante un error, el usuario conserva su borrador

#### Scenario: Identidad visual por rol
- **WHEN** se abre un chat con el Amigo Invisible o con el destinatario
- **THEN** el chat con el Amigo Invisible usa verde pino y dorado, el alias y un avatar de incógnito, con un aviso para pedir pistas
- **AND** el chat con el destinatario usa una cabecera clara, burbujas blancas y menta y un botón de envío coral, con el nombre e inicial del destinatario y un aviso para no revelar la identidad del remitente
- **AND** el avatar circular aparece en la cabecera y junto a cada mensaje recibido, y los enviados se muestran sin avatar

#### Scenario: Campo de texto adaptable
- **WHEN** una persona escribe, pega o borra texto en un chat editable
- **THEN** el campo comienza compacto, crece según el contenido hasta el doble de su altura inicial y vuelve a achicarse al reducir el texto
- **AND** el campo permite desplazar el texto restante al alcanzar el límite y el botón sigue accesible al pie

#### Scenario: Apariencia de conversación archivada
- **WHEN** se abre un chat archivado
- **THEN** la cabecera y los mensajes recibidos usan un avatar genérico y el hilo usa un estilo neutro y de solo lectura

### Requirement: Cuenta y notificaciones en el encabezado
El encabezado autenticado SHALL mostrar un control circular de cuenta con acceso a cerrar sesión y una campana que indica chats con mensajes nuevos sin leer.

#### Scenario: Llegada y lectura de un mensaje
- **WHEN** un integrante recibe un mensaje nuevo
- **THEN** la campana indica un aviso para ese chat y permite abrirlo
- **AND** el aviso desaparece al leer el mensaje correspondiente sin borrar un aviso más reciente
- **AND** el aviso conserva el alias cuando el remitente es el amigo invisible

#### Scenario: Botones circulares
- **WHEN** se muestran botones circulares en el encabezado
- **THEN** se ven sin borde decorativo y conservan el indicador visible de foco

#### Scenario: Cuenta y notificaciones dentro del chat
- **WHEN** una persona abre un chat autenticado
- **THEN** en móvil la campana y el perfil se muestran en la cabecera del chat y conservan sus acciones y avisos
- **AND** en escritorio están en el encabezado global y no se duplican en el chat

### Requirement: Acceso a rutas y recursos privados
La SPA SHALL resolver sesión y acceso antes de mostrar contenido privado. La API SHALL verificar el token y el permiso sobre cada recurso privado con independencia de la ruta usada para llegar.

#### Scenario: Entrada directa y sesión
- **WHEN** una persona abre o recarga una ruta privada sin sesión
- **THEN** puede iniciar sesión y volver a una ruta interna validada
- **AND** solo ve el recurso si su cuenta tiene acceso

#### Scenario: Grupo o chat inaccesible
- **WHEN** un usuario autenticado solicita un grupo ajeno o inexistente, o un chat fuera de su acceso
- **THEN** la API devuelve un 404 genérico para el recurso privado
- **AND** la SPA ofrece volver a sus grupos o al grupo validado, según corresponda

#### Scenario: Sesión o ruta cambia mientras carga
- **WHEN** el usuario cierra sesión, cambia de cuenta o pasa a otro grupo o chat durante una solicitud
- **THEN** la pantalla limpia los datos privados anteriores y descarta respuestas tardías del contexto anterior

### Requirement: Permisos del organizador y ciclo del grupo
La API SHALL reservar sorteo, remoción de integrantes y eliminación al organizador e imponer los estados permitidos antes de confirmar cada cambio. La SPA SHALL restringir el acceso a la configuración del sorteo y ocultar acciones administrativas fuera de su contexto. La finalización por fecha SHALL seguir siendo automática.

#### Scenario: Acceso directo a la configuración o acción administrativa
- **WHEN** un integrante común abre la ruta de sorteo o solicita directamente una operación administrativa
- **THEN** la SPA le ofrece regresar al grupo y la API rechaza la acción sin cambiar datos
- **AND** un organizador con sorteo ya realizado o vencido ve el estado del grupo al abrir esa ruta

#### Scenario: La operación deja de ser válida antes de confirmarse
- **WHEN** el grupo cambia de estado mientras una acción está pendiente
- **THEN** se aplican los permisos y el estado vigentes al confirmar la escritura
- **AND** la interfaz explica el conflicto y actualiza la vista

### Requirement: Privacidad de datos en producción
La API SHALL enviar únicamente los campos necesarios para la cuenta y la operación. Las respuestas privadas SHALL impedir el almacenamiento en cachés HTTP. La SPA SHALL publicar un bundle sin diagnósticos de aplicación en consola ni mapas de código fuente públicos. Los diagnósticos operativos de la API SHALL usar campos permitidos y excluir datos privados, credenciales y textos de usuario.

#### Scenario: Inspección desde el navegador
- **WHEN** un integrante inspecciona la red, URL, estado local o notificaciones del hilo anónimo
- **THEN** solo recibe un alias para su amigo invisible y referencias que no revelan quién ocupa ese rol
- **AND** sigue recibiendo el nombre de su destinatario en el flujo autorizado y los nombres visibles previstos en la invitación

#### Scenario: Error en producción
- **WHEN** una llamada falla en producción
- **THEN** la SPA puede mostrar un mensaje de recuperación y la API omite trazas, tokens, contenido privado y asignaciones en respuestas de error y registros de aplicación

### Requirement: Indicadores de mensajes sin leer en el grupo
La aplicación SHALL indicar de forma visible y accesible qué conversaciones del grupo tienen mensajes recibidos sin leer, utilizando el mismo estado de lectura que las notificaciones del encabezado. La actualización SHALL respetar los permisos y el anonimato existentes.

#### Scenario: Mensaje recibido en una conversación
- **WHEN** un integrante tiene un mensaje sin leer en un chat y consulta su grupo
- **THEN** la tarjeta de ese chat muestra un indicador reconocible y una descripción accesible de mensaje sin leer
- **AND** la campana muestra el aviso correspondiente
- **AND** los chats sin mensajes pendientes no muestran el indicador

#### Scenario: Lectura desde cualquiera de los accesos
- **WHEN** el integrante abre el chat desde la tarjeta del grupo o desde una notificación y se confirma la lectura del mensaje recibido
- **THEN** desaparecen el indicador de ese chat y su aviso en la campana
- **AND** permanecen los avisos de otras conversaciones o grupos que sigan sin leer

#### Scenario: Mensaje más reciente durante la lectura
- **WHEN** llega otro mensaje después del mensaje que se está marcando como leído
- **THEN** el aviso más reciente no se elimina por la confirmación del mensaje anterior
- **AND** ambos indicadores reflejan el estado confirmado de ese chat

#### Scenario: Actualización desde otro dispositivo o pestaña
- **WHEN** cambia el estado de lectura en otra sesión del mismo usuario
- **THEN** la campana y las tarjetas se actualizan tras la siguiente consulta exitosa de notificaciones

#### Scenario: Estado inaccesible o sin lectura confirmada
- **WHEN** falla la consulta de notificaciones o no se confirma la lectura
- **THEN** la interfaz no presenta el aviso como leído por haber abierto el chat
- **AND** informa el fallo de actualización cuando corresponda y permite recuperar el estado

#### Scenario: Historial archivado
- **WHEN** se muestra una conversación archivada de solo lectura
- **THEN** no se le asigna un indicador de mensajes nuevos

### Requirement: Edición de datos del grupo por el creador
La aplicación SHALL permitir únicamente al creador editar el nombre, la descripción, el monto, su modalidad y la fecha de entrega desde la pantalla del grupo, antes o después del sorteo y aun cuando la fecha anterior haya vencido. La API SHALL comprobar esta autorización al guardar.

#### Scenario: Edición exitosa
- **WHEN** el creador guarda datos válidos
- **THEN** los datos actualizados se muestran en el grupo y en las vistas que los presentan
- **AND** permanecen intactos los integrantes, las asignaciones y los mensajes

#### Scenario: Fecha finalizada modificada
- **WHEN** el creador cambia una fecha vencida por hoy o una fecha futura
- **THEN** el intercambio deja de mostrarse como finalizado y se recalculan los días restantes
- **AND** las acciones sujetas a la fecha se determinan a partir de la nueva fecha y del estado del sorteo

#### Scenario: Fecha inválida
- **WHEN** se intenta guardar una fecha anterior a hoy en la zona horaria del grupo o una fecha inválida
- **THEN** la aplicación rechaza el cambio, muestra el error y conserva los valores ingresados
- **AND** no se modifican los datos guardados

#### Scenario: Validación de campos
- **WHEN** el nombre está vacío o supera el límite, el monto no es positivo, la modalidad es inválida o la descripción excede el límite
- **THEN** se rechaza el guardado y se informan los errores sin perder la edición

#### Scenario: Integrante que no es creador
- **WHEN** un integrante que no creó el grupo consulta la pantalla o intenta modificar datos directamente mediante la API
- **THEN** no ve la acción de edición y la API rechaza la modificación sin cambiar el grupo

#### Scenario: Grupo histórico
- **WHEN** el creador edita un grupo antiguo sin fecha o sin zona horaria registrada
- **THEN** puede completar una fecha válida y la aplicación aplica una zona horaria coherente y persistente para sus cálculos

#### Scenario: Fallo de guardado
- **WHEN** no se confirma el guardado por un error o interrupción
- **THEN** la aplicación conserva los valores editados y ofrece una forma de reintentar sin presentar el cambio como confirmado
