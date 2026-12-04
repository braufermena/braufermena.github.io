-- Essence & Co · Sorteo — BORRA TODOS LOS PARTICIPANTES y reinicia el número a 1.
-- Úsalo solo para quitar los registros de prueba ANTES de anunciar el sorteo.
-- No se puede deshacer. Supabase > SQL Editor > New query > pega esto > Run.
truncate table public.sorteo_participantes restart identity;
update public.sorteo_config set ganadores = '[]'::jsonb where id;
