# Tasks

## 1. Preparación del repositorio

- [x] 1.1 Preparar un checkout separado del destino e importar los archivos versionados de ambos proyectos y los archivos seleccionados de raíz. Registrar los commits de origen y comprobar que ambos directorios contienen archivos normales de Git y que los checkouts originales conservan sus ramas y remotos.
- [x] 1.2 Crear el .gitignore de raíz y completar los de cada aplicación según corresponda. Comprobar las exclusiones con git check-ignore y revisar los archivos que entrarían al commit con git ls-files y un detector de secretos. Confirmar que quedan incluidos ambos lockfiles y los ejemplos saneados.
- [x] 1.3 Actualizar README y AGENTS.md de los tres ámbitos y preparar la plantilla de PR de raíz. Validar enlaces y comprobar que cada aplicación conserva sus comandos desde su directorio y que el PR permite registrar el impacto en ambas.
- [x] 1.4 Verificar instalación y build del frontend, sintaxis y arranque de la API, y revisar el diff del primer commit. Publicar en el destino y verificar en GitHub la presencia de AGENTS.md, OpenSpec y los archivos de ambas aplicaciones.

## 2. Despliegue por aplicación

- [x] 2.1 Configurar el Web Service Node de Render con la raíz de la API, npm ci, npm start, /health y las variables de un Firebase de prueba. Documentar los ajustes y comprobar que la URL pública responde y que Express escucha en el puerto provisto.
- [x] 2.2 Configurar Vercel con la raíz del frontend, el build Vite, sus variables Firebase y la URL de Render. Alinear el origen permitido en Render y el dominio autorizado en Firebase Auth. Documentar los ajustes y verificar el build desplegado, la carga directa de una ruta profunda y el CORS.

## 3. Verificación integrada

- [x] 3.1 Probar con dos cuentas de desarrollo el inicio de sesión, la creación y unión a un grupo, el sorteo y el chat. Registrar URLs, resultados y pasos para revertir los despliegues nuevos. Confirmar que los repositorios y despliegues originales siguen disponibles.

### Resultado de la prueba

- El usuario confirmó que funcionó el recorrido con dos cuentas de Google, desde el alta y la unión a un grupo hasta el sorteo, las asignaciones y el chat.
- El entorno validado usa [Vercel](https://amigo-invisible-app-mb.vercel.app/) y [Render](https://amigo-invisible-app-api.onrender.com/health). Los pasos de reversión figuran en el [README](../../../../README.md#revertir-un-despliegue).
- Verifiqué las ramas principales de los repositorios originales y las respuestas HTTP 200 del frontend original y de /health en la API original.
