---
name: gestion-comentarios
description: >-
  Guía operativa para validar, crear y testear comentarios y respuestas en la
  App de Comentarios. Usar siempre que se implementen o modifiquen endpoints,
  servicios de persistencia, validaciones de dominio o pruebas del sistema de comentarios.
---

# Skill: Gestión y Validación de Comentarios

Esta skill estandariza el flujo de trabajo para el desarrollo, validación y prueba de las funcionalidades de comentarios y respuestas en la **App de Comentarios**, asegurando el cumplimiento estricto de las reglas de negocio de `requirements.md` y las decisiones de arquitectura de `design.md`.

## 1. Cuándo usar esta Skill
* Al crear o modificar lógica de publicación de comentarios (`F-COM-001`) y listado (`F-COM-002`).
* Al crear o modificar respuestas anidadas a comentarios (`F-RES-001`).
* Al trabajar en endpoints REST bajo `src/api/` (`comentarios.routes.js`, `comentarios.controller.js`, `moderacion.controller.js`) o el servidor HTTP (`src/server.js`).
* Al ejecutar o extender las suites de pruebas del proyecto (`tests/run_all.js`, `tests/test_respuestas.js`, `tests/test_reglas.js`, `tests/test_api.js`).
* Al verificar reglas de moderación o control de acceso (`F-MOD-001` / `RN-005`).

## 2. Invariantes y Reglas de Negocio a Verificar
Antes de autorizar o persistir cualquier cambio, verificar que se cumplan estas 5 reglas:
1. **RN-001 (Longitud máxima):** El contenido tras `trim()` no debe superar los 500 caracteres contados por puntos de código (`Array.from(contenido.trim()).length <= 500`).
2. **RN-002 (Contenido no vacío):** Rechazar textos vacíos, no string o compuestos únicamente por espacios en blanco (`contenido.trim() !== ''`).
3. **RN-003 (Anidamiento de un solo nivel):** Solo se permite responder a un comentario principal (`parent_id IS NULL`). Si el comentario padre ya tiene `parent_id`, rechazar con `DomainError` (`RN-003`, status HTTP `400`).
4. **RN-004 (Autor obligatorio):** Todo comentario o respuesta debe incluir `autor` (string no vacío tras `trim()` y máximo 80 puntos de código). No se admite anonimato total.
5. **RN-005 (Moderación):** La eliminación en cascada (`DELETE /api/comentarios/:id`) exige el header HTTP `X-Role: Moderador` (D-03); su ausencia devuelve `RN-005` con HTTP `403`.

## 3. Procedimiento Operativo Paso a Paso

### Paso 1: Validación de Dominio en Backend (D-02)
Ejecutar toda validación de entrada con `validarMensaje({ autor, contenido })` y `parsePositiveId()` desde `src/models/comentario.model.js`, invocada obligatoriamente en `src/services/comentarios.service.js` antes de interactuar con SQLite (`src/db/db.js`, `PRAGMA foreign_keys = ON`). Ante incumplimientos se lanza `DomainError(code, detail, status)`.

### Paso 2: Capa HTTP y Jerarquía Reflexiva (D-01)
* `src/api/comentarios.routes.js` enruta: `GET /api/comentarios`, `POST /api/comentarios` (`parent_id: number | null`), y `DELETE /api/comentarios/:id`.
* Al crear una respuesta en `crearRespuesta({ parent_id, autor, contenido })`:
  * Si el padre no existe $\rightarrow$ `DomainError('F-RES-001', 'El comentario padre no existe.', 404)`.
  * Si `padre.parent_id !== null` $\rightarrow$ `DomainError('RN-003', 'No se permite responder a una respuesta. Solo se admite un nivel de anidamiento.', 400)`.
* Formato JSON uniforme de respuestas HTTP:
  * Éxito (`200` / `201`): `{ success: true, data }`
  * Error (`400` / `403` / `404` / `413` / `500`): `{ success: false, error: { code, message } }`

### Paso 3: Ejecución de Pruebas Automatizadas
Tras cualquier cambio en modelo, servicio, base de datos, rutas o controladores, correr la suite completa (o la suite base de regresión):
```powershell
npm test
node --disable-warning=ExperimentalWarning tests/test_respuestas.js
```
**Criterio de éxito:** `npm test` (`tests/run_all.js`) debe finalizar con `EXIT 0` ejecutando las tres suites (`test_respuestas.js` 6/6, `test_reglas.js` 8/8 y `test_api.js` 12/12) sin dejar datos residuales.

### Paso 4: Registro y Trazabilidad
Documentar cualquier brecha o decisión citando los identificadores canónicos (`RN-001..RN-005`, `F-COM-001/002`, `F-RES-001`, `F-MOD-001`, `D-01..D-05`) y respetar el protocolo Engram de `AGENTS.md`.
