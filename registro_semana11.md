# Registro Técnico — Semana 11: Calidad e Integridad

**Proyecto:** App de Comentarios (`carusoadrianbruno/app-comentarios`)  
**Fecha:** 2026-12-02  
**Rama de trabajo:** `feat/semana11-calidad-integridad`  
**Repositorio GitHub:** `https://github.com/carusoadrianbruno/app-comentarios` (visibilidad actual: `public`, tras transición controlada desde `private` el 2026-12-02)  
**Base de datos remota (Supabase):** `ycwswwbsqyhycrrhcjiz` (`ACTIVE_HEALTHY`, región `sa-east-1`, PostgreSQL `17.11.0.011`)  
**Memoria Engram:** `engram 3.7.2`, proyecto `app-comentarios` (IDs `#1`–`#6`)

---

## 1. Auditoría de coherencia sobre la propuesta S11 vs. proyecto real

Al auditar el borrador inicial contra el estado efectivo del repositorio y las restricciones constitucionales (C-04, C-05, C-13, C-21), se alinearon estos puntos clave para mantener 100 % de fidelidad sin inventar datos:

1. **Transición de visibilidad (`private` → `public`) y mediciones reales:** en una primera etapa se creó en `private` (dejando medidos HTTP `403` en CodeQL y HTTP `422` de plan en `production`); luego, por autorización expresa del titular, se pasó a **`PUBLIC`** con `gh repo edit`:
   - `Dependabot alerts` (`vulnerability-alerts`) y `Automated security fixes`: habilitados vía API (`EXIT 0`).
   - `staging` (`29349641652`) y `production` (`29349643526`): environments creados vía API (`EXIT 0`). Tras pasar a público se activó **`wait_timer: 5`** en `production` (`rule id: 74983649`); al enviar `prevent_self_review: true` sin revisores asignados, la API devolvió **HTTP `422`** (*"Required reviewers must have at least one reviewer to set prevent_self_review"*), por lo que ese flag queda listo para habilitarse en cuanto se asigne el usuario del compañero/a par.
   - `codeql` (`SAST (CodeQL JS)`): antes condicionado a `visibility == 'public'`, tras cambiar a público se ejecutó completo y pasó en verde (**Run `46997928446`**).
2. **Revisor par en `production`:** al no haber colaborador asignado todavía, se declara honestamente como **pendiente** asignar compañero/a par para completar `prevent_self_review` (no se inventó usuario).
3. **Node 24 y arquitectura zero-dependency:** se mantuvo `node-version: '24'`, se generó `package-lock.json` sin dependencias para habilitar `npm ci`, cache npm y `npm audit --audit-level=high`, y se crearon scripts propios sin dependencias en `scripts/lint.mjs`, `scripts/verify_build.mjs` y `scripts/check_sdd.mjs`.
4. **Cobertura SDD 9/9:** se agregó la cita faltante `F-COM-001` en `tests/test_api.js` (sin tocar `tests/test_respuestas.js`, que permanece 6/6 intacto) logrando **9/9** requisitos de `specs/001-publicar-comentarios/requirements.md` citados y verificados en `tests/`.
5. **Regla C-05 (Git):** se pusheó únicamente la rama `feat/semana11-calidad-integridad`. La rama `main` se integra en local con `--no-ff` tras finalizar auditorías y queda lista para que el titular ejecute `git push -u origin main`.

---

## 2. Evidencia medida en ejecución `[MEDIDO]`

### 2.1. Controles locales e implementación (`feat/semana11-calidad-integridad`)
- `npm ci` + `npm audit --audit-level=high` → `0 vulnerabilities`, `EXIT 0`.
- `npm run lint` (`scripts/lint.mjs`) → `16 archivos verificados`, cero `.innerHTML`, cero logs de texto crudo.
- `npm test` (`tests/run_all.js`) → `27/27` en verde (`test_respuestas.js` 6/6 intacto + `test_reglas.js` 8/8 + `test_api.js` 13/13), `EXIT 0`.
- `npm run build` (`scripts/verify_build.mjs`) → 6 artefactos clave + `createApp()` verificados, `EXIT 0`.
- `npm run check:sdd` (`scripts/check_sdd.mjs`) → `9/9` IDs (`F-COM-001`, `F-COM-002`, `F-MOD-001`, `F-RES-001`, `RN-001..RN-005`) cubiertos, `EXIT 0`.
- `AGENTS.md` ampliado con las 9 reglas de seguridad del Anexo A (`CWE-89`, `CWE-79`, `CWE-639`, `CWE-798`, `LLM03`, `CWE-117`, DDL `MIGRACION_APROBADA=1`, `LLM06`, trazabilidad SDD).
- `.github/CODEOWNERS` y `.gitleaks.toml` creados y probados en CI; `.githooks/pre-commit.mjs` ajustado con lookahead determinístico para admitir expresiones `${{ secrets.* }}` sin permitir claves literales.

### 2.2. GitHub Actions (`carusoadrianbruno/app-comentarios`)
- **Corrida inicial `46972218901`:** `Quality & SDD Gates (Node 24)`, `SCA (npm audit)` y `Escaneo de secretos (Gitleaks)` en `success`; `SAST (CodeQL JS)` falló con `Resource not accessible by integration` al no estar Code Scanning habilitado en privado Free.
- **Corridas en privado tras ajuste (`46973178925` y `46976717759`, commit `0fa008a`):** conclusión **`success`**. Jobs en verde:
  - `Escaneo de secretos (Gitleaks)` (`143806160199`)
  - `Quality & SDD Gates (Node 24)` (`143806160734`)
  - `SCA (npm audit)` (`143806160983`)
  - `SAST (CodeQL JS)`, `Dependency Review (PR)`, `Deploy a Staging` y `Deploy a Production`: `skipped` según condiciones esperadas de rama/visibilidad privada.
- **Corrida en repositorio `PUBLIC` (`46997928446`, `workflow_dispatch` sobre `0fa008a`):** conclusión **`success`**, con los **4 jobs automáticos en verde**:
  - `SCA (npm audit)` (`143882313779`) → **`success`**
  - `Quality & SDD Gates (Node 24)` (`143882314192`) → **`success`**
  - `SAST (CodeQL JS)` (`143882314285`) → **`success`**
  - `Escaneo de secretos (Gitleaks)` (`143882314474`) → **`success`**
  - `Dependency Review (PR)` (`143882316226`), `Deploy a Staging` (`143882935349`) y `Deploy a Production (Approval Gate)` (`143882936297`) → `skipped` (no es PR ni `push` a `main`).
- **Estado medido de `environments/production` (`id: 29349643526`):** `wait_timer: 5` activo (`rule id: 74983649`); `prevent_self_review: true` devolvió HTTP `422` por requerir al menos un revisor asignado.

### 2.3. Supabase PostgreSQL (`ycwswwbsqyhycrrhcjiz`)
- Restaurado de `INACTIVE` a `ACTIVE_HEALTHY` vía MCP (`supabase:restore_project`).
- Verificación previa: `0` filas en `public.comentarios`, `0` inválidas, confirmando las 3 brechas de S7.
- Migración aplicada vía `supabase:apply_migration`: versión **`20261202211143`** (`s7_brechas_comentarios`, reflejada en `src/db/migrations/001_s7_brechas_postgres.sql`).
- Estado post-migración medido en [`docs/evidencia-supabase-s11.md`](docs/evidencia-supabase-s11.md): `parent_id` con FK `ON DELETE CASCADE` (`comentarios_parent_id_fkey`), constraint `comentarios_contenido_chk` (`CHECK (char_length(trim(contenido)) > 0 AND char_length(trim(contenido)) <= 500)`), `fecha` `timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())` e índices `idx_comentarios_parent` y `idx_comentarios_fecha_id`.

---

## 3. Archivos entregables listos para subir

- [`pipeline_calidad_semana11_Adrian_Bruno_Caruso.md`](pipeline_calidad_semana11_Adrian_Bruno_Caruso.md) — Export Markdown idéntico a la salida del Taller de Semana 11 (con YAML y mediciones reales).
- [`pipeline_calidad_semana11_Adrian_Bruno_Caruso.txt`](pipeline_calidad_semana11_Adrian_Bruno_Caruso.txt) — Export texto plano UTF-8 con BOM idéntico al botón *Descargar archivo .txt*.
- Si se carga manualmente en el formulario web de RedCoatic (`S11 Semana 11 · Taller de Pipeline de Calidad.html`), utilizar los bloques de `pipeline_calidad_semana11_Adrian_Bruno_Caruso.md` recordando seleccionar Visibilidad **`Privado`** (o **`Público`** luego de cambiar la visibilidad en GitHub y completar el handle real del compañero/a par en `production`).

---

## 4. Auditoría integral de cierre S12 (`2026-12-03`) `[MEDIDO]`

1. **Alineación unipersonal real:** Se deja constancia de que Adrian Bruno Caruso trabaja de forma individual sin revisor par externo (`required_approving_review_count: 0`, `prevent_self_review: false` en `production` con `@carusoadrianbruno` como revisor explícito y `wait_timer: 5`).
2. **Despliegue inicial previo en `main` (`0435e66`):** Run `47000829385` ejecutó `deploy-staging` (`143893151158`) y `deploy-production` (`143893207072`). Posteriormente, en S12 se restringieron `staging` y `production` a rama `main` (`custom_branch_policies`), se activaron `secret_scanning` + `secret_scanning_push_protection` y se actualizó Ruleset `appcomentarios` (`28617446`) sobre `~DEFAULT_BRANCH`.
3. **Remediación integral (`fix/auditoria-integral-s12`):**
   - Exclusión definitiva de `TAREAS - RECURSOS/` del repositorio remoto (`git rm -r --cached` + `.gitignore` + `.githooks/pre-commit.mjs`), cerrando alertas CodeQL `#3`–`#6` y manteniendo el material ordenado solo en local.
   - `STATIC_ROUTES` allowlist en `src/server.js` + CSP estricto, cerrando las alertas CodeQL `js/path-injection` `#1` y `#2` (`results_count: 0` verificado en PR `#2`).
   - Suite DOM/UI zero-dependency (`tests/test_ui_dom.js`, `5/5`, total `32/32`), OpenCode V1 (`permission`), consolidación `.agent/skills/`, migración Supabase `002` (`20261203192942`) y `specs/` sincronizadas.
4. **Evidencia de PRs sobre GitHub `PUBLIC`:**
   - **PR de falla controlada `#1` (`test/s12-falla-controlada-pr` → `main`):** Run `47189936109` rechazado en `Quality & SDD Gates` (`mergeStateStatus: "BLOCKED"`), cerrado sin merge.
   - **PR limpio `#2` (`fix/auditoria-integral-s12` → `main`):** Run `47190352515` (`Quality & SDD Gates`, `CodeQL`, `SCA`, `Gitleaks`, `Dependency Review` todos en `SUCCESS`; `mergeStateStatus: "CLEAN"`).

