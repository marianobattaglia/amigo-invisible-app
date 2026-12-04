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

## Verificación local

```sh
node --check src/index.js
node --check src/firebase.js
node --check src/exchange.js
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
| `GET /groups` | Grupos del usuario autenticado. |
| `POST /groups` | `name`, `ownerName`, `budget` positivo, `budgetType` (`maximum` o `approximate`), `exchangeDate` (YYYY-MM-DD), `timeZone` IANA y `description` opcional. Devuelve 201 con `id`. |
| `GET /groups/:groupId` | Resumen, integrantes, organizador y estado de sorteo para miembros. |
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

## Datos y acceso

Firebase Admin opera con credenciales del servidor. Las reglas del monorepo impiden acceso directo desde el SDK cliente. La API comprueba pertenencia, rol de organizador, asignaciones y acceso a cada conversación. Los contratos de grupos y chats anteriores que aceptaban UIDs para seleccionar identidad requieren actualizar el cliente junto con la API.

`groups/{groupId}` guarda presupuesto y modalidad, `exchangeDate`, `timeZone`, descripción, organizador y estado. Los códigos existentes siguen siendo el ID del documento. `drawDate` representa el sorteo. Los grupos históricos que carecen de `exchangeDate` quedan sin fecha de entrega. La incorporación y el sorteo usan transacciones sobre el grupo y su padrón.

Cada envío registra un aviso por chat bajo el participante receptor en la misma transacción. El aviso proyecta el rol y un identificador opaco. La campana se activa para mensajes enviados con esta versión.

Las subcolecciones son `participants`, `assignments`, `wishes` y `chats`. Los deseos están indexados por autor y son visibles para el autor y quien le regala. Cada asignación nueva contiene un identificador de chat propio. La API conserva el historial antiguo por pareja y lo muestra con proyecciones privadas. En asignaciones antiguas recíprocas, el historial compartido se consulta por separado y los mensajes nuevos se guardan en dos hilos dirigidos.

Para pruebas con Firebase Emulator Suite, iniciá Auth y Firestore con un proyecto `demo-*`. Antes de iniciar Express, configurá `GCLOUD_PROJECT` con ese ID y `FIREBASE_AUTH_EMULATOR_HOST` y `FIRESTORE_EMULATOR_HOST` con los host y puerto de cada emulador, sin prefijo HTTP. Usá las reglas de la raíz en el emulador de Firestore.

## Despliegue en Render

Configurá un Web Service Node con `amigo-invisible-api` como Root Directory, `npm ci` como Build Command y `npm start` como Start Command. Usá `/health` para el health check. Render provee `PORT`; configurá las credenciales de Firebase de prueba y `CLIENT_ORIGIN` en su entorno. La base pública de Render se usa en `VITE_API_BASE_URL` del frontend. La configuración serverless de Vercel incluida en esta carpeta corresponde a la alternativa de despliegue anterior.

## Mantenimiento

Consultá [AGENTS.md](AGENTS.md), la [guía integrada](../README.md) y la [plantilla de PR](../.github/pull_request_template.md).

Para la ejecución manual desde GitHub Actions, `test/staging-smoke.mjs` solicita a IAM que firme tres tokens de Firebase para cuentas de prueba, los intercambia por ID tokens y llama a `test/deployed-smoke.mjs`, que verifica acceso y reintentos con tres cuentas ficticias. Al terminar, elimina las cuentas temporales mediante sus propios ID tokens. La identidad de CI solo tiene permiso para firmar en su propia cuenta de servicio de staging. La autenticación federada no usa claves JSON. El resultado registra el intervalo de prueba y deja la verificación de los registros de plataforma como paso separado.

El control opcional de previews por PR verifica `/health` en despliegues de staging identificados por commit y publicados por la integración de Render en GitHub. La comprobación autenticada conserva el workflow manual.
