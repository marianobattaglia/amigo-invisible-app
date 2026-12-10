# Configuración de hora en chats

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
- **AND** cada burbuja muestra el mensaje y, si el grupo permite mostrar la hora, la hora en formato de 24 horas

#### Scenario: Enlaces en mensajes
- **WHEN** un mensaje enviado, recibido o archivado contiene direcciones HTTP, HTTPS o dominios web sin esquema
- **THEN** las direcciones aparecen como vínculos accesibles y distinguibles en las burbujas
- **AND** se conserva el texto original y los esquemas no web no se convierten en enlaces

#### Scenario: Presentación y envío
- **WHEN** un participante abre un chat
- **THEN** el compositor queda fijo al pie cuando está habilitado
- **AND** cuando se muestra, la hora conserva menor énfasis visual y contraste legible, y la barra de desplazamiento no tapa las burbujas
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

#### Scenario: Hora oculta en los chats del grupo
- **WHEN** un integrante consulta un chat de un grupo que tiene desactivada la opción «Mostrar hora de los mensajes»
- **THEN** las burbujas de mensajes enviados y recibidos, incluidos los del historial archivado, omiten la hora
- **AND** los mensajes siguen en el mismo orden, con sus separadores de día
- **AND** los mensajes nuevos se guardan con sus timestamps habituales y los mensajes anteriores conservan sus timestamps

### Requirement: Edición de datos del grupo por el creador
La aplicación SHALL permitir únicamente al creador editar el nombre, la descripción, el monto, su modalidad, la fecha de entrega y la visibilidad de la hora en chats desde la pantalla del grupo, antes o después del sorteo y aun cuando la fecha anterior haya vencido. La API SHALL comprobar esta autorización al guardar.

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

#### Scenario: Preferencia de hora en chats
- **WHEN** el organizador abre la sección «Chats» de la configuración de un grupo nuevo o existente sin preferencia guardada
- **THEN** la opción «Mostrar hora de los mensajes» está activada
- **AND** si la desactiva y guarda, el cambio se aplica a todos los integrantes cuando abren o recargan un chat de ese grupo
- **AND** si vuelve a activarla, los integrantes vuelven a ver la hora de los mensajes existentes y nuevos

#### Scenario: Intento de cambiar la preferencia sin permiso
- **WHEN** otro integrante intenta guardar la preferencia mediante la API
- **THEN** la API rechaza el cambio y mantiene la preferencia del grupo
