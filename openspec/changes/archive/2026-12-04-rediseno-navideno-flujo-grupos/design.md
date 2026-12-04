# Diseño técnico

## Context

La SPA usa React, React Router y Firebase Auth. La API Express crea grupos y participantes, sortea sin exclusiones y arma chats por par de cuentas. Los contratos actuales incluyen `budget` y `drawDate`. El ingreso por código pasa el identificador a la API de participantes. El cliente escucha mensajes directamente en Firestore y la API devuelve el participante que regala. El [delta](specs/flujo-grupos-navideno/spec.md) define el comportamiento objetivo.

## Goals / Non-Goals

- Reutilizar sesión de Google, infraestructura y datos de grupos existentes. Definir un contrato verificable entre ambas apps.
- El alcance visual incluye las pantallas del intercambio y las conversaciones. La moneda del monto sigue la convención de la app.

## Decisions

- **Mobile y escritorio.** Usar [UXPilot](https://uxpilot.ai/a/ui-design?page=SRfi2AzzQxPVkKeJp334) para contrastar la jerarquía y composición mobile. Se revisaron los siete prototipos en la sesión de UXPilot. La guía del frontend registra la correspondencia por pantalla. El sorteo conserva el mínimo de dos integrantes definido en la especificación. Definir tokens CSS verde pino, fondos pastel, neutros y foco. En mobile, usar una columna y acciones al alcance del pulgar. En escritorio, centrar formularios y diálogos, limitar la longitud de texto y distribuir listas y acciones en paneles donde mejoren la lectura. La misma estructura semántica se adapta con CSS para mantener navegación y paridad.
- **Invitaciones.** Usar un enlace canónico con código opaco y hacer converger enlace y código en una sola vista. Mantener compatibilidad con los códigos ya emitidos. La vista previa proyecta solo nombre del grupo y nombres visibles. El ingreso usa la identidad verificada por Firebase y se registra de forma idempotente. Preservar el destino al iniciar sesión y coordinar la incorporación con el cierre del padrón al sortear.
- **Grupo y fechas.** Guardar modalidad de presupuesto, descripción y fecha de intercambio como día calendario separado de `drawDate`. Usar una zona horaria del grupo, capturada al crearlo, para calcular días restantes y vencimiento consistentemente. Los campos nuevos ausentes se presentan como datos sin definir y no reclasifican grupos antiguos.
- **Sorteo.** Resolver un emparejamiento bipartito aleatorizado entre personas que dan y reciben, sin aristas hacia sí mismas ni entre pares excluidos. Así se puede determinar si existe solución con tiempo acotado. Validar pertenencia, rol de organizador y estado desde la API. Confirmar padrón, asignaciones y estado en una operación atómica con control de concurrencia. La UI conserva las exclusiones al recibir un error corregible.
- **Deseos y chats.** Verificar el token Firebase y derivar la cuenta desde el servidor. Persistir el deseo asociado a su autor y autorizar su lectura según la asignación. Representar chats por asignación dirigida con identificadores opacos. Servir mensajes y metadatos mediante una proyección autenticada que devuelva el rol del remitente, con alias en el lado anónimo. Sustituir la lectura directa de documentos con identidades por consulta autenticada y eliminar las lecturas equivalentes en reglas y rutas antiguas.
- **Grupos y mensajes existentes.** Conservar asignaciones y conversaciones. Proyectar hilos antiguos cuando el rol sea inequívoco. En pares recíprocos, preservar el historial compartido en su contexto anterior y abrir dos hilos por rol para mensajes nuevos, evitando reclasificar automáticamente autores o mensajes.

## Risks / Trade-offs

- El anonimato protege lo que la aplicación revela. Con dos integrantes, o con exclusiones que determinan una única solución, la identidad puede deducirse por la composición del grupo.
- Proteger solo la vista dejaría datos de identidad en respuestas o lecturas directas. Verificar la proyección, todos los endpoints relacionados y las reglas con usuarios de distintos roles.
- Una entrada y un sorteo simultáneos podrían dejar miembros sin asignación. La transición de estado y el padrón comparten control de concurrencia.

## Migration Plan

1. Probar los contratos y las reglas en Firebase de desarrollo con documentos nuevos y anteriores. Mantener lectura de grupos anteriores y preservar sus datos.
2. Coordinar API en Render, frontend en Vercel y reglas de Firestore. Alinear el corte de rutas antiguas y lecturas directas con la publicación del cliente autenticado. Verificar accesos de enlaces directos y prever recarga de clientes que tengan una versión previa.
3. Si falla la publicación, recuperar una versión compatible con las proyecciones privadas y conservar grupos e historiales. Documentar el orden exacto de despliegue y reversión en el PR y en las guías afectadas.
