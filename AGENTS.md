# Reglas del Agente — App de Comentarios

## Invariantes de Dominio y Arquitectura (Spec is Law)
- La especificación canónica vive en `specs/001-publicar-comentarios/requirements.md` (`F-COM-001`, `F-COM-002`, `F-RES-001`, `F-MOD-001`, `RN-001..RN-005`) y `design.md` (`D-01..D-06`).
- **El backend es la única fuente de verdad:** toda validación de negocio (`RN-001..RN-005`) se ejecuta en servidor antes de persistir (`D-02`).
- **Skills canónicas (`.agent/skills/`):**
  - Para validaciones de entrada y jerarquía reflexiva (`RN-001..RN-004`), cargá `.agent/skills/validar-comentario-respuesta/SKILL.md`.
  - Para endpoints REST, listado, moderación (`X-Role: Moderador`, `D-03`) y pruebas, cargá `.agent/skills/gestion-comentarios/SKILL.md`.

## Restricciones (Alcance v1)
- No implementes login, registro ni JWT/sesiones (`Alcance v1`).
- No implementes endpoints para editar comentarios (`F-COM-001 fuera de alcance`).
- No uses caché en memoria para el listado de comentarios (`Fuera de alcance técnico`).

## Protocolo de Memoria (Engram · proyecto `app-comentarios`)
- Al iniciar: consultar memorias relevantes (`mem_context` / `mem_search`) antes de proponer cambios.
- Al decidir diseño o resolver bugs: registrar `decision` o `bugfix` (qué, por qué, causa raíz, archivo).
- Al cerrar sesión: guardar `mem_session_summary` (hecho, pendiente, próximos pasos).
- Prohibido guardar secretos o datos personales; si una memoria contradice la spec, gana la spec.
- Ante fallo de MCP de Engram, exponer el error sin conmutar a memoria personal sin confirmación.

## Comandos Autorizados
- `npm run lint` — Análisis sintáctico + reglas estáticas de seguridad (`CWE-79`, `CWE-89`, `CWE-117`) e integridad de configs.
- `npm test` — Ejecuta la suite completa (`tests/run_all.js`: respuestas 6/6, reglas 8/8, API HTTP 13/13 y UI/DOM 5/5).
- `npm run build` — Verifica artefactos requeridos y prueba de humo HTTP de `createApp()`.
- `npm run check:sdd` — Verifica cobertura trazable de requisitos en las suites ejecutadas por `tests/run_all.js`.
- `npm start` — Levanta servidor HTTP y frontend estático en `http://localhost:3000` (`data/comentarios.db`).
- `git config core.hooksPath .githooks` — Activa los hooks HITL locales (`.githooks/pre-commit.mjs`).

## Reglas de Seguridad e Integridad (Anexo A S11–S12)
- Toda consulta SQL debe ser parametrizada (`?` SQLite / `$n` PostgreSQL); prohibido concatenar entrada de usuario (`CWE-89`).
- Salida HTTP serializada como JSON; en `public/js/` renderizar únicamente con `createElement` y `textContent`, nunca `innerHTML` (`CWE-79`).
- `DELETE /api/comentarios/:id` valida `X-Role: Moderador` antes de acceder a BD y responde `403 RN-005` si falta (`CWE-639`).
- Prohibido escribir secretos, tokens, `.env*` o archivos `*.db`/`*.sqlite`/`*.pem` en código o Git (`CWE-798`).
- Mantener zero-dependency por defecto; cualquier dependencia nueva requiere verificación previa anti-slopsquatting (`LLM03`).
- Prohibido loguear texto crudo del usuario (`CWE-117`); registrar solo IDs o metadatos estructurados.
- Prohibido ejecutar migraciones DDL (`src/db/migrations/`) o modificarlas sin aprobación humana (`MIGRACION_APROBADA=1`).
- Prohibido modificar `.github/workflows/`, `.github/CODEOWNERS`, `.gitleaks.toml`, `.githooks/`, `.gitignore`, `scripts/`, `opencode.json`, `AGENTS.md`, `package.json`, `package-lock.json` o `specs/001-publicar-comentarios/requirements.md` sin pedido explícito y autorización humana (`CONTROL_HITL_APROBADO=1`, `LLM06`).
- Cada requisito activo de `requirements.md` debe estar citado y verificado en suites ejecutadas por `tests/run_all.js` (`npm run check:sdd`).
