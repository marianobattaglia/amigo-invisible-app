# Rediseño de la pantalla de chat

## Why

Los chats con el destinatario y con el Amigo Invisible se parecen, lo que facilita escribir en la conversación equivocada. La referencia propone distinguir los roles desde el encabezado, el historial y el compositor.

## What Changes

- Diferenciar los chats por paleta, título, aviso de anonimato y avatar. El Amigo Invisible usa verde pino y dorado con ícono de incógnito. El destinatario usa una cabecera clara, burbujas blancas y menta y un botón de envío coral.
- En móvil, reemplazar el encabezado global dentro del chat por una cabecera con regreso, identidad, aviso, campana y perfil. En escritorio, conservar el encabezado global y mostrar la cabecera del chat sin duplicar campana ni perfil.
- Mostrar un avatar circular en la cabecera y junto a cada mensaje recibido. Los mensajes enviados se muestran sin avatar.
- Incorporar un botón circular con ícono de envío constante y estado gris deshabilitado durante el envío.
- Achicar el campo inicial y dejar que crezca con el texto hasta el doble de su altura inicial.

## Capabilities

### Modified Capabilities

- `flujo-grupos-navideno` define la apariencia por rol, el compositor y los controles de cuenta dentro del chat.
- `navegacion-y-entrada-movil` incorpora la excepción del encabezado global en móvil.

## Impact

El alcance previsto es el frontend. El historial, permisos, enlaces, anonimato y avisos se apoyan en los contratos actuales. Se actualizarán las guías afectadas y se verificará el flujo con la API y Firebase de desarrollo.
