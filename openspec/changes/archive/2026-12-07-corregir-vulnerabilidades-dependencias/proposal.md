# Proposal

## Why

La API reproduce las 25 alertas de Render, con 22 al excluir desarrollo y cuatro críticas en ambos casos. La auditoría completa del frontend detectó 21 alertas, tres críticas, por lo que también requiere remediación.

## What Changes

- Auditar y actualizar dependencias directas y transitivas de ambas aplicaciones, priorizando críticas y altas.
- Revisar el origen de los avisos `cache-dir` e `install-scripts` de Vercel y corregir la configuración propia cuando corresponda.
- Comparar auditorías y validar instalaciones limpias, recorridos integrados y builds de staging.

## Capabilities

### New Capabilities

- `seguridad-de-dependencias` documenta el criterio operativo de remediación y verificación para ambas aplicaciones.

### Modified Capabilities

Ninguna.

## Impact

Manifiestos y lockfiles de la API y el frontend, instalación en Render y Vercel, y guías operativas afectadas. Se preservan contratos HTTP, autenticación y reglas del sorteo.
