-- Essence & Co · Sorteo de Navidad — base de datos (Supabase, mismo proyecto que Mi stock)
-- Pégalo COMPLETO en Supabase > SQL Editor > New query y presiona "Run".
-- Se puede correr más de una vez sin problema: no borra participantes ni cambia la configuración ya guardada.
--
-- Quién puede ver qué:
--   · El público (sin sesión) solo puede registrarse con registrar_sorteo(), ver cuántos van con
--     sorteo_total() y leer sorteo_config (fechas, metas, bases y ganadores publicados).
--   · La lista de participantes (con WhatsApp) solo la ven y editan las cuentas del equipo de
--     Mi stock: las que tienen su fila en public.perfil (Braulio y Santiago). Tener cuenta no basta.

-- ─────────────────────────────────────────────────────────────
-- 1. ¿Es del equipo? (misma lista de personas que usa Mi stock)
-- ─────────────────────────────────────────────────────────────
create or replace function public.es_equipo()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.perfil where id = auth.uid());
$$;
revoke all on function public.es_equipo() from public;
grant execute on function public.es_equipo() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 2. Participantes (privada)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.sorteo_participantes (
  num            integer generated always as identity primary key,
  nombre         text not null,
  instagram      text not null,
  tiktok         text,
  whatsapp       text not null unique,
  interes        text not null check (interes in ('uso personal', 'revender', 'no sé')),
  acepta_promos  boolean not null default false,
  sigue          boolean not null default false,
  sigue_tt       boolean not null default false,
  comento        boolean not null default false,
  descalificado  boolean not null default false,
  nota           text,
  created_at     timestamptz not null default now()
);
alter table public.sorteo_participantes add column if not exists sigue_tt boolean not null default false;
create unique index if not exists sorteo_participantes_instagram_unico on public.sorteo_participantes (instagram);

alter table public.sorteo_participantes enable row level security;

drop policy if exists "sorteo participantes: equipo ve" on public.sorteo_participantes;
create policy "sorteo participantes: equipo ve" on public.sorteo_participantes
  for select to authenticated using (public.es_equipo());

drop policy if exists "sorteo participantes: equipo edita" on public.sorteo_participantes;
create policy "sorteo participantes: equipo edita" on public.sorteo_participantes
  for update to authenticated using (public.es_equipo()) with check (public.es_equipo());

revoke all on public.sorteo_participantes from anon, authenticated;
grant select, update on public.sorteo_participantes to authenticated;
-- anon (el público) no recibe ningún permiso sobre esta tabla.

-- ─────────────────────────────────────────────────────────────
-- 3. Configuración (pública para leer, una sola fila)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.sorteo_config (
  id                    boolean primary key default true check (id),  -- asegura que solo haya una fila
  nombre                text not null,
  fecha_inicio          date not null,
  fecha_sorteo          timestamptz not null,
  meta_ig               integer not null default 300,
  seguidores_ig_inicio  integer not null default 18,
  seguidores_ig_hoy     integer not null default 18,
  meta_tt               integer not null default 500,
  seguidores_tt_inicio  integer not null default 20,
  seguidores_tt_hoy     integer not null default 20,
  abierto               boolean not null default true,
  bases                 text not null default '',
  ganadores             jsonb not null default '[]'::jsonb   -- [{ronda, premio, num, instagram}] · sin WhatsApp ni nombre
);

alter table public.sorteo_config enable row level security;

drop policy if exists "sorteo config: todos leen" on public.sorteo_config;
create policy "sorteo config: todos leen" on public.sorteo_config
  for select to anon, authenticated using (true);

drop policy if exists "sorteo config: equipo edita" on public.sorteo_config;
create policy "sorteo config: equipo edita" on public.sorteo_config
  for update to authenticated using (public.es_equipo()) with check (public.es_equipo());

revoke all on public.sorteo_config from anon, authenticated;
grant select on public.sorteo_config to anon, authenticated;
grant update on public.sorteo_config to authenticated;

-- Valores iniciales (solo si todavía no hay fila; si ya existe, no se toca)
insert into public.sorteo_config (id, nombre, fecha_inicio, fecha_sorteo, meta_ig, seguidores_ig_inicio, seguidores_ig_hoy,
                                  meta_tt, seguidores_tt_inicio, seguidores_tt_hoy, abierto, bases, ganadores)
values (true, 'Sorteo de Navidad Essence & Co', date '2026-12-06', timestamptz '2026-12-20 20:00:00-06',
        300, 18, 18, 500, 20, 20, true,
$bases$BASES DEL SORTEO DE NAVIDAD ESSENCE & CO

Organiza: Essence & Co (@essence_y_co), San Francisco del Rincón, Guanajuato.

Fechas: del domingo 6 de diciembre al domingo 20 de diciembre de 2026. El sorteo se hace el 20 de diciembre a las 8:00 pm (hora del centro de México) y se transmite en vivo o se graba y se publica en nuestras redes.

Premios garantizados (ronda 1):
- Armaf Odyssey Mega (hombre)
- Lattafa Yara (mujer)

Premios extra (ronda 2): se suman si antes del sorteo @essence_y_co llega a 300 seguidores en Instagram y a 500 seguidores en TikTok.
- Rasasi Hawas Ice (hombre)
- Armaf Yum Yum (mujer)

Cómo participar (gratis, sin compra):
1. Sigue a @essence_y_co en Instagram.
2. Comenta el video del sorteo etiquetando a alguien.
3. Regístrate en essenceyco.com/sorteo y guarda tu número de participante.

Requisitos: ser mayor de 18 años y vivir en México. Una participación por persona. Comprar no es requisito ni aumenta tus probabilidades de ganar.

Cómo se elige a los ganadores: al azar entre todas las participaciones válidas. Una participación es válida si sigue a @essence_y_co en Instagram y comentó el video. En cada ronda salen 2 ganadores: el primero elige entre el perfume de hombre y el de mujer, y el segundo se lleva el otro. Nadie puede ganar dos premios.

Entrega: contactamos a los ganadores por WhatsApp. Tienen 48 horas para responder; si no responden, se elige a otro ganador. La entrega es en San Francisco del Rincón o León, Gto., o con envío dentro de México sin costo para el ganador.

Descalificación: se descalifican las cuentas falsas o creadas solo para el sorteo, los perfiles privados en los que no se pueda verificar el seguimiento, quien deje de seguir a @essence_y_co antes del sorteo y quien se registre más de una vez.

Premios: no se cambian por dinero ni por otro producto.

Promoción aparte: quien compre entre el 6 y el 20 de diciembre recibe un decant de regalo. Esta promoción no tiene relación con el sorteo ni da participaciones extra.

Uso del nombre: al participar aceptas que publiquemos tu usuario y tu número de participante para anunciar a los ganadores.

Datos personales: tu nombre, tus usuarios y tu WhatsApp se usan solo para el sorteo y, si lo aceptas, para mandarte promociones de Essence & Co. No los compartimos con nadie, y puedes pedir que los borremos cuando quieras escribiéndonos por WhatsApp.

Cambios: si por causas ajenas a Essence & Co hay que cambiar la fecha del sorteo, lo avisaremos en nuestras redes con anticipación.

Casos no previstos: los resuelve Essence & Co.

Esta promoción no está patrocinada, avalada ni administrada por Instagram, TikTok ni Facebook, ni está asociada a ellos.$bases$,
        '[]'::jsonb)
on conflict (id) do nothing;

-- ─────────────────────────────────────────────────────────────
-- 4. Registro desde la página (lo usa el público con la llave pública)
--    Devuelve {"num": 12, "repetido": false}
-- ─────────────────────────────────────────────────────────────
create or replace function public.registrar_sorteo(
  nombre text, instagram text, tiktok text, whatsapp text, interes text, acepta_promos boolean
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nombre  text := btrim(regexp_replace(coalesce(registrar_sorteo.nombre, ''), '\s+', ' ', 'g'));
  v_ig      text := lower(regexp_replace(btrim(coalesce(registrar_sorteo.instagram, '')), '^@+', ''));
  v_tt      text := nullif(lower(regexp_replace(btrim(coalesce(registrar_sorteo.tiktok, '')), '^@+', '')), '');
  v_wa      text := regexp_replace(coalesce(registrar_sorteo.whatsapp, ''), '\D', '', 'g');
  v_interes text := lower(btrim(coalesce(registrar_sorteo.interes, '')));
  v_promos  boolean := coalesce(registrar_sorteo.acepta_promos, false);
  v_cfg     public.sorteo_config%rowtype;
  v_num     integer;
begin
  -- ¿Sigue abierto?
  select * into v_cfg from public.sorteo_config where id;
  if not found or not v_cfg.abierto or now() > v_cfg.fecha_sorteo then
    raise exception 'sorteo_cerrado' using errcode = 'P0001';
  end if;

  -- WhatsApp: 10 dígitos (se quitan +52, 52, 521 y el 1 inicial)
  if length(v_wa) = 13 and left(v_wa, 3) = '521' then v_wa := substr(v_wa, 4);
  elsif length(v_wa) = 12 and left(v_wa, 2) = '52' then v_wa := substr(v_wa, 3);
  elsif length(v_wa) = 11 and left(v_wa, 1) = '1' then v_wa := substr(v_wa, 2);
  end if;

  if char_length(v_nombre) not between 2 and 60 then
    raise exception 'nombre_invalido' using errcode = '22023';
  end if;
  if v_ig !~ '^[a-z0-9._]{1,30}$' then
    raise exception 'instagram_invalido' using errcode = '22023';
  end if;
  if v_tt is not null and v_tt !~ '^[a-z0-9._]{2,24}$' then
    raise exception 'tiktok_invalido' using errcode = '22023';
  end if;
  if v_wa !~ '^[0-9]{10}$' then
    raise exception 'whatsapp_invalido' using errcode = '22023';
  end if;
  if v_interes not in ('uso personal', 'revender', 'no sé') then
    v_interes := 'no sé';
  end if;

  -- ¿Ya estaba? (mismo WhatsApp o mismo Instagram)
  select p.num into v_num from public.sorteo_participantes p
   where p.whatsapp = v_wa or p.instagram = v_ig
   order by p.num limit 1;
  if found then
    return json_build_object('num', v_num, 'repetido', true);
  end if;

  begin
    insert into public.sorteo_participantes (nombre, instagram, tiktok, whatsapp, interes, acepta_promos)
    values (v_nombre, v_ig, v_tt, v_wa, v_interes, v_promos)
    returning sorteo_participantes.num into v_num;
  exception when unique_violation then
    -- Se registró al mismo tiempo desde otra pestaña: se devuelve el número que ya tiene
    select p.num into v_num from public.sorteo_participantes p
     where p.whatsapp = v_wa or p.instagram = v_ig
     order by p.num limit 1;
    return json_build_object('num', v_num, 'repetido', true);
  end;

  return json_build_object('num', v_num, 'repetido', false);
end;
$$;
revoke all on function public.registrar_sorteo(text, text, text, text, text, boolean) from public;
grant execute on function public.registrar_sorteo(text, text, text, text, text, boolean) to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- 5. "Ya van X participantes" (público)
-- ─────────────────────────────────────────────────────────────
create or replace function public.sorteo_total()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer from public.sorteo_participantes where not descalificado;
$$;
revoke all on function public.sorteo_total() from public;
grant execute on function public.sorteo_total() to anon, authenticated;

grant usage on schema public to anon, authenticated;

-- Que la API vea los cambios de inmediato
notify pgrst, 'reload schema';
