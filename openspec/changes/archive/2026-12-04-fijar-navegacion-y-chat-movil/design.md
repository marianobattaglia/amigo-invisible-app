# Design

## Context

El encabezado vive en `App.tsx`; el chat usa una grilla de `100dvh`, un historial desplazable y un efecto que baja al cambiar la cantidad de mensajes. La carga inicial de metadatos ocurre fuera de `.chat-screen`, y las actualizaciones periódicas pueden desplazar al usuario mientras lee mensajes anteriores.

## Goals / Non-Goals

**Goals:** coordinar encabezado, área visible, compositor, foco y desplazamiento sin alterar las funciones del chat. Validar el comportamiento del teclado en dispositivos reales.

**Non-Goals:** modificar la API, el modelo de mensajes o las reglas de lectura; controlar el teclado o garantizar comportamiento idéntico en navegadores que no exponen su geometría.

## Decisions

- Mantener el encabezado en el flujo mediante posicionamiento adherente y una capa apropiada, en vez de superponerlo sin reservar espacio. Verificar paneles, diálogos, anclas y foco.
- Reservar el espacio restante del viewport para la vista de chat, con tamaños mínimos apropiados y desplazamiento en el historial. Considerar cargas, errores, textos largos, áreas seguras, orientación y chat archivado; los paneles del encabezado deben seguir siendo operables.
- Desplazar al último mensaje al completarse la primera carga de cada hilo, incluso tras una carga vacía previa; en refrescos conservar la posición si se está leyendo el historial y acompañar mensajes nuevos si ya se estaba cerca del final. Alternativa descartada: forzar el final en cada sondeo, que interrumpe la lectura.
- Priorizar unidades de viewport dinámico, gestión de foco y desplazamiento del campo enfocado; evaluar `visualViewport` con detección de soporte si es necesario. Fuera del chat, permitir el desplazamiento de la página para alcanzar campos; dentro, mantener visible el compositor con el espacio disponible. Probar teclado real en iOS Safari y Android Chrome cuando estén disponibles, y registrar resultados y limitaciones sin inferirlos de una simulación de escritorio.
- Interpretar los enlaces al presentar el deseo, sin transformar el texto guardado: admitir direcciones HTTP y HTTPS y dominios sin esquema, conservando espacios y puntuación. Renderizar texto y enlaces como elementos React, sin HTML arbitrario, y abrir los vínculos externos con aislamiento de la pestaña de origen.
- Aplicar el mismo renderizado a los mensajes enviados, recibidos y archivados; distinguir visualmente los enlaces sobre ambos colores de burbuja sin alterar los mensajes almacenados.

## Risks / Trade-offs

- [Teclados y barras del navegador pueden redimensionar o superponer el viewport de distintas maneras] → probar en dispositivos y documentar las combinaciones efectivamente verificadas y las limitaciones.
- [Pantallas muy pequeñas, zoom, errores o títulos extensos pueden dejar espacio insuficiente] → preservar accesibilidad y controles, y validar los casos extremos sin recortar contenido.
- [Cambios de capas pueden ocultar paneles o diálogos] → verificar menús y foco en todas las vistas.

## Migration Plan

Desplegar el frontend de manera independiente; revertir el despliegue si aparecen regresiones. No requiere migración de datos ni coordinación de versiones con la API.
