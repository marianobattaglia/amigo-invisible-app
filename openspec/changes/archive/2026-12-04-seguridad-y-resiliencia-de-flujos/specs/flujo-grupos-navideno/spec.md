# Spec Delta

## ADDED Requirements

### Requirement: Acceso a rutas y recursos privados
La SPA SHALL resolver sesión y acceso antes de mostrar contenido privado. La API SHALL verificar el token y el permiso sobre cada recurso privado con independencia de la ruta usada para llegar.

#### Scenario: Entrada directa y sesión
- **WHEN** una persona abre o recarga una ruta privada sin sesión
- **THEN** puede iniciar sesión y volver a una ruta interna validada
- **AND** solo ve el recurso si su cuenta tiene acceso

#### Scenario: Grupo o chat inaccesible
- **WHEN** un usuario autenticado solicita un grupo ajeno o inexistente, o un chat fuera de su acceso
- **THEN** la API devuelve un 404 genérico para el recurso privado
- **AND** la SPA ofrece volver a sus grupos o al grupo validado, según corresponda

#### Scenario: Sesión o ruta cambia mientras carga
- **WHEN** el usuario cierra sesión, cambia de cuenta o pasa a otro grupo o chat durante una solicitud
- **THEN** la pantalla limpia los datos privados anteriores y descarta respuestas tardías del contexto anterior

### Requirement: Permisos del organizador y ciclo del grupo
La API SHALL reservar sorteo, remoción de integrantes y eliminación al organizador e imponer los estados permitidos antes de confirmar cada cambio. La SPA SHALL restringir el acceso a la configuración del sorteo y ocultar acciones administrativas fuera de su contexto. La finalización por fecha SHALL seguir siendo automática.

#### Scenario: Acceso directo a la configuración o acción administrativa
- **WHEN** un integrante común abre la ruta de sorteo o solicita directamente una operación administrativa
- **THEN** la SPA le ofrece regresar al grupo y la API rechaza la acción sin cambiar datos
- **AND** un organizador con sorteo ya realizado o vencido ve el estado del grupo al abrir esa ruta

#### Scenario: La operación deja de ser válida antes de confirmarse
- **WHEN** el grupo cambia de estado mientras una acción está pendiente
- **THEN** se aplican los permisos y el estado vigentes al confirmar la escritura
- **AND** la interfaz explica el conflicto y actualiza la vista

### Requirement: Privacidad de datos en producción
La API SHALL enviar únicamente los campos necesarios para la cuenta y la operación. Las respuestas privadas SHALL impedir el almacenamiento en cachés HTTP. La SPA SHALL publicar un bundle sin diagnósticos de aplicación en consola ni mapas de código fuente públicos. Los diagnósticos operativos de la API SHALL usar campos permitidos y excluir datos privados, credenciales y textos de usuario.

#### Scenario: Inspección desde el navegador
- **WHEN** un integrante inspecciona la red, URL, estado local o notificaciones del hilo anónimo
- **THEN** solo recibe un alias para su amigo invisible y referencias que no revelan quién ocupa ese rol
- **AND** sigue recibiendo el nombre de su destinatario en el flujo autorizado y los nombres visibles previstos en la invitación

#### Scenario: Error en producción
- **WHEN** una llamada falla en producción
- **THEN** la SPA puede mostrar un mensaje de recuperación y la API omite trazas, tokens, contenido privado y asignaciones en respuestas de error y registros de aplicación
