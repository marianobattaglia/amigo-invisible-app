# Ajustes del MVP

## MODIFIED Requirements

### Requirement: Bienvenida e inicio
La aplicación SHALL mantener la bienvenida con login de Google y mostrar al usuario autenticado sus sesiones de intercambio o un estado vacío con acceso a crear y unirse por código o enlace. Esas acciones siguen disponibles si ya tiene grupos.

#### Scenario: Sesiones existentes y vencidas
- **WHEN** el usuario autenticado tiene grupos
- **THEN** ve cada grupo y puede abrirlo
- **AND** los grupos cuya fecha de intercambio pasó aparecen en gris con la etiqueta «Finalizado»
- **AND** los grupos vigentes dicen «En curso» si están sorteados y «Pendiente» si todavía esperan el sorteo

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
- **THEN** el panel tiene separación inferior y esquinas inferiores redondeadas y el compositor queda fijo cuando está habilitado
- **AND** debajo del título se muestra «Chat anónimo, no reveles quién sos» para el destinatario o «Pedile pistas y adiviná quién es» para el amigo invisible, en una línea visual
- **AND** la hora es más chica y menos prominente que el mensaje, con contraste legible, y la barra de desplazamiento no tapa las burbujas
- **AND** durante el envío el botón dice «Enviando…» sin deformar el campo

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
