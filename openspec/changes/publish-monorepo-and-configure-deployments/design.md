# Design

## Context

La carpeta base contiene README, AGENTS.md, OpenSpec y firestore.rules. Las dos aplicaciones tienen repositorios Git, lockfiles y configuraciones de despliegue propios. Ambos checkouts están en las ramas de los PRs de documentación. GitHub informó que el destino nuevo es público y tiene tamaño cero.

## Goals / Non-Goals

- Obtener un clon completo del repositorio nuevo con ambos proyectos editables y verificables de forma independiente.
- Desplegar desde el repositorio nuevo en paralelo y comprobar la integración antes de cualquier cambio de dominios o sustrato de producción.

## Decisions

- **Copia inicial en un checkout independiente.** Importar los archivos versionados de un commit explícito de cada aplicación bajo sus carpetas actuales. Registrar los SHA de origen. Tomar como punto de partida los commits de los checkouts actuales para incluir la documentación ya preparada. Mantener el historial completo en los repositorios de origen y comenzar el historial nuevo con una instantánea, sin incorporar submódulos. Si el destino ya tiene commits al implementar, partir de su rama y preservar su contenido.
- **Archivos publicables por selección explícita.** Incorporar las guías, OpenSpec, reglas y recursos de raíz que correspondan al proyecto. Agregar exclusiones de raíz para keys/, archivos de entorno locales, credenciales, dependencias instaladas, builds, cachés y archivos de herramientas locales. Conservar los ejemplos saneados y los lockfiles. Revisar también los archivos ya versionados en origen porque .gitignore no excluye archivos rastreados.
- **Un repositorio, dos despliegues.** Vercel usa `amigo-invisible-frontend` como Root Directory, Vite, `npm run build`, salida `dist` y la reescritura SPA existente. Render usa `amigo-invisible-api` como Root Directory, un Web Service Node, `npm ci` de build, `npm start` de arranque y `/health` para el control de salud. Express usa PORT en el arranque normal. El build local de la API carece del módulo build.
- **Integración por entorno.** Usar un entorno Firebase de desarrollo con datos de prueba para la primera conexión. Guardar las credenciales Admin como secreto en Render y configurar en Vercel solo valores web de Firebase y la URL pública de la API. Configurar CLIENT_ORIGIN con el origen exacto del frontend y autorizar su dominio en Firebase Auth. Probar la URL de Render con rutas Express directas y verificar si corresponde algún prefijo antes de definir la base en Vercel.
- **Mantenimiento.** Conservar instrucciones en la raíz y en cada carpeta. Usar una plantilla en la raíz del repositorio nuevo para describir impacto por aplicación, documentación y verificación. Los cambios futuros en los repositorios individuales no se propagan automáticamente a la copia.

## Risks / Trade-offs

- **Publicación accidental de datos locales.** Revisar el árbol e índice del repositorio nuevo con nombres y detector de secretos antes de publicar. Verificar que las dos carpetas contengan archivos Git ordinarios y que no haya gitlinks ni metadatos Git anidados.
- **API pública con datos sensibles.** El Express actual carece de verificación de ID tokens en sus rutas. Usar datos de prueba en el despliegue inicial. Cualquier conexión a datos reales debe considerar explícitamente ese límite.
- **Diferencias entre proveedores.** Verificar la ruta profunda de la SPA, el runtime Node, el arranque con PORT, CORS y la URL pública de salud en los entornos nuevos.

## Migration Plan

Preparar el checkout, revisar el commit inicial y publicarlo. Reservar o identificar el dominio del frontend, desplegar la API de prueba en Render y completar el frontend en Vercel con su URL. Verificar el recorrido integrado y documentar las URLs y los ajustes. Los despliegues anteriores siguen disponibles durante la validación. Si el nuevo entorno falla, corregir o revertir el despliegue nuevo desde su proveedor.
