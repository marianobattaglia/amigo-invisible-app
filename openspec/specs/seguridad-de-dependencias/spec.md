# Seguridad de dependencias

## Purpose

Establecer el criterio de remediación y verificación de dependencias npm para la API y el frontend.

## Requirements

### Requirement: Remediación verificable de dependencias

La API y el frontend SHALL contar con auditorías comparables antes y después del cambio y corregir las alertas mediante versiones compatibles o migraciones verificadas.

#### Scenario: Quedan alertas después de las actualizaciones

- **WHEN** una alerta permanece en la auditoría final
- **THEN** se registra su severidad, alcance, motivo y seguimiento, y cualquier alerta alta o crítica requiere revisión explícita antes del merge

### Requirement: Instalación y despliegue reproducibles

Ambas aplicaciones SHALL poder instalarse desde sus lockfiles y completar sus verificaciones con la configuración de despliegue documentada.

#### Scenario: Vercel informa avisos de instalación

- **WHEN** el build limpio emite avisos de configuración npm o scripts de instalación
- **THEN** se identifica su origen y se registra la resolución o la limitación del proveedor, verificando que el build conserva los scripts requeridos
