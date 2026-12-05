# navegacion-y-entrada-movil Specification

## Purpose
Mantener accesibles la navegación global y los campos de texto al usar la aplicación en dispositivos móviles y de escritorio.

## Requirements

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

### Requirement: Entrada de texto con teclado móvil
La aplicación SHALL adaptar la presentación o el desplazamiento para mantener visible y utilizable el campo de texto enfocado cuando se abra el teclado nativo, dentro de las posibilidades del navegador y dispositivo.

#### Scenario: Foco en un formulario
- **WHEN** una persona enfoca un campo de texto en un teléfono y se abre el teclado
- **THEN** puede ver el campo y escribir sin que el teclado lo tape
- **AND** puede acceder a las acciones necesarias del formulario

#### Scenario: Foco en el compositor del chat
- **WHEN** una persona enfoca el mensaje en un chat editable y se abre el teclado
- **THEN** el campo y la acción de enviar permanecen visibles y utilizables sobre el teclado, cuando el navegador expone el espacio visible necesario
- **AND** el historial sigue siendo desplazable

#### Scenario: Nombre de invitación en Safari para iOS
- **WHEN** una persona toca el campo de nombre con el teclado nativo
- **THEN** puede ver y editar el campo dentro de las posibilidades del navegador y alcanzar la acción de unirse
