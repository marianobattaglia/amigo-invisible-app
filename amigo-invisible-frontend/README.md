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

El manifiesto fija las aprobaciones de scripts de instalación por versión para npm que aplica `allowScripts`. Al actualizar Firebase Util, SWC, esbuild o protobufjs, revisá sus scripts y actualizá sus aprobaciones antes de verificar con `npm ci` y `npm run build`. El override de gRPC se limita a Firestore y puede retirarse cuando Firebase incluya una versión corregida.

Vercel instala con `npm ci` según `vercel.json` y registra las versiones de Node y npm. El comando quita `npm_config_cache_dir` de la instalación porque npm desconoce esa clave. La opción de caché válida es `npm_config_cache`.

Antes de iniciar Vite, completá `.env` con la configuración de la aplicación web de Firebase y la URL correspondiente de la API. La SPA abre en `http://localhost:5173` por defecto.

| Variable | Uso |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | API key de la configuración web de Firebase. |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio de autenticación de Firebase. |
| `VITE_FIREBASE_PROJECT_ID` | Proyecto Firebase compartido con la API. |
| `VITE_FIREBASE_APP_ID` | Identificador de la aplicación web. |
| `VITE_API_BASE_URL` | Base HTTP sin barra final. Si se omite, se usa `http://localhost:4000`. |

El ejemplo también incluye `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` y `VITE_FIREBASE_MEASUREMENT_ID`. La inicialización actual usa las cuatro variables de Firebase de la tabla. Las variables `VITE_*` quedan expuestas al navegador. Las credenciales de Admin pertenecen al entorno de la API.

Habilitá Google en Firebase Authentication y autorizá el dominio de la SPA. En la API, configurá `CLIENT_ORIGIN` con el origen exacto de la SPA. La API verifica el ID token de Firebase. Para usar Firebase Auth Emulator en local, configurá `VITE_FIREBASE_AUTH_EMULATOR_URL` con la URL de ese emulador. Usá un proyecto `demo-*` y una URL de emulador HTTP en loopback. La conexión funciona tanto con `npm run dev` como con `npm run build` seguido de `npm run preview` en `localhost`.

### Ejecutar con Firebase emulado

Conservá tu `.env` si ya existe. Para el proyecto de ejemplo, configurá `VITE_FIREBASE_PROJECT_ID=demo-amigo-invisible`, `VITE_FIREBASE_API_KEY=demo-api-key`, `VITE_FIREBASE_AUTH_DOMAIN=demo-amigo-invisible.firebaseapp.com`, `VITE_FIREBASE_APP_ID=demo-app`, `VITE_FIREBASE_AUTH_EMULATOR_URL=http://localhost:19099` y `VITE_API_BASE_URL=http://localhost:4100`. Los valores demo no son credenciales de producción. La API debe usar el mismo proyecto y puerto y conectarse a ambos emuladores.

Desde la raíz del monorepo iniciá Auth y Firestore con `npx --yes firebase-tools@14 emulators:start --project demo-amigo-invisible --config firebase.emulators.json --only auth,firestore`; dejalos activos junto con la API. Desde este directorio, ejecutá `npm ci` y `npm run dev` y abrí `http://localhost:5173/`. El login del emulador requiere que Auth responda en el puerto 19099. Si la aplicación queda cargando, comprobá también la API con `curl -fsS http://localhost:4100/health`.

Para probar el build local, ejecutá `npm run build` seguido de `npm run preview`. Preview usa normalmente `http://localhost:4173`; agregá ese origen a `CLIENT_ORIGIN` de la API y reiniciala. Vite incorpora las variables `VITE_*` al compilar, por lo que debés repetir el build si las cambiás. La [guía integrada](../README.md#entorno-local-con-emuladores) incluye configuración completa, puertos y solución de conflictos.

## Rutas y datos

| Ruta | Función |
| --- | --- |
| `/` | Bienvenida con Google o inicio con grupos, creación y unión por código o enlace. |
| `/groups/new` | Formulario de nombre, organizador, presupuesto, fecha de intercambio y descripción. |
| `/unirse/:code` | Muestra el inicio de sesión si hace falta y conserva la URL. Con sesión, carga el grupo y sus integrantes y permite editar el nombre precargado antes de unirse. |
| `/groups/:groupId` | Sala previa con enlace e integrantes, o grupo sorteado con cuenta regresiva, deseo editable y chats. |

| `/groups/:groupId/draw` | Sorteo directo o configuración de exclusiones entre pares, disponible para el organizador. |
| `/groups/:groupId/chats/:chatId` | Conversación de rol con identificador opaco. El historial anterior de pares recíprocos es de solo lectura. |

El creador puede editar desde el grupo el nombre, descripción, monto, modalidad y fecha de entrega. La nueva fecha debe ser hoy o posterior; cambiar la fecha de un grupo vencido actualiza su estado sin alterar el sorteo ni los mensajes.

La SPA usa Firebase Auth para la sesión. Los controles circulares del encabezado abren las notificaciones de chats sin leer y el menú de cuenta, que incluye Cerrar sesión. En el chat, solo se desplazan los mensajes. El compositor permanece al pie. El campo crece hasta el doble de su altura inicial y luego permite desplazar el texto. El botón es circular y conserva el ícono de envío mientras está deshabilitado por una solicitud pendiente. Los separadores agrupan mensajes por día según la zona del navegador y cada burbuja muestra el texto y la hora en formato de 24 horas. Si el destinatario todavía no guardó un deseo, su tarjeta muestra ese estado. El cliente HTTP adjunta el ID token y refresca el chat abierto mediante la API. Los deseos se comparten con la persona asignada para regalar al autor. El presupuesto y la fecha se muestran según los datos del grupo. El contador compara días calendario en la zona del intercambio. El día de la entrega se indica que es hoy, y los días siguientes se muestra Finalizado.

En cada grupo, las tarjetas de chat indican los mensajes sin leer con el mismo estado que la campana. Al confirmar la lectura se actualizan ambos; los cambios desde otra pestaña o dispositivo aparecen en la siguiente consulta periódica exitosa, normalmente cada 20 segundos. Si falla la consulta, se conserva el último estado conocido y se ofrece reintentar.

En móvil, la cabecera de chat sustituye al encabezado global e incluye regreso, campana y perfil. En escritorio, el encabezado global conserva la campana y el perfil. El chat con el Amigo Invisible se distingue por el verde pino, el dorado y el avatar de incógnito. El destinatario se identifica por su nombre e inicial en un tema claro con menta y coral. Los mensajes recibidos llevan avatar. Cada chat abre en el mensaje más reciente; si una persona está leyendo mensajes anteriores, las actualizaciones conservan su posición. En móviles el chat se ajusta al área visible que informa el navegador para mantener el compositor accesible al abrir el teclado; al enfocar «Código o enlace» o el nombre en una invitación, la vista ajusta el desplazamiento para mantener accesibles el campo y su acción. El compositor solicita desactivar el autocompletado del navegador. El resultado depende del navegador y del teclado nativo, por lo que debe verificarse en dispositivos reales.

Los deseos pueden incluir direcciones web entre texto libre. Las direcciones HTTP, HTTPS y dominios sin esquema se muestran como enlaces tanto al autor como a quien le regala; al editarlos se conserva el texto original.

Los mensajes de chat también muestran esas direcciones como enlaces, incluso en conversaciones archivadas. Se abren en una pestaña nueva y el texto enviado no se modifica.

## Adaptación visual

La referencia mobile de UXPilot usa cabeceras verde pino, superficies claras, pasteles para estados y tarjetas, y rojo como énfasis de sorteo. Esos elementos se adaptan en la SPA con una columna en teléfonos y dos paneles a partir de 768 px donde hay listas y acciones relacionadas. El login, los formularios, la invitación y el chat se centran con ancho limitado. En la sala previa, el enlace de invitación y su acción de copia se muestran al organizador. En el grupo sorteado, cada tarjeta de deseos integra el acceso a su chat y su aviso de mensajes sin leer. Las conversaciones archivadas aparecen debajo cuando existen, antes del contador. El diálogo de deseo usa los controles de foco del navegador.

| Vista mobile de referencia | Integración |
| --- | --- |
| Bienvenida | Cabecera de fiestas, tarjetas de grupos y acciones de creación y unión. |
| Crear grupo | Formulario centrado con modalidad y monto en una fila. |
| Grupo previo | Invitación verde pino y lista de integrantes con distintivos. |
| Sorteo | Opciones de modalidad, participantes y botón rojo. |
| Guía de exclusiones | Ayuda desplegable junto a las opciones y restricciones por integrante. |
| Invitación | Cabecera con regalo, listado y acción para unirse. |
| Grupo sorteado | Cuenta regresiva, tarjeta de deseo y dos accesos de chat. |

La bienvenida con Google aplica la misma cabecera y paleta. El mínimo para sortear es de dos integrantes según OpenSpec.

## Verificación y despliegue

Ejecutá `npm run lint` y `npm run build` desde este directorio. Usá `npm run preview` para revisar localmente el contenido generado en `dist/`. Con Firebase y la API configurados, probá inicio de sesión, creación, unión por código y enlace, sorteo con y sin exclusiones, deseo y chats con dos cuentas de desarrollo. En Chrome y Safari para iOS, comprobá que el teclado deja visibles «Código o enlace», el nombre en la invitación y el compositor del chat. Probá también el selector nativo de fecha al crear y editar un grupo.

En Vercel, elegí `amigo-invisible-frontend` como Root Directory y configurá las variables del frontend antes del build, incluida la base efectiva de la API con su prefijo público si corresponde. `vercel.json` reescribe las rutas a `index.html`. Probá abrir directamente una ruta de invitación y una ruta de grupo y autorizá el dominio desplegado en Firebase Auth y como origen en la API.

## Mantenimiento

Consultá [AGENTS.md](AGENTS.md), la [guía integrada](../README.md) y la [plantilla de PR](../.github/pull_request_template.md).

### Rutas privadas y disponibilidad

Los enlaces internos conservan la ruta al iniciar sesión con Google. La pantalla carga datos después de resolver la sesión y la API decide el acceso al grupo o chat. Ante un recurso inaccesible, la vista ofrece volver a los grupos o al grupo que ya se pudo validar.

El cliente comparte el sondeo a `GET /health` y reutiliza disponibilidad reciente durante 15 segundos. El plazo por operación es de 45 segundos. Para ajustarlos, configurá `VITE_API_READY_MS` y `VITE_API_TIMEOUT_MS` en milisegundos. Ante una demora, las pantallas muestran «Cargando… Esto puede tardar un poco.». Podés reintentar una carga fallida y reenviar un formulario con los mismos datos. La SPA conserva la clave de reintento de creación, sorteo y mensajes durante la sesión de página.

Para verificar el sondeo compartido, los errores de red y las claves de reintento, ejecutá `node --test test/api-client.test.mjs`.

El workflow **Security checks** ejecuta lint, build y las pruebas del cliente HTTP en los PR. El smoke test de API y la revisión de registros desplegados se documentan en el README de la API.

La ejecución manual **Staging smoke test** comprueba la entrega de HTML para un enlace directo en la web de staging. Las pruebas de acceso autenticado del mismo workflow se ejecutan contra la API de staging.

El control opcional de previews por PR comprueba el estado del despliegue de staging que publica Vercel para el commit del PR. Los previews conservan su protección de acceso.

## Hora de los mensajes

El organizador puede cambiar **Mostrar hora de los mensajes** en **Editar grupo → Chats**. La preferencia empieza activa en todos los grupos y se aplica a sus integrantes cuando abren o recargan un chat. Los separadores de fecha permanecen visibles. Desplegá primero la API que permite guardar la preferencia.
