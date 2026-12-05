# Tasks

## 1. Registro del sorteo

- [x] 1.1 Persistir la evidencia en la transacción vigente y comprobar en el emulador los casos de exclusiones, sorteo directo, rechazo, rollback, solapamiento con una adhesión y dos solicitudes simultáneas con claves iguales y distintas.
- [x] 1.2 Incluir la evidencia en la eliminación del grupo, comprobar que no queda registro huérfano y documentar el dato y su ciclo de vida en la guía de la API.

## 2. Consulta operativa

- [x] 2.1 Implementar el acceso de solo lectura y verificar rechazo de credenciales ausentes o inválidas, de otro ambiente y con acceso deshabilitado. Verificar que el rechazo sucede antes de leer el grupo y que la respuesta no se puede cachear.
- [x] 2.2 Implementar el reporte y verificar en el emulador grupos pendientes, vencidos con y sin sorteo, históricos, inexistentes y con evidencia inconsistente. Inyectar asignaciones inválidas para comprobar cada regla y que la respuesta no revela los cruces.
- [x] 2.3 Documentar el contrato, variables de ejemplo, generación y rotación de credenciales y un comando de consulta para operadores en la guía de la API. Registrar el despliegue coordinado en el README integrado y el impacto en los tres ámbitos en la documentación del PR.

## 3. Verificación integrada

- [x] 3.1 Ejecutar lint y build del frontend, sintaxis, arranque, health y pruebas de integración de la API, además de la validación estricta de OpenSpec.
- [ ] 3.2 Tras el despliegue en cada ambiente, comprobar la consulta legítima y el rechazo sin credencial, con un grupo de prueba autorizado y sin publicar el contenido del reporte.

Staging verificado con un sorteo de prueba y la rotación de la credencial. Producción queda pendiente después del merge y despliegue del PR #12.
