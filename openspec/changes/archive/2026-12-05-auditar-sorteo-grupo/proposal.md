# Proposal

## Why

Hace falta comprobar la integridad del sorteo de un grupo desde staging o producción, preservando el secreto de las asignaciones. Actualmente la API aplica las exclusiones al sortear y descarta ese dato al terminar.

## What Changes

- Agregar una consulta operativa de solo lectura por identificador de grupo, con acceso restringido por ambiente.
- Registrar las exclusiones efectivas y la evidencia de confirmación de los sorteos nuevos en la transacción existente.
- Reportar el estado del sorteo y el resultado de cada verificación, con evidencia explícitamente indisponible cuando corresponda.

## Capabilities

### New Capabilities

- `auditoria-sorteo`: consulta operativa de la integridad del resultado y de las exclusiones aceptadas.

### Modified Capabilities

Ninguna.

## Impact

API, persistencia en Firestore, configuración de staging y producción y documentación operativa. El algoritmo, los contratos existentes, las reglas de acceso directo a Firestore y el frontend conservan su comportamiento.
