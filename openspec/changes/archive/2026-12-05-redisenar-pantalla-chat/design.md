# Diseño

## Context

`App` monta el encabezado global y usa el viewport visual para dimensionar el chat. `ChatView` conoce los roles destinatario, secreto y archivado, controla el envío y conserva la posición de lectura. La propuesta reutiliza estas funciones y los datos que ya devuelve la API.

## Goals / Non-Goals

- Distinguir ambas conversaciones aun cuando tengan asignaciones recíprocas o la persona no perciba la diferencia de color.
- Mantener el acceso a cuenta y notificaciones, la lectura del historial y el uso del compositor con poco espacio vertical.
- Los cambios de permisos, almacenamiento, contratos HTTP y lógica de asignaciones quedan fuera de alcance.

## Decisions

- Resolver identidad, tema y aviso por rol. Usar el alias y la silueta de incógnito para el chat con el Amigo Invisible y el nombre y la inicial del destinatario para el otro. Usar un aviso neutro como «Tu destinatario no sabe quién sos» para evitar inferir género. Adoptar un estilo neutro y un avatar genérico para hilos archivados.
- Usar el punto de corte de 48 rem existente como criterio de diseño móvil. Reutilizar los controles de cuenta y notificaciones del encabezado. En carga o error, mantener el regreso y los controles móviles disponibles con un título genérico.
- Partir de un textarea compacto de una línea, con crecimiento por contenido hasta el doble de su altura inicial. A partir del límite, permitir el desplazamiento dentro del campo. Ajustar el espacio del historial con el compositor siempre al pie.
- Usar un ícono de avión de papel con nombre accesible «Enviar mensaje». Durante el envío, conservar el ícono, grisarlo y bloquear nuevas solicitudes, incluso mediante teclado. Anunciar el estado con texto accesible y conservar el borrador si falla.

## Risks / Trade-offs

- Comprobar nombres largos, controles y avisos en anchos chicos. Verificar contraste, foco y diferencia entre roles mediante texto e iconografía.
- Probar el crecimiento del campo, el anclaje del último mensaje y la posición de lectura al cambiar la altura visible. Verificar con Chrome y registrar la comprobación con teclado nativo en un dispositivo móvil cuando haya una URL de prueba accesible.
