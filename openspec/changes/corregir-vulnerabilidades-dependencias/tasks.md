# Tasks

## 1. Diagnóstico

- [x] 1.1 Registrar versiones de Node/npm y comandos efectivos de Render y Vercel. Guardar auditorías completa y con `--omit=dev` de cada lockfile y mapear alertas a dependencias directas.
- [x] 1.2 Identificar el origen de `cache-dir` y revisar los cuatro scripts de instalación reportados por Vercel.

## 2. Remediación

- [x] 2.1 Actualizar dependencias de la API y su lockfile, con revisión de compatibilidad para Firebase Admin y otras migraciones mayores.
- [x] 2.2 Actualizar dependencias del frontend y su lockfile. Ajustar la configuración propia de npm o Vercel si corresponde y verificar los scripts requeridos.
- [x] 2.3 Comparar los resultados de auditoría. Documentar residuales y someter cualquier alta o crítica pendiente a revisión explícita.

## 3. Validación

- [x] 3.1 Ejecutar instalaciones limpias, lint y build del frontend, chequeos de sintaxis y arranque de la API, y comprobar `/health`.
- [x] 3.2 Verificar con Firebase de desarrollo autenticación, acceso a Firestore, grupos, sorteos con exclusiones, auditoría operativa y chats.
- [x] 3.3 Validar el despliegue de la API y el build limpio del frontend en staging. Revisar logs, actualizar guías afectadas y registrar resultados y orden de despliegue en el PR.


## Registro de verificación

Auditorías del 7 de diciembre de 2026 con Node 26.10.0 y npm 11.5.2.

| Proyecto | Auditoría completa | Con `--omit=dev` |
| --- | --- | --- |
| API | 25 → 0 | 22 → 0 |
| Frontend | 21 → 0 | 7 → 0 |

Las dependencias directas señaladas al inicio fueron Firebase Admin en la API y Moment, PostCSS, React Router DOM y Vite en el frontend. Las actualizaciones compatibles dejaron ocho moderadas en la API, resueltas con Firebase Admin 14.5.1. En el frontend, la actualización compatible de Firebase conservó la restricción antigua de gRPC, corregida con un override acotado a Firestore.

La instalación limpia del frontend con npm 11.19.1 ejecutó los cuatro scripts versionados. Firebase Util prepara su configuración predeterminada, SWC y esbuild verifican sus binarios y protobufjs verifica su esquema de versiones. npm informó `fsevents` como script sin aprobación en macOS. Es una dependencia opcional de esa plataforma y el build local pasó. El aviso `cache-dir` se reprodujo inyectando `npm_config_cache_dir`. Queda verificar qué lo define en Vercel y las versiones efectivas de Node y npm en ambos proveedores.

Pasaron sintaxis, arranque, salud y pruebas de la API, además de lint, build y pruebas del cliente HTTP del frontend. La primera corrida de integración devolvió 500 durante una carrera de sorteo y alta. La repetición completa con Auth y Firestore emulados pasó, incluyendo exclusiones simultáneas, auditoría, rollback y chats. La corrida fallida no estableció la causa y el caso de concurrencia debe volver a ejecutarse en CI.

Para staging, confirmar que Render usa Node 22 o posterior antes de desplegar la API y comprobar `/health`. Verificar a continuación el build limpio de Vercel y ejecutar el smoke del entorno. Ambos cambios preservan los contratos existentes.


La revisión de staging confirmó Node 24.22.1, `npm ci` y `npm start` en el despliegue anterior de Render. Vercel staging tiene Node 26.x seleccionado y deja el comando de instalación en automático. Los paneles revisados corresponden a versiones anteriores a esta rama. La revisión inicial no mostró las versiones exactas de npm. Se verificaron luego en los previews del PR.

En la verificación adicional, el fallo de concurrencia volvió a ocurrir. Una copia temporal de la API registró `3 INVALID_ARGUMENT: Transaction is invalid or closed.` para el sorteo mientras se incorporaba un participante. La integración queda abierta hasta resolver o aislar la falla.

El lockfile anterior, con Firebase Admin 13.4.0 y Firestore 7.11.3, pasó tres corridas de integración posteriores, dos con auditoría operativa. La rama actual usa Firebase Admin 14.5.1 y Firestore 9.4.1, y reprodujo el 500 intermitente. La comparación no identifica el componente exacto que lo causa. Se añadió un único reintento con una transacción nueva en el emulador para ese código y mensaje específicos. Las tres corridas posteriores pasaron con token efímero, incluyendo el sorteo concurrente, auditoría y rollback.

El comando de instalación de Vercel registra Node y npm y elimina la variable de configuración inválida antes de ejecutar `npm ci`. La prueba local con ambas variantes de la variable inyectadas pasó sin el aviso de caché, con lint, build y pruebas del cliente HTTP.


El PR #13 pasó CI y desplegó el commit `933c81a` en los previews de Vercel y Render. Vercel usó Node 26.13.1, npm 11.20.0 y el comando limpio del repositorio. La instalación informó cero vulnerabilidades y dejó de emitir los dos avisos de instalación investigados. Render usó Node 24.22.1, `npm ci` y `npm start`, e informó cero vulnerabilidades. El preview de la API respondió `ok: true` en `/health` y HTTP 204 al preflight del origen fijo de staging. La verificación autenticada se realizó con los emuladores y CI, dado que el smoke remoto existente apunta a las URLs fijas y se ejecuta desde main.

En Render, el log del commit `5ad8f19` confirmó npm 11.19.1 con Node 24.22.1 y cero alertas. En Vercel se comprobó que la configuración de entorno inválida dejó de alcanzar npm con el comando de instalación del PR. Los logs públicos del build no identifican quién inyectó originalmente la variable.
