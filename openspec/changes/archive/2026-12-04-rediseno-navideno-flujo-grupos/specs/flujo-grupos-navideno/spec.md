# Flujo de grupos navideño

## Purpose

Permitir que cada persona organice y siga su intercambio de regalos desde el teléfono o la computadora, preservando el secreto del sorteo.

## ADDED Requirements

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
- **AND** los grupos cuya fecha de intercambio pasó aparecen en gris con una etiqueta de estado legible

### Requirement: Creación de grupo
El formulario SHALL pedir nombre del grupo, nombre del organizador, monto positivo con selector Máximo o Aproximado, fecha de intercambio mediante un selector de fecha y descripción opcional.

#### Scenario: Grupo creado
- **WHEN** el organizador envía los campos requeridos válidos
- **THEN** se guarda el grupo, se incorpora al organizador con el nombre ingresado y se abre la sala previa

#### Scenario: Campos inválidos
- **WHEN** el formulario contiene datos inválidos
- **THEN** se muestran errores por campo y se conservan los valores ingresados

### Requirement: Sala previa al sorteo
La sala previa SHALL mostrar integrantes actuales, incluido el propio usuario, enlace para invitar, acción para copiarlo y acceso del organizador a la configuración del sorteo.

#### Scenario: Compartir y continuar
- **WHEN** el organizador abre una sala sin sortear
- **THEN** puede copiar el enlace y continuar a una pantalla de sorteo independiente
- **AND** continuar deja el sorteo pendiente hasta que se confirme su ejecución

### Requirement: Ingreso por invitación
El enlace y el código SHALL resolver la misma invitación. La vista previa SHALL mostrar nombre del grupo, nombres visibles de integrantes y botón para unirse.

#### Scenario: Invitado sin sesión
- **WHEN** un invitado abre el enlace y elige unirse sin estar autenticado
- **THEN** puede iniciar sesión, volver a la invitación e incorporarse con su cuenta una sola vez

#### Scenario: Invitación sin cupo de incorporación
- **WHEN** un nuevo integrante intenta unirse a un grupo sorteado, vencido o inexistente
- **THEN** se muestra el estado correspondiente y se impide la incorporación
- **AND** un integrante ya inscrito conserva acceso al grupo existente

### Requirement: Sorteo con exclusiones opcionales
El organizador SHALL poder revisar el listado, sortear directamente o seleccionar pares de participantes que no puedan regalarse entre sí en ninguna dirección. Cada integrante SHALL regalar a uno distinto y recibir de uno, respetando los pares excluidos.

#### Scenario: Sorteo exitoso
- **WHEN** el organizador confirma Realizar sorteo y existe una asignación válida
- **THEN** se publica un único resultado completo y se abre el grupo posterior al sorteo

#### Scenario: Restricciones incompatibles
- **WHEN** hay menos de dos integrantes o las exclusiones impiden una asignación completa
- **THEN** se explica el problema y el organizador puede ajustar la configuración sin resultados parciales

### Requirement: Grupo posterior al sorteo
La aplicación SHALL mostrar una bienvenida con el nombre del grupo, los días calendario restantes hasta la entrega y el texto Finalizado después de la fecha. Para un grupo antiguo sin fecha de intercambio explícita SHALL mostrar Fecha de intercambio sin definir.

#### Scenario: Fecha de entrega
- **WHEN** se abre el grupo el mismo día de la entrega
- **THEN** muestra que el intercambio es hoy
- **AND** al día siguiente aparece Finalizado

### Requirement: Deseo editable
Cada integrante SHALL poder guardar, modificar o borrar su propio deseo como texto libre en un diálogo. Solo su autor y la persona asignada para regalarle SHALL poder leer el deseo.

#### Scenario: Destinatario sin deseo
- **WHEN** un integrante abre el grupo sorteado y su destinatario aún no guardó un deseo
- **THEN** la tarjeta de deseo del destinatario muestra un estado vacío explícito

#### Scenario: Edición del deseo
- **WHEN** un integrante guarda el texto
- **THEN** al volver a abrir el diálogo ve el deseo guardado
- **AND** su amigo invisible puede consultarlo sin revelar su identidad

### Requirement: Conversaciones por asignación
Cada integrante SHALL poder abrir un chat con su amigo invisible bajo un alias y otro con su destinatario identificado. La aplicación SHALL proteger las asignaciones ajenas y omitir datos que identifiquen al remitente anónimo en API, rutas y mensajes.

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

#### Scenario: Mensajes de varios días
- **WHEN** un participante consulta el historial
- **THEN** los mensajes se agrupan por día en la zona horaria del navegador con separadores como Hoy y Ayer
- **AND** cada burbuja muestra el mensaje y la hora en formato de 24 horas

### Requirement: Cuenta y notificaciones en el encabezado
El encabezado autenticado SHALL mostrar un control circular de cuenta con acceso a cerrar sesión y una campana que indica chats con mensajes nuevos sin leer.

#### Scenario: Llegada y lectura de un mensaje
- **WHEN** un integrante recibe un mensaje nuevo
- **THEN** la campana indica un aviso para ese chat y permite abrirlo
- **AND** el aviso desaparece al leer el mensaje correspondiente sin borrar un aviso más reciente
- **AND** el aviso conserva el alias cuando el remitente es el amigo invisible
