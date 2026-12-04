# Spec Delta

## MODIFIED Requirements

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
