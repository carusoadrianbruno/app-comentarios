---
name: gestion-comentarios
description: >-
  Guía operativa para validar, crear, listar y moderar comentarios y respuestas
  en la App de Comentarios (endpoints REST, servicios, tests y reglas RN-001 a
  RN-005). No usar para maquetación CSS/HTML aislada en public/ ni migraciones
  DDL en src/db/migrations/.
---

# Skill: Gestión y Validación de Comentarios

Esta skill estandariza el flujo de trabajo para implementar y verificar las features funcionales de la **App de Comentarios** (`F-COM-001`, `F-COM-002`, `F-RES-001`, `F-MOD-001`) bajo las reglas de [`specs/001-publicar-comentarios/requirements.md`](../../specs/001-publicar-comentarios/requirements.md) y [`design.md`](../../specs/001-publicar-comentarios/design.md).

## 1. Cuándo usar esta Skill
* Al crear o modificar endpoints REST en `src/api/` (`comentarios.routes.js`, `comentarios.controller.js`, `moderacion.controller.js`) o el servidor `src/server.js`.
* Al modificar lógica de listado cronológico (`F-COM-002`), respuestas (`F-RES-001`) o eliminación en cascada (`F-MOD-001` / `RN-005`) en `src/services/comentarios.service.js`.
* Al extender o correr la suite completa en `tests/` (`tests/run_all.js`).

## 2. Invariantes del Contrato
1. Toda creación valida primero entrada en backend (`D-02`) con `validarMensaje` y `parsePositiveId` antes de SQLite.
2. El listado ordena comentarios principales por `fecha DESC, id DESC` (`F-COM-002`) y agrupa respuestas anidadas de 1 nivel (`D-01` / `RN-003`) en `fecha ASC, id ASC`.
3. La moderación (`DELETE /api/comentarios/:id`) exige header `X-Role: Moderador` (`D-03` / `RN-005`) y devuelve `403` antes de tocar la base si falta o difiere.
4. Respuestas HTTP uniformes: éxito `{ success: true, data }`; error `{ success: false, error: { code, message } }`.

## 3. Ejemplo de Entrada / Salida Válida
- Request `POST /api/comentarios`:
  ```json
  { "autor": "Adrian", "contenido": "Comentario válido", "parent_id": null }
  ```
- Response `201 Created`:
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "autor": "Adrian",
      "contenido": "Comentario válido",
      "fecha": "2026-12-03T19:00:00.000Z",
      "parent_id": null
    }
  }
  ```

## 4. Cuándo NO aplicar
* Maquetación visual, CSS o accesibilidad puntual en `public/` sin cambios de contrato REST.
* Validaciones granulares puras de campos `autor`/`contenido`/`parent_id` en `src/models/` (delegar en `validar-comentario-respuesta`).
* Migraciones DDL PostgreSQL (`src/db/migrations/`) o configuración CI/CD (`.github/workflows/`).

## 5. Verificación obligatoria
```powershell
npm test
node --disable-warning=ExperimentalWarning tests/test_respuestas.js
```
**Criterio de éxito:** `EXIT 0` en todas las suites (`test_respuestas.js`, `test_reglas.js`, `test_api.js`, `test_ui_dom.js`) y `npm run check:sdd` completo.
