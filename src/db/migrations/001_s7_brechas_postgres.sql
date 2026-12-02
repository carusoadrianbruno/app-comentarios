-- Requiere aprobación explícita (matriz S10). No ejecutar desde el agente sin autorización humana.
-- Migración aplicada en Supabase (ycwswwbsqyhycrrhcjiz) tras restauración autorizada el 2026-12-02.

ALTER TABLE public.comentarios
  ADD COLUMN IF NOT EXISTS parent_id bigint REFERENCES public.comentarios(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_comentarios_parent
  ON public.comentarios (parent_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'comentarios_contenido_chk'
      AND conrelid = 'public.comentarios'::regclass
  ) THEN
    ALTER TABLE public.comentarios
      ADD CONSTRAINT comentarios_contenido_chk
      CHECK (char_length(trim(contenido)) > 0 AND char_length(trim(contenido)) <= 500);
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'comentarios'
      AND column_name = 'fecha'
      AND data_type <> 'timestamp with time zone'
  ) THEN
    ALTER TABLE public.comentarios
      ALTER COLUMN fecha TYPE timestamptz
      USING fecha AT TIME ZONE 'UTC';
  END IF;
END $$;

ALTER TABLE public.comentarios
  ALTER COLUMN fecha SET DEFAULT timezone('utc', now()),
  ALTER COLUMN fecha SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_comentarios_fecha_id
  ON public.comentarios (fecha DESC, id DESC);
