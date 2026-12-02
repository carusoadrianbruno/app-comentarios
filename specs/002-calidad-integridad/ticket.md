# Ticket S11 — Calidad e Integridad (Implementado en privado · Listo para cierre público S12)

**Estado:** Implementado en rama `feat/semana11-calidad-integridad` (pendiente push humano de `main` y apertura a público para defensa S12)  
**Responsable:** Adrian Bruno Caruso  
**Repositorio GitHub creado:** `https://github.com/carusoadrianbruno/app-comentarios` (visibilidad actual: **`private`**)

---

## 1. Implementación verificada en Semana 11 `[MEDIDO]`

- **Reglas de Seguridad Anexo A en [`AGENTS.md`](../../AGENTS.md):** incorporadas las 9 reglas (`CWE-89`, `CWE-79`, `CWE-639`, `CWE-798`, `LLM03`, `CWE-117`, DDL con `MIGRACION_APROBADA=1`, `LLM06`, trazabilidad SDD).
- **Scripts de calidad sin dependencias:**
  - `npm run lint` ([`scripts/lint.mjs`](../../scripts/lint.mjs)): `node --check` sobre 16 archivos `.js`/`.mjs` + bloqueo estático de `.innerHTML` en cliente y logs de entrada cruda en backend.
  - `npm run build` ([`scripts/verify_build.mjs`](../../scripts/verify_build.mjs)): verificación de artefactos clave e instanciación de `createApp()`.
  - `npm run check:sdd` ([`scripts/check_sdd.mjs`](../../scripts/check_sdd.mjs)): cobertura **9/9** de requisitos (`RN-001..RN-005`, `F-COM-001`, `F-COM-002`, `F-RES-001`, `F-MOD-001`) en `tests/`.
  - `package-lock.json` generado para habilitar `npm ci`, cache de npm y `npm audit --audit-level=high` (`0 vulnerabilities`).
- **Gobernanza y secretos en GitHub:**
  - [`.github/CODEOWNERS`](../../.github/CODEOWNERS) protegiendo `.github/workflows/`, `src/db/migrations/`, `AGENTS.md`, `opencode.json` y `.githooks/` (`@carusoadrianbruno`).
  - [`.gitleaks.toml`](../../.gitleaks.toml) configurando Gitleaks v8 sobre todo el código activo.
  - Dependabot alerts y Automated security fixes habilitados vía API (`VULN_EXIT=0`, `SECFIX_EXIT=0`).
  - Environments `staging` (`29349641652`) y `production` (`29349643526`) creados en el repositorio.
- **Corrida real de CI ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)):**
  - Run `46973178925` (`conclusion: "success"`): `Quality & SDD Gates (Node 24)` (`143793303532`), `SCA (npm audit)` (`143793303729`) y `Escaneo de secretos (Gitleaks)` (`143793303197`) finalizaron en verde.
- **Supabase (`ycwswwbsqyhycrrhcjiz`):** restaurado a `ACTIVE_HEALTHY`; migración `s7_brechas_comentarios` (`20261202211143`) aplicada y verificada en [`docs/evidencia-supabase-s11.md`](../../docs/evidencia-supabase-s11.md).
- **Entregables de actividad S11:** `pipeline_calidad_semana11_Adrian_Bruno_Caruso.md`, `pipeline_calidad_semana11_Adrian_Bruno_Caruso.txt` y `registro_semana11.md`.

---

## 2. Pendientes explícitos condicionados a visibilidad pública / humano (pre-S12)

- [ ] **Publicar rama `main` en GitHub (`git push -u origin main`)** por cuenta del titular (C-05 prohíbe al agente pushear directo a `main`).
- [ ] **Cambiar visibilidad a pública** (o habilitar GHAS/Team) para activar sin restricciones gratuitas del plan Free:
  - **CodeQL (`codeql`)**: en privado devolvió HTTP `403` (*Code scanning is not enabled*); quedó condicionado a `github.event.repository.visibility == 'public'`.
  - **Environment `production` (`wait_timer=5`, `prevent_self_review=true`, `Required reviewers`)**: en privado devolvió HTTP `422` (*billing plan supports the wait timer protection rule*); agregar handle real del compañero/a par al abrir el repo.
  - **Branch protection en `main`**: exigir `quality`, `codeql`, `dependencies`, `secrets`, `dependency-review`, revisión de `CODEOWNERS`, `Require branch to be up to date` y bloqueo de force-push.
- [ ] **Falla controlada en PR real:** abrir PR desde rama de prueba rompiendo un check (o intentando agregar dependencia/sin test SDD), capturar rechazo del gate, corregir y documentar evidencia para defensa de Semana 12.
