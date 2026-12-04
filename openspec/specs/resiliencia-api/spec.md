# Resiliencia de la API

## Purpose

Permitir que las operaciones de la aplicación se recuperen de un arranque lento o una caída transitoria de la API con feedback claro y sin duplicar efectos.

## Requirements

### Requirement: Disponibilidad compartida de la API
Cada operación SHALL pasar por una comprobación de disponibilidad del cliente. La información reciente SHALL poder reutilizarse, y las operaciones concurrentes que requieran sondeo SHALL compartirlo. La espera total SHALL ser finita y cancelable al abandonar el contexto.

#### Scenario: Arranque lento
- **WHEN** la persona inicia una acción mientras la disponibilidad es desconocida o se perdió
- **THEN** la aplicación comprueba si la API responde antes de enviar la acción
- **AND** tras una demora breve muestra un mensaje de carga genérico y conserva los datos ingresados

#### Scenario: Sin conexión o plazo agotado
- **WHEN** el servicio sigue sin responder o el dispositivo está desconectado
- **THEN** la interfaz muestra un estado recuperable con una acción de reintento y mensajes sin referencias a infraestructura
- **AND** las actualizaciones de fondo no multiplican sondeos ni bloquean la pantalla

### Requirement: Recuperación según el resultado de la operación
La aplicación SHALL distinguir respuestas de negocio de fallos transitorios. Para escrituras con resultado incierto SHALL reconciliar el estado o repetir con una garantía de idempotencia antes de ofrecer una nueva ejecución.

#### Scenario: Errores de sesión, permisos, validación o conflicto
- **WHEN** la operación recibe una respuesta definitiva
- **THEN** la SPA muestra el tratamiento apropiado y no reintenta por disponibilidad

#### Scenario: Respuesta perdida tras confirmar la escritura
- **WHEN** una creación de grupo, sorteo o envío de mensaje se confirma en la API pero se pierde la respuesta
- **THEN** recuperar la operación devuelve o refleja el resultado confirmado sin crear un grupo, sorteo o mensaje duplicado
