# Proposal

## Why

El frontend y la API viven en repositorios separados, mientras que el AGENTS.md principal, las reglas de Firestore y la planificación están en la carpeta común. Publicar esa estructura junta permite revisar cambios coordinados en un mismo PR y desplegar cada aplicación desde su subcarpeta.

## What Changes

- Preparar y publicar una copia inicial del workspace en `marianobattaglia/amigo-invisible-app`. Conservar los dos repositorios actuales, sus ramas, sus PRs y sus despliegues existentes.
- Agregar un .gitignore de raíz y completar los de cada aplicación donde corresponda. Verificar el contenido del commit antes del primer push al repositorio público.
- Configurar el frontend en Vercel y la API en Render desde el repositorio nuevo, con variables por entorno y verificación integrada con Firebase.
- Actualizar README, AGENTS.md y el flujo de PR para que describan la estructura del monorepo y las comprobaciones por aplicación.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

Publicación Git, documentación de mantenimiento y configuración de hosting. Los cambios se concentran en el repositorio nuevo y sus despliegues.
