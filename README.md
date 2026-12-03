# Amigo Invisible

Aplicación para crear grupos, sortear quién regala a quién y conversar con las personas asignadas.

## Mapa del workspace

| Ruta | Responsabilidad |
| --- | --- |
| [amigo-invisible-frontend](amigo-invisible-frontend/README.md) | SPA React y TypeScript, inicio de sesión con Google y vistas de grupos y chats. |
| [amigo-invisible-api](amigo-invisible-api/README.md) | API Express para grupos, participantes, sorteos, asignaciones y mensajes. |
| [firestore.rules](firestore.rules) | Reglas de acceso directo a Firestore desde el cliente. |
| [openspec](openspec/) | Planificación y seguimiento de cambios de alcance compartido. |

Los dos proyectos se instalan desde sus respectivas carpetas. Git y OpenSpec se administran desde esta raíz.

La copia inicial se preparó desde los commits `3a1088e` del [frontend original](https://github.com/marianobattaglia/amigo-invisible-frontend) y `18f48bd` de la [API original](https://github.com/marianobattaglia/amigo-invisible-api). Los repositorios de origen conservan sus historiales y PRs.

## Arquitectura y recorrido

1. El navegador inicia sesión con Google mediante Firebase Auth. La pantalla de inicio usa el UID de la sesión para pedir a la API los grupos del usuario.
2. Al crear un grupo, la API guarda el presupuesto y la fecha opcionales e incorpora al creador como participante. El ID del grupo es su código. Otro usuario puede unirse con ese código desde el inicio.
3. En el detalle se ven los participantes, se copia el código y se inicia el sorteo. La API exige al menos dos participantes, evita autoasignaciones y registra las asignaciones y los chats en Firestore. La API también expone operaciones de baja de grupos y participantes.
4. Con el sorteo hecho, la pantalla de chats muestra a quién regala el usuario y quién le regala. Cada conversación se identifica por los dos UID ordenados. El cliente escucha los mensajes en Firestore y envía los nuevos mediante la API.

Firebase Admin realiza las operaciones de Express. Las reglas del SDK cliente y los controles HTTP son capas distintas. Las reglas limitan las lecturas de chats y mensajes a sus participantes. La referencia de la API detalla el control de acceso actual de las rutas HTTP.

## Desarrollo integrado

1. Usá un mismo proyecto Firebase de desarrollo para los dos componentes. Habilitá Google como proveedor de Authentication, autorizá el dominio del frontend local y configurá Firestore con las reglas de esta carpeta en ese entorno.
2. Desde `amigo-invisible-api`, seguí la configuración de su README, ejecutá `npm ci` y luego `npm run dev`. La API usa el puerto 4000 y permite el origen `http://localhost:5173` por defecto. Comprobá el arranque con `curl -fsS http://localhost:4000/health`.
3. Desde `amigo-invisible-frontend`, seguí su README, configurá las variables públicas de Firebase y ejecutá `npm ci` y `npm run dev`. Si cambian los puertos, ajustá `VITE_API_BASE_URL` en el frontend y `CLIENT_ORIGIN` en la API.
4. Con dos cuentas de desarrollo, creá un grupo, uní la segunda cuenta por código, ejecutá el sorteo y verificá que ambas cuentas puedan abrir su asignación y que los mensajes se actualicen en tiempo real.

## Despliegue

Conectá ambos proveedores a `marianobattaglia/amigo-invisible-app` y elegí la rama `main`.

| Servicio | Directorio raíz | Configuración |
| --- | --- | --- |
| Frontend en Vercel | `amigo-invisible-frontend` | Vite, `npm ci`, `npm run build`, salida `dist`. La reescritura a `index.html` permite abrir rutas de la SPA directamente. |
| API en Render | `amigo-invisible-api` | Web Service Node, `npm ci` para instalar, `npm start` para arrancar y `/health` como ruta de salud. |

El entorno de prueba usa [Vercel](https://amigo-invisible-app-mb.vercel.app), [Render](https://amigo-invisible-app-api.onrender.com/health) y el proyecto Firebase `amigo-invisible-app-7d8b0`. Firebase Auth tiene Google habilitado y autoriza el dominio de Vercel. Render almacena la credencial Admin en `FIREBASE_SERVICE_ACCOUNT` y permite el origen de Vercel mediante `CLIENT_ORIGIN`.

Verificá la salud de la API pública antes de configurar `VITE_API_BASE_URL`. En Render las rutas de Express se sirven desde la raíz del servicio.

Configurá `CLIENT_ORIGIN` con el origen exacto de la SPA, autorizá el dominio desplegado en Firebase Auth y verificá que ambos componentes apunten al mismo proyecto Firebase del entorno. Aplicá las reglas de Firestore al entorno correspondiente y repetí el recorrido integrado. Guardá las credenciales de Firebase Admin en el entorno de la API.

### Revertir un despliegue

Para revertir un cambio de código en ambos servicios, revertí en `main` el commit que lo introdujo y verificá los despliegues del commit de reversión en Vercel y Render. Si el incidente es de configuración, restaurá en el proveedor los valores conocidos del entorno de prueba, redeplegá el servicio afectado y comprobá la ruta pública del frontend, `/health` y CORS. Los repositorios originales conservan sus despliegues separados.

## Mantenimiento

Usá [AGENTS.md](AGENTS.md) y la [plantilla del monorepo](.github/pull_request_template.md) para revisar el impacto documental en la raíz, el frontend y la API por cada PR. Para cambios de contrato o despliegue, documentá las dependencias y el orden de integración.
