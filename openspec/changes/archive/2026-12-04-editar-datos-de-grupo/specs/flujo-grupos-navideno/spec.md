# Spec Delta

## ADDED Requirements

### Requirement: Edición de datos del grupo por el creador
La aplicación SHALL permitir únicamente al creador editar el nombre, la descripción, el monto, su modalidad y la fecha de entrega desde la pantalla del grupo, antes o después del sorteo y aun cuando la fecha anterior haya vencido. La API SHALL comprobar esta autorización al guardar.

#### Scenario: Edición exitosa
- **WHEN** el creador guarda datos válidos
- **THEN** los datos actualizados se muestran en el grupo y en las vistas que los presentan
- **AND** permanecen intactos los integrantes, las asignaciones y los mensajes

#### Scenario: Fecha finalizada modificada
- **WHEN** el creador cambia una fecha vencida por hoy o una fecha futura
- **THEN** el intercambio deja de mostrarse como finalizado y se recalculan los días restantes
- **AND** las acciones sujetas a la fecha se determinan a partir de la nueva fecha y del estado del sorteo

#### Scenario: Fecha inválida
- **WHEN** se intenta guardar una fecha anterior a hoy en la zona horaria del grupo o una fecha inválida
- **THEN** la aplicación rechaza el cambio, muestra el error y conserva los valores ingresados
- **AND** no se modifican los datos guardados

#### Scenario: Validación de campos
- **WHEN** el nombre está vacío o supera el límite, el monto no es positivo, la modalidad es inválida o la descripción excede el límite
- **THEN** se rechaza el guardado y se informan los errores sin perder la edición

#### Scenario: Integrante que no es creador
- **WHEN** un integrante que no creó el grupo consulta la pantalla o intenta modificar datos directamente mediante la API
- **THEN** no ve la acción de edición y la API rechaza la modificación sin cambiar el grupo

#### Scenario: Grupo histórico
- **WHEN** el creador edita un grupo antiguo sin fecha o sin zona horaria registrada
- **THEN** puede completar una fecha válida y la aplicación aplica una zona horaria coherente y persistente para sus cálculos

#### Scenario: Fallo de guardado
- **WHEN** no se confirma el guardado por un error o interrupción
- **THEN** la aplicación conserva los valores editados y ofrece una forma de reintentar sin presentar el cambio como confirmado
