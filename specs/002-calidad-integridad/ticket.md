# Ticket S11 — Calidad e Integridad (Puente desde Semana 10)

**Estado:** Abierto · En espera de material y consigna oficial de la Semana 11  
**Responsable:** Adrian Bruno Caruso  
**Contexto:** El cierre de la Semana 10 definió el puente hacia la Semana 11 (*Calidad e Integridad*): convertir los puntos de control de la matriz HITL en pasos automatizados de CI/CD con GitHub Actions, incorporar *approval gates* reales y ejecutar auditoría automática sobre el código generado por IA.

---

## 1. Lo que ya queda preparado en el repositorio

- **Pipeline base de CI ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)):** se dispara en `push` y `pull_request` hacia `main` sobre Node 24 ejecutando `npm test` (26 verificaciones: `tests/test_respuestas.js` 6/6, `tests/test_reglas.js` 8/8 y `tests/test_api.js` 12/12). *(Nota: inactivo hasta configurar remoto en GitHub).*
- **Hook local HITL ([`.githooks/pre-commit.mjs`](../../.githooks/pre-commit.mjs)):** bloquea `.env*`, `*.db`, patrones de secretos y cambios en `src/db/migrations/` sin `MIGRACION_APROBADA=1`.
- **Controles de agente y matriz ([`opencode.json`](../../opencode.json), [`docs/controles-hitl.md`](../../docs/controles-hitl.md)):** `edit` y `shell` en modo `ask`, `git push*` en `deny`, y brechas clasificadas con responsable y fecha.
- **Migración SQL pendiente ([`001_s7_brechas_postgres.sql`](../../src/db/migrations/001_s7_brechas_postgres.sql)):** lista e idempotente para cerrar las 3 brechas detectadas en Supabase en la Semana 7.

---

## 2. Alcance pendiente para ejecutar en Semana 11

- [ ] **Definir remoto en GitHub** y habilitar el primer run efectivo de `.github/workflows/ci.yml`.
- [ ] **Branch protection en `main`:** exigir status check verde (`Suite SDD y API (Node 24)`) y al menos una revisión humana antes de mergear PRs.
- [ ] **Environment Protection Rule (Approval Gate):** configurar entorno `production` en GitHub Actions con firma humana obligatoria previa a cualquier paso de despliegue o migración.
- [ ] **Auditoría automática de código generado:** sumar al workflow los checks de calidad/integridad que especifique la consigna de la Semana 11 (linting sintáctico, auditoría de secretos en CI, verificación de hashes o contratos).
- [ ] **Decisión HITL sobre Supabase (`ycwswwbsqyhycrrhcjiz`):** definir si se reactiva la instancia pausada y aprobar manualmente la aplicación de `src/db/migrations/001_s7_brechas_postgres.sql` junto con el rol MCP de solo lectura (`SELECT`).
