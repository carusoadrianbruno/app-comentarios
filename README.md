# App de Comentarios

Módulo web de comentarios y respuestas con un único nivel de anidamiento, desarrollado siguiendo **Spec-Driven Development (SDD)** a lo largo del trayecto *Arquitectos de Orquestación e Ingeniería IA* (Silicon Misiones).

La verdad funcional y arquitectónica vive en [`specs/001-publicar-comentarios/requirements.md`](specs/001-publicar-comentarios/requirements.md) y [`specs/001-publicar-comentarios/design.md`](specs/001-publicar-comentarios/design.md).

---

## Requisitos

- **Node.js `>= 22.5.0`** (verificado en este entorno con `v24.14.0` y soporte nativo `node:sqlite`).
- **Cero dependencias externas de `npm`**: toda la aplicación y las pruebas usan exclusivamente biblioteca estándar de Node y web vanilla (`HTML5`, `CSS3`, `ES Modules`).
- **Git `2.x`** y (opcional para memoria entre sesiones) **Engram `3.7.2`**.

---

## Comandos rápidos (Windows PowerShell 5.1)

Activar los hooks locales de seguridad HITL (una vez por clon):

```powershell
git config core.hooksPath .githooks
```

Ejecutar linting sintáctico y estático de seguridad, pruebas (`27/27`), build y cobertura SDD:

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

Todos los endpoints bajo `/api/` emiten `Cache-Control: no-store`, `Content-Security-Policy: default-src 'self'` y `X-Content-Type-Options: nosniff`.

| Método y ruta | Propósito | Request / Headers | Respuestas |
|---|---|---|---|
| `GET /api/comentarios` | Listar comentarios principales (`fecha DESC`) con sus respuestas anidadas (`fecha ASC`) | — | `200` `{ success: true, data: [...] }` |
| `POST /api/comentarios` | Crear comentario principal (`parent_id: null`) o respuesta (`parent_id: number`) | `{ autor, contenido, parent_id }` (JSON ≤ 10 KB) | `201` `{ success: true, data: { id, autor, contenido, fecha, parent_id } }`<br>`400` `RN-001` / `RN-002` / `RN-003` / `RN-004` / `F-RES-001` / `BAD_JSON`<br>`404` `F-RES-001` (padre inexistente)<br>`413` `PAYLOAD_TOO_LARGE` |
| `DELETE /api/comentarios/:id` | Eliminar comentario y sus respuestas en cascada (`D-01`) | Header `X-Role: Moderador` (`D-03`) | `200` `{ success: true, data: { id, respuestasEliminadas } }`<br>`403` `RN-005` (rol faltante o distinto)<br>`404` `F-MOD-001` |

---

## Mapa del proyecto por semanas (S3–S11)

| Semana | Eje del trayecto | Artefactos en el repositorio |
|---|---|---|
| **S3–S4** | Spec EARS y ADR (`requirements.md`, `design.md`) | `specs/001-publicar-comentarios/requirements.md`, `specs/001-publicar-comentarios/design.md`, `specs/001-publicar-comentarios/tasks.md` |
| **S5** | Contexto del proyecto y andamiaje | `AGENTS.md`, `src/models/comentario.model.js`, `src/api/comentarios.controller.js`, `src/api/moderacion.controller.js`, `src/db/schema.sql`, `registro_semana5.md` |
| **S6** | Bucle del agente y núcleo ejecutable | `src/db/db.js`, `src/services/comentarios.service.js`, `tests/test_respuestas.js` (`6/6`), `registro_semana6.md` |
| **S7** | Protocolo MCP y brechas en PostgreSQL | `src/db/migrations/001_s7_brechas_postgres.sql`, `registro_semana7.md` |
| **S8** | Conocimiento modular (Agent Skills) | `.agent/skills/*`, `skills/*` (`gestion-comentarios`, `validar-comentario-respuesta`), `registro_semana8.md`, `semana8_skills_registry_*.md` |
| **S9** | Sistemas multi-agente y Git Worktrees | `public/index.html`, `public/js/app.js`, `public/css/estilos.css`, `src/api/comentarios.routes.js`, `src/server.js`, `registro_semana9.md`, `semana9_orquestacion_*.md` |
| **S10** | Memoria persistente (Engram) y HITL | `.githooks/pre-commit*`, `opencode.json`, `docs/controles-hitl.md`, `docs/evidencia-engram.md`, `AGENTS.md` (`Protocolo de memoria`), `registro_semana10.md`, `semana10_memoria_hitl_*.md` |
| **S11** | Calidad e Integridad (CI/CD, SAST/SCA/Secretos, Supabase) | `.github/workflows/ci.yml`, `.github/CODEOWNERS`, `.gitleaks.toml`, `scripts/*`, `package-lock.json`, `docs/evidencia-supabase-s11.md`, `specs/002-calidad-integridad/ticket.md`, `registro_semana11.md`, `pipeline_calidad_semana11_Adrian_Bruno_Caruso.*` |

---

## Controles técnicos HITL, Memoria Engram y Remotos

- **Matriz de autonomía y bloqueos reales:** Ver [`docs/controles-hitl.md`](docs/controles-hitl.md). Incluye el hook `.githooks/pre-commit.mjs` (bloquea `.env*`, `*.db`, patrones de secretos y mutaciones en `src/db/migrations/` sin `MIGRACION_APROBADA=1`), `opencode.json` adaptado al schema actual (`permissions`), `.github/CODEOWNERS` y `.gitleaks.toml`.
- **GitHub y CI/CD (`carusoadrianbruno/app-comentarios`):** Repositorio creado en modo **privado** con environments `staging` y `production`, Dependabot alerts/security updates activos y corrida verde `46973178925` (`Quality & SDD Gates`, `SCA`, `Gitleaks`) sobre la rama `feat/semana11-calidad-integridad`. `CodeQL` y reglas pagas de environment/branch protection aguardan el paso a repositorio público y asignación de compañero revisor antes de la defensa S12.
- **Memoria persistente (Engram `3.7.2`):** Configurada vía MCP bajo el proyecto `app-comentarios`. Evidencia medida, comandos y conciliación de IDs reales (`#1`, `#2`, `#3`, `#4`) en [`docs/evidencia-engram.md`](docs/evidencia-engram.md).
- **Estado de Supabase (`ycwswwbsqyhycrrhcjiz`):** Restaurado a `ACTIVE_HEALTHY` y migrado idempotentemente (`20261202211143`, [`docs/evidencia-supabase-s11.md`](docs/evidencia-supabase-s11.md)), cerrando las 3 brechas de la Semana 7 (`parent_id` + `ON DELETE CASCADE`, `CHECK` en `contenido`, `fecha timestamptz NOT NULL DEFAULT timezone('utc', now())`). La ejecución local y CI sigue usando SQLite embebido (`D-05`) sin requerir credenciales remotas.
