# Evidencia real en Supabase — App de Comentarios (Semanas 11–12)

**Última medición:** 2026-12-03 `[MEDIDO]`  
**Proyecto Supabase:** `app-comentarios` (`id: ycwswwbsqyhycrrhcjiz`, región `sa-east-1`, PostgreSQL `17.11.0.011`)

---

## 1. Restauración y auditoría previa (Semana 11)

Al inicio de la ejecución (02/12/2026), el proyecto figuraba en estado `INACTIVE`. Fue restaurado vía MCP (`supabase:restore_project`) hasta alcanzar estado **`ACTIVE_HEALTHY`**.

### Estado medido ANTES de migrar

- **Tabla:** `public.comentarios` (RLS habilitado: `true`, filas existentes: `0`, inválidas según regla `RN-001`/`RN-002`: `0`).
- **Columnas previas:** `id` (`bigint`, `NOT NULL`), `autor` (`character varying(100)`, `NOT NULL`), `contenido` (`text`, `NOT NULL`), `fecha` (`timestamp without time zone`, `is_nullable: YES`, `DEFAULT CURRENT_TIMESTAMP`).
- **Constraints previos:** solo `comentarios_pkey` (`PRIMARY KEY (id)`).
- **Índices previos:** solo `comentarios_pkey`.
- **Política RLS activa:** `"Permitir solo lectura"` (`SELECT`, roles `{public}`, `qual: true`).

Se confirmaron las brechas documentadas en la Semana 7: ausencia de columna reflexiva `parent_id`, ausencia de constraints `CHECK` sobre `contenido` y `autor`, y columna `fecha` como `timestamp without time zone` nullable.

---

## 2. Migraciones aplicadas y auditadas

### 2.1. Migración `001` — `s7_brechas_comentarios` (`20261202211143`)

Archivo: [`../src/db/migrations/001_s7_brechas_postgres.sql`](../src/db/migrations/001_s7_brechas_postgres.sql) (ejecutada vía `supabase:apply_migration` con versión `20261202211143`):

1. **Brecha 1 (`D-01` / `RN-003`):** Columna `parent_id bigint REFERENCES public.comentarios(id) ON DELETE CASCADE` + índice `idx_comentarios_parent`.
2. **Brecha 2 (`RN-001` / `RN-002`):** Constraint `comentarios_contenido_chk`: `CHECK (char_length(trim(contenido)) > 0 AND char_length(trim(contenido)) <= 500)`.
3. **Brecha 3 (`F-COM-002`):** Columna `fecha` convertida a `timestamp with time zone`, `NOT NULL`, `DEFAULT timezone('utc', now())` + índice compuesto `idx_comentarios_fecha_id (fecha DESC, id DESC)`.

### 2.2. Migración `002` — `s12_alineacion_autor_y_fecha` (`20261203192942`)

Archivo: [`../src/db/migrations/002_s12_alineacion_autor_y_fecha.sql`](../src/db/migrations/002_s12_alineacion_autor_y_fecha.sql) (ejecutada vía `supabase:apply_migration` con versión `20261203192942`):

1. **Alineación `RN-004` (`autor`):** Constraint `comentarios_autor_chk` (`CHECK (char_length(trim(autor)) > 0 AND char_length(trim(autor)) <= 80)`), igualando SQLite (`src/db/schema.sql`), modelo (`src/models/comentario.model.js`) y PostgreSQL. Nota: el tipo base histórico de la columna permanece `character varying(100)`, restringido efectivamente a `1..80` caracteres mediante `CHECK`.
2. **Principio de menor privilegio (`D-02` + S10 HITL #1):** `REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.comentarios FROM anon, authenticated, PUBLIC` + `GRANT SELECT ON TABLE public.comentarios TO anon, authenticated`.

---

## 3. Verificación posterior a las migraciones `[MEDIDO]`

Consultas ejecutadas vía `supabase:execute_sql` el `2026-12-03`:

### Columnas de `public.comentarios`

| `column_name` | `data_type` | `character_maximum_length` | `is_nullable` | `column_default` |
|---|---|---|---|---|
| `id` | `bigint` | `null` | `NO` | `null` |
| `autor` | `character varying` | `100` | `NO` | `null` |
| `contenido` | `text` | `null` | `NO` | `null` |
| `fecha` | `timestamp with time zone` | `null` | `NO` | `timezone('utc'::text, now())` |
| `parent_id` | `bigint` | `null` | `YES` | `null` |

### Constraints activos (`pg_constraint`)

- `comentarios_autor_chk` (`c`): `CHECK (((char_length(TRIM(BOTH FROM autor)) > 0) AND (char_length(TRIM(BOTH FROM autor)) <= 80)))`
- `comentarios_contenido_chk` (`c`): `CHECK (((char_length(TRIM(BOTH FROM contenido)) > 0) AND (char_length(TRIM(BOTH FROM contenido)) <= 500)))`
- `comentarios_parent_id_fkey` (`f`): `FOREIGN KEY (parent_id) REFERENCES comentarios(id) ON DELETE CASCADE`
- `comentarios_pkey` (`p`): `PRIMARY KEY (id)`

### Índices activos (`pg_indexes`)

- `comentarios_pkey` (`CREATE UNIQUE INDEX ... ON public.comentarios USING btree (id)`)
- `idx_comentarios_parent` (`CREATE INDEX ... ON public.comentarios USING btree (parent_id)`)
- `idx_comentarios_fecha_id` (`CREATE INDEX ... ON public.comentarios USING btree (fecha DESC, id DESC)`)

### Privilegios efectivos (`information_schema.role_table_grants`)

| `grantee` | Privilegios medidos |
|---|---|
| `anon` | `SELECT` |
| `authenticated` | `SELECT` |
| `service_role` | `DELETE`, `INSERT`, `REFERENCES`, `SELECT`, `TRIGGER`, `TRUNCATE`, `UPDATE` |

### Migraciones registradas (`supabase_migrations.schema_migrations`)

- `20261202211143` · `s7_brechas_comentarios` (`001_s7_brechas_postgres.sql`)
- `20261203192942` · `s12_alineacion_autor_y_fecha` (`002_s12_alineacion_autor_y_fecha.sql`)

> **Nota de arquitectura (`D-05`):** En ejecución local (`npm start`) y suite automatizada (`npm test`), la aplicación opera autónomamente contra `node:sqlite` (`data/comentarios.db`) sin requerir credenciales remotas en el repositorio ni exponer secretos.
