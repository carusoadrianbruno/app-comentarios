---
name: validar-comentario-respuesta
description: >-
  Valida los campos obligatorios, longitud máxima y jerarquía reflexiva de comentarios y respuestas
  en la App de Comentarios según RN-001 a RN-004 y D-02. Usar al recibir, procesar o crear comentarios
  o respuestas en src/models/, src/services/ o src/api/. No usar para tareas de maquetación UI,
  consultas de listado a la base de datos ni ejecución de migraciones DDL.
---

# Validación de Comentarios y Respuestas

Procedimiento estandarizado para validar los datos de entrada al crear comentarios principales o respuestas en la App de Comentarios, garantizando la integridad del modelo relacional antes de interactuar con la base de datos (`D-02`).

## Cuándo aplicar
- Al recibir o procesar una petición `POST /api/comentarios` (comentario principal con `parent_id: null` para `F-COM-001`, o respuesta con `parent_id` entero positivo para `F-RES-001`).
- Al implementar o refactorizar validaciones en `src/models/comentario.model.js`, `src/services/comentarios.service.js` o `src/api/comentarios.controller.js`.

## Pasos de Validación (Orden estricto)

1. **Validar Autor (`RN-004`):**
   - Comprobar en `validarMensaje()` que `autor` esté presente, sea de tipo `string` y no esté vacío tras `trim()`.
   - Si no cumple $\rightarrow$ `DomainError('RN-004', 'El autor es obligatorio.', 400)` (`message` completo: `"RN-004: El autor es obligatorio."`).
   - Comprobar que `Array.from(autor.trim()).length <= 80`. Si excede $\rightarrow$ `DomainError('RN-004', 'El autor no puede superar los 80 caracteres.', 400)`.

2. **Validar Contenido no vacío (`RN-002`):**
   - Comprobar que `contenido` esté presente, sea `string` y no quede vacío tras `trim()`.
   - Si no cumple $\rightarrow$ `DomainError('RN-002', 'El contenido no puede estar vacío.', 400)` (`message` completo: `"RN-002: El contenido no puede estar vacío."`).

3. **Validar Longitud máxima (`RN-001`):**
   - Contar puntos de código sobre el texto recortado (`Array.from(contenido.trim()).length <= 500`) para soportar correctamente emojis multi-byte y UTF-8.
   - Si supera 500 $\rightarrow$ `DomainError('RN-001', 'El mensaje no puede superar los 500 caracteres.', 400)` (`message` completo: `"RN-001: El mensaje no puede superar los 500 caracteres."`).

4. **Validar Jerarquía de Anidamiento (`RN-003` / `D-01`):**
   - Si `parent_id` es `null` o `undefined`: invocar `crearComentario()` e insertar con `parent_id = NULL`.
   - Si se envía `parent_id`:
     a. Validar con `parsePositiveId(parent_id)` que sea un entero positivo válido; si no $\rightarrow$ `DomainError('F-RES-001', 'Debe especificarse un comentario padre válido.', 400)`.
     b. Buscar padre en `comentarios`. Si no existe $\rightarrow$ `DomainError('F-RES-001', 'El comentario padre no existe.', 404)`.
     c. Verificar que `padre.parent_id === null`. Si no es nulo $\rightarrow$ `DomainError('RN-003', 'No se permite responder a una respuesta. Solo se admite un nivel de anidamiento.', 400)`.

## Criterio de salida
- Todos los campos quedan normalizados (`trim()`) y validados antes de ejecutar `INSERT INTO comentarios`.
- En HTTP (`src/server.js`), todo `DomainError` se serializa con su status correspondiente y sobre JSON:
  ```json
  { "success": false, "error": { "code": "<ID_REGLA>", "message": "<detalle>" } }
  ```

## Cuándo NO aplicar
- Tareas de maquetación, estilos CSS o renderizado en `public/` (la validación en UI es solo de UX, nunca fuente de verdad).
- Consultas de solo lectura (`GET /api/comentarios` / `F-COM-002`).
- Ejecución de migraciones DDL (`src/db/migrations/`) o configuración de conexiones MCP.
- Tareas de documentación o refactorización sin cambios en la lógica de validación.
