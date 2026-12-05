# Correcciones de campos en iOS

## Why

En Chrome para iOS, el teclado puede tapar «Código o enlace», el compositor del chat muestra sugerencias ajenas al mensaje y la fecha de intercambio se desborda en los formularios. En Safari para iOS, el compositor queda por encima del teclado después de un movimiento visible al enfocar.

## What Changes

- Mantener «Código o enlace» visible al abrir el teclado en Chrome para iOS y conservar el funcionamiento en Safari.
- Investigar cómo se activan las sugerencias de contraseñas, tarjetas y ubicación en el chat. Reducir las que la aplicación pueda controlar, mantener el compositor utilizable si el navegador sigue mostrando sugerencias y suavizar el reajuste al enfocar en Safari.
- Corregir el desborde de la fecha de intercambio en creación y edición, conservando el selector nativo y las validaciones vigentes.

## Capabilities

### Modified Capabilities

- `navegacion-y-entrada-movil` agrega cobertura para los campos de incorporación, chat y fecha de intercambio en iOS.

## Impact

Frontend, en el manejo de foco y viewport, el compositor y los estilos de formularios. La validación contempla emulación para geometría y dispositivos reales para el teclado y sus sugerencias.
