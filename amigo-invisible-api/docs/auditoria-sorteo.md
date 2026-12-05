# Auditoría de sorteos

`GET /ops/groups/:groupId/draw-audit` es una consulta de solo lectura para operadores. Indica si el grupo fue sorteado, devuelve las exclusiones registradas y comprueba la integridad de las asignaciones sin revelar quién le regala a quién. Usa una credencial operativa propia de cada ambiente mediante `Authorization: Bearer <token>`. La sesión de Firebase se usa en las rutas del producto. La respuesta incluye `Cache-Control: private, no-store`.

## Configurar staging o rotar el token

1. En una terminal, generá un token aleatorio y exportalo para la sesión actual. El segundo comando imprime la huella SHA-256 del texto del token, sin el salto de línea.

   ```sh
   export DRAW_AUDIT_TOKEN="$(openssl rand -hex 32)"
   printf '%s' "$DRAW_AUDIT_TOKEN" | shasum -a 256 | cut -d ' ' -f 1
   ```

2. Guardá el token original en el gestor de secretos. Para cargarlo en una sesión nueva de Bash o Zsh sin escribirlo en el historial, ejecutá lo siguiente y pegalo cuando se solicite.

   ```sh
   printf 'Token operativo: '
   IFS= read -rs DRAW_AUDIT_TOKEN
   printf '\n'
   export DRAW_AUDIT_TOKEN
   ```

3. En Render, abrí el servicio **de la API de staging** → **Environment** → **Environment Variables** → **Edit**. Agregá o reemplazá `DRAW_AUDIT_TOKEN_SHA256` con la **huella** del primer paso. El bearer original queda del lado del operador. Mantené ambos valores fuera del código, archivos versionados, PRs y chats.
4. Guardá con **Save, rebuild, and deploy** y esperá a que el deploy esté activo. En **Deploys**, comprobá que el commit incluya el endpoint. Guardar variables puede volver a desplegar la rama configurada en el servicio. Si elegís **Deploy a specific commit** para probar un PR, Render advierte que se desactiva **Auto-Deploy**. Revisá esa configuración al terminar.
5. Si estás rotando la credencial, comprobá que el token nuevo obtenga `200` sobre un grupo de prueba y que el anterior reciba `401`. Para producción, repetí el proceso en el servicio de la API de producción con **otro token** y un grupo de ese ambiente.

## Consultar desde la terminal

Reemplazá la URL por la base HTTPS de la **API** del ambiente y el ID por uno de un grupo de prueba de ese mismo ambiente. Usá el segmento posterior a `/groups/` en la URL de la pantalla del grupo.

```sh
API_BASE_URL='https://api-staging.example.com'
GROUP_ID='GRUPO_DE_PRUEBA'

printf 'header = "Authorization: Bearer %s"\n' "$DRAW_AUDIT_TOKEN" |
  curl --silent --show-error --include --config - \
    "$API_BASE_URL/ops/groups/$GROUP_ID/draw-audit"
```

`curl --config -` lee el encabezado por entrada estándar y evita pasar el token como argumento del proceso. Para validar el rechazo sin credencial, consultá la misma URL sin ese encabezado:

```sh
curl --silent --show-error --include \
  "$API_BASE_URL/ops/groups/$GROUP_ID/draw-audit"
```

| Respuesta | Interpretación |
| --- | --- |
| `200 OK` | La credencial fue aceptada y el grupo existe. Consultá el cuerpo para saber si está sorteado y si pasaron los controles. |
| `401` con «Acceso operativo no autorizado.» | Falta el bearer, es inválido o la variable del servidor falta o contiene una huella inválida. Verificá el ambiente, que el token tenga 64 caracteres hexadecimales y que su huella coincida con la configurada en Render. |
| `401` con «Iniciá sesión para continuar.» | Revisá el commit desplegado. Las versiones anteriores al endpoint pasan por la autenticación normal de Firebase. |
| `404` con «El grupo no existe.» | El endpoint aceptó la credencial y el grupo no existe en ese ambiente, está en eliminación o el ID tiene un formato inválido. |

## Leer el reporte

| Campo | Significado |
| --- | --- |
| `groupId` | Identificador consultado. |
| `isDrawDone` y `drawDate` | Indican si se realizó el sorteo y su fecha en UTC, si está disponible. Vencer la fecha de entrega no cambia un sorteo realizado a pendiente. |
| `participantCount` y `assignmentCount` | Cantidad de integrantes y de asignaciones guardadas. Para un sorteo válido coinciden. |
| `evidence` | `recorded` si existe un registro de confirmación válido, `missing` si falta e `invalid` si su formato es inválido. |
| `exclusions` | Pares recíprocos guardados con nombres e identificadores acotados al grupo. `[]` significa sorteo confirmado sin exclusiones. `null` indica que las exclusiones confirmadas no están disponibles. |

| Control en `checks` | Qué comprueba |
| --- | --- |
| `coverage` | Cada integrante del padrón figura como remitente y destinatario. |
| `uniqueness` | Cada remitente y cada destinatario aparecen una sola vez. |
| `validParticipants` | Las asignaciones apuntan a integrantes del padrón y el documento corresponde a su remitente. |
| `noSelfAssignment` | Nadie se regala a sí mismo. |
| `exclusions` | Ninguna asignación cruza un par excluido en cualquiera de los dos sentidos. |
| `confirmedResult` | Las asignaciones, el padrón y la fecha coinciden con la evidencia guardada al confirmar el sorteo. |

Los estados son `pass` (cumple), `fail` (hay un incumplimiento), `unknown` (falta evidencia para comprobarlo) y `not_applicable` (la regla aún no aplica). En un grupo pendiente se esperan cero asignaciones y controles en `not_applicable`. Si hay evidencia o asignaciones residuales en un grupo pendiente, `confirmedResult` devuelve `fail`. En sorteos históricos sin evidencia, las reglas estructurales se comprueban contra el padrón disponible. Las exclusiones y la confirmación original quedan en `unknown`.

Para probar el recorrido completo en staging, consultá un grupo pendiente, ejecutá su sorteo desde la aplicación y consultalo de nuevo. Después de un sorteo válido con esta versión, esperá `isDrawDone: true`, `evidence: "recorded"` y todos los controles en `pass`. Si querés comprobar también la lista de exclusiones, usá un grupo de prueba de cuatro integrantes o más y aplicá una exclusión compatible. Los pares del reporte son datos sensibles y pueden permitir inferencias sobre el resultado.

La evidencia se escribe en la misma transacción que confirma las asignaciones. `confirmedResult` comprueba el estado persistido. Las carreras y los reintentos se verifican con las pruebas de integración, ya que el reporte no incluye un historial de intentos. Para ejecutar esas pruebas con Firebase emulado, configurá la huella en la API local y pasá el token correspondiente como `TEST_DRAW_AUDIT_TOKEN` al ejecutar `node test/emulator.integration.js` desde el directorio de la API.
