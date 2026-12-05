# Auditoría del sorteo Specification

## Purpose

Permitir que operadores autorizados comprueben la integridad del sorteo de un grupo preservando el secreto de las asignaciones.

## Requirements

### Requirement: Consulta operativa protegida
La API SHALL ofrecer una consulta externa de solo lectura por grupo en staging y producción. Cada ambiente SHALL requerir una credencial operativa propia, administrada fuera del frontend. La respuesta SHALL impedir el almacenamiento en caché y preservar el secreto de quién le regala a quién.

#### Scenario: Solicitud sin permiso
- **WHEN** falta la credencial operativa, es inválida, corresponde a otro ambiente o el acceso operativo está deshabilitado
- **THEN** la API rechaza la solicitud antes de consultar el grupo y sin revelar si existe

#### Scenario: Grupo pendiente o inexistente
- **WHEN** un operador autorizado consulta un grupo pendiente, incluso si venció la fecha de entrega
- **THEN** la API indica que aún no fue sorteado y no presenta exclusiones confirmadas
- **AND** para un grupo inexistente o en eliminación responde con 404

### Requirement: Evidencia del sorteo confirmado
Los sorteos nuevos SHALL guardar las exclusiones efectivas en ambos sentidos, el padrón y evidencia de un único resultado confirmado junto con las asignaciones en la misma transacción. El algoritmo y el contrato vigente del sorteo SHALL conservar su comportamiento.

#### Scenario: Confirmación, reintento o concurrencia
- **WHEN** se confirma un sorteo y llegan solicitudes concurrentes o reintentos
- **THEN** queda un solo registro de auditoría para el resultado confirmado, con las exclusiones de la solicitud que se confirmó
- **AND** un sorteo rechazado o imposible no deja un registro confirmado

### Requirement: Verificaciones separadas según la evidencia
La API SHALL informar si el grupo fue sorteado y devolver por separado el resultado de cobertura, unicidad, ausencia de autoasignación, cumplimiento de exclusiones y consistencia con el resultado confirmado. Un sorteo cuya fecha de entrega ya pasó SHALL seguir figurando como sorteado.

#### Scenario: Sorteo con evidencia
- **WHEN** se consulta un sorteo con evidencia válida
- **THEN** se informan los pares excluidos por el organizador y si cada regla se cumple, incluidas referencias a integrantes válidos y coincidencia con el resultado registrado
- **AND** se identifica explícitamente un incumplimiento o una inconsistencia sin devolver las asignaciones

#### Scenario: Sorteo histórico sin evidencia
- **WHEN** se consulta un grupo sorteado que carece de evidencia
- **THEN** se verifican las reglas estructurales contra el padrón disponible y se marca como no verificable el cumplimiento de exclusiones y la consistencia con un resultado originalmente confirmado
- **AND** se distingue una lista de exclusiones desconocida de una lista registrada y vacía

#### Scenario: Alcance de la comprobación de concurrencia
- **WHEN** la auditoría encuentra un resultado consistente con el registro de confirmación
- **THEN** informa que el estado observado es consistente con el resultado registrado
- **AND** la respuesta distingue esta comprobación de un historial de solicitudes concurrentes o rechazadas
