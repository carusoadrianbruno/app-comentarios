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
* Al crear o modificar lógica de publicación de comentarios (`F-COM-001`).
* Al crear o modificar respuestas anidadas a comentarios (`F-RES-001`).
* Al ejecutar o extender la suite de pruebas del proyecto (`tests/test_respuestas.js`).
* Al verificar reglas de moderación o control de acceso (`F-MOD-001`).

## 2. Invariantes y Reglas de Negocio a Verificar
Antes de autorizar o persistir cualquier cambio, verificar que se cumplan estas 5 reglas:
1. **RN-001 (Longitud máxima):** El mensaje no debe superar los 500 caracteres (considerando caracteres UTF-8).
2. **RN-002 (Contenido no vacío):** Rechazar textos vacíos, nulos o compuestos exclusivamente por espacios en blanco (`trim().length > 0`).
3. **RN-003 (Anidamiento de un solo nivel):** Solo se permite responder a un comentario principal (`parent_id IS NULL`). Si el objetivo ya tiene un `parent_id`, la operación debe ser rechazada inmediatamente con error.
4. **RN-004 (Autor obligatorio):** Todo comentario o respuesta debe incluir el nombre del autor. No se admite anonimato total.
5. **RN-005 (Moderación):** La eliminación en cascada requiere la presencia y validación del header `X-Role: Moderador` (simulado según D-03).

## 3. Procedimiento Operativo Paso a Paso

### Paso 1: Validación de Dominio en Backend (D-02)
Toda validación de longitud, autor y contenido debe ejecutarse en `src/services/comentarios.service.js` antes de interactuar con la base de datos, sin confiar en chequeos del frontend.

### Paso 2: Verificación de Jerarquía Reflexiva (D-01)
Al crear una respuesta:
* Consultar la tabla `comentarios` por el `id` recibido como padre.
* Si el registro no existe $\rightarrow$ Error: *Comentario padre no encontrado*.
* Si el registro tiene `parent_id !== null` $\rightarrow$ Error: *No se permite responder a una respuesta (RN-003)*.
* Si es válido $\rightarrow$ Persistir asignando `parent_id` correspondiente.

### Paso 3: Ejecución de Pruebas Automatizadas
Tras cualquier cambio en el servicio o la base de datos, correr la suite de pruebas:
```bash
node tests/test_respuestas.js
```
**Criterio de éxito:** Las 6 pruebas deben finalizar con salida en verde (`EXIT 0`) sin dejar datos residuales en memoria o base de prueba.

### Paso 4: Registro y Trazabilidad
Documentar cualquier brecha o desvío encontrado citando el identificador exacto de la spec (`RN-xx` o `D-xx`) y respetando el principio de menor privilegio en el acceso a datos.
