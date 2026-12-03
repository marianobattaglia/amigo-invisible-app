# Proposal

## Why

Amigo Invisible se opera desde una carpeta que reúne dos repositorios Git independientes y las reglas compartidas de Firestore. Los README actuales cubren partes de la configuración, pero falta una guía del sistema completo y un proceso común para mantenerla al día con cada PR.

## What Changes

- Crear un README y un AGENTS.md en la raíz del workspace con la arquitectura, los flujos integrados, la configuración conjunta y las instrucciones para coordinar cambios entre repositorios.
- Actualizar los README y crear un AGENTS.md en frontend y API para que cada repositorio pueda instalarse, operarse y revisarse desde su propio checkout.
- Incorporar en cada repositorio una plantilla de PR que registre la revisión documental de los tres ámbitos, los enlaces a cambios relacionados y las verificaciones realizadas.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

Documentación y revisión de cambios en el workspace, `amigo-invisible-frontend` y `amigo-invisible-api`. El alcance funcional abarca la documentación de Firebase Auth, Firestore, Express y Vercel, sin cambios en el comportamiento de la aplicación.
