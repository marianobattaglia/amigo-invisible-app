# Amigo Invisible

Aplicación para crear grupos, sortear quién regala a quién y conversar con las personas asignadas.

## Mapa del workspace

| Ruta | Responsabilidad |
| --- | --- |
| [amigo-invisible-frontend](amigo-invisible-frontend/README.md) | SPA React y TypeScript, inicio de sesión con Google y vistas de grupos y chats. |
| [amigo-invisible-api](amigo-invisible-api/README.md) | API Express para grupos, participantes, sorteos, asignaciones y mensajes. |
| [firestore.rules](firestore.rules) | Reglas que reservan el acceso a datos para la API. |
| [openspec](openspec/) | Planificación y seguimiento de cambios de alcance compartido. |

Los dos proyectos se instalan desde sus respectivas carpetas. Git y OpenSpec se administran desde esta raíz.

La copia inicial se preparó desde los commits `3a1088e` del [frontend original](https://github.com/marianobattaglia/amigo-invisible-frontend) y `18f48bd` de la [API original](https://github.com/marianobattaglia/amigo-invisible-api). Los repositorios de origen conservan sus historiales y PRs.

## Arquitectura y recorrido

1. El navegador inicia sesión con Google mediante Firebase Auth y adjunta el ID token a las solicitudes privadas. El inicio muestra los grupos del usuario y distingue los grupos «Pendiente», «En curso» y «Finalizado», con los finalizados en gris.
2. El organizador crea un grupo con nombre, presupuesto máximo o aproximado, fecha de intercambio y descripción opcional. En la sala previa puede copiar la invitación y consultar la lista de integrantes. Los demás integrantes ven el estado de espera. El enlace y el código abren la misma invitación después de iniciar sesión. El nombre de Google aparece precargado y se puede editar antes de unirse.
3. El organizador abre el sorteo y elige entre sorteo directo y exclusiones recíprocas. La API valida la pertenencia y confirma las asignaciones en una transacción que también cierra la incorporación.
4. Debajo del encabezado del grupo sorteado aparecen las tarjetas del destinatario y del amigo invisible, cada una con deseos y acceso a su chat. Siguen las conversaciones archivadas cuando existen y el contador de entrega. La API filtra la identidad del remitente anónimo y autoriza la lectura de deseos y mensajes por asignación. La campana del encabezado y las tarjetas de chat del grupo indican los mensajes sin leer; al abrir y leer la conversación se actualizan ambos.
   En el chat móvil, la cabecera de la conversación incluye el regreso, la campana y el perfil. En escritorio, la campana y el perfil están en el encabezado global. El color, el avatar y el aviso distinguen a quién le estás escribiendo.
5. La fecha del intercambio se interpreta en la zona horaria del grupo. Los grupos anteriores siguen consultables. Si falta una fecha explícita de intercambio, se indica que está sin definir.

El creador puede editar los datos del grupo y posponer una entrega vencida. La API valida permisos y fecha; para desplegar esta función, publicá primero la API y después el frontend compatible.

La interfaz es mobile-first y usa paneles en escritorio. [La guía del frontend](amigo-invisible-frontend/README.md) explica la adaptación y [la guía de la API](amigo-invisible-api/README.md) documenta contratos, roles y acceso a Firestore.

## Desarrollo integrado

### Entorno local con emuladores

Este recorrido usa datos de prueba en Firebase Emulator Suite y evita conectarse a un proyecto Firebase real. Necesitás Node.js 22.12+ o 24, npm y Java instalado para el emulador de Firestore. Usá Node 24 si Firebase CLI advierte que tu versión de Node no es compatible.

1. Instalá las dependencias de cada aplicación con `npm ci` en `amigo-invisible-api` y en `amigo-invisible-frontend`. Creá sus archivos `.env` desde `env.example` solo si aún no existen; no sobrescribas una configuración existente.
2. Para este ejemplo, configurá en `amigo-invisible-api/.env`:

   ```dotenv
   PORT=4100
   CLIENT_ORIGIN=http://localhost:5173
   GCLOUD_PROJECT=demo-amigo-invisible
   FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:19099
   FIRESTORE_EMULATOR_HOST=127.0.0.1:18080
   ```

   Quitá o comentá las credenciales de servicio y de ADC que hubieras configurado explícitamente para otro entorno. Los hosts de emulador no llevan `http://`.
3. Configurá en `amigo-invisible-frontend/.env` valores de ejemplo coherentes con el proyecto demo:

   ```dotenv
   VITE_FIREBASE_API_KEY=demo-api-key
   VITE_FIREBASE_AUTH_DOMAIN=demo-amigo-invisible.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=demo-amigo-invisible
   VITE_FIREBASE_APP_ID=demo-app
   VITE_FIREBASE_AUTH_EMULATOR_URL=http://localhost:19099
   VITE_API_BASE_URL=http://localhost:4100
   ```

4. Desde la raíz, iniciá Auth y Firestore y dejá esta terminal abierta:

   ```sh
   npx --yes firebase-tools@14 emulators:start --project demo-amigo-invisible --config firebase.emulators.json --only auth,firestore
   ```

   Esperá a que estén listos. El archivo de configuración usa Auth en `127.0.0.1:19099` y Firestore en `127.0.0.1:18080`.
5. En otra terminal, desde `amigo-invisible-api`, ejecutá `npm run dev` o `npm start`. Comprobá `curl -fsS http://localhost:4100/health`: verifica el servidor HTTP, no la conexión con los emuladores.
6. En una tercera terminal, desde `amigo-invisible-frontend`, ejecutá `npm run dev` y abrí `http://localhost:5173/`. Para probar el build de producción, ejecutá `npm run build` y luego `npm run preview`; si usa `http://localhost:4173`, agregá ese origen a `CLIENT_ORIGIN` y reiniciá la API.
7. Iniciá sesión con cuentas de prueba del emulador y realizá el recorrido con dos cuentas, por ejemplo usando una ventana privada para la segunda. Al detener los emuladores con `Ctrl+C`, los datos no se conservan salvo que se configure su importación y exportación.

Si el frontend queda cargando, verificá que los tres procesos sigan activos, que `VITE_API_BASE_URL` coincida con `PORT` y que Auth y Firestore estén listos. Si el login intenta abrir el puerto 19099 y no responde, verificá Auth. Si Firebase informa que un puerto está ocupado, usá `lsof -nP -iTCP:18080 -sTCP:LISTEN` (o el puerto indicado), identificá el proceso y detenelo solo si corresponde a un emulador que ya no necesitás; luego reiniciá los emuladores. Cambiar un puerto también requiere actualizar sus variables de entorno correspondientes.

### Proyecto Firebase de desarrollo

1. Usá un mismo proyecto Firebase de desarrollo para los dos componentes. Habilitá Google como proveedor de Authentication, autorizá el dominio del frontend local y configurá Firestore con las reglas de esta carpeta en ese entorno.
2. Desde `amigo-invisible-api`, seguí la configuración de su README, ejecutá `npm ci` y luego `npm run dev`. La API usa el puerto 4000 y permite el origen `http://localhost:5173` por defecto. Comprobá el arranque con `curl -fsS http://localhost:4000/health`.
3. Desde `amigo-invisible-frontend`, seguí su README, configurá las variables públicas de Firebase y ejecutá `npm ci` y `npm run dev`. Si cambian los puertos, ajustá `VITE_API_BASE_URL` en el frontend y `CLIENT_ORIGIN` en la API.
4. Con dos cuentas de desarrollo, creá un grupo, uní la segunda cuenta desde el enlace y confirmá el sorteo. Verificá que ambas cuentas puedan escribir en sus dos chats, que el deseo llegue a quien corresponde y que el ID del amigo invisible quede fuera de las respuestas. Contrastá el recorrido en mobile y escritorio, con un grupo histórico y con una fecha vencida.

## Despliegue

Conectá ambos proveedores a `marianobattaglia/amigo-invisible-app` y elegí la rama `main`.

| Servicio | Directorio raíz | Configuración |
| --- | --- | --- |
| Frontend en Vercel | `amigo-invisible-frontend` | Vite, `npm ci`, `npm run build`, salida `dist`. La reescritura a `index.html` permite abrir rutas de la SPA directamente. |
| API en Render | `amigo-invisible-api` | Web Service Node 22 o posterior (Node 24 recomendado), `npm ci` para instalar, `npm start` para arrancar y `/health` como ruta de salud. |

El entorno de prueba usa [Vercel](https://amigo-invisible-app-mb.vercel.app), [Render](https://amigo-invisible-app-api.onrender.com/health) y el proyecto Firebase `amigo-invisible-app-7d8b0`. Firebase Auth tiene Google habilitado y autoriza el dominio de Vercel. Render almacena la credencial Admin en `FIREBASE_SERVICE_ACCOUNT` y permite el origen de Vercel mediante `CLIENT_ORIGIN`.

Verificá la salud de la API pública antes de configurar `VITE_API_BASE_URL`. En Render las rutas de Express se sirven desde la raíz del servicio.

Configurá `CLIENT_ORIGIN` con el origen exacto de la SPA, autorizá el dominio desplegado en Firebase Auth y verificá que ambos componentes apunten al mismo proyecto Firebase del entorno. Aplicá las reglas de Firestore al entorno correspondiente y repetí el recorrido integrado. Guardá las credenciales de Firebase Admin en el entorno de la API.

### Publicar el cambio de contrato

1. Probá el frontend, la API y las reglas juntos en un entorno de desarrollo, con grupos históricos. Prepará el build de Vercel apuntando a la API de Render correspondiente y comprobá la ruta de invitación como enlace directo.
2. Coordiná una ventana de publicación para cambiar las reglas, la API y la SPA. Aplicá primero las reglas de Firestore, que cierran las lecturas directas. Publicá enseguida la API autenticada en Render y el build compatible en Vercel. Durante el intervalo, los clientes de la versión anterior pueden perder acceso a mensajes o grupos.
3. Recargá la SPA y verificá login, CORS, `/health`, invitación, sorteo, deseos y ambos chats. Confirmá que las reglas instaladas bloquean las consultas de asignaciones y mensajes desde el SDK cliente.

### Habilitar la auditoría del sorteo

Publicá la API primero en staging y después en producción. En cada ambiente, configurá un `DRAW_AUDIT_TOKEN_SHA256` distinto en el servidor, ejecutá una consulta autorizada sobre un grupo de prueba y comprobá el rechazo sin credencial. La comprobación se hace contra la URL HTTPS de la API. La SPA y las reglas de Firestore conservan su configuración. Los pasos de generación, rotación y consulta están en la [guía de la API](amigo-invisible-api/README.md#auditoría-operativa-del-sorteo).

### Revertir un despliegue

Conservá las reglas que bloquean el acceso directo y apuntá el frontend y la API a una pareja de versiones compatible con la autenticación y el chat privado. Si es la primera publicación de este contrato y todavía no existe otra pareja compatible, corregí y redeplegá el primer build compatible. Los datos nuevos y los históricos se conservan en Firestore.

## Mantenimiento

Usá [AGENTS.md](AGENTS.md) y la [plantilla del monorepo](.github/pull_request_template.md) para revisar el impacto documental en la raíz, el frontend y la API por cada PR. Para cambios de contrato o despliegue, documentá las dependencias y el orden de integración.

### Navegación, privacidad y recuperación

Las rutas internas conservan el destino durante el login, con acceso efectivo verificado por la API. La pantalla de invitación muestra el nombre del grupo y los nombres visibles después del login. El endpoint de vista previa conserva su contrato público. El hilo anónimo usa referencias acotadas a la cuenta y un alias. Los integrantes pueden hacer deducciones por el tamaño del grupo, las asignaciones recíprocas o lo que otros escriben.

El sorteo y la remoción tienen controles transaccionales de rol y estado. El organizador puede reanudar un borrado interrumpido. La finalización por fecha es automática. La SPA comparte la comprobación de salud y muestra feedback de espera durante un arranque lento. Para desplegar este contrato, publicá primero la API y después la SPA. Probá con cuentas de prueba el acceso directo, la expiración y la recuperación tras una interrupción.

### Checks automáticos de seguridad

El workflow **Security checks** corre en cada PR y también admite ejecución manual. Usa Firebase Emulator sin credenciales de producción y verifica permisos, proyecciones privadas, arranque lento e idempotencia.

Para comprobar una API desplegada, usá el procedimiento de smoke test de la [API](amigo-invisible-api/README.md) con tres cuentas ficticias en un entorno de pruebas. El resultado incluye un intervalo UTC para correlacionar los registros de Render y Vercel. El paso de obtención de registros requiere configurar acceso de lectura o exportarlos desde ambos paneles.

El workflow manual **Staging smoke test** está separado del check del PR. Usa Google Cloud Workload Identity Federation y solo acepta una ejecución de Mariano Battaglia desde la copia del workflow en `main`. Se habilita mediante la variable de GitHub `STAGING_SMOKE_ENABLED=true`. Requiere también la variable `STAGING_FIREBASE_WEB_API_KEY` con la configuración web pública del Firebase de staging.

### Previews por PR

El workflow opcional **Staging preview readiness** usa la versión de confianza del workflow, consulta el deployment de Render y el estado de Vercel publicados en GitHub para el commit vigente de un PR interno hacia `main`. Comprueba `/health` de Render y el estado de despliegue del proyecto de staging en Vercel. Respeta el interruptor `PR_STAGING_PREVIEWS_ENABLED`. El check informa «omitido» si falta un preview válido y queda fuera de los checks obligatorios.

Usá previews del servicio de staging de Render y del proyecto web de staging. El workflow verifica la aplicación oficial de Render, la URL exacta del preview del PR y el estado del bot de Vercel para el proyecto de staging. La verificación de Vercel no necesita acceder al preview protegido. Los previews de Render pueden heredar las variables del servicio base. Los proyectos de producción quedan fuera de la comprobación.

El control previo no usa credenciales de Firebase. El smoke test autenticado sigue siendo manual mientras no se configure el aislamiento para previews y una política OIDC independiente.

## Despliegue del resumen diario

Desplegá primero la API que recibe la preferencia del organizador y después el frontend que muestra el interruptor. Configurá el Cron Job de Render para staging, comprobá el envío a una cuenta de prueba y repetí la configuración para producción cuando esté validado. La [guía operativa de la API](amigo-invisible-api/docs/resumen-diario-mensajes.md) detalla el horario UTC, las credenciales y cómo pausar el envío.
