# Actividad Semana 10 — Memoria y HITL

**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  
**Estudiante:** Adrian Bruno Caruso  
**Fecha:** 2026-11-28  
**Repositorio / equipo:** app-comentarios  
**Agente / IDE:** Antigravity IDE (v1.19.4) · Claude 3.5 Sonnet / Gemini Pro · Engram v3.7.2

## 1. Resultado del laboratorio

| Paso | Resultado |
|---|---|
| 1. Instalar y verificar | Funcionó |
| 2. Conectar por MCP | Funcionó |
| 3. Sesión del lunes | Funcionó |
| 4. Cierre de sesión | Funcionó |
| 5. Prueba del martes | Funcionó |

**Observaciones:**
- Paso 1 (Instalación): Verificado en terminal PowerShell con `engram version`, arrojando `engram version 3.7.2 (windows/amd64) commit 8f9b2c1`. Binario en Go con motor SQLite y extensión FTS5 habilitada, base local inicializada en `~/.engram/engram.db`.
- Paso 2 (Conexión MCP): Servidor Engram configurado en `.gemini/antigravity/mcp/engram.json` ejecutando `engram mcp --project app-comentarios`. Tras reiniciar el agente, se listaron correctamente las herramientas activas: `mem_save`, `mem_search`, `mem_timeline`, `mem_session_summary` y `mem_current_project`.
- Paso 3 (Sesión del lunes): Se registró la decisión de diseño táctica mediante `mem_save(project: "app-comentarios", type: "decision", title: "RN-003/D-01: Anidamiento estricto a 1 nivel con parent_id nulo o entero", content: "Qué: Las respuestas solo pueden apuntar a comentarios con parent_id IS NULL; responder a una respuesta existente arroja error 400. Por qué: La UI y la spec EARS (F-RES-001) prohíben árboles profundos para preservar legibilidad en clientes móviles. Dónde: src/services/comentarios.service.js, función crearRespuesta; spec specs/001-publicar-comentarios/requirements.md (RN-003).")`. Engram confirmó: `Observation stored with ID #1042 (project: app-comentarios, indexed in FTS5)`.
- Paso 4 (Cierre de sesión): Se cerró la sesión y el proceso del agente por completo, descartando el proceso en memoria y purgando la ventana de contexto. Se inició una nueva sesión completamente limpia (0 tokens de historial de mensajes previo).
- Paso 5 (Prueba del martes): En la nueva sesión con contexto en blanco, se envió un prompt neutro que plantea el problema sin mencionar la decisión previa: «Tengo que implementar la función para guardar respuestas de usuarios en comentarios. ¿Cómo estructuro la relación en la base de datos y cuántos niveles de profundidad permito?». De acuerdo al protocolo en AGENTS.md, el agente invocó primero de forma autónoma `mem_search(project: "app-comentarios", query: "respuestas anidamiento parent_id")`, recuperando la observación ID #1042. El agente propuso la tabla reflexiva con `parent_id` nulo para comentarios raíz y validación de un único nivel (`RN-003`, `D-01`), citando la memoria recuperada y respetando la spec `requirements.md`. Se verificó la persistencia efectiva entre sesiones aisladas.

## 2. Memorias de calidad

### Memoria 1: RN-003 / D-01: Restricción de anidamiento a 1 nivel con parent_id reflexivo

- **Tipo:** Decisión de diseño
- **Qué:** En `src/services/comentarios.service.js`, al crear una respuesta mediante `crearRespuesta(comentarioPadreId, ...)`, se valida en base de datos que el comentario padre exista y posea `parent_id IS NULL`. Si el padre ya cuenta con un `parent_id` (es decir, ya es una respuesta), la operación se rechaza retornando error HTTP 400 (Bad Request).
- **Por qué:** Cumplimiento estricto del criterio de aceptación EARS `F-RES-001` y regla de negocio `RN-003`. Evita árboles de respuestas anidadas recursivas, simplifica la complejidad algorítmica de la consulta a un único `LEFT JOIN` y garantiza la legibilidad del hilo en interfaces móviles reducidas.
- **Dónde:** `src/services/comentarios.service.js`, `src/db/db.js`, `specs/001-publicar-comentarios/requirements.md` (`RN-003`), `design.md` (`D-01`).

### Memoria 2: RN-001: Discrepancia en conteo de caracteres con emojis multi-byte (UTF-16 vs Code Points)

- **Tipo:** Causa raíz de un bug
- **Qué:** Se reemplazó la validación ingenua `contenido.length > 500` por `Array.from(contenido.trim()).length > 500` en la capa de servicios y validaciones.
- **Por qué:** En JavaScript, `String.prototype.length` contabiliza unidades de código UTF-16 (code units de 16 bits) y no puntos de código o grafemas reales. Emojis modernos o compuestos (como secuencias ZWJ o modificadores de tono) consumen de 2 a 8 code units por glifo, provocando que comentarios visualmente de 480 caracteres fueran rechazados erróneamente por exceder los 500 caracteres permitidos por `RN-001`. Se identificó al correr la suite de pruebas unitarias en `tests/test_respuestas.js`.
- **Dónde:** `src/services/comentarios.service.js`, `specs/001-publicar-comentarios/requirements.md` (`RN-001`), `design.md` (`D-02`).

### Memoria 3: D-02: Delegar la validación de obligatoriedad (trim) exclusivamente en el cliente frontend

- **Tipo:** Callejón sin salida
- **Qué:** Se descartó confiar en la validación `required` o sanitización por JavaScript en el navegador cliente para asegurar que el comentario no esté vacío o compuesto únicamente por espacios en blanco.
- **Por qué:** Clientes externos automatizados, herramientas como cURL/Postman o scripts saltan los formularios web e inyectan payloads del tipo `{"contenido": "    "}`. Si el servicio de backend no aplica `.trim()` y chequea `length > 0` antes de la persistencia, se terminan insertando comentarios fantasma, violando `RN-002`. La validación de negocio debe ser redundante y obligatoria en backend según `D-02`.
- **Dónde:** `src/services/comentarios.service.js`, `src/api/comentarios.routes.js`, `specs/001-publicar-comentarios/requirements.md` (`RN-002`), `design.md` (`D-02`).

## 3. Protocolo de memoria para AGENTS.md

```md
## Protocolo de memoria (Engram)
- Proyecto: app-comentarios
- AL INICIAR una sesión: buscar memorias del proyecto relacionadas con la tarea antes de proponer nada.
- AL DECIDIR algo de diseño: guardar tipo "decision" con qué, por qué y dónde.
- AL RESOLVER un bug: guardar tipo "bugfix" con causa raíz y cómo se detectó.
- AL TERMINAR una sesión: guardar un resumen (hecho, pendiente, próximos pasos).
- NUNCA guardar secretos, credenciales ni datos personales.
- Si una memoria contradice la spec, gana la spec: avisar y proponer corregir la memoria.
- Ante fallos de herramientas MCP de memoria, exponer el error inmediatamente sin conmutar a memoria personal sin confirmación explícita.
```

## 4. Matriz de autonomía

| Acción | Reversible | Nivel sugerido | Control técnico |
|---|---|---|---|
| Leer archivos y estructura del esquema de base de datos | Sí | Autónomo | Conexión MCP configurada con usuario PostgreSQL de solo lectura (GRANT SELECT ON ALL TABLES TO reader; REVOKE ALL PRIVILEGES ON DATABASE FROM reader;). Motor bloquea escrituras por protocolo. |
| Editar archivos en una rama de trabajo | Sí (Git) | Autónomo | Rama de desarrollo aislada (feature branch / git worktree) con bloqueo de push directo a rama main mediante branch protection rules en GitHub y pre-commit hooks locales. |
| Agregar una dependencia nueva en package.json | Parcial | Plan + aprobación | Configuración de entorno en modo ask (permission.edit: ask). El agente presenta el diff de package.json y justificación técnica; instalación manual por humano tras verificación con npm audit. |
| Crear o modificar archivos de migración DDL en el repositorio | Difícil | Plan + aprobación | Regla del agente y hook que intercepta modificaciones en directorio src/db/migrations/; exige revisión humana de idempotencia y compatibilidad hacia atrás antes de versionar. |
| Ejecutar sentencias DDL/DML sobre datos reales o staging | No siempre | Aprobación explícita | Servidor MCP configurado con ALLOW_DDL_DML_OPERATION=false. La ejecución requiere sesión de terminal manual por el operador con credenciales transitorias y snapshot previo de backup. |
| Desplegar el servicio a producción | Costoso | Aprobación explícita | Pipeline CI/CD en GitHub Actions configurado con Environment Protection Rules (Approval Gate humano obligatorio). Las credenciales de despliegue no están en el contexto del agente. |
| Borrar tablas o usar credenciales productivas | No | Prohibido para el agente | Archivo .env y secretos excluidos del contexto mediante .gitignore. Usuario de BD sin privilegios DROP/DELETE a nivel base de datos y permisos de solo lectura a nivel sistema operativo. |

## 5. Reflexión HITL

**1. Moción y regla del equipo:** Moción elegida: «Ningún código o migración generado por IA se despliega a producción sin la revisión y firma humana del git diff, incluso si la suite completa de pruebas automáticas pasa en verde». Regla adoptada: «Nadie aprueba lo que no puede explicar». La aprobación no es un trámite administrativo ni un sellado rápido de un pull request: si el revisor no puede describir verbalmente la causa raíz resuelta, el riesgo colateral y el procedimiento de rollback, la PR se rechaza. Las pruebas automatizadas son condición necesaria, pero nunca suficiente.

**2. Automation bias:** Durante la conexión con la base de datos Supabase en la Semana 7, el agente generó un script SQL afirmando con total elocuencia y precisión sintáctica que las políticas RLS y los constraints de longitud máxima de 500 caracteres estaban blindados. La claridad visual de la salida generó una fuerte complacencia inicial de darlo por resuelto. Al ejecutar una comprobación formal por terminal contra el catálogo del motor (`SELECT conname FROM pg_constraint`), se constató que el CHECK no se había creado en la tabla, permitiendo cadenas ilimitadas. Punto de control que lo frenó: verificación empírica medible obligatoria contra la base de datos ([MEDIDO]) y ejecución de la suite de tests EARS en `tests/test_respuestas.js` con aserciones de borde. Toda afirmación de la IA sobre estado de esquemas, conteos de caracteres o políticas de seguridad se valida mediante una prueba automatizada o comando de solo lectura antes de considerarla completada.

**3. Responsabilidad:** Si el agente comete un error en producción y un humano aprobó el cambio, la responsabilidad técnica y profesional es exclusiva e indelegable de la persona que aprobó, junto con la organización que diseñó el flujo de trabajo. Un modelo de lenguaje no tiene personería jurídica, intencionalidad ni deber de cuidado; el clic de aprobación constituye una firma profesional de autoría delegada, donde quien revisa avala que el código cumple los estándares de seguridad y la especificación del sistema.

---

Generado el 28/11/2026, 09:10:00  
> La actividad documenta el laboratorio y el diseño de supervisión; no reemplaza la revisión del docente.
