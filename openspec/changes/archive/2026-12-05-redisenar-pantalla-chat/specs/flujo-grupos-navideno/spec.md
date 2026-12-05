# Rediseño de chat

## MODIFIED Requirements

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
