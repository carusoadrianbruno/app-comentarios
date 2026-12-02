# Evidencia real en Supabase — App de Comentarios (Semana 11)

**Fecha de ejecución y medición:** 2026-12-02 `[MEDIDO]`  
**Proyecto Supabase:** `app-comentarios` (`id: ycwswwbsqyhycrrhcjiz`, región `sa-east-1`, PostgreSQL `17.11.0.011`)

---

## 1. Restauración y auditoría previa

Al inicio de la ejecución (02/12/2026), el proyecto figuraba en estado `INACTIVE`. Fue restaurado vía MCP (`supabase:restore_project`) hasta alcanzar estado **`ACTIVE_HEALTHY`**.

### Estado medido ANTES de migrar

- **Tabla:** `public.comentarios` (RLS habilitado: `true`, filas existentes: `0`, inválidas según regla `RN-001`/`RN-002`: `0`).
- **Columnas:** `id` (`bigint`, `NOT NULL`), `autor` (`character varying`, `NOT NULL`), `contenido` (`text`, `NOT NULL`), `fecha` (`timestamp without time zone`, `is_nullable: YES`, `DEFAULT CURRENT_TIMESTAMP`).
- **Constraints previos:** solo `comentarios_pkey` (`PRIMARY KEY (id)`).
- **Índices previos:** solo `comentarios_pkey`.
- **Política RLS activa:** `"Permitir solo lectura"` (`SELECT`, roles `{public}`, `qual: true`).

Se confirmaron exactamente las 3 brechas documentadas en la Semana 7: ausencia de columna reflexiva `parent_id`, ausencia de constraint `CHECK` de longitud/vacío en `contenido`, y columna `fecha` como `timestamp without time zone` nullable.

---

## 2. Migración aplicada (`s7_brechas_comentarios`)

Se actualizó [`../src/db/migrations/001_s7_brechas_postgres.sql`](../src/db/migrations/001_s7_brechas_postgres.sql) agregando `DEFAULT timezone('utc', now())`, `NOT NULL` en `fecha` e índice `idx_comentarios_fecha_id`, y se ejecutó vía MCP (`supabase:apply_migration`, versión registrada `20261202211143`):

1. **Brecha 1 (`D-01` / `RN-003`):** Columna `parent_id bigint REFERENCES public.comentarios(id) ON DELETE CASCADE` + índice `idx_comentarios_parent`.
2. **Brecha 2 (`RN-001` / `RN-002`):** Constraint `comentarios_contenido_chk`: `CHECK (char_length(trim(contenido)) > 0 AND char_length(trim(contenido)) <= 500)`.
3. **Brecha 3 (`F-COM-002`):** Columna `fecha` convertida a `timestamp with time zone`, `NOT NULL`, `DEFAULT timezone('utc', now())` + índice compuesto `idx_comentarios_fecha_id (fecha DESC, id DESC)`.

---

## 3. Verificación posterior a la migración `[MEDIDO]`

Consultas ejecutadas vía `supabase:execute_sql` tras aplicar `20261202211143`:

### Columnas de `public.comentarios`

| `column_name` | `data_type` | `is_nullable` | `column_default` |
|---|---|---|---|
| `id` | `bigint` | `NO` | `null` |
| `autor` | `character varying` | `NO` | `null` |
| `contenido` | `text` | `NO` | `null` |
| `fecha` | `timestamp with time zone` | `NO` | `timezone('utc'::text, now())` |
| `parent_id` | `bigint` | `YES` | `null` |

### Constraints activos (`pg_constraint`)

- `comentarios_pkey` (`p`): `PRIMARY KEY (id)`
- `comentarios_parent_id_fkey` (`f`): `FOREIGN KEY (parent_id) REFERENCES comentarios(id) ON DELETE CASCADE`
- `comentarios_contenido_chk` (`c`): `CHECK (((char_length(TRIM(BOTH FROM contenido)) > 0) AND (char_length(TRIM(BOTH FROM contenido)) <= 500)))`

### Índices activos (`pg_indexes`)

- `comentarios_pkey` (`CREATE UNIQUE INDEX ... ON public.comentarios USING btree (id)`)
- `idx_comentarios_parent` (`CREATE INDEX ... ON public.comentarios USING btree (parent_id)`)
- `idx_comentarios_fecha_id` (`CREATE INDEX ... ON public.comentarios USING btree (fecha DESC, id DESC)`)

### Migración registrada (`supabase_migrations.schema_migrations`)

- `version`: `20261202211143` · `name`: `s7_brechas_comentarios`

> **Nota de arquitectura (`D-05`):** En ejecución local (`npm start`) y suite automatizada (`npm test`), la aplicación continúa operando autónomamente contra `node:sqlite` (`data/comentarios.db`) sin requerir credenciales remotas en el repositorio ni exponer secretos.
