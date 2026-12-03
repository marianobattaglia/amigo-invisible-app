# Amigo Invisible Frontend

SPA React, TypeScript y Vite para iniciar sesión con Google, crear o unirse a grupos, sortear y conversar con las personas asignadas.

## Inicio local

Necesitás Node.js 20.19+ de la rama 20 o 22.12+, npm, un proyecto Firebase con Authentication y Firestore, y una instancia de Amigo Invisible API. Podés usar una API de desarrollo ya desplegada o levantarla desde su repositorio.

Desde este directorio:

```sh
npm ci
cp env.example .env
npm run dev
```

Antes de iniciar Vite, completá `.env` con la configuración de la aplicación web de Firebase y la URL correspondiente de la API. La SPA abre en `http://localhost:5173` por defecto.

| Variable | Uso |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | API key de la configuración web de Firebase. |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio de autenticación de Firebase. |
| `VITE_FIREBASE_PROJECT_ID` | Proyecto Firebase compartido con la API. |
| `VITE_FIREBASE_APP_ID` | Identificador de la aplicación web. |
| `VITE_API_BASE_URL` | Base HTTP sin barra final. Si se omite, se usa `http://localhost:4000`. |

El ejemplo también incluye `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` y `VITE_FIREBASE_MEASUREMENT_ID`. La inicialización actual usa las cuatro variables de Firebase de la tabla. Las variables `VITE_*` quedan expuestas al navegador. Las credenciales de Admin pertenecen al entorno de la API.

Habilitá Google en Firebase Authentication y autorizá el dominio de la SPA. En la API, configurá `CLIENT_ORIGIN` con el origen exacto de la SPA. Para leer los mensajes, el usuario debe integrar el chat según las reglas de Firestore del entorno.

## Rutas y datos

| Ruta | Función |
| --- | --- |
| `/` | Lista de grupos del usuario, creación y unión por código. |
| `/groups/:groupId` | Detalle del grupo, código para compartir, participantes y sorteo. |
| `/groups/:groupId/chats` | Acceso a los chats de quien da y quien recibe el regalo. |
| `/groups/:groupId/chats/:chatId` | Conversación y envío de mensajes. |

`src/App.tsx` observa la sesión de Firebase Auth y usa el popup de Google para iniciar sesión. `src/api/client.ts` construye las solicitudes HTTP con la base configurada y `src/api/groups.ts` reúne las llamadas y tipos del contrato. La conversación usa una suscripción directa a Firestore en `groups/{groupId}/chats/{chatId}/messages`, ordenada por `timestamp`. El envío usa el endpoint HTTP de mensajes.

## Verificación y despliegue

Ejecutá `npm run lint` y `npm run build` desde este directorio. Usá `npm run preview` para revisar localmente el contenido generado en `dist/`. Con Firebase y la API configurados, probá inicio de sesión, creación, unión por código, sorteo y chat con dos cuentas de desarrollo.

En Vercel, elegí `amigo-invisible-frontend` como Root Directory y configurá las variables del frontend antes del build, incluida la base efectiva de la API con su prefijo público si corresponde. `vercel.json` reescribe las rutas a `index.html`. Probá abrir directamente una ruta de grupo y autorizá el dominio desplegado en Firebase Auth y como origen en la API.

## Mantenimiento

Consultá [AGENTS.md](AGENTS.md), la [guía integrada](../README.md) y la [plantilla de PR](../.github/pull_request_template.md).
