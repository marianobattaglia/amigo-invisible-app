# Tasks

## 1. Preferencia del grupo

- [x] 1.1 Extender la edición de grupo y documentar el contrato. Verificar con el emulador la persistencia, el valor apagado para grupos previos y el rechazo a participantes.
- [ ] 1.2 Incorporar el interruptor en la edición, documentar su ubicación y verificar visibilidad y persistencia como organizador y como participante. Ejecutar lint y build.

## 2. Selección y entrega

- [x] 2.1 Implementar la selección por cuenta, fecha y roles. Probar medianoche, corte, excluidos, mensajes leídos, ambos roles y límite global de ocho entre varios grupos.
- [x] 2.2 Implementar el estado de entrega y el adaptador de correo. Probar ejecuciones repetidas, respuestas inciertas, fallos parciales y cuentas sin correo verificado.
- [ ] 2.3 Crear la plantilla HTML y texto plano. Verificar anonimato de campos generados, escape de contenido, texto largo y legibilidad en clientes móviles y de escritorio.

## 3. Operación

- [ ] 3.1 Añadir el comando del job y documentar en la API su configuración, horario UTC, fecha local, reintento, variables de ejemplo y pausa. Verificar con un envío de prueba en staging.
- [ ] 3.2 Documentar el orden de despliegue en la guía integrada y verificar de punta a punta activación, envío único, destinatarios de prueba y ausencia de correo en días sin mensajes.
