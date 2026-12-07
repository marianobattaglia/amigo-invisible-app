# Design

## Context

Render instala la API con npm y Vercel compila el frontend con Vite. La auditoría completa cubre también herramientas de build. La auditoría con `--omit=dev` delimita dependencias de ejecución de la API y sirve para clasificar el árbol del frontend, cuyo artefacto final se empaqueta.

## Goals / Non-Goals

- Corregir alertas de ambos proyectos y registrar cualquier residual con justificación y seguimiento.
- Preservar el comportamiento de la aplicación y la compatibilidad de los despliegues.

## Decisions

- Partir de instalaciones reproducibles con los lockfiles y comparar auditorías completas y de producción antes y después. Actualizar primero dentro de versiones compatibles, revisar explícitamente los saltos mayores y usar overrides puntuales solo con compatibilidad comprobada.
- Investigar qué inyecta `cache-dir` y reproducir los avisos con las versiones de Node y npm de Vercel. Identificar qué scripts necesita la instalación para las versiones resultantes, incluidos los de Firebase, SWC, esbuild y protobufjs que aparecen en el log. Si procede una política `allowScripts`, limitarla a los scripts requeridos y comprobar un build sin caché.
- Mantener los comandos de despliegue o documentar cualquier cambio necesario en los tres ámbitos del monorepo. Validar primero en staging.

## Risks / Trade-offs

Firebase Admin puede requerir una versión mayor. Verificar requisitos de Node, inicialización de Firebase y pruebas de Auth y Firestore antes de adoptarla. Los cambios en scripts de instalación pueden impedir que se preparen binarios de build, por lo que se requiere una instalación limpia.
