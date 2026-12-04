# Tasks

## 1. Autorización y navegación

- [x] 1.1 Aplicar controles de sesión, membresía y acceso a hilos, incluido el marcado de lectura. Verificar con Firebase de desarrollo dueño, miembro, tercero y sesión inválida. Documentar matriz y códigos en el README de la API.
- [x] 1.2 Revisar transacciones de sorteo, remoción, borrado y escrituras de miembros. Probar autorización denegada sin efectos, estados concurrentes y borrado recuperable. Documentar transiciones en la guía de la API y la integrada.
- [x] 1.3 Implementar resolución de sesión y acceso para enlaces directos, retorno tras Google e invitaciones. Verificar recarga, cambio de cuenta, respuestas tardías y retorno en mobile y desktop. Actualizar las guías de frontend y raíz.

## 2. Privacidad y producción

- [x] 2.1 Auditar las proyecciones, incluidos los avisos y el acceso público por invitación. Probar campos permitidos, alias, caché, historiales anteriores y reglas de Firestore. Documentar la información visible en las guías afectadas.
- [ ] 2.2 Sanear logs y errores de la API y revisar los registros de plataforma. Probar fallos con datos de prueba y comprobar que el build de producción omite logs de la SPA y mapas públicos. Documentar los diagnósticos disponibles.

## 3. Disponibilidad y recuperación

- [x] 3.1 Centralizar salud, cancelación, plazos, sondeo compartido y errores tipados. Verificar API disponible, arranque lento, concurrencia, red caída y respuestas HTTP definitivas. Documentar health y plazos en los README de ambas aplicaciones.
- [x] 3.2 Implementar recuperación segura de mutaciones. Probar pérdida de respuesta tras crear grupo, enviar mensaje y sortear, así como concurrencia, borrado recuperable y las demás escrituras. Documentar el contrato en la API.
- [x] 3.3 Integrar carga lenta accesible y reintento conservando datos. Verificar borradores, cancelación y que chats y notificaciones no multiplican sondeos. Documentar en frontend y raíz.

## 4. Verificación integrada

- [x] 4.1 Ejecutar lint, build de frontend, sintaxis, tests y arranque de API y validación estricta de OpenSpec. Probar con cuentas separadas, enlaces previos y arranque lento simulado.
- [ ] 4.2 Verificar despliegue coordinado API y SPA con cuentas de prueba. Registrar en el PR el impacto documental en los tres ámbitos y los resultados de comprobación.
