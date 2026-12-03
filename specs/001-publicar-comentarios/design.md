# design.md — App de Comentarios

<!-- corregido por: Auditoría integral SDD (Semana 12) · alternativas explícitas en D-04/D-05, alineación SQLite/Supabase y resolución D-06 de §5 -->

DATO: specs\001-publicar-comentarios\requirements.md


## 1. Arquitectura general

El sistema se estructura bajo un modelo cliente-servidor tradicional. El frontend (interfaz del lector) enviará peticiones HTTP a una API en el backend, la cual actuará como única capa de validación de las reglas de negocio y de dominio. Una vez superadas las validaciones de longitud y permisos, la capa de servicios del backend interactuará con un motor de base de datos relacional para persistir los comentarios y gestionar las jerarquías estructurales.

## 2. Decisiones técnicas (ADR)

### D-01 — Modelo de persistencia para respuestas anidadas
- Contexto: Se requiere soportar respuestas a comentarios principales, pero restringiendo el anidamiento a un único nivel jerárquico.
- Decisión: Implementar una única tabla relacional para todos los mensajes con una relación reflexiva (columna `parent_id` nula para comentarios principales y con el ID del padre para las respuestas).
- Alternativas consideradas: Crear dos tablas separadas, una para `comentarios` y otra exclusiva para `respuestas`.
- Justificación: Una relación reflexiva simplifica enormemente las consultas para recuperar un hilo de conversación completo y permite delegar la eliminación en cascada de un comentario (junto con todas sus respuestas) directamente al motor de la base de datos de forma atómica.
- Requisito relacionado: RN-003 y F-RES-001 · CA-2.

### D-02 — Ubicación de las validaciones de dominio
- Contexto: Los mensajes no pueden superar los 500 caracteres ni estar completamente vacíos.
- Decisión: Las validaciones estrictas se ejecutarán obligatoriamente en el backend antes de cualquier interacción con la capa de persistencia, independientemente de lo que valide la interfaz visual.
- Alternativas consideradas: Validar la longitud y el contenido únicamente en el frontend mediante atributos de los campos de texto.
- Justificación: Si solo se valida en el frontend, cualquier petición directa a la API podría saltarse las reglas e insertar datos corruptos. El backend debe garantizar la integridad de los datos.
- Requisito relacionado: RN-001 y RN-002.

### D-03 — Autorización de Moderador sin sistema de Login (Desafío Extra)
- Contexto: El sistema requiere que un moderador pueda borrar comentarios ofensivos, pero la construcción de un módulo de autenticación completo quedó fuera del alcance de la versión 1.
- Decisión: El rol de moderador queda declarado en la especificación, y su verificación técnica se difiere y simula inyectando un Custom HTTP Header (ej. `X-Role: Moderador`) desde el cliente.
- Alternativas consideradas: Construir un sistema de login básico en la v1 o pasar un token visible directamente por la URL.
- Justificación: Simular el rol mediante un Header permite construir y testear la lógica de permisos en el backend de forma realista, dejando la arquitectura lista para integrarse con un sistema de tokens en el futuro, sin salirse del alcance del MVP.
- Requisito relacionado: RN-005 y F-MOD-001 · CA-1.

## 3. Estructura de módulos

- Módulo de comentarios — recibe, valida y persiste: Actúa como controlador para las peticiones de creación, aplicando las reglas de longitud y rechazando los campos vacíos antes de la inserción.
- Módulo de respuestas — procesa y vincula: Maneja la lógica específica de asignar la herencia y verifica que no se intente responder a un nodo que ya es una respuesta, respetando el límite de anidamiento.
- Módulo de consulta y orden — lista: Recupera los datos, ensambla la jerarquía de los hilos de conversación y los ordena cronológicamente.
- Módulo de control de acceso — modera: Intercepta peticiones de eliminación para verificar la presencia del rol habilitante antes de purgar los datos.

## 4. Fuera de alcance técnico

- Cachear el listado de comentarios en memoria — se descartó porque introduce una alta complejidad de invalidación de caché cada vez que ingresa un nuevo mensaje, siendo innecesario para el tráfico inicial.
- Actualización de comentarios en tiempo real mediante WebSockets — se descartó porque la infraestructura requerida excede los objetivos de la primera versión; la vista se actualizará mediante recargas estándar o polling simple.

## 5. Dudas técnicas cerradas (trazabilidad §5 → D-04 / D-06)

- [Resuelto en `D-04`] Estrategia de refresco tras eliminación en moderación: el frontend recarga `GET /api/comentarios` al recibir HTTP `200` de `DELETE /api/comentarios/:id`.
- [Resuelto en `D-06`] Rate limiting por IP frente a spam masivo: queda fuera del alcance v1 en favor de topes estructurales (`body ≤ 10 KB`, `RN-001 ≤ 500`, `RN-004 ≤ 80`) y moderación manual (`D-03`).

## 6. Decisiones posteriores

### D-04 — Estrategia de refresco tras eliminación en moderación
- Contexto: Pregunta abierta en §5 sobre si remover solo el nodo del DOM o recargar la lista completa luego de borrar un comentario principal.
- Decisión: Tras recibir HTTP `200` de `DELETE /api/comentarios/:id`, el frontend (`public/js/app.js`) recarga la lista completa llamando a `GET /api/comentarios` (`cargar()`).
- Alternativas consideradas: Eliminar únicamente el nodo DOM del comentario eliminado o mantener una caché local de estado en el navegador.
- Justificación: Garantiza que el estado visual coincida exactamente con la base de datos (incluyendo respuestas eliminadas en cascada por `D-01` o mensajes publicados concurrentemente por otros lectores), evitando desincronizaciones sin caché en memoria.
- Requisito relacionado: F-MOD-001 · CA-1 y F-COM-002.

### D-05 — Persistencia local en SQLite y alineación verificada de PostgreSQL/Supabase
- Contexto: El backend local ejecutado en clase (Semana 6) utiliza `node:sqlite`, mientras que en Semana 7 se auditaron tres brechas en la instancia Supabase (`ycwswwbsqyhycrrhcjiz`). En Semana 11 (`001_s7_brechas_postgres.sql`) y Semana 12 (`002_s12_alineacion_autor_y_fecha.sql`) se cerraron las diferencias entre ambos motores.
- Decisión: Mantener SQLite embebido (`node:sqlite`, archivo `data/comentarios.db`, `PRAGMA foreign_keys = ON`, esquema en `src/db/schema.sql` con `CHECK` de `autor` y `contenido`) como motor operativo en desarrollo y CI sin dependencias ni secretos externos; dejar aplicadas y verificadas en Supabase las migraciones idempotentes `src/db/migrations/001_s7_brechas_postgres.sql` (`20261202211143`) y `src/db/migrations/002_s12_alineacion_autor_y_fecha.sql` (`20261203192942`, agregando `comentarios_autor_chk` y privilegios mínimos `SELECT`-only para `anon`/`authenticated`), protegidas por `.githooks/pre-commit.mjs` (`MIGRACION_APROBADA=1`) y `CODEOWNERS`.
- Alternativas consideradas: Conectarse directamente desde el servidor Node o GitHub Actions a PostgreSQL remoto guardando credenciales de escritura en `.env` o secretos de entorno en v1.
- Justificación: Mantiene reproducibilidad local y en GitHub Actions (`Node 24`) con cero secretos ni dependencias externas en el repositorio, al tiempo que conserva el esquema PostgreSQL remoto consistente con la especificación (`RN-001..RN-004`, `D-01`).
- Requisito relacionado: RN-001, RN-002, RN-003, RN-004, D-01, matriz HITL (S10) y S11–S12.

### D-06 — Postergación de Rate Limiting HTTP por IP y defensas estructurales en v1
- Contexto: Pregunta abierta en §5 sobre incorporar un limitador de peticiones por IP en la API HTTP ante un posible escenario de spam.
- Decisión: No implementar rate limiting distribuido ni estado en memoria por IP en v1; acotar la superficie mediante límite estricto de payload (`10 KB` -> HTTP `413` en `src/server.js`), restricciones de longitud en dominio y base (`RN-001 <= 500`, `RN-004 <= 80`) y moderación con borrado en cascada (`D-03`, `F-MOD-001`).
- Alternativas consideradas: Almacenar contadores de IP en un `Map` en memoria dentro de `src/server.js` o incorporar un paquete npm externo (`express-rate-limit` / Redis).
- Justificación: Un `Map` en memoria introduce estado no persistente y problemas detrás de proxies sin autenticación real (`Alcance v1`), mientras que agregar dependencias externas o infraestructura de red rompe el criterio zero-dependency (`C-21`). Se difiere para v2 junto con reverse proxy o autenticación de usuarios.
- Requisito relacionado: D-02, D-03, RN-001, RN-004, F-MOD-001 y Alcance v1.
