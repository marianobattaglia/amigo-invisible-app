# Rediseño de chat

## MODIFIED Requirements

### Requirement: Encabezado global siempre visible
La aplicación SHALL mantener el encabezado global y sus controles disponibles durante el desplazamiento de todas las vistas salvo en el chat móvil, que usa su propia cabecera fija con los controles de cuenta y notificaciones, sin ocultar el contenido ni impedir el uso de sus paneles.

#### Scenario: Desplazamiento de una vista extensa
- **WHEN** una persona desplaza una vista con contenido extenso
- **THEN** el encabezado permanece visible y sus controles siguen operables
- **AND** el contenido y los controles enfocados permanecen accesibles

#### Scenario: Encabezado según el ancho en la pantalla de chat
- **WHEN** una persona abre un chat desde el grupo, la campana o un enlace directo
- **THEN** en móvil la cabecera del chat ocupa el lugar del encabezado global y muestra regreso al grupo, identidad, aviso cuando corresponda y los controles de cuenta y notificaciones
- **AND** en escritorio el encabezado global permanece visible y la cabecera del chat muestra regreso, identidad y aviso cuando corresponda
