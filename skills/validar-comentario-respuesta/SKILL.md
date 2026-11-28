---
name: validar-comentario-respuesta
description: >-
  Valida los campos obligatorios, longitud máxima y jerarquía reflexiva de comentarios y respuestas
  en la App de Comentarios según RN-001 a RN-004 y D-02. Usar al recibir, procesar o crear comentarios
  o respuestas en src/services/ o src/api/. No usar para tareas de maquetación UI, consultas de listado
  a la base de datos ni ejecución de migraciones DDL.
---

# Validación de Comentarios y Respuestas

Procedimiento estandarizado para validar los datos de entrada al crear comentarios principales o respuestas en la App de Comentarios, garantizando la integridad del modelo relacional antes de interactuar con la base de datos (`D-02`).

## Cuándo aplicar
- Al recibir o procesar una petición de creación de comentario principal (`F-COM-001`).
- Al recibir o procesar una respuesta anidada a un comentario (`F-RES-001`).
- Al implementar o refactorizar controladores en `src/api/` o servicios en `src/services/`.

## Pasos de Validación (Orden estricto)

1. **Validar Autor (`RN-004`):**
   - Comprobar que el campo `autor` esté presente, sea de tipo texto y no esté vacío tras aplicar `trim()`.
   - Si no cumple $\rightarrow$ Rechazar con error: `"RN-004: El nombre del autor es obligatorio."`

2. **Validar Contenido no vacío (`RN-002`):**
   - Comprobar que el campo `contenido` no sea nulo ni esté compuesto únicamente por espacios en blanco (`trim().length > 0`).
   - Si no cumple $\rightarrow$ Rechazar con error: `"RN-002: El contenido no puede estar vacío."`

3. **Validar Longitud máxima (`RN-001`):**
   - Comprobar la longitud del texto (`Array.from(contenido.trim()).length <= 500`) considerando caracteres y grafemas UTF-8.
   - Si supera los 500 caracteres $\rightarrow$ Rechazar con error: `"RN-001: El mensaje no puede superar los 500 caracteres."`

4. **Validar Jerarquía de Anidamiento (`RN-003` / `D-01`):**
   - Si la petición es un comentario principal: `parent_id` debe ser `null`.
   - Si la petición es una respuesta:
     a. Verificar que `parent_id` esté presente y exista en la tabla `comentarios`. Si no existe $\rightarrow$ Error: `"F-RES-001: El comentario padre no existe."`
     b. Verificar que el comentario padre tenga `parent_id IS NULL`. Si el padre ya tiene un `parent_id` asignado $\rightarrow$ Rechazar con error: `"RN-003: Solo se permite un nivel de anidamiento; no se puede responder a una respuesta."`

## Criterio de salida
- Todos los campos quedan sanitizados y validados, listos para la inserción en la base de datos (`id`, `autor`, `contenido`, `fecha`, `parent_id`).
- Ante cualquier incumplimiento, la ejecución se interrumpe y se retorna una excepción estructurada sin modificar la base de datos ni generar efectos colaterales.

## Cuándo NO aplicar
- Tareas de maquetación, estilos CSS o renderizado en el frontend.
- Consultas de solo lectura para listar o filtrar comentarios existentes (`F-COM-002`).
- Ejecución de migraciones DDL o configuración de conexiones MCP.
- Tareas de documentación o refactorización sin cambios en la lógica de validación.
