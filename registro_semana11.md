# Registro Técnico — Semana 11: Calidad e Integridad

**Proyecto:** App de Comentarios (`carusoadrianbruno/app-comentarios`)  
**Fecha:** 2026-12-02  
**Rama de trabajo:** `feat/semana11-calidad-integridad`  
**Repositorio GitHub:** `https://github.com/carusoadrianbruno/app-comentarios` (visibilidad actual: `private`)  
**Base de datos remota (Supabase):** `ycwswwbsqyhycrrhcjiz` (`ACTIVE_HEALTHY`, región `sa-east-1`, PostgreSQL `17.11.0.011`)  
**Memoria Engram:** `engram 3.7.2`, proyecto `app-comentarios` (IDs `#1`–`#5`)

---

## 1. Auditoría de coherencia sobre la propuesta S11 vs. proyecto real

Al auditar el borrador inicial contra el estado efectivo del repositorio y las restricciones constitucionales (C-04, C-05, C-13, C-21), se alinearon estos puntos clave para mantener 100 % de fidelidad sin inventar datos:

1. **Visibilidad real del repositorio:** por decisión explícita del titular (*«dejalo en privado por ahora»*), el repo se creó en modo **`private`**. Eso activó mediciones reales sobre GitHub Free:
   - `Dependabot alerts` (`vulnerability-alerts`) y `Automated security fixes`: habilitados vía API (`EXIT 0`).
   - `staging` (`29349641652`) y `production` (`29349643526`): environments creados vía API (`EXIT 0`).
   - `wait_timer=5` y `prevent_self_review=true` en `production`: devolvió **HTTP `422`** (*"Please ensure the billing plan supports the wait timer protection rule"*).
   - `code-scanning/default-setup` y job `codeql`: devolvió **HTTP `403`** (*"Code scanning is not enabled for this repository"*). Se condicionó `codeql` en `.github/workflows/ci.yml` con `if: github.event.repository.visibility == 'public'` y se ajustó `deploy-staging` para exigir éxito de `quality`, `dependencies` y `secrets` permitiendo `codeql` en `success` o `skipped`.
2. **Revisor par en `production`:** al seguir en privado sin colaborador externo asignado, se declara honestamente como **pendiente** asignar compañero/a par al pasar el repo a público pre-S12 (no se inventó usuario).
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
- **Corrida de verificación `46973178925` (tras ajuste `499b01c`):** conclusión **`success`**. Jobs en verde:
  - `Escaneo de secretos (Gitleaks)` (`143793303197`)
  - `Quality & SDD Gates (Node 24)` (`143793303532`)
  - `SCA (npm audit)` (`143793303729`)
  - `SAST (CodeQL JS)`, `Dependency Review (PR)`, `Deploy a Staging` y `Deploy a Production`: `skipped` según condiciones esperadas de rama/visibilidad.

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
