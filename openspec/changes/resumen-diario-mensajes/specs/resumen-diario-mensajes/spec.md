# Resumen diario de mensajes

## Purpose

Permitir que los participantes reciban por correo los mensajes recientes de sus grupos habilitados, preservando el anonimato de los chats.

## ADDED Requirements

### Requirement: Activación por grupo

El sistema SHALL permitir únicamente al creador encender o apagar el resumen en la edición del grupo y validar el permiso al guardar. Los grupos nuevos y los existentes sin preferencia SHALL comenzar con la función apagada. La edición del grupo SHALL ser el único lugar de la aplicación que muestre este control.

#### Scenario: Cambio de preferencia
- **WHEN** el organizador guarda el interruptor
- **THEN** la preferencia persiste y se aplica al siguiente envío pendiente

#### Scenario: Intento por otro participante
- **WHEN** otro participante intenta modificar la preferencia
- **THEN** el sistema rechaza el cambio

### Requirement: Selección diaria de mensajes

El sistema SHALL ejecutar el envío en un horario global configurable por operación, con el día calendario definido en America/Argentina/Buenos_Aires. Cada cuenta elegible SHALL recibir como máximo un correo diario con los ocho mensajes recibidos más recientes de sus chats directos con Amigo Invisible o Destinatario en grupos habilitados. Son elegibles los mensajes desde la medianoche local inclusive hasta el corte exclusive, incluidos los ya leídos. El sistema SHALL excluir mensajes propios y el historial compartido que no pueda atribuirse a uno de los dos roles.

#### Scenario: Uno o ambos roles tienen mensajes
- **WHEN** la cuenta tiene mensajes elegibles de uno o de ambos roles
- **THEN** recibe un correo con hasta ocho mensajes en total, mostrando los bloques que tengan mensajes seleccionados

#### Scenario: Sin mensajes elegibles
- **WHEN** la cuenta solo tiene mensajes de días anteriores, posteriores al corte, propios o de grupos deshabilitados
- **THEN** no recibe correo

#### Scenario: Reintento de un envío diario
- **WHEN** se vuelve a ejecutar el envío para la misma fecha
- **THEN** los correos ya enviados no se vuelven a enviar y se mantiene el corte original

### Requirement: Correo adaptable y anónimo

El correo SHALL titularse «Resumen de mensajes recibidos en Amigo Invisible» y presentar los mensajes con burbujas y colores alineados al chat, en una composición legible en celular y escritorio. El sistema SHALL identificar cada conversación por su rol «Amigo Invisible» o «Destinatario» y omitir nombres, avatares personales e identificadores de las contrapartes de los encabezados, vínculos y metadatos generados.

#### Scenario: Lectura del correo en pantallas de distinto tamaño
- **WHEN** el participante abre el correo en celular o escritorio
- **THEN** las burbujas se ajustan al ancho disponible y muestran el texto y la hora sin desplazamiento horizontal

#### Scenario: Mensaje con texto proporcionado por el participante
- **WHEN** el mensaje incluye caracteres HTML o líneas largas
- **THEN** se renderiza como texto y se ajusta dentro de su burbuja
