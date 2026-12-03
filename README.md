# App de Comentarios

Módulo web de comentarios y respuestas con un único nivel de anidamiento, desarrollado siguiendo **Spec-Driven Development (SDD)** a lo largo del trayecto *Arquitectos de Orquestación e Ingeniería IA* (Silicon Misiones).

La verdad funcional y arquitectónica vive en [`specs/001-publicar-comentarios/requirements.md`](specs/001-publicar-comentarios/requirements.md) y [`specs/001-publicar-comentarios/design.md`](specs/001-publicar-comentarios/design.md).

---

## Requisitos

- **Node.js `>= 22.5.0`** (verificado en este entorno con `v24.14.0` y soporte nativo `node:sqlite`).
- **Cero dependencias externas de `npm`**: toda la aplicación y las pruebas usan exclusivamente biblioteca estándar de Node y web vanilla (`HTML5`, `CSS3`, `ES Modules`).
- **Git `2.x`**, **GitHub CLI (`gh`)** y (opcional para memoria entre sesiones) **Engram `3.7.2`** + **OpenCode `1.19.0`**.

---

## Comandos rápidos (Windows PowerShell 5.1)

Activar los hooks locales de seguridad HITL (una vez por clon):

```powershell
git config core.hooksPath .githooks
```

Ejecutar linting sintáctico y estático de seguridad, suite completa (`32/32`), build HTTP smoke y cobertura SDD (`9/9`):

```powershell
npm run lint
npm test
npm run build
npm run check:sdd
```

Levantar el servidor HTTP + frontend estático en `http://localhost:3000`:

```powershell
npm start
```

La base de datos SQLite local se crea automáticamente en `data/comentarios.db` (ignorada por Git) aplicando `src/db/schema.sql` con `PRAGMA foreign_keys = ON`.

---

## Contrato HTTP de la API

Todos los endpoints bajo `/api/` emiten `Cache-Control: no-store`, `Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` y `X-Content-Type-Options: nosniff`. Los archivos estáticos se sirven exclusivamente mediante `STATIC_ROUTES` (`/`, `/index.html`, `/js/app.js`, `/css/estilos.css`) en `src/server.js`.

| Método y ruta | Propósito | Request / Headers | Respuestas |
|---|---|---|---|
| `GET /api/comentarios` | Listar comentarios principales (`fecha DESC, id DESC`) con sus respuestas anidadas (`fecha ASC, id ASC`) | — | `200` `{ success: true, data: [...] }` |
| `POST /api/comentarios` | Crear comentario principal (`parent_id: null`) o respuesta (`parent_id: number`) | `{ autor, contenido, parent_id }` (JSON ≤ 10 KB; `autor` 1..80, `contenido` 1..500 code points UTF-8) | `201` `{ success: true, data: { id, autor, contenido, fecha, parent_id } }`<br>`400` `RN-001` / `RN-002` / `RN-003` / `RN-004` / `F-RES-001` / `BAD_JSON`<br>`404` `F-RES-001` (padre inexistente)<br>`413` `PAYLOAD_TOO_LARGE` |
| `DELETE /api/comentarios/:id` | Eliminar comentario y sus respuestas en cascada (`D-01`) | Header `X-Role: Moderador` (`D-03`) | `200` `{ success: true, data: { id, respuestasEliminadas } }`<br>`403` `RN-005` (rol faltante o distinto)<br>`404` `F-MOD-001` |

---

## Mapa del proyecto por semanas (S3–S12)

| Semana | Eje del trayecto | Artefactos en el repositorio |
|---|---|---|
| **S3–S4** | Spec EARS y ADR (`requirements.md`, `design.md`) | `specs/001-publicar-comentarios/requirements.md`, `specs/001-publicar-comentarios/design.md`, `specs/001-publicar-comentarios/tasks.md` |
| **S5** | Contexto del proyecto y andamiaje | `AGENTS.md`, `src/models/comentario.model.js`, `src/api/comentarios.controller.js`, `src/api/moderacion.controller.js`, `src/db/schema.sql`, `registro_semana5.md` |
| **S6** | Bucle del agente y núcleo ejecutable | `src/db/db.js`, `src/services/comentarios.service.js`, `tests/test_respuestas.js` (`6/6`), `registro_semana6.md` |
| **S7** | Protocolo MCP y brechas en PostgreSQL | `src/db/migrations/001_s7_brechas_postgres.sql`, `registro_semana7.md` |
| **S8** | Conocimiento modular (Agent Skills) | `.agent/skills/*` (`gestion-comentarios`, `validar-comentario-respuesta`), `registro_semana8.md`, `semana8_skills_registry_*.md` |
| **S9** | Sistemas multi-agente y Git Worktrees | `public/index.html`, `public/js/app.js`, `public/css/estilos.css`, `src/api/comentarios.routes.js`, `src/server.js`, `tests/test_ui_dom.js`, `registro_semana9.md`, `semana9_orquestacion_*.md` |
| **S10** | Memoria persistente (Engram) y HITL | `.githooks/pre-commit*`, `.gitattributes`, `opencode.json`, `docs/controles-hitl.md`, `docs/evidencia-engram.md`, `AGENTS.md`, `registro_semana10.md`, `semana10_memoria_hitl_*.md` |
| **S11–S12** | Calidad, Integridad y Auditoría Final | `.github/workflows/ci.yml`, `.github/CODEOWNERS`, `.gitleaks.toml`, `scripts/*`, `package-lock.json`, `src/db/migrations/002_s12_alineacion_autor_y_fecha.sql`, `docs/evidencia-supabase-s11.md`, `specs/002-calidad-integridad/ticket.md`, `registro_semana11.md` |

> **Material histórico del curso (`TAREAS - RECURSOS/`):** Permanece ordenado por semana únicamente en local con su índice [`TAREAS - RECURSOS/INDICE.md`](TAREAS%20-%20RECURSOS/INDICE.md) y excluido del repositorio remoto mediante `.gitignore` y `.githooks/pre-commit.mjs`.

---

## Controles técnicos HITL, Memoria Engram, GitHub y Supabase

- **Matriz de autonomía y bloqueos reales:** Ver [`docs/controles-hitl.md`](docs/controles-hitl.md). Incluye `.githooks/pre-commit.mjs` (LF estricto en `.gitattributes`, bloquea `.env*`, `*.db`/`*.sqlite*`, `.pem`/`.key`, `TAREAS - RECURSOS/`, secretos, `src/db/migrations/` sin `MIGRACION_APROBADA=1` y archivos de gobernanza sin `CONTROL_HITL_APROBADO=1`), `opencode.json` compatible con `opencode 1.19.0` (`permission`), `.github/CODEOWNERS` y `.gitleaks.toml` (`condition = "AND"`).
- **GitHub y CI/CD (`carusoadrianbruno/app-comentarios`, `PUBLIC`, autor único):** Ruleset `appcomentarios` (`28617446`) sobre `~DEFAULT_BRANCH` (`main`) con los 5 checks requeridos; Secret Scanning + Push Protection habilitados; environments `staging` y `production` restringidos a `main` (`wait_timer: 5` y `@carusoadrianbruno` como revisor explícito sin revisor externo par). PR `#1` demostró bloqueo automático ante falla (`Run 47189936109`, `BLOCKED`) y PR `#2` validó los 5 checks en verde con `0` alertas CodeQL abiertas (`Run 47190352515`).
- **Memoria persistente (Engram `3.7.2`):** Configurada vía MCP bajo `app-comentarios` con IDs reales `#1`–`#7` y prueba empírica `Spec > Memoria` documentada en [`docs/evidencia-engram.md`](docs/evidencia-engram.md). *(Nota de conciliación: el registro histórico enviado `semana10_memoria_hitl_*` conserva su redacción original con `#1042` ilustrativo; prevalece `specs/001-publicar-comentarios/requirements.md`.)*
- **Skills consolidadas (S8):** Los registros históricos de S8 citaban una copia espejada en `skills/`; en S12 quedó `.agent/skills/` como única fuente canónica validada con `opencode debug skill`.
- **Supabase (`ycwswwbsqyhycrrhcjiz`):** Migraciones `001` (`20261202211143`) y `002` (`20261203192942`: `comentarios_autor_chk` y privilegios `SELECT`-only para `anon`/`authenticated`) verificadas en [`docs/evidencia-supabase-s11.md`](docs/evidencia-supabase-s11.md).
