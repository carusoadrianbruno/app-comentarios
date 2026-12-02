# Semana 11 · Taller de Pipeline de Calidad

**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  
**Estudiante:** Adrian Bruno Caruso  
**Repositorio:** carusoadrianbruno/app-comentarios  
**Rama principal:** main  
**Fecha:** 2/12/2026

> Lo importante se impone con mecanismos, no con pedidos en el chat.

## 1. Datos del proyecto

- **Alumno:** Adrian Bruno Caruso
- **Repositorio:** carusoadrianbruno/app-comentarios (`https://github.com/carusoadrianbruno/app-comentarios`)
- **Rama principal:** main *(pendiente `git push` humano por regla C-05; trabajo verificado en `feat/semana11-calidad-integridad`)*
- **Stack:** node *(Node.js `v24.14.0` nativo `node:http` + `node:sqlite`, cero dependencias externas de npm)*
- **Visibilidad:** público *(iniciado en `private` para medir restricciones de GitHub Free —HTTP `403` en CodeQL y HTTP `422` en reglas de environment— y pasado a `PUBLIC` el 2/12/2026 con `gh repo edit`, desbloqueando SAST CodeQL y `wait_timer` en `production`)*
- **Base de datos:** Supabase *(instancia `ycwswwbsqyhycrrhcjiz` restaurada a `ACTIVE_HEALTHY` y migrada con versión `20261202211143`; en desarrollo y CI locales corre sobre `node:sqlite` según `D-05`)*

## 2. Mapa de riesgos

| Riesgo | Dónde en la app | Control que lo detecta | Por qué lo detecta | Severidad |
|---|---|---|---|---|
| Inyección SQL (`CWE-89`) | `POST /api/comentarios` y `src/services/comentarios.service.js` (consultas SQLite `?` y migración PostgreSQL `001_s7_brechas_postgres.sql`) | SAST (CodeQL JS activo en público) + revisión de consultas parametrizadas | CodeQL rastrea el flujo de datos desde la entrada HTTP hacia sinks SQL sin parametrización `?` / `$n` | Alta |
| Control de acceso roto (`CWE-639` / bypass `RN-005`) | `DELETE /api/comentarios/:id` en `src/api/moderacion.controller.js` y `ComentariosService.eliminar()` (`X-Role: Moderador`) | Test automatizado del spec (`tests/test_reglas.js` Regla 5 y `tests/test_api.js` API 8) | Ejecuta el flujo real sin header `X-Role: Moderador` y verifica HTTP `403`, fallando si el control se omite | Alta |
| XSS (`CWE-79`) | Renderizado de autor y contenido en `public/js/app.js` (`createElement` + `textContent`) y CSP `default-src 'self'` en `src/server.js` | Regla estática en `scripts/lint.mjs` + SAST (CodeQL JS activo en público) + CSP | `lint.mjs` corta con salida distinta de `0` ante `.innerHTML`/sinks XSS; CodeQL detecta taint al DOM y CSP bloquea scripts inline | Alta |
| Secreto expuesto en código o historial (`CWE-798`) | `.env*`, `*.db`, configuración e historial Git | Hook `.githooks/pre-commit.mjs` + `.gitignore` + `gitleaks/gitleaks-action@v2` (`.gitleaks.toml`) | El hook inspecciona archivos staged y patrones antes del commit; `.gitignore` evita trackear archivos sensibles y Gitleaks escanea todo el historial en CI | Alta |
| Modificación no autorizada de CI o migraciones (`LLM06`) | `.github/workflows/ci.yml`, `src/db/migrations/001_s7_brechas_postgres.sql`, `AGENTS.md`, `opencode.json`, `.gitleaks.toml`, `scripts/`, `.github/CODEOWNERS` | `.github/CODEOWNERS` (`@carusoadrianbruno`) + bloqueo en hook sin `MIGRACION_APROBADA=1` | CODEOWNERS bloquea en PR cambios en rutas críticas sin revisión del propietario y el hook frena DDL/CI sin autorización explícita | Alta |
| Paquete inventado por el agente (`slopsquatting`, `LLM03`) o CVE en dependencias | `package.json` y `package-lock.json` (actualmente 0 dependencias externas) | `npm ci` + `npm audit --audit-level=high` + Dependabot alerts + `dependency-review-action@v4` en PR | `npm ci` rechaza discrepancias contra el lockfile, `npm audit` valida CVEs conocidos y Dependabot/`dependency-review` vigilan dependencias nuevas o vulnerables | Media |
| Bypass de validaciones de dominio o inyección en logs (`CWE-117`) | `src/models/comentario.model.js` (`validarMensaje` UTF-8 con `Array.from(trim)`, `RN-001..004`), `src/server.js` (10 KB) | Tests unitarios/HTTP (`npm test` 27/27, `npm run check:sdd` 9/9) + regla de logs en `scripts/lint.mjs` | La suite verifica reglas límite (`RN-001..005`), `check:sdd` falla si se pierde trazabilidad y `lint.mjs` bloquea logs con entrada cruda de usuario | Media |

## 3. Gates automáticos y workflow

- [x] Lint (`npm run lint` → `scripts/lint.mjs`: `node --check` sobre 16 archivos + prohibición de sinks XSS y logs de entrada cruda)
- [x] Tests automáticos (`npm test` → 27 checks: `test_respuestas.js` 6/6, `test_reglas.js` 8/8, `test_api.js` 13/13)
- [x] Build (`npm run build` → `scripts/verify_build.mjs`: artefactos requeridos e instanciación de `createApp`)
- [x] Cobertura del spec SDD (`npm run check:sdd` → `scripts/check_sdd.mjs`: 9/9 IDs `RN-001..005` y `F-COM/RES/MOD-001` en `tests/`)
- [x] SAST (`CodeQL JS` verificado en verde en corrida `46997928446` tras pasar el repo a público; condicionado a `visibility == 'public'`)
- [x] Auditoría de dependencias (`npm ci` + `npm audit --audit-level=high`, justificado para bloquear vulnerabilidades altas/críticas sin ruido en el estado zero-dependency)
- [x] Escaneo de secretos (`gitleaks/gitleaks-action@v2` con `.gitleaks.toml`)
- [x] Dependency review en PR (`actions/dependency-review-action@v4` habilitado para PRs hacia `main` sobre repositorio público)
- [x] Auditoría semanal programada (`cron: "0 6 * * 1"`)

**Jobs del pipeline ejecutados en GitHub Actions (Runs `46973178925`, `46974077618`, `46976717759` y `46997928446` en público → `success`):** `quality` (`Quality & SDD Gates (Node 24)`), `codeql` (`SAST (CodeQL JS)`, verde en `46997928446`), `dependencies` (`SCA (npm audit)`), `secrets` (`Escaneo de secretos (Gitleaks)`); en PR hacia `main` se suma `dependency-review`, y en `push` a `main` se encadenan `deploy-staging` → `deploy-production`.

**Archivo `.github/workflows/ci.yml` real del repositorio:**

```yaml
name: CI y Seguridad — Calidad e Integridad

on:
  pull_request:
    branches: [main]
  push:
    branches: [main, feat/semana11-calidad-integridad]
  schedule:
    - cron: "0 6 * * 1"   # lunes 06:00 UTC (03:00 ART)
  workflow_dispatch:

permissions:
  contents: read

jobs:
  quality:
    name: Quality & SDD Gates (Node 24)
    runs-on: ubuntu-latest
    steps:
      - name: Checkout del repositorio
        uses: actions/checkout@v4

      - name: Configurar Node.js 24
        uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: npm

      - name: Instalar estado exacto desde lockfile
        run: npm ci

      - name: Lint sintáctico y reglas estáticas de seguridad
        run: npm run lint

      - name: Ejecutar suite completa de pruebas (27 checks)
        run: npm test

      - name: Verificar artefactos e integridad de servidor (build)
        run: npm run build

      - name: Verificar cobertura SDD (requirements.md -> tests/)
        run: npm run check:sdd

  # En repos privados del plan Free de GitHub, Code Scanning (GHAS) está deshabilitado
  # (HTTP 403 medido). Queda condicionado a visibilidad pública para activarse sin cambios al pasar a público.
  codeql:
    name: SAST (CodeQL JS)
    if: github.event.repository.visibility == 'public'
    runs-on: ubuntu-latest
    permissions:
      actions: read
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v4
      - uses: github/codeql-action/init@v3
        with:
          languages: javascript-typescript
      - uses: github/codeql-action/analyze@v3

  dependencies:
    name: SCA (npm audit)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
      - run: npm ci
      - run: npm audit --audit-level=high

  secrets:
    name: Escaneo de secretos (Gitleaks)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}

  dependency-review:
    name: Dependency Review (PR)
    if: github.event_name == 'pull_request' && github.event.repository.visibility == 'public'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high

  deploy-staging:
    name: Deploy a Staging
    needs: [quality, codeql, dependencies, secrets]
    if: ${{ !cancelled() && github.event_name == 'push' && github.ref == 'refs/heads/main' && needs.quality.result == 'success' && needs.dependencies.result == 'success' && needs.secrets.result == 'success' && (needs.codeql.result == 'success' || needs.codeql.result == 'skipped') }}
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - run: echo "Staging listo para App de Comentarios (commit $GITHUB_SHA)"

  deploy-production:
    name: Deploy a Production (Approval Gate)
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production
    steps:
      - run: echo "Producción aprobada y lista (commit $GITHUB_SHA)"
```

## 4. Approval gates y matriz de aprobación

**Environments creados en GitHub**

| Environment | Revisores | Wait timer | Ramas | Sin auto-aprobación | Estado medido en repo público |
|---|---|---|---|---|---|
| staging | ninguno | 0 min | main | no | Activo en GitHub (`id: 29349641652`) |
| production | Pendiente asignar compañero/a par | 5 min (`rule id: 74983649`) | main | sí objetivo *(API HTTP `422` sin revisor asignado)* | Activo en público (`id: 29349643526`, `wait_timer: 5` aplicado; `prevent_self_review` queda listo para activar al asignar al compañero/a par) |

**Protección de la rama principal (`main`)**

- [x] Archivo `.github/CODEOWNERS` creado en repositorio (`/.github/workflows/`, `/.github/CODEOWNERS`, `/.gitleaks.toml`, `/scripts/`, `/src/db/migrations/`, `/AGENTS.md`, `/opencode.json`, `/.githooks/` asignados a `@carusoadrianbruno`)
- [x] Denegación local de `git push*` en `opencode.json` y hook `.githooks/pre-commit.mjs` activo
- [ ] Regla remota en GitHub: Exigir Pull Request, status checks (`quality`, `codeql`, `dependencies`, `secrets`, `dependency-review`), 1 aprobación, CODEOWNERS, rama actualizada y bloqueo de force-push *(repositorio ya `PUBLIC`; pendiente únicamente el `git push -u origin main` manual por regla C-05 para proteger la rama `main` remota antes de S12)*

**Matriz de aprobación**

| Tipo de cambio | Riesgo | Quién aprueba | Evidencia requerida |
|---|---|---|---|
| Estilos CSS o textos de la interfaz (`public/css/estilos.css`, `public/index.html`) | Bajo | Merge tras gates automáticos en verde y revisión liviana de PR | Checks verdes (`lint`, `test` 27/27, `build`, `check:sdd`, Gitleaks) |
| Lógica de dominio o endpoints REST (`src/models/`, `src/services/`, `src/api/`) | Medio | 1 revisor humano distinto del autor en el PR | Suite `npm test` (27/27) + `check:sdd` (9/9) + revisión de `git diff` |
| Nueva dependencia en `package.json` (actualmente zero-dependency) | Medio | Revisión manual obligatoria del paquete por una persona | Justificación (C-21), `package-lock.json` actualizado, `Dependency review` + `npm audit --audit-level=high` + anti-slopsquatting (`LLM03`) |
| Cambios en `.github/workflows/`, `AGENTS.md`, `.githooks/` u `opencode.json` | Alto | `CODEOWNERS` (`@carusoadrianbruno`) + 1 revisor distinto del autor | Diff revisado verificando que no se relajan checks, permisos ni reglas HITL |
| Migración DDL (`src/db/migrations/`) o despliegue a `production` | Alto | Approval gate humano en environment `production` (sin auto-aprobación) | `MIGRACION_APROBADA=1`, verificación previa de datos, prueba en `staging` verde y rollback documentado |

## 5. Auditoría de código generado por un agente

Aciertos exactos: **6** de 6 | Categoría equivocada: 0 | Omitidas: 0 | Falsos positivos: 0 *(sin marcar la línea 17, que es consulta parametrizada sana)*

**Mis hallazgos**

| Línea | Tipo | Mi corrección |
|---|---|---|
| 2 | Dependencia no verificada | Eliminar la importación `express-comment-sanitizer` porque ni siquiera se usa y el paquete no está verificado en npm (riesgo de `slopsquatting` / `LLM03`). Antes de incorporar una dependencia nueva, verificar autor, repositorio y descargas o resolver con biblioteca estándar (`AGENTS.md` regla S11). |
| 4 | Secreto expuesto | Quitar la clave escrita en código fuente (`CWE-798`), leerla desde variable de entorno inyectada por secrets del environment en tiempo de ejecución y rotar inmediatamente la credencial expuesta antes de limpiar el historial Git. |
| 10 | Inyección SQL | Reemplazar la concatenación por una consulta parametrizada (`db.query("INSERT INTO comments (post_id, text) VALUES (?, ?)", [postId, text])`) y validar tipo de `postId`, contenido no vacío y longitud máxima en backend antes de tocar la base (`D-02` / `CWE-89`). |
| 12 | Inyección en logs | No registrar el texto crudo enviado por el usuario (`CWE-117`) porque los saltos de línea permiten falsificar entradas en los logs. Usar logs estructurados en JSON registrando únicamente metadatos seguros (ID y timestamp). |
| 13 | XSS | No devolver HTML concatenado con datos del usuario (`CWE-79`). Serializar respuesta como JSON y renderizar en el navegador únicamente con `document.createElement` y `textContent` (como hace `public/js/app.js`), reforzando con `Content-Security-Policy: default-src 'self'`. |
| 21 | Control de acceso roto | La consulta está parametrizada y un escáner SAST suele omitirla porque no detecta inyección sintáctica, pero carece de autorización (`IDOR` / `CWE-639`). Verificar autoría o rol habilitante antes del `DELETE` (en nuestra App de Comentarios, header `X-Role: Moderador` según `RN-005`/`D-03`), responder HTTP `403` si falla y cubrirlo con un test del spec (`tests/test_api.js` API 8). |

**Hallazgos esperados**

| Línea | Tipo | Por qué es vulnerable | Corrección |
|---|---|---|---|
| 2 | Dependencia no verificada | Nombre plausible pero sin verificar: puede no existir o haber sido registrado por un atacante (`slopsquatting`). Además ni siquiera se usa. | Verificar el paquete en el registro (autor, descargas, repositorio) o usar una librería establecida; si no se necesita, quitarlo. |
| 4 | Secreto expuesto | Una clave escrita en el código termina en el historial de Git, aunque después se borre. | Leerla de una variable de entorno o de los secrets de GitHub, y rotar la clave si llegó a subirse. |
| 10 | Inyección SQL | La consulta se arma concatenando datos del usuario: un comentario con comillas puede alterar la consulta. | Consulta parametrizada: `db.query("INSERT ... VALUES (?, ?)", [postId, text])` y validar el tipo de `postId`. |
| 12 | Inyección en logs | Texto del usuario escrito tal cual en el log: con saltos de línea puede falsificar entradas. | No registrar el texto crudo; registrar identificadores o neutralizar saltos de línea y usar logs estructurados. |
| 13 | XSS | El comentario se devuelve como HTML sin escapar: un `<script>` se ejecuta en el navegador de otras personas. | Escapar la salida o responder JSON y mostrarlo con `textContent` en el front. |
| 21 | Control de acceso roto | La consulta está parametrizada, pero no verifica que el comentario pertenezca a quien lo pide: cualquiera borra comentarios ajenos (`IDOR`). | Comprobar la autoría en la consulta o antes de ejecutarla y responder `403` si no coincide; cubrirlo con un test del requisito. |

## 6. Reflexión

**1. Gate que hubiera detenido el sprint de vibe coding de la Semana 1**

El gate que habría frenado más rápido aquel sprint inicial —donde el agente implementó autenticación con JWT y tabla de usuarios por fuera del alcance v1— habría sido la combinación de **Dependency review + auditoría de dependencias** junto con el **gate de cobertura del spec (`npm run check:sdd`)**. Al mantener el proyecto en cero dependencias externas con `package-lock.json` limpio, cualquier alta en `package.json` salta en el PR; además, cualquier lógica ajena a `specs/001-publicar-comentarios/requirements.md` (`RN-001..RN-005`, `F-COM/RES/MOD-001`) queda expuesta al cruzar código y tests contra el spec antes de gastar revisión humana en código descartable.

**2. Decisión que no delegaría a un gate automático y evidencia para quien decide**

Nunca delegaría a un gate automático aprobar migraciones DDL sobre entornos compartidos (como aplicar `src/db/migrations/001_s7_brechas_postgres.sql` en Supabase `ycwswwbsqyhycrrhcjiz`), habilitar despliegues a `production` ni modificar reglas de control (`.github/workflows/ci.yml`, `AGENTS.md`, `CODEOWNERS`). De hecho, durante esta misma implementación medimos el valor de combinar capas: nuestro hook local `.githooks/pre-commit.mjs` llegó a frenar el primer commit de `ci.yml` hasta ajustar determinísticamente la excepción de `${{ secrets.GITHUB_TOKEN }}`; en repo privado verificamos HTTP `403` en CodeQL y `422` en `wait_timer`, y al pasarlo a `PUBLIC` se desbloqueó `CodeQL` (`46997928446` en verde) y `wait_timer: 5` (mientras GitHub siguió exigiendo al menos un revisor asignado vía HTTP `422` para `prevent_self_review`). A la persona revisora le entregaría el `git diff`, las corridas verdes de CI (`46976717759` y `46997928446`), el conteo previo de filas inválidas (`0` en Supabase antes de migrar), las memorias relevantes de Engram (`app-comentarios` IDs `#1`–`#6`) y el rollback exacto.

**3. Evidencia para la defensa de la Semana 12**

Presentaré la cadena completa verificable de punta a punta: (1) especificación ancla (`requirements.md`, `design.md` `D-01..D-05`, `tasks.md`); (2) controles locales en vivo (`npm run lint`, `npm test` 27/27 con `tests/test_respuestas.js` 6/6 intacto, `npm run build`, `npm run check:sdd` 9/9, hook `.githooks/pre-commit.mjs` rechazando `.env` y `opencode.json`); (3) memoria real persistente en Engram `3.7.2` (`docs/evidencia-engram.md`, IDs `#1`–`#6`); (4) cierre verificado de las 3 brechas en Supabase (`docs/evidencia-supabase-s11.md`, migración `20261202211143`); y (5) repositorio público `carusoadrianbruno/app-comentarios` con corridas reales de Actions (`46976717759` y `46997928446` con `SAST (CodeQL JS)` en `success`) y environment `production` con `wait_timer: 5`, completando antes de la defensa el push de `main`, la protección remota, la asignación del compañero par y la falla controlada en PR.

### Evidencia de los pasos

- [x] Datos del proyecto
- [x] Mapa de riesgos de la App de Comentarios
- [x] Gates automáticos y workflow
- [x] Approval gates y matriz de aprobación *(environments creados con `wait_timer: 5` activo en `production`; `prevent_self_review`/revisor par y branch protection remota pendientes de push humano de `main` y asignación de compañero par)*
- [x] Auditoría de código generado por un agente
- [x] Reflexión, resumen y descarga

Archivo descargado desde la actividad: sí

---

Generado el 2/12/2026, 20:50:00
