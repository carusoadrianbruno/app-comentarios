-- Requiere aprobación explícita humana (MIGRACION_APROBADA=1).
-- Cierra brechas detectadas en auditoría S12:
-- 1) Alinear longitud y no-vacío de autor (1..80) con RN-004 y comentario.model.js.
-- 2) Principio de menor privilegio (defensa en profundidad junto con RLS SELECT): revocar escritura a anon/authenticated/PUBLIC.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'comentarios_autor_chk'
      AND conrelid = 'public.comentarios'::regclass
  ) THEN
    ALTER TABLE public.comentarios
      ADD CONSTRAINT comentarios_autor_chk
      CHECK (char_length(trim(autor)) > 0 AND char_length(trim(autor)) <= 80);
  END IF;
END $$;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.comentarios
  FROM anon, authenticated, PUBLIC;

GRANT SELECT
  ON TABLE public.comentarios
  TO anon, authenticated;
