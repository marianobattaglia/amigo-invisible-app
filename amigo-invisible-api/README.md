# Amigo Invisible API

API Express sobre Node.js y Firebase Admin. Firestore guarda grupos, participantes, asignaciones, chats y mensajes.

## Inicio local

Necesitás Node.js y npm. Para trabajar junto con el frontend, usá Node.js 20.19+ de la rama 20 o 22.12+. Configurá Firestore en un proyecto Firebase de desarrollo y prepará credenciales de Admin con acceso a ese proyecto.

Desde este directorio:

```sh
npm ci
cp env.example .env
npm run dev
```

Antes de iniciar la API, elegí la configuración de credenciales en `.env`. Firebase Admin intenta las opciones en este orden:

1. `FIREBASE_SERVICE_ACCOUNT`, con el JSON completo como una sola cadena.
2. `FIREBASE_SERVICE_ACCOUNT_BASE64`, con el mismo JSON codificado en Base64.
3. Application Default Credentials, con `GOOGLE_APPLICATION_CREDENTIALS` apuntando a un archivo fuera del repositorio o con la identidad que provea el entorno.

Base64 conserva el contenido de la credencial. Mantené las tres variantes fuera de Git y del frontend. Usá el mismo proyecto Firebase que la SPA. `CLIENT_ORIGIN` admite orígenes exactos separados por coma y por defecto usa `http://localhost:5173`. Para desarrollo y preview locales en paralelo, usá `http://localhost:5173,http://localhost:4173`. `PORT` usa 4000 por defecto en local.

### Ejecutar con Firebase emulado

Desde la raíz del monorepo, iniciá Auth y Firestore y dejalos activos:

```sh
npx --yes firebase-tools@14 emulators:start --project demo-amigo-invisible --config firebase.emulators.json --only auth,firestore
```

En el `.env` de la API configurá `GCLOUD_PROJECT=demo-amigo-invisible`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:19099`, `FIRESTORE_EMULATOR_HOST=127.0.0.1:18080`, `PORT=4100` y `CLIENT_ORIGIN=http://localhost:5173`. Los hosts no llevan `http://`; quitá o comentá credenciales de servicio o ADC configuradas para otro entorno. Desde este directorio ejecutá `npm ci` y `npm run dev` o `npm start`; comprobá `curl -fsS http://localhost:4100/health`. El frontend debe apuntar a ese puerto y al mismo proyecto demo.

`/health` solo confirma que Express responde: mantené ambos emuladores activos para autenticar y acceder a datos. Si Firestore informa que el puerto 18080 está ocupado, identificá el proceso con `lsof -nP -iTCP:18080 -sTCP:LISTEN` y detenelo únicamente si es un emulador anterior que ya no necesitás. Consultá la [guía integrada](../README.md#entorno-local-con-emuladores) para el recorrido completo, los requisitos y la configuración del frontend.

## Verificación local

```sh
node --check src/index.js
node --check src/firebase.js
node --check src/exchange.js
node --check src/draw-audit.js
node --test test/exchange.test.js
node --check api/index.js
curl -fsS http://localhost:4000/health
```

`npm start` ejecuta la API sin nodemon. `/health` verifica que Express responde. Las operaciones sobre datos requieren Firestore y credenciales operativas. El script `npm test` es un marcador que devuelve error y `npm run build` falla porque el checkout carece del módulo `build`. Vercel configura su propio comando de build.

## Contrato HTTP

Las rutas de grupos requieren `Authorization: Bearer <idToken>` de Firebase Auth. La vista previa de invitación admite acceso anónimo y acepta un token para saber si la persona ya integra el grupo. Los errores son JSON con `error`. Una creación inválida puede incluir `fields` para mostrar errores junto a los inputs.

| Método y ruta | Entrada y respuesta |
| --- | --- |
| `GET /`, `GET /health` | Diagnóstico público. |
| `GET /ops/groups/:groupId/draw-audit` | Auditoría operativa de solo lectura. Requiere la credencial operativa del entorno. |
| `GET /groups` | Grupos del usuario autenticado. |
| `POST /groups` | `name`, `ownerName`, `budget` positivo, `budgetType` (`maximum` o `approximate`), `exchangeDate` (YYYY-MM-DD), `timeZone` IANA y `description` opcional. Devuelve 201 con `id`. |
| `GET /groups/:groupId` | Resumen, integrantes, organizador y estado de sorteo para miembros. |
| `PATCH /groups/:groupId` | Solo el creador. Actualiza parcialmente `name`, `description`, `budget`, `budgetType` o `exchangeDate`; para un grupo sin zona se envía `timeZone` al fijar fecha. Valida los campos y exige fecha igual o posterior a hoy en la zona del grupo. Devuelve el resumen actualizado o 400 con errores por campo. |
| `GET /groups/:groupId/status` | Estado del grupo para miembros. |
| `GET /invitations/:code` | Nombre del grupo, nombres visibles, estado de incorporación y pertenencia de la cuenta si hay sesión. |
| `POST /groups/:groupId/participants` | Nombre visible opcional. La identidad viene del token. Devuelve 201 al ingresar y 200 si ya era miembro. |
| `POST /groups/:groupId/draw` | Organizador. Pares recíprocos en `exclusions`, vacíos para sorteo directo. Devuelve `{ ok, count }`, 409 si está cerrado o 422 si no hay solución. |
| `GET /groups/:groupId/assignments` | Nombre del destinatario propio para un miembro sorteado. |
| `GET /groups/:groupId/wishes` | Texto del deseo propio y del destinatario. |
| `PUT /groups/:groupId/wishes` | Guarda `text` en el deseo propio. El texto vacío lo borra. |
| `GET /groups/:groupId/chats` | Hilos del usuario con `id` opaco, `name` y `role` (`secret`, `recipient` y, si corresponde, `archive`). |
| `GET /groups/:groupId/chats/:chatId/messages` | Mensajes con `id`, `text`, `mine` y marca temporal ISO. |
| `POST /groups/:groupId/chats/:chatId/messages` | `text` de hasta 4000 caracteres. Remitente determinado por el token. Los archivos históricos son de solo lectura. |
| `GET /notifications` | Chats propios con mensajes sin leer, nombre de grupo y etiqueta de rol. |
| `PUT /groups/:groupId/chats/:chatId/read` | `messageId` del mensaje leído. Borra el aviso solo si sigue correspondiendo a ese mensaje. |
| `DELETE /groups/:groupId` | Organizador. Borra grupo y subcolecciones. |
| `DELETE /groups/:groupId/participants/:participantId` | Organizador. Quita otro participante antes del sorteo. |

### Auditoría operativa del sorteo

Configurá un token aleatorio distinto para cada ambiente. Generá 32 bytes en hexadecimal con `openssl rand -hex 32` y guardá el valor en el gestor de secretos de operaciones. Calculá el SHA-256 del texto hexadecimal y configurá únicamente el digest en `DRAW_AUDIT_TOKEN_SHA256` en el servidor de la API. Para rotarlo, generá un token nuevo, actualizá el digest y reiniciá el servicio. Un digest ausente o inválido deshabilita la consulta.

Con el token del ambiente cargado en `DRAW_AUDIT_TOKEN`, usá la URL HTTPS de la API y el identificador de un grupo autorizado.

```sh
printf 'header = "Authorization: Bearer %s"\n' "$DRAW_AUDIT_TOKEN" |
  curl --fail-with-body --silent --show-error --config - \
    https://api.example.com/ops/groups/GRUPO_DE_PRUEBA/draw-audit
```

La API devuelve `401` ante credenciales operativas inválidas o una consulta deshabilitada. Una consulta autorizada devuelve `404` para grupos inexistentes o en eliminación. Las respuestas usan `Cache-Control: private, no-store`.

El reporte incluye `isDrawDone`, `drawDate`, conteos de integrantes y asignaciones, estado de la evidencia y `exclusions`. Los pares registrados contienen nombres e IDs acotados al grupo. `[]` indica un sorteo directo y `null` indica que no hay exclusiones confirmadas disponibles. El reporte omite las asignaciones y los IDs internos. Tratá como sensibles los pares excluidos.

`checks` reporta `coverage`, `uniqueness`, `validParticipants`, `noSelfAssignment`, `exclusions` y `confirmedResult`. Cada verificación devuelve `pass`, `fail`, `unknown` o `not_applicable`. `confirmedResult` compara el estado actual con la confirmación registrada. El endpoint no contabiliza intentos simultáneos ni rechazados. En sorteos históricos se verifica la estructura con el padrón disponible, y las exclusiones y confirmación original se informan como desconocidas.

En el emulador, configurá el digest en la API y pasá el token correspondiente como `TEST_DRAW_AUDIT_TOKEN` al ejecutar `node test/emulator.integration.js` para incluir las pruebas de auditoría.

## Datos y acceso

Firebase Admin opera con credenciales del servidor. Las reglas del monorepo impiden acceso directo desde el SDK cliente. La API comprueba pertenencia, rol de organizador, asignaciones y acceso a cada conversación. Los contratos de grupos y chats anteriores que aceptaban UIDs para seleccionar identidad requieren actualizar el cliente junto con la API.

`groups/{groupId}` guarda presupuesto y modalidad, `exchangeDate`, `timeZone`, descripción, organizador y estado. Los códigos existentes siguen siendo el ID del documento. `drawDate` representa el sorteo. Los grupos históricos que carecen de `exchangeDate` quedan sin fecha de entrega. La incorporación y el sorteo usan transacciones sobre el grupo y su padrón. Los sorteos nuevos crean `groups/{groupId}/drawAudit/confirmed` al confirmar las asignaciones. El documento contiene versión, fecha, padrón, exclusiones y huella del resultado. Se conserva durante la vida del grupo y se elimina con sus subcolecciones.

Cada envío registra un aviso por chat bajo el participante receptor en la misma transacción. El aviso proyecta el rol y un identificador opaco. La campana se activa para mensajes enviados con esta versión.

Las subcolecciones son `participants`, `assignments`, `wishes` y `chats`. Los deseos están indexados por autor y son visibles para el autor y quien le regala. Cada asignación nueva contiene un identificador de chat propio. La API conserva el historial antiguo por pareja y lo muestra con proyecciones privadas. En asignaciones antiguas recíprocas, el historial compartido se consulta por separado y los mensajes nuevos se guardan en dos hilos dirigidos.

Para pruebas con Firebase Emulator Suite, iniciá Auth y Firestore con un proyecto `demo-*`. Antes de iniciar Express, configurá `GCLOUD_PROJECT` con ese ID y `FIREBASE_AUTH_EMULATOR_HOST` y `FIRESTORE_EMULATOR_HOST` con los host y puerto de cada emulador, sin prefijo HTTP. Usá las reglas de la raíz en el emulador de Firestore.

## Despliegue en Render

Configurá un Web Service Node con `amigo-invisible-api` como Root Directory, `npm ci` como Build Command y `npm start` como Start Command. Usá `/health` para el health check. Render provee `PORT`; configurá las credenciales de Firebase de prueba y `CLIENT_ORIGIN` en su entorno. La base pública de Render se usa en `VITE_API_BASE_URL` del frontend. La configuración serverless de Vercel incluida en esta carpeta corresponde a la alternativa de despliegue anterior.

## Mantenimiento

Consultá [AGENTS.md](AGENTS.md), la [guía integrada](../README.md) y la [plantilla de PR](../.github/pull_request_template.md).

### Autorización y recuperación

| Solicitud | Quién tiene acceso |
| --- | --- |
| Vista previa e ingreso por invitación | La vista previa es pública y muestra nombre del grupo, nombres visibles y estado. Ingresar requiere sesión y un grupo abierto. |
| Grupo, estado y deseos | Integrantes. Cada cuenta accede a su deseo y al de su destinatario. |
| Historial, envío y marcado de lectura | Integrantes con un hilo asignado a su cuenta. El historial archivado es de solo lectura. |
| Sorteo, remoción y eliminación | Organizador. El sorteo requiere grupo pendiente y vigente. La remoción requiere grupo pendiente y excluye al organizador. Una eliminación interrumpida se puede reanudar. |

Los recursos privados ajenos o inexistentes devuelven 404. Un token ausente o inválido devuelve 401. Un miembro sin permiso administrativo recibe 403. Un estado incompatible devuelve 409. Las respuestas se envían con `Cache-Control: private, no-store`.

`GET /health` verifica que el proceso HTTP responde. Los errores internos emiten evento, plantilla de ruta, estado y duración, sin detalles de credenciales ni datos de usuario. El proxy de hosting puede tener sus propios registros de acceso.

Crear grupos, sortear, enviar mensajes y guardar deseos aceptan la cabecera opcional `Idempotency-Key`. Reutilizá la clave de la misma operación con los mismos datos. La API confirma el resultado con un recibo transaccional. Los recibos tienen un campo `expiresAt` a siete días para configurar TTL de Firestore y el cliente conserva las claves de reintento hasta 24 horas durante la sesión de la SPA.

Con los emuladores de Auth y Firestore activos en el proyecto `demo-amigo-invisible`, probá la API con `node test/emulator.integration.js`. Usá las variables de emulador y `TEST_API_ORIGIN` para indicar la API local, con valor predeterminado `http://localhost:4310`.


El frontend actualizado solicita `GET /groups/:groupId?view=private` para recibir referencias de participantes limitadas al grupo. Durante el despliegue se conserva la respuesta anterior para que los clientes ya cargados puedan completar su recorrido. La API admite ambas referencias en las exclusiones del sorteo. La invitación conserva el código anterior. Su limitación de tráfico puede configurarse en el perímetro sin cambiar los enlaces existentes.

Las escrituras de incorporación y lectura reconcilian un ingreso previo o verifican el identificador del último mensaje. Un deseo es una sustitución explícita de texto. Si se pierde su respuesta, la misma clave confirma el resultado anterior sin sobrescribir una edición posterior.

### Smoke test de un entorno desplegado

Prepará tres cuentas ficticias distintas del proyecto Firebase del entorno. Inyectá sus ID tokens vigentes como `SMOKE_OWNER_TOKEN`, `SMOKE_MEMBER_TOKEN` y `SMOKE_OUTSIDER_TOKEN`, y el origen HTTPS de la API como `SMOKE_API_ORIGIN`. Ejecutá desde la carpeta de la API:

```sh
node test/deployed-smoke.mjs > smoke-report.json
```

El script crea un grupo desechable, verifica el acceso y la recuperación del envío, y elimina el grupo al terminar. Configurá también `SMOKE_WEB_ORIGIN` para verificar que Vercel atienda el enlace directo al chat de prueba y generar tráfico durante el intervalo. Esa comprobación verifica la entrega de HTML para la ruta. La autenticación y los permisos se comprueban contra la API. El reporte incluye el intervalo UTC, el marcador sintético y las referencias de prueba. Si falla la limpieza, el reporte permite identificar el grupo para eliminarlo. Usá un entorno destinado a pruebas y mantené tokens y exportaciones de logs fuera del repositorio.

Exportá los registros disponibles de Render y Vercel para el mismo intervalo y ejecutá:

```sh
node test/check-smoke-logs.mjs smoke-report.json render.log vercel.log
```

El chequeo informa si aparece el marcador, el código del grupo o la referencia del chat sin imprimir las líneas. Un hallazgo en una ruta de acceso también requiere revisión. Confirmá que los archivos cubran el intervalo de prueba. El script analiza los archivos provistos y la descarga desde los paneles sigue siendo un paso separado.

Para reproducir el control de PR desde la raíz del monorepo, instalá las dependencias de la API y ejecutá:

```sh
npx --yes firebase-tools@14 emulators:exec --project demo-amigo-invisible --config firebase.emulators.json --only auth,firestore 'bash amigo-invisible-api/test/run-emulator.sh'
```

Para la ejecución manual desde GitHub Actions, `test/staging-smoke.mjs` solicita a IAM que firme tres tokens de Firebase para cuentas de prueba, los intercambia por ID tokens y llama a `test/deployed-smoke.mjs`, que verifica acceso y reintentos con tres cuentas ficticias. Al terminar, elimina las cuentas temporales mediante sus propios ID tokens. La identidad de CI solo tiene permiso para firmar en su propia cuenta de servicio de staging. La autenticación federada no usa claves JSON. El resultado registra el intervalo de prueba y deja la verificación de los registros de plataforma como paso separado.

El control opcional de previews por PR verifica `/health` en despliegues de staging identificados por commit y publicados por la integración de Render en GitHub. La comprobación autenticada conserva el workflow manual.
