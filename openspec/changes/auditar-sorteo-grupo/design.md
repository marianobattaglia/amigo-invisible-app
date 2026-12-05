# Design

## Context

La API valida los pares y ejecuta el sorteo dentro de una transacción. Los recibos de idempotencia son opcionales, guardan una huella de la solicitud y tienen vencimiento. Las asignaciones existentes solo permiten comprobar la estructura contra el padrón disponible.

## Goals / Non-Goals

**Objetivo.** Consultar un grupo de forma operativa y mostrar qué reglas están respaldadas por los datos disponibles.

**Fuera de alcance.** Reconstruir exclusiones históricas, auditar la distribución aleatoria o registrar cada solicitud de sorteo. El cálculo de asignaciones y los contratos consumidos por la SPA se conservan.

## Decisions

- Exponer `GET /ops/groups/:groupId/draw-audit` con un bearer operativo de alta entropía y un digest SHA-256 configurable exclusivamente en el servidor. Comparar digests en tiempo constante y validar antes de acceder a Firestore. Cada ambiente usa un secreto distinto. La ausencia de configuración deshabilita la ruta. Se elige una credencial operativa separada porque los roles de organizador y de integrante corresponden a permisos del producto. Servir por HTTPS con `Cache-Control: no-store` y excluir credenciales, pares y asignaciones de logs.
- Crear un documento de evidencia con clave fija bajo el grupo en la misma transacción que guarda las asignaciones. Guardar versión, fecha, padrón, pares normalizados por UID y un digest canónico de los pares asignados. Usar el padrón y la huella para comparar el resultado actual con el confirmado. Un documento propio conserva evidencia aun después del vencimiento de los recibos de idempotencia. Los reintentos que reproducen un recibo no vuelven a ejecutar la escritura. La eliminación de un grupo incluye su evidencia.
- Leer el grupo, el padrón, las asignaciones y la evidencia en una sola instantánea consistente. Devolver fecha, estado, conteos, pares excluidos con sus nombres e identificadores de auditoría acotados al grupo, y resultados `pass`, `fail`, `unknown` o `not_applicable` por regla. Usar `null` para exclusiones desconocidas y `[]` para un sorteo sin exclusiones registradas. Un grupo pendiente con asignaciones o evidencia residual se reporta como inconsistente. Un registro existente con formato inválido se reporta como falla de evidencia. La respuesta omite asignaciones, sus huellas, UIDs internos y datos de chat.
- Comprobar concurrencia en dos niveles. El endpoint comprueba que el estado persistido coincide con el único resultado registrado. Las pruebas de integración ejercitan solicitudes simultáneas, repetición de clave y carrera entre adhesión y sorteo. La huella detecta divergencias entre datos persistidos y evidencia, y no es una firma independiente frente a escrituras con privilegios de Firestore Admin.

## Risks / Trade-offs

- El conjunto de exclusiones puede permitir deducir asignaciones cuando queda una única combinación posible. Restringir el reporte al acceso operativo y tratarlo como información sensible.
- La evidencia agregada aumenta el tamaño de las escrituras. Usar una representación compacta y comprobar compatibilidad con los tamaños admitidos por el sorteo y los límites de Firestore.

## Migration Plan

Desplegar primero en staging, configurar y probar la credencial propia de ese ambiente, y repetir en producción. El endpoint y la escritura de evidencia se despliegan juntos. Los grupos existentes sin datos de auditoría conservan su estado. Retirar la credencial deshabilita la consulta sin borrar evidencia. Un rollback de API deja evidencia de los sorteos registrados y los sorteos durante el rollback se reportan luego como históricos sin evidencia.
