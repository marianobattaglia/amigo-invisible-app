# Diseño

## Context

`App` escucha cambios de `visualViewport` y usa `scrollIntoView` para campos comunes. El nombre de invitación ya tiene un ajuste explícito a la zona visible. «Código o enlace» usa el camino común. El chat usa el alto y desplazamiento reportados por el viewport y tiene un compositor con crecimiento limitado. Crear y editar usan controles de fecha nativos con estilos de formulario compartidos.

## Goals / Non-Goals

- Mantener utilizables la incorporación, el compositor y la selección de fecha en iOS.
- Conservar el selector nativo, la lógica de fechas, el historial, el envío y el contrato de API.

## Decisions

- Para «Código o enlace», medir la posición del campo y del botón respecto del viewport visible y del encabezado. Reutilizar el ajuste de foco de la invitación donde corresponda. Desplazar solo si el campo queda fuera del área visible y liberar el espacio temporal al cerrar el teclado.
- En el chat, probar `autocomplete="off"` como indicación al navegador y verificar qué controles se pueden suprimir. Mantener el textarea, el pegado y la corrección ortográfica habitual. Ajustar el compositor al área visible sin forzar otro desplazamiento del documento.
- Revisar el ancho intrínseco del selector de fecha y de sus contenedores. Aplicar el ajuste común más acotado que mantenga el control alineado en el formulario y el diálogo.

## Risks / Trade-offs

- El autocompletado de la app y los controles del teclado de Chrome o iOS pueden comportarse distinto. Registrar cuáles persisten y si su altura queda contemplada en el viewport.
- Revisar la secuencia de foco y cambios de alto antes de atribuir el movimiento de Safari a la app. La animación nativa puede seguir siendo visible.
- Chrome de escritorio con emulación permite verificar geometría y regresiones. El teclado, el selector y las sugerencias nativas requieren validación en iPhone.
