# Proposal

## Why

La navegación deja de estar disponible al desplazarse y el chat no mantiene de forma confiable todos sus controles visibles en teléfonos. El teclado nativo también puede ocultar campos de texto según el navegador y el dispositivo.

## What Changes

- Mantener visible el encabezado global al desplazarse en todas las vistas.
- Ajustar el chat para que, en móviles, el historial sea la única zona desplazable y el compositor permanezca al pie visible; conservar la variante de solo lectura de los chats archivados.
- Al cargar cada conversación, mostrar el último mensaje, sin interrumpir la lectura del historial en actualizaciones posteriores.
- Investigar y mejorar la visibilidad de los campos enfocados ante el teclado nativo en toda la aplicación, verificando dispositivos y navegadores reales y documentando limitaciones.
- Mostrar como vínculos las direcciones web incluidas en el texto de los deseos propios y del destinatario.
- Mostrar como vínculos las direcciones web compartidas en los mensajes de chat.

## Capabilities

### New Capabilities

- `navegacion-y-entrada-movil`: visibilidad del encabezado y de campos de texto al interactuar con el teclado móvil.

### Modified Capabilities

- `flujo-grupos-navideno`: disposición y posición inicial del historial de chat y vínculos en deseos.

## Impact

Principalmente frontend: estructura global, estilos adaptativos, chat y gestión de foco y viewport. No se prevén cambios en contratos de API, datos ni permisos. La validación del teclado requiere dispositivos o emuladores con teclado real y entorno de desarrollo configurado.
