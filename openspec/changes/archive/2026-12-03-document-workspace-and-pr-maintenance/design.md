# Design

## Context

La raíz contiene OpenSpec y `firestore.rules` y carece de repositorio Git propio. El frontend usa React, TypeScript y Vite, autentica con Firebase Auth y escucha los mensajes en Firestore. La API usa Express y Firebase Admin. Cada proyecto tiene su propia configuración de Vercel y su propio README.

## Goals / Non-Goals

- Permitir el desarrollo desde el workspace integrado y desde cada checkout individual.
- Hacer visible en cada revisión qué documentación se actualizó, qué se verificó y de qué cambios depende el PR.
- Mantener el alcance dentro de la documentación y el flujo de revisión de los repositorios actuales.

## Decisions

- **Fuente por ámbito.** La raíz describe arquitectura, recorrido de usuario, configuración integrada, reglas de Firestore y coordinación de cambios. El frontend conserva su guía de configuración, rutas, sesión y consumo de API y Firestore. La API conserva su referencia de endpoints, modelos, configuración y operación. Se priorizan referencias cruzadas y se reservan las duplicaciones para los prerrequisitos indispensables del checkout independiente.
- **Instrucciones persistentes por checkout.** Cada AGENTS.md incluye alcance, directorio de ejecución, comandos comprobables y criterios de actualización documental. Las plantillas de PR de frontend y API llevan esos criterios a la revisión humana.
- **Revisión de impacto en cada PR.** Revisar raíz, frontend y API, actualizar todas las guías afectadas y registrar por ámbito las rutas modificadas o el motivo concreto por el que no se necesitó editar. Contratos, configuración compartida, reglas y despliegue requieren revisar sus consumidores y su guía integrada. Si hay dos PRs, enlazarlos entre sí e indicar orden de integración o compatibilidad temporal.
- **Trazabilidad de la raíz.** Como los archivos base viven fuera de ambos repositorios Git, el PR registra sus rutas y resume los cambios aplicados en el workspace. Los README de los proyectos dan instrucciones utilizables sin archivos hermanos. Se adopta inicialmente una revisión mediante plantilla y AGENTS.md porque un check de CI de un solo repositorio no puede inspeccionar el contenido local de la raíz.

## Risks / Trade-offs

- **Deriva entre documentos.** Asignar una fuente por tema y comparar variables, rutas, modelos y ejemplos al revisar los tres ámbitos.
- **Rutas relativas rotas en un checkout aislado.** Identificar los enlaces que requieren el workspace completo y mantener instrucciones autónomas en cada README.
- **Verificaciones incompletas.** Usar lint y build del frontend y comprobaciones aplicables a la API. El script de test de la API es un marcador que falla por diseño y su build local debe comprobarse antes de documentarse. Registrar qué comprobaciones dependen de Firebase configurado.
- **Cambios en la base invisibles en el diff remoto.** Los PRs conservan el resumen de los cambios de raíz. La revisión directa de esos archivos requiere acceso al workspace compartido.
