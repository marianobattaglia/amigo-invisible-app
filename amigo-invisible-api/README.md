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

Base64 conserva el contenido de la credencial. Mantené las tres variantes fuera de Git y del frontend. Usá el mismo proyecto Firebase que la SPA. `CLIENT_ORIGIN` admite un origen y por defecto usa `http://localhost:5173`. `PORT` usa 4000 por defecto en local.

## Verificación local

```sh
node --check src/index.js
node --check src/firebase.js
node --check src/utils.js
node --check api/index.js
curl -fsS http://localhost:4000/health
```

`npm start` ejecuta la API sin nodemon. `/health` verifica que Express responde. Las operaciones sobre datos requieren Firestore y credenciales operativas. El script `npm test` es un marcador que devuelve error y `npm run build` falla porque el checkout carece del módulo `build`. Vercel configura su propio comando de build.

## Contrato HTTP

Las rutas de la tabla son relativas a la base HTTP. Las solicitudes con cuerpo usan JSON. Los errores de las rutas JSON se devuelven como `{ error }`, con 400 para validaciones explícitas, 404 cuando la ruta comprueba que falta un recurso y 500 para errores de operación.

| Método y ruta | Entrada | Respuesta exitosa |
| --- | --- | --- |
| `GET /` | — | 200, texto `Express on base route`. |
| `GET /health` | — | 200, `{ ok: true, time }` con hora ISO. |
| `GET /groups` | Query `userId`. | 200, grupos de los que el UID es participante. |
| `POST /groups` | `name`, `ownerId`; opcionales `budget`, `drawDate` en ISO, `ownerName` y `ownerEmail`. | 201, `{ id }`. El creador se registra como participante. |
| `GET /groups/:groupId` | ID del grupo. | 200, datos del grupo con `id`, `code`, `participants` e `isDrawDone`. |
| `GET /groups/:groupId/status` | ID del grupo. | 200, `{ status }`, inicialmente `created` y luego `active`. |
| `POST /groups/:groupId/participants` | `name`, `uid` y opcionalmente `email`. | 201, `{ id }` con el UID guardado. |
| `POST /groups/:groupId/draw` | Grupo con al menos dos participantes y sin asignaciones previas. | 200, `{ ok: true, count }`. Crea asignaciones sin autoasignaciones, prepara los chats y activa el grupo. |
| `GET /groups/:groupId/assignments` | Query `userId`. | 200, `{ receiver, giver }` con datos de ambos participantes. |
| `GET /chats` | Query `userId`. | 200, chats del UID con `id`, `groupId` y sus datos. |
| `GET /groups/:groupId/chats/:chatId/messages` | Grupo y chat. | 200, mensajes con ID, ordenados por `timestamp` ascendente. |
| `POST /groups/:groupId/chats/:chatId/messages` | `senderId` y `text`. | 201, `{ id, senderId, text, timestamp }`. |
| `DELETE /groups/:groupId` | ID del grupo. | 200, `{ ok: true, deleted: { participants, assignments } }`. Borra el documento del grupo y las dos subcolecciones contabilizadas. |
| `DELETE /groups/:groupId/participants/:participantId` | Grupo y UID del participante. | 204 sin cuerpo. Borra el participante y la asignación identificada por ese UID. |

## Datos y acceso

| Ruta en Firestore | Campos principales |
| --- | --- |
| `groups/{groupId}` | `name`, `budget`, `drawDate`, `ownerId`, `createdAt`, `status`. El ID es el código para unirse. |
| `groups/{groupId}/participants/{uid}` | `uid`, `name`, `email`, `createdAt`. |
| `groups/{groupId}/assignments/{giverId}` | `giverId`, `receiverId`, `createdAt`. |
| `groups/{groupId}/chats/{chatId}` | `participants`, `createdAt`. El ID une los dos UID ordenados con `_`. |
| `groups/{groupId}/chats/{chatId}/messages/{messageId}` | `senderId`, `text`, `timestamp`. |

Las bajas HTTP tienen el alcance descrito en el contrato. Los chats y mensajes quedan fuera del borrado del grupo, y la baja de participantes elimina la asignación cuyo documento coincide con el UID.

El cliente inicia sesión con Firebase Auth. Las rutas Express actuales toman identificadores del request y carecen de middleware de verificación de ID tokens. Firebase Admin opera con credenciales del servidor. Las reglas de Firestore se aplican al acceso directo del SDK cliente, como la suscripción a mensajes. CORS configura el origen permitido en el navegador.

## Despliegue en Render

Configurá un Web Service Node con `amigo-invisible-api` como Root Directory, `npm ci` como Build Command y `npm start` como Start Command. Usá `/health` para el health check. Render provee `PORT`; configurá las credenciales de Firebase de prueba y `CLIENT_ORIGIN` en su entorno. La base pública de Render se usa en `VITE_API_BASE_URL` del frontend. La configuración serverless de Vercel incluida en esta carpeta corresponde a la alternativa de despliegue anterior.

## Mantenimiento

Consultá [AGENTS.md](AGENTS.md), la [guía integrada](../README.md) y la [plantilla de PR](../.github/pull_request_template.md).
