# Ticket S11–S12 — Calidad, Integridad y Auditoría Final

**Estado:** Auditoría integral ejecutada en rama `fix/auditoria-integral-s12` · PR `#2` en verde (`CLEAN`, `CodeQL results_count: 0`), listo para merge humano en `main` (`C-05`)  
**Responsable:** Adrian Bruno Caruso (`@carusoadrianbruno`, autor y mantenedor individual)  
**Repositorio GitHub (`PUBLIC`):** `https://github.com/carusoadrianbruno/app-comentarios` (`default_branch: main`)

---

## 1. Implementación y auditoría verificadas `[MEDIDO]`

- **Exclusión y ordenamiento de material del curso (`TAREAS - RECURSOS/`):**
  - Reorganizado localmente por semana (`00_Programa_y_Diagnostico`, `S03`–`S12`) con [`TAREAS - RECURSOS/INDICE.md`](../../TAREAS%20-%20RECURSOS/INDICE.md) y copias exactas de entregas junto a cada clase.
  - Desindexado de Git (`git rm -r --cached "TAREAS - RECURSOS/"`), agregado a [`.gitignore`](../../.gitignore) y bloqueado contra reingreso accidental en [`.githooks/pre-commit.mjs`](../../.githooks/pre-commit.mjs).
  - Archivos personales o vacíos ajenos movidos a `D:\DESCARGAS INTERNET\Archivos_Personales_Fuera_App_Comentarios`.
- **Cierre de seguridad SAST/CSP/Static Files (`src/server.js`):**
  - Reemplazada resolución dinámica `resolve(resolvedPublicDir, relativePath)` por mapa estático constante `STATIC_ROUTES` (`/`, `/index.html`, `/js/app.js`, `/css/estilos.css`), eliminando las alertas CodeQL `js/path-injection` `#1` y `#2` (junto con `#3`–`#6` al remover los HTML de recursos de Git).
  - Cabecera `Content-Security-Policy` endurecida a `default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`.
- **Scripts de calidad y hooks sin dependencias:**
  - `npm run lint` ([`scripts/lint.mjs`](../../scripts/lint.mjs)): `node --check` sobre `17` archivos JS/MJS, tokenizador que ignora comentarios conservando strings/regexes, detección multilínea de logs crudos (`CWE-117`), SQL dinámico (`CWE-89`), sinks XSS (`CWE-79`), validación JSON (`opencode.json` V1 sin `permissions` V2), CSP en `public/index.html` / `src/server.js` y control de finales LF en `.githooks/pre-commit` (`.gitattributes`).
  - `npm test` ([`tests/run_all.js`](../../tests/run_all.js)): **32/32** (`test_respuestas.js` 6/6 intacto + `test_reglas.js` 8/8 + `test_api.js` 13/13 + `test_ui_dom.js` 5/5).
  - `npm run build` ([`scripts/verify_build.mjs`](../../scripts/verify_build.mjs)): verificación de `16` artefactos críticos y prueba de humo HTTP real (`GET /` y `GET /api/comentarios` sobre puerto efímero).
  - `npm run check:sdd` ([`scripts/check_sdd.mjs`](../../scripts/check_sdd.mjs)): cobertura **9/9** con límite de palabra `\b` verificando que ningún `test_*.js` quede huérfano fuera de `tests/run_all.js`.
  - [`.gitleaks.toml`](../../.gitleaks.toml): removida exclusión amplia de `TAREAS - RECURSOS/` y acotada regla en `.githooks/pre-commit.mjs` mediante `condition = "AND"` + `regexTarget = "line"`.
  - [`.githooks/pre-commit.mjs`](../../.githooks/pre-commit.mjs): quitada autoexclusión, añadidos patrones JWT/Supabase/Bearer/`.pem`/`.key`, bloqueo de `CONTROL_HITL_APROBADO=1` (`LLM06`) y `MIGRACION_APROBADA=1`, validado con `6/6` pruebas aisladas.
- **OpenCode V1, Skills y Memoria Engram:**
  - [`opencode.json`](../../opencode.json) corregido al esquema V1 válido de `opencode 1.19.0` (`permission`, `skills.paths: [".agent/skills"]`, `instructions: ["AGENTS.md"]`); carpeta duplicada `skills/` eliminada del repo.
  - Prueba empírica `Spec > Memoria` documentada en [`docs/evidencia-engram.md`](../../docs/evidencia-engram.md).
- **Base de datos SQLite y Supabase (`ycwswwbsqyhycrrhcjiz`):**
  - `src/db/schema.sql`: añadido `CHECK(length(trim(autor)) BETWEEN 1 AND 80)` e índice `idx_comentarios_fecha_id`.
  - Migración [`002_s12_alineacion_autor_y_fecha.sql`](../../src/db/migrations/002_s12_alineacion_autor_y_fecha.sql) (`20261203192942`) aplicada en Supabase agregando `comentarios_autor_chk` y permisos mínimos `SELECT`-only para `anon` y `authenticated` (ver [`docs/evidencia-supabase-s11.md`](../../docs/evidencia-supabase-s11.md)).
- **Gobernanza y pipeline real en GitHub (`carusoadrianbruno/app-comentarios`):**
  - `secret_scanning` y `secret_scanning_push_protection` habilitados vía API.
  - Environments `staging` (`29349641652`) y `production` (`29349643526`) restringidos a rama `main`; `production` con `wait_timer: 5` y `required_reviewers: [@carusoadrianbruno]` (`prevent_self_review: false` por ser repositorio unipersonal).
  - Ruleset `appcomentarios` (`28617446`) sobre `~DEFAULT_BRANCH` exigiendo `deletion`, `non_fast_forward`, `pull_request` y los 5 status checks (`Quality & SDD Gates`, `SAST (CodeQL JS)`, `SCA (npm audit)`, `Escaneo de secretos (Gitleaks)`, `Dependency Review (PR)`).
  - **PR de falla controlada `#1` (`test/s12-falla-controlada-pr`):** Run `47189936109` rechazó `Quality & SDD Gates`, dejó `mergeStateStatus: "BLOCKED"` y fue cerrado sin mergear.
  - **PR limpio `#2` (`fix/auditoria-integral-s12`):** Run `47190352515` aprobó los 5 checks (`Quality & SDD Gates`, `CodeQL`, `SCA`, `Gitleaks`, `Dependency Review`), bajó CodeQL a **`results_count: 0`** alertas abiertas (`mergeStateStatus: "CLEAN"`).

---

## 2. Acción exclusiva del titular humano (`C-05`)

- [ ] Revisar y mergear el PR **`#2`** (`fix/auditoria-integral-s12` → `main`) en GitHub (`gh pr merge 2 --merge`) y actualizar el `main` local (`git pull origin main`). *(C-05 prohíbe al agente ejecutar push/merge directo sobre `main`.)*
- [ ] *(Opcional, destructivo)* Si deseás borrar los dos PDFs catastrales (`m`/`p Busqueda avanzada.pdf`) del historial antiguo anterior al PR `#2`, ejecutar manualmente `git filter-repo` + `git push --force` desde tu terminal local.
