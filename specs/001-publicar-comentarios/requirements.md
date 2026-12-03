---

# Requirements: App de Comentarios

<!-- corregido por: Auditoría integral SDD (Semana 12) · alineación EARS, CA-3 completos, RN-004 ≤ 80 caracteres y referencia a design.md -->

## 1. Contexto

La App de Comentarios es un módulo integrable que permite a los lectores de un blog o plataforma de contenidos dejar su opinión en un artículo y debatir con otros usuarios. El objetivo es fomentar la interacción de la comunidad mediante hilos de conversación simples y moderables, sin requerir un registro complejo inicial.

## 2. Glosario

* **Lector:** Usuario visitante de la plataforma que consume el contenido.
* **Autor:** Lector que ha enviado un comentario o respuesta y firmó con su nombre.
* **Comentario:** Mensaje principal dejado por un autor en un artículo.
* **Respuesta:** Mensaje dejado por un autor, vinculado directamente a un comentario existente.
* **Moderador:** Usuario con privilegios especiales para eliminar contenido ofensivo.

## 3. Entidades

* **Comentario:**
* Atributos de negocio: Autor, Contenido del mensaje, Fecha y hora de publicación.


* **Respuesta:**
* Atributos de negocio: Autor, Contenido del mensaje, Fecha y hora de publicación.
* Relación: Pertenece a un único Comentario padre.


* **Relaciones Generales:**
* Un Comentario puede tener ninguna, una o múltiples Respuestas.



## 4. Reglas de Negocio

* **RN-001:** El contenido de un comentario o respuesta no puede superar los 500 caracteres.
* **RN-002:** No se puede publicar un comentario o respuesta cuyo contenido esté vacío o contenga únicamente espacios en blanco.
* **RN-003:** El sistema soporta un único nivel de anidamiento. Solo se puede responder a un Comentario principal, no a otra Respuesta.
* **RN-004:** Todo comentario o respuesta debe tener obligatoriamente el nombre del Autor provisto (entre 1 y 80 caracteres tras `trim()`); no se permite el anonimato total.
* **RN-005:** Únicamente un usuario con rol de Moderador puede eliminar un comentario del sistema.

## 5. Features

### F-COM-001: Crear un comentario

Como lector, quiero escribir un comentario en un artículo, para compartir mi opinión con la comunidad.

* **CA-1 (Camino feliz):** Dado que el lector ingresó su nombre y un texto válido de 100 caracteres, cuando presiona el botón de publicar, entonces el sistema guarda el comentario y lo muestra en el artículo.
* **CA-2 (Límite superior):** Dado que el lector ingresó un texto de 501 caracteres, cuando intenta publicar, entonces el sistema rechaza la acción y muestra un mensaje indicando que se superó el límite permitido.
* **CA-3 (Estado vacío):** Dado que el lector dejó el campo de contenido en blanco, cuando intenta publicar, entonces el sistema rechaza la acción y solicita que ingrese un texto.
* *Fuera de alcance de esta feature:* Edición del comentario una vez publicado.

### F-COM-002: Listar comentarios

Como lector, quiero ver los comentarios existentes en un artículo, para leer las opiniones de otros usuarios.

* **CA-1 (Con datos):** Dado que el artículo tiene 3 comentarios publicados, cuando el lector carga la sección, entonces el sistema muestra los 3 comentarios ordenados del más reciente al más antiguo.
* **CA-2 (Estado vacío):** Dado que el artículo no tiene ningún comentario, cuando el lector carga la sección, entonces el sistema muestra el mensaje "Sé el primero en comentar".
* **CA-3 (Jerarquía ordenada):** Dado que existen comentarios principales con respuestas asociadas, cuando el lector consulta el listado, entonces cada hilo muestra sus respuestas anidadas en orden cronológico ascendente (`fecha ASC`) respetando un solo nivel.
* *Fuera de alcance de esta feature:* Paginación dinámica o carga infinita de comentarios (se muestran todos en v1).

### F-RES-001: Responder a un comentario

Como lector, quiero dejar una respuesta en el comentario de otro usuario, para debatir sobre su punto de vista.

* **CA-1 (Camino feliz):** Dado que el lector seleccionó la opción de responder en el "Comentario A", cuando envía un texto válido, entonces el sistema publica la respuesta visualmente anidada bajo el "Comentario A".
* **CA-2 (Anidamiento profundo):** Dado que el lector está visualizando una respuesta existente, cuando busca la opción de responder a esa respuesta, entonces el sistema no muestra el botón de responder (cumpliendo RN-003).
* **CA-3 (Padre inexistente):** Dado que se envía un `parent_id` que no corresponde a ningún comentario almacenado, cuando el servidor procesa la respuesta, entonces rechaza la operación con HTTP `404` (`F-RES-001`).
* *Fuera de alcance de esta feature:* Notificación por correo al autor del comentario original.

### F-MOD-001: Borrar un comentario ofensivo (Desafío Extra)

Como moderador, quiero eliminar un comentario que infringe las normas, para mantener un ambiente sano en la plataforma.

* **CA-1 (Camino feliz):** Dado que el usuario tiene el rol de moderador, cuando selecciona eliminar un comentario, entonces el sistema borra el comentario y todas las respuestas asociadas al mismo.
* **CA-2 (Permiso denegado en interfaz):** Dado que un lector normal visualiza un comentario, cuando busca la acción de eliminar, entonces el sistema no muestra la opción.
* **CA-3 (Autorización obligatoria en backend):** Dado que una petición `DELETE /api/comentarios/:id` llega sin cabecera `X-Role: Moderador`, cuando el servidor la evalúa, entonces devuelve HTTP `403` (`RN-005`) antes de consultar o modificar la base de datos.
* *Fuera de alcance de esta feature:* La creación del sistema de autenticación y asignación de roles. La verificación simulada del rol mediante cabecera HTTP vive definida en [`design.md`](./design.md#d-03--autorización-de-moderador-sin-sistema-de-login-desafío-extra).

## 6. Alcance

**DENTRO de la v1:**

* Visualización de lista de comentarios.
* Creación de comentarios principales.
* Creación de respuestas con anidamiento de un solo nivel.
* Validaciones de reglas de negocio en la interfaz (longitud y campos vacíos).
* Eliminación en cascada de comentarios (solo rol moderador).

**FUERA de la v1:**

* Sistema de autenticación / Login de usuarios.
* Edición o borrado de comentarios por parte del autor original.
* Sistema de "Me gusta" o "Upvotes".
* Paginación de resultados.
* Notificaciones por correo electrónico.

## 7. Decisiones de diseño resueltas en `design.md` (S4–S12)

* Motor relacional SQLite embebido (`node:sqlite`, `src/db/schema.sql`) y migraciones PostgreSQL (`src/db/migrations/`) con tabla reflexiva `comentarios(parent_id)` y eliminación en cascada (ver [`design.md`](./design.md#d-01--modelo-de-persistencia-para-respuestas-anidadas) `D-01` y `D-05`).
* Contrato HTTP REST (`/api/comentarios`, `/api/comentarios/:id`) y validación estricta en backend (ver `D-02`, `D-04`, `D-06`).
* Simulación controlada del rol `Moderador` vía cabecera HTTP `X-Role: Moderador` en espera de autenticación real en v2 (ver `D-03`).
