# Design

## Context

La SPA distingue sesión en App.tsx y resuelve los recursos en cada vista. El cliente HTTP pierde el código de estado y carece de plazo de espera. La API ya verifica tokens, bloquea accesos directos a Firestore mediante reglas y autoriza por membresía o propietario. La vista de chats usa IDs derivados de la cuenta y rol. El marcado de lectura trabaja sobre avisos de la propia cuenta y hoy valida el formato del ID, pero no lo resuelve contra los hilos autorizados. La invitación pública usa el ID de grupo como código. Los logs de arranque y excepciones de la API incluyen diagnósticos sin una política común.

## Goals / Non-Goals

**Goals**

Consolidar las comprobaciones existentes, mantener enlaces válidos y hacer recuperables los fallos de conectividad.

**Non-Goals**

Edición de roles, cierre manual, cambios de hosting y rediseño visual general quedan fuera de esta entrega.

## Decisions

1. **La API es la autoridad.** Compartir las verificaciones de identidad, grupo y chat entre endpoints. Validar rol y estado en la transacción de cada mutación sensible y contemplar el estado de borrado para que el organizador pueda recuperar una eliminación interrumpida. Mantener 401 para sesión inválida, 403 para acciones de organizador solicitadas por un miembro común, 404 uniforme para recursos privados ajenos o ausentes y 409 para conflictos de estado. Modelar en la UI la resolución de sesión, el retorno por rutas internas permitidas y el contexto cuenta/grupo/chat. Una URL de chat requiere que el identificador corresponda al usuario actual, incluso si el grupo es compartido.
2. **La invitación es la excepción explícita al acceso privado.** Preservar enlaces y códigos existentes con una proyección pública acotada. No devolver UID, asignaciones, deseos ni chats en su vista previa. Revisar limitación de solicitudes a esa superficie y evitar registrar códigos en la telemetría de aplicación. Preservar los historiales heredados y sus restricciones. Documentar que los nombres visibles del grupo, las asignaciones recíprocas y el contenido escrito por los usuarios pueden permitir deducciones sin que el payload identifique el rol anónimo.
3. **Proyectar datos desde el servidor.** Usar listas permitidas por respuesta y quitar identificadores sin uso en la interfaz, conservando compatibilidad en la transición. Mantener errores públicos genéricos ante fallos internos y usar logs operativos mínimos en la API con evento, plantilla de ruta, estado y duración. Revisar archivos estáticos y configuración de compilación. Validar también registros automáticos de plataforma y sus controles disponibles para rutas con códigos. Conservar las reglas de acceso directo denegado en Firestore.
4. **Comprobar disponibilidad en el cliente HTTP.** Reutilizar una respuesta reciente por origen durante 15 segundos como valor inicial configurable. Con disponibilidad desconocida o invalidada, compartir un sondeo sin credenciales a GET /health, sin caché. Esto evita duplicar tráfico con una llamada de salud nueva por acción cuando la API ya responde. Health comprueba que el proceso HTTP responde. Las dependencias se validan al ejecutar la operación. Mostrar un mensaje de carga genérico desde aproximadamente 1 segundo. Mantener los detalles de disponibilidad internos también al presentar errores y reintentos. Presupuesto interactivo inicial de 45 segundos inclusive sondeo y recuperación, con intentos de salud limitados y pausas escalonadas con jitter. Abortar al salir del contexto sin cancelar sondeos que todavía tienen consumidores. Pausar consultas repetitivas de fondo mientras el servicio esté degradado.
5. **Recuperar según el contrato.** Conservar códigos de error y distinguir red/timeout de HTTP. Reintentar lecturas ante fallos transitorios dentro del presupuesto. Para creación y envío, generar una clave por acción y persistir el resultado y la huella de la solicitud en la misma transacción que el efecto, con alcance por cuenta, operación y recurso. El reintento conserva clave y datos originales, y una clave reutilizada con contenido distinto devuelve conflicto. Definir retención mayor que la ventana de reintentos habilitada. Para sorteo y borrado, confirmar estado y aplicar la garantía transaccional de resultado único o reanudación. Aplicar la misma revisión a ingreso, deseos, marcado de lectura y remoción. Proteger el borrador y bloquear doble envío mientras se resuelve.

## Risks / Trade-offs

- Un 200 de health puede coincidir con una dependencia caída. La respuesta de la operación sigue determinando el resultado.
- Cancelar la espera en navegador puede coincidir con una escritura ya confirmada. La recuperación depende de reconciliación o de la misma clave.
- Cambiar IDs públicos de chat rompería enlaces existentes. Preservarlos si mantienen aislamiento por cuenta y rol, verificando compatibilidad con notificaciones e historiales.
- Un arranque superior al presupuesto termina en una opción de reintento con los datos conservados. Ajustar el plazo con pruebas en el entorno desplegado.

## Migration Plan

1. Integrar después del rediseño. Probar con Firebase de desarrollo, grupos previos y rutas recién creadas.
2. Desplegar una API compatible con clientes previos y con el nuevo contrato de recuperación. Desplegar después la SPA y verificar el flujo de producción con cuentas de prueba.
3. Si hace falta revertir, volver primero a la SPA anterior y mantener la API compatible y sus controles de seguridad. Conservar los registros necesarios para confirmar operaciones que ya hayan sido iniciadas.
