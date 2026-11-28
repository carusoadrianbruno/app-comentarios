# Plan de Orquestación — Semana 9
**Actividad:** Sistemas multi-agente · Git Worktrees  
**Proyecto:** App de Comentarios  
**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  

---

## PARTE 1: Guía para completar el formulario en la web (Campo por campo)

Copiá y pegá cada uno de estos bloques directamente en los casilleros de la página de entrega (`S9 Actividad Áulica · Semana 9 — Plan de Orquestación.html`):

### 00. Datos
* **Nombre y apellido (`f_estudiante`):** *(Completalo vos con tu nombre)*
* **Fecha (`f_fecha`):** `28/11/2026`

---

### 01. La tarea y los dos frentes
* **Tarea elegida (`f_tarea`):**
```text
Implementación concurrente de la funcionalidad de respuestas anidadas (F-RES-001) dividida en dos frentes desacoplados: Worker A desarrolla la interfaz de usuario y el formulario de respuesta en el cliente, mientras que Worker B implementa la lógica de dominio, validaciones de seguridad y persistencia relacional en el backend.
```

* **IDs de la spec involucrados (`f_ids`):**
```text
F-RES-001 (Responder a un comentario: CA-1 camino feliz de anidamiento visual, CA-2 bloqueo de botón responder en respuestas), RN-001 (longitud máxima de 500 caracteres), RN-002 (contenido no vacío ni solo espacios), RN-003 (soporte estricto de un solo nivel de anidamiento mediante parent_id), RN-004 (autor obligatorio, sin anonimato total), D-01 (tabla relacional reflexiva con parent_id nulo para principales), D-02 (validaciones de dominio ejecutadas obligatoriamente en backend).
```

---

### 02. Prueba de independencia
* **1. ¿El worker B necesita leer el resultado a medio hacer del worker A? (`ind_q1`):**  
  Seleccionar: `No: no hay dependencia secuencial`
* **2. ¿Los dos workers comparten un archivo o un contrato crítico? (`ind_q2`):**  
  Seleccionar: `No: tocan archivos e interfaces distintos`
* **3. ¿Cada worker tiene una salida verificable por separado? (`ind_q3`):**  
  Seleccionar: `Sí: cada uno tiene su propio criterio de listo`

* **Justificá la independencia (`f_independencia`):**
```text
Los frentes son estrictamente independientes a nivel de archivos y de ejecución:
1. Árboles de archivos disjuntos: Worker A opera exclusivamente en la capa de presentación (public/index.html, public/js/app.js y public/css/estilos.css). Worker B opera exclusivamente en la capa de servicios y persistencia (src/services/comentarios.service.js, src/api/comentarios.controller.js y tests/test_respuestas.js). Ningún worker lee ni modifica archivos asignados al otro.
2. Desacoplamiento por pre-contrato HTTP: Ambos workers comparten un contrato de interfaz JSON inmutable definido antes de iniciar la orquestación (POST /api/comentarios enviando autor, contenido y parent_id). Worker A simula las respuestas del servidor para maquetar y validar estados de UI, mientras Worker B implementa y valida las respuestas HTTP reales con su suite automatizada.
3. Distinción metodológica: Existe independencia total de archivos durante el desarrollo en worktrees aislados. La única dependencia es de verificación final durante la prueba de humo de integración, donde el frontend consumirá el backend ya integrado y probado en main.
```

---

### 03. Workers, ramas y worktrees
*(Verificá que haya 2 tarjetas de worker cargadas)*

#### 🔹 Worker 1
* **Nombre del worker (`wk-nombre`):** `frontend-worker`
* **Rol / especialidad (`wk-rol`):** `Desarrollo de interfaz de usuario, formulario de respuestas y renderizado anidado`
* **Rama (`wk-rama`):** `feature/respuestas-ui`
* **Worktree (ruta) (`wk-worktree`):** `../frontend-worker`
* **Alcance (archivos / módulos / IDs) (`wk-alcance`):**
```text
Archivos: public/index.html, public/js/app.js, public/css/estilos.css. IDs de spec: F-RES-001 (CA-1 y CA-2). Prohibido modificar archivos dentro de src/ o tests/.
```
* **Criterio de listo (`wk-criterio`):**
```text
El formulario de respuesta se renderiza debajo del comentario padre; envía el payload JSON { autor, contenido, parent_id }; renderiza la nueva respuesta visualmente anidada al recibir HTTP 201 (CA-1); muestra los mensajes de error de validación ante HTTP 400; y oculta el botón "Responder" en las respuestas existentes cumpliendo CA-2 y RN-003. Verificado con servidor local y comprobando que git diff --stat main...feature/respuestas-ui solo toque archivos en public/.
```
* **Detenerse si… (`wk-detener`):**
```text
Se detecta que el payload requiere campos adicionales no previstos en el contrato; si se requiere modificar endpoints o lógica de negocio del backend; o si surgen ambigüedades sobre cómo renderizar estados de error que no estén especificadas en design.md.
```

#### 🔹 Worker 2
* **Nombre del worker (`wk-nombre`):** `backend-worker`
* **Rol / especialidad (`wk-rol`):** `Lógica de dominio, validaciones de seguridad y servicio de persistencia reflexiva`
* **Rama (`wk-rama`):** `feature/seguridad-validacion`
* **Worktree (ruta) (`wk-worktree`):** `../backend-worker`
* **Alcance (archivos / módulos / IDs) (`wk-alcance`):**
```text
Archivos: src/services/comentarios.service.js, src/api/comentarios.controller.js, tests/test_respuestas.js. IDs de spec: RN-001, RN-002, RN-003, RN-004, D-01, D-02. Prohibido tocar la carpeta public/ o archivos de cliente.
```
* **Criterio de listo (`wk-criterio`):**
```text
Implementación completa de las validaciones en backend ejecutando la suite automatizada node tests/test_respuestas.js con 6/6 pruebas aprobadas (código de salida 0): rechazo de autor ausente (RN-004), rechazo de contenido vacío o con solo espacios (RN-002), rechazo de longitud > 500 caracteres (RN-001) y rechazo estricto de segundo nivel de anidamiento (RN-003 / CA-2). Verificado mediante git diff --stat main...feature/seguridad-validacion confirmando impacto exclusivo en src/ y tests/.
```
* **Detenerse si… (`wk-detener`):**
```text
Se propone relajar las reglas de negocio de la spec; si se requiere modificar el motor o esquema de base de datos fuera de D-01; o si se detecta la necesidad de ejecutar comandos destructivos o migraciones DDL sin aprobación humana previa (C-02).
```

---

### 04. Punto de integración y riesgos
* **Plan de integración (`f_integracion`):**
```text
1. Pre-contrato de API acordado:
   - Endpoint: POST /api/comentarios
   - Payload: { "autor": string, "contenido": string, "parent_id": number | null }
   - Respuestas: 201 Created { success: true, data: { id, autor, contenido, fecha, parent_id } }; 400 Bad Request { success: false, error: { code, message } }; 404 Not Found { success: false, error: { code: "F-RES-001", message: "El comentario padre no existe." } }.
2. Gates por worker antes de mergear:
   - Worker B: ejecuta node tests/test_respuestas.js (EXIT 0) y git diff --stat main...feature/seguridad-validacion.
   - Worker A: valida renderizado de componentes y git diff --stat main...feature/respuestas-ui.
3. Orden de integración supervisada (HITL):
   a. Se mergea primero Worker B a main:
      git checkout main && git merge --no-ff feature/seguridad-validacion -m "merge: integra seguridad y persistencia de respuestas (Worker B)"
   b. Se corre gate de regresión en main (node tests/test_respuestas.js).
   c. Se mergea Worker A a main:
      git merge --no-ff feature/respuestas-ui -m "merge: integra interfaz y formulario de respuestas anidadas (Worker A)"
   d. Prueba de humo E2E: en navegador se crea un comentario principal y se publica una respuesta anidada verificando la ausencia del botón responder en el hijo.
4. Desmonte y limpieza de worktrees:
   git worktree remove ../frontend-worker && git worktree remove ../backend-worker && git worktree prune && git worktree list
```

* **Riesgos y decisiones implícitas que podrían chocar (`f_riesgos`):**
```text
1. Discrepancia en nomenclatura de campos (ej. que Frontend envíe "texto" o "mensaje" en lugar de "contenido", o "padre_id" en lugar de "parent_id"). Mitigado por el pre-contrato JSON explícito.
2. Manejo de códigos y sobres de error HTTP (ej. que Frontend espere un string plano en response.error mientras Backend retorna un objeto estructurado { code, message }).
3. Formato y zona horaria de timestamps (Backend emite ISO 8601 UTC; Frontend debe formatear la hora local del usuario sin asumir desplazamientos fijos).
4. Protocolo ante incompatibilidad durante el merge: Si en la integración se detecta un desvío de supuestos, la regla innegociable es DETENER el merge de inmediato. No se emparcha en el commit de merge. Se acude a la spec ancla (requirements.md / design.md), se identifica qué worker violó el contrato, se le ordena corregir en su rama aislada, se repiten sus quality gates y recién tras validar se retoma el merge a main.
```

---

### 05. Cierre — Síntesis final
* **Síntesis final (`f_sintesis`):**
```text
Lo más complejo y formativo fue diseñar los contratos de tarea y el pre-contrato de interfaz antes de abrir los frentes de trabajo. Mientras que la prueba de independencia de archivos se resuelve de manera mecánica dividiendo el árbol de directorios (public/ para interfaz vs src/ y tests/ para backend), aislar archivos no aísla decisiones. Como advierten Anthropic y Cognition (2026), dos agentes pueden no tener un solo conflicto de merge en Git y, sin embargo, producir un sistema completamente roto si asumen nombres de propiedades distintos, formatos de error dispares o criterios no coordinados sobre el trim() o los códigos HTTP.

El valor de Git Worktrees radica en brindar una superficie de trabajo limpia y auditable: cada worker tiene su propio índice de Git y commitea sin ensuciar el historial del otro. Pero la verdadera arquitectura reside en los Quality Gates: fijar el contrato de datos de antemano, exigir verificación con pruebas automatizadas (node tests/test_respuestas.js), validar el alcance estricto mediante git diff --stat y mantener al humano en el circuito (HITL) para supervisar el merge secuencial y la limpieza con git worktree remove. El paralelismo multi-agente no es una técnica para "ir más rápido", sino una disciplina de desacoplamiento e integración continua.
```

---

## PARTE 2: Documento Markdown generado (Formato exportación del simulador)

# Plan de orquestación — Semana 9

**Actividad:** Sistemas multi-agente · Git Worktrees  
**Estudiante:**   
**Fecha:** 28/11/2026

## 1. Tarea y frentes

**Tarea:** Implementación concurrente de la funcionalidad de respuestas anidadas (F-RES-001) dividida en dos frentes desacoplados: Worker A desarrolla la interfaz de usuario y el formulario de respuesta en el cliente, mientras que Worker B implementa la lógica de dominio, validaciones de seguridad y persistencia relacional en el backend.

**IDs de la spec:** F-RES-001 (Responder a un comentario: CA-1 camino feliz de anidamiento visual, CA-2 bloqueo de botón responder en respuestas), RN-001 (longitud máxima de 500 caracteres), RN-002 (contenido no vacío ni solo espacios), RN-003 (soporte estricto de un solo nivel de anidamiento mediante parent_id), RN-004 (autor obligatorio, sin anonimato total), D-01 (tabla relacional reflexiva con parent_id nulo para principales), D-02 (validaciones de dominio ejecutadas obligatoriamente en backend).

## 2. Prueba de independencia

| Pregunta | Respuesta |
|---|---|
| ¿B necesita el resultado parcial de A? | No |
| ¿Comparten archivo o contrato crítico? | No |
| ¿Cada worker tiene salida verificable? | Sí |

**Justificación:** Los frentes son estrictamente independientes a nivel de archivos y de ejecución: 1) Árboles de archivos disjuntos: Worker A opera exclusivamente en public/ (index.html, js/app.js, css/estilos.css) y Worker B en src/ (services/comentarios.service.js, api/comentarios.controller.js) y tests/test_respuestas.js. Ninguno toca archivos del otro. 2) Desacoplamiento por pre-contrato HTTP: Ambos workers comparten un contrato JSON inmutable acordado previamente (POST /api/comentarios enviando autor, contenido y parent_id). Worker A simula respuestas para validar UI y Worker B valida respuestas reales con su suite automatizada. 3) Distinción metodológica: Hay independencia total de archivos durante el trabajo en worktrees aislados; la única dependencia es de verificación final durante la prueba de humo de integración, donde el frontend consumirá el backend ya integrado y probado en main.

## 3. Workers, ramas y worktrees

### Worker 1: frontend-worker

- **Rol:** Desarrollo de interfaz de usuario, formulario de respuestas y renderizado anidado
- **Rama:** `feature/respuestas-ui`
- **Worktree:** `../frontend-worker`
- **Alcance:** Archivos: public/index.html, public/js/app.js, public/css/estilos.css. IDs de spec: F-RES-001 (CA-1 y CA-2). Prohibido modificar archivos dentro de src/ o tests/.
- **Criterio de listo:** El formulario de respuesta se renderiza debajo del comentario padre; envía el payload JSON { autor, contenido, parent_id }; renderiza la nueva respuesta visualmente anidada al recibir HTTP 201 (CA-1); muestra los mensajes de error de validación ante HTTP 400; y oculta el botón "Responder" en las respuestas existentes cumpliendo CA-2 y RN-003. Verificado con servidor local y comprobando que git diff --stat main...feature/respuestas-ui solo toque archivos en public/.
- **Detenerse si:** Se detecta que el payload requiere campos adicionales no previstos en el contrato; si se requiere modificar endpoints o lógica de negocio del backend; o si surgen ambigüedades sobre cómo renderizar estados de error que no estén especificadas en design.md.

### Worker 2: backend-worker

- **Rol:** Lógica de dominio, validaciones de seguridad y servicio de persistencia reflexiva
- **Rama:** `feature/seguridad-validacion`
- **Worktree:** `../backend-worker`
- **Alcance:** Archivos: src/services/comentarios.service.js, src/api/comentarios.controller.js, tests/test_respuestas.js. IDs de spec: RN-001, RN-002, RN-003, RN-004, D-01, D-02. Prohibido tocar la carpeta public/ o archivos de cliente.
- **Criterio de listo:** Implementación completa de las validaciones en backend ejecutando la suite automatizada node tests/test_respuestas.js con 6/6 pruebas aprobadas (código de salida 0): rechazo de autor ausente (RN-004), rechazo de contenido vacío o con solo espacios (RN-002), rechazo de longitud > 500 caracteres (RN-001) y rechazo estricto de segundo nivel de anidamiento (RN-003 / CA-2). Verificado mediante git diff --stat main...feature/seguridad-validacion confirmando impacto exclusivo en src/ y tests/.
- **Detenerse si:** Se propone relajar las reglas de negocio de la spec; si se requiere modificar el motor o esquema de base de datos fuera de D-01; o si se detecta la necesidad de ejecutar comandos destructivos o migraciones DDL sin aprobación humana previa (C-02).

## 4. Integración y riesgos

**Plan de integración:** 1. Pre-contrato de API acordado: POST /api/comentarios recibiendo { autor, contenido, parent_id } y respondiendo 201 Created o 400 Bad Request con sobre estructurado { success, data?, error? }. 2. Gates por worker antes de mergear: Worker B corre node tests/test_respuestas.js (EXIT 0) y git diff --stat; Worker A verifica UI y git diff --stat. 3. Orden de integración supervisada (HITL): Se mergea primero Worker B a main (git checkout main && git merge --no-ff feature/seguridad-validacion), se verifica la suite de regresión en main, y luego se mergea Worker A (git merge --no-ff feature/respuestas-ui). Se corre la prueba de humo E2E verificando creación y anidamiento sin botón responder en hijos. 4. Desmonte y limpieza de worktrees: git worktree remove ../frontend-worker && git worktree remove ../backend-worker && git worktree prune && git worktree list.

**Riesgos y decisiones implícitas:** 1. Discrepancia en nomenclatura de campos (ej. 'texto' vs 'contenido', 'padre_id' vs 'parent_id'), mitigada por el pre-contrato JSON explícito. 2. Formato de sobres de error HTTP entre cliente y servidor. 3. Formato y zona horaria de timestamps (UTC ISO 8601 vs hora local formateada en cliente). 4. Protocolo ante incompatibilidad durante el merge: DETENER el merge de inmediato; no emparchar en caliente; contrastar contra requirements.md y design.md; hacer corregir al worker desviado en su rama; pasar quality gates y recién reanudar el merge.

## 5. Cierre — síntesis final

Lo más complejo y formativo fue diseñar los contratos de tarea y el pre-contrato de interfaz antes de abrir los frentes de trabajo. Mientras que la prueba de independencia de archivos se resuelve de manera mecánica dividiendo el árbol de directorios (public/ para interfaz vs src/ y tests/ para backend), aislar archivos no aísla decisiones. Como advierten Anthropic y Cognition (2026), dos agentes pueden no tener un solo conflicto de merge en Git y, sin embargo, producir un sistema completamente roto si asumen nombres de propiedades distintos, formatos de error dispares o criterios no coordinados sobre el trim() o los códigos HTTP.

El valor de Git Worktrees radica en brindar una superficie de trabajo limpia y auditable: cada worker tiene su propio índice de Git y commitea sin ensuciar el historial del otro. Pero la verdadera arquitectura reside en los Quality Gates: fijar el contrato de datos de antemano, exigir verificación con pruebas automatizadas (node tests/test_respuestas.js), validar el alcance estricto mediante git diff --stat y mantener al humano en el circuito (HITL) para supervisar el merge secuencial y la limpieza con git worktree remove. El paralelismo multi-agente no es una técnica para "ir más rápido", sino una disciplina de desacoplamiento e integración continua.

---

Generado el 28/11/2026, 08:35:00  
> El plan es un documento de diseño: no reemplaza la ejecución real de los worktrees.
