# Design

## Context

El organizador ya edita el grupo desde un diálogo respaldado por el PATCH autorizado. El chat construye los separadores de fecha y la hora de cada burbuja a partir del timestamp devuelto por la API.

## Goals / Non-Goals

**Goals.** Persistir una preferencia por grupo y aplicarla a las burbujas de todos sus chats.

**Non-Goals.** Sincronización en vivo de cambios de configuración en una pestaña abierta y preferencias individuales por cuenta.

## Decisions

- Guardar un booleano `showChatMessageTime` en el documento del grupo al confirmar la edición. La ausencia del campo equivale a `true` para los grupos nuevos y existentes. Validar que el valor sea booleano y reutilizar la autorización de organizador del PATCH.
- Agregar una sección **Chats** al diálogo de configuración del grupo. El control **Mostrar hora de los mensajes** se guarda con el formulario existente. El detalle autenticado del grupo informa el valor vigente al formulario.
- Incluir el valor de la preferencia en los metadatos de cada conversación devuelta por el listado autenticado de chats para aplicarla también al abrir un chat por enlace directo. Es un campo aditivo en el contrato actual y evita una segunda solicitud.
- Condicionar solo el elemento de hora de cada burbuja. Seguir usando el timestamp actual para ordenar y separar los mensajes por fecha.

## Risks / Trade-offs

- Un chat abierto conserva la configuración que cargó hasta que se vuelva a abrir o recargar.
- Desplegar primero la API para que el frontend pueda guardar la preferencia. Un frontend previo ignora el campo y sigue mostrando la hora hasta que se actualice.
