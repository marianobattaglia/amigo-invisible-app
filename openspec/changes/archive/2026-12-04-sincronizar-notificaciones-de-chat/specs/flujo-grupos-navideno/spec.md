# Spec Delta

## ADDED Requirements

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
