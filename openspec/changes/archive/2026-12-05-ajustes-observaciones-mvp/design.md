# Diseño

## Context

La invitación monta el formulario y consulta la vista previa antes de autenticar. El inicio de sesión usa un popup de Firebase y el nombre de Google está en el placeholder. El frontend ya ajusta el foco móvil con eventos de viewport. La sala previa muestra los controles de invitación sin distinguir el rol, y los chats reservan el desplazamiento al historial.

## Goals / Non-Goals

**Goals**
- Completar el flujo de invitación autenticada, aclarar los roles y estados y reorganizar las pantallas registradas en la propuesta.
- Validar el foco con teclado nativo y mantener operables los chats con poco espacio vertical.

## Decisions

- Usar el inicio de sesión existente en la propia URL de invitación. Montar la vista al resolver la sesión y usar código e identidad como claves para aislar el formulario. Precargar el nombre de Google como valor inicial y aplicar el fallback vigente cuando no haya nombre o se envíe vacío. Unirse requiere confirmación explícita.
- El endpoint GET de invitación admite consultas anónimas. El alcance pedido protege la pantalla y su consulta desde la aplicación. Revisar el contrato y sus consumidores antes de proponer cualquier cambio de acceso directo al endpoint.
- Reutilizar el estilo del hero y los datos del grupo antes del sorteo. Resolver por separado el rol de organizador y la vigencia para mostrar el enlace, la espera o el cierre. «Elegí dos personas que no puedan sacarse entre sí. Si elegís a Ana y Juan, Ana no puede sacar a Juan y Juan no puede sacar a Ana.» es el texto propuesto para las exclusiones.
- Usar el nombre del chat con rol de destinatario, ya disponible en la API, con estados independientes de carga, error y ausencia. Reutilizar los deseos, su diálogo y los enlaces clickeables. Cada tarjeta incluye el acceso al chat de su rol y el indicador de no leído. Las conversaciones archivadas van en una sección propia cuando existen. La tarjeta del amigo invisible conserva el anonimato.
- Mantener la estructura del chat y ajustar su espacio inferior con la zona segura y el viewport visible. Limitar los subtítulos a una línea visual con el texto completo disponible a tecnologías de asistencia. Aplicar la ocultación de la barra al historial si conserva el desplazamiento por teclado, rueda y gestos. Si el navegador lo impide, reservar espacio para la barra.

## Risks / Trade-offs

- Safari cambia el viewport durante la animación del teclado. Reproducir el caso en un iPhone, revisar los ajustes existentes y verificar campo, acción y cierre del teclado. Documentar dispositivo, versión y cualquier limitación reproducible.
- Un chat corto, archivado o con el teclado abierto requiere verificar altura, zona segura y radios inferiores sin perder controles.
- Validar la fecha con el criterio de vencimiento existente, incluyendo el propio día de entrega y los grupos históricos.
