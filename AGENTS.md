# Reglas del Agente - App de Comentarios

## Reglas Generales
- Validá siempre que los mensajes no superen los 500 caracteres (origen: RN-001).
- Rechazá peticiones de creación si el contenido está vacío o tiene solo espacios (origen: RN-002).
- Restringí el anidamiento a un solo nivel: solo se permite responder a un comentario principal, nunca a una respuesta (origen: RN-003).
- Usá una única tabla relacional con la columna `parent_id` nula para comentarios principales y con el ID del padre para respuestas (origen: D-01).

## Reglas Acotadas por Alcance
- En el directorio `src/api/` y `src/services/`, ejecutá validaciones estrictas de longitud y contenido antes de interactuar con la base de datos (origen: D-02).
- En los endpoints de eliminación (`src/api/`), requerí y validá el header `X-Role: Moderador` para simular la autorización (origen: D-03).

## Restricciones (Lo que NO tenés que hacer)
- No implementes un sistema de login, registro de usuarios o autenticación con JWT/Sesiones (origen: Alcance v1).
- No implementes endpoints para editar comentarios existentes (origen: F-COM-001 fuera de alcance).
- No uses caché en memoria para el listado de comentarios (origen: Fuera de alcance técnico).

## Protocolo de memoria (Engram)
- Proyecto: app-comentarios
- AL INICIAR una sesión: buscar memorias del proyecto relacionadas con la tarea antes de proponer nada.
- AL DECIDIR algo de diseño: guardar tipo "decision" con qué, por qué y dónde.
- AL RESOLVER un bug: guardar tipo "bugfix" con causa raíz y cómo se detectó.
- AL TERMINAR una sesión: guardar un resumen (hecho, pendiente, próximos pasos).
- NUNCA guardar secretos, credenciales ni datos personales.
- Si una memoria contradice la spec, gana la spec: avisar y proponer corregir la memoria.
- Ante fallos de herramientas MCP de memoria, exponer el error inmediatamente sin conmutar a memoria personal sin confirmación explícita.

## Comandos
- `npm test` — Ejecuta la suite completa (`tests/run_all.js`: 6 pruebas de respuestas + 8 reglas de dominio + 12 pruebas HTTP API).
- `npm start` — Levanta el servidor HTTP y frontend estático en `http://localhost:3000` usando SQLite local (`data/comentarios.db`).
- `git config core.hooksPath .githooks` — Activa en Git los hooks locales HITL (`.githooks/pre-commit.mjs`).


