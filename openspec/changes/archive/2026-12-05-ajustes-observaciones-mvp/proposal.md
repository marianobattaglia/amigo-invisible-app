# Ajustes a partir de la presentación del MVP

## Why

La presentación del MVP mostró dificultades para unirse desde una invitación, entender el estado del intercambio y usar formularios y chats en pantallas chicas. También mostró oportunidades para aclarar quién organiza, a quién hay que regalarle y cómo funcionan las exclusiones.

## What Changes

- Abrir el inicio de sesión para visitantes de una invitación y volver a la misma invitación al autenticarse. Precargar el nombre de Google como texto editable y verificar el foco con teclado nativo en iOS.
- Unificar el encabezado y la descripción de la sala previa con el estilo del grupo sorteado. Mostrar el enlace y un botón de copia compacto al organizador, y un mensaje de espera a los participantes. Usar «Organizador» como etiqueta del rol.
- Usar «En curso» y «Finalizado» en el inicio y quitar el borde visible de los botones circulares del encabezado.
- Contener la leyenda en el panel de modalidad del sorteo y simplificar la explicación de las exclusiones.
- Mostrar debajo del hero del grupo sorteado dos tarjetas de deseos con su respectivo acceso al chat, seguidas por las conversaciones archivadas si existen y el contador. Simplificar el texto del diálogo de deseos.
- Ajustar el espacio inferior del chat, agregar subtítulos por rol, bajar el énfasis de la hora, acortar el estado de envío y evitar que la barra de desplazamiento tape las burbujas.

## Capabilities

### New Capabilities

### Modified Capabilities

- `flujo-grupos-navideno` contempla los cambios de invitación, sala previa, inicio, sorteo, deseos, chats y encabezado.
- `navegacion-y-entrada-movil` incorpora el caso de foco en el nombre de la invitación con teclado de iOS.

## Impact

Principalmente rutas, componentes y estilos del frontend. Revisar el contrato de vista previa de invitación y los datos disponibles del destinatario antes de decidir si hace falta modificar la API. Actualizar las guías afectadas y registrar la validación con Firebase de desarrollo y Safari en un iPhone.
