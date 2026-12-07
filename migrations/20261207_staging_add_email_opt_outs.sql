-- migrations/20261207_staging_add_email_opt_outs.sql
-- ---------------------------------------------------------------------------
-- Sprint Bloque D item 2 (2026-12-07) — alinear staging con prod:
-- tabla `email_opt_outs` + 3 RLS policies missing en staging.
--
-- CONTEXTO: audit dp-schema-diff 2026-12-07 identificó que staging
-- tenía 80 policies vs 83 en prod. Las 3 missing eran exactamente las
-- de `email_opt_outs` (tabla que tampoco existía en staging).
--
-- DDL EXACTO copiado de prod via supabase-prod-ro (information_schema +
-- pg_constraint + pg_policies). Idempotente: usa IF NOT EXISTS + CREATE
-- POLICY IF NOT EXISTS (nota: PG no soporta IF NOT EXISTS en CREATE
-- POLICY, se usa DO $$ BEGIN ... EXCEPTION guard).
--
-- APLICACIÓN:
--   - Staging: aplicar via MCP staging-rw apply_migration (bloque D
--     merge autónomo).
--   - Prod: NO aplicar — la tabla ya existe en prod (audit confirmó).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.email_opt_outs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    auth_user_id uuid NOT NULL,
    category text NOT NULL,
    opted_out_at timestamptz NOT NULL DEFAULT now(),
    source text,
    CONSTRAINT email_opt_outs_pkey PRIMARY KEY (id),
    CONSTRAINT email_opt_outs_auth_user_id_fkey FOREIGN KEY (auth_user_id)
        REFERENCES auth.users(id) ON DELETE CASCADE,
    CONSTRAINT email_opt_outs_user_cat_unique UNIQUE (auth_user_id, category),
    CONSTRAINT email_opt_outs_category_check CHECK (
        category = ANY (ARRAY['nudges', 'mensajes', 'resenas', 'invitaciones', 'recordatorios', 'all'])
    )
);

ALTER TABLE public.email_opt_outs ENABLE ROW LEVEL SECURITY;

-- Policies (prod shape verbatim). Guard IF NOT EXISTS via DO block.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='email_opt_outs' AND policyname='email_opt_outs_select_own') THEN
        CREATE POLICY email_opt_outs_select_own ON public.email_opt_outs
            FOR SELECT TO authenticated
            USING (auth_user_id = auth.uid());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='email_opt_outs' AND policyname='email_opt_outs_insert_own') THEN
        CREATE POLICY email_opt_outs_insert_own ON public.email_opt_outs
            FOR INSERT TO authenticated
            WITH CHECK (auth_user_id = auth.uid());
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='email_opt_outs' AND policyname='email_opt_outs_delete_own') THEN
        CREATE POLICY email_opt_outs_delete_own ON public.email_opt_outs
            FOR DELETE TO authenticated
            USING (auth_user_id = auth.uid());
    END IF;
END $$;
