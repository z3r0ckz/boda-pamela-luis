-- =====================================================================
--  Boda Pamela & Luis - Base de datos en Supabase
--  Cómo usarlo: Supabase -> SQL Editor -> New query -> pega todo -> Run.
--  Al final, cambia el correo en la última línea por el tuyo.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
--  Tabla principal: una fila por familia / invitación
-- ---------------------------------------------------------------------
create table if not exists public.invitaciones (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  nombre              text not null check (char_length(nombre) between 1 and 120),
  boletos             int  not null check (boletos between 1 and 30),
  telefono            text,
  notas               text,
  estado              text not null default 'pendiente'
                      check (estado in ('pendiente', 'asiste', 'no_asiste')),
  boletos_confirmados int  not null default 0,
  mensaje             text check (mensaje is null or char_length(mensaje) <= 1000),
  respondido_at       timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint boletos_confirmados_validos check (boletos_confirmados between 0 and boletos)
);

-- Correos con permiso para entrar al panel
create table if not exists public.admins (
  email text primary key
);

-- updated_at automático
create or replace function public.tocar_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists invitaciones_updated_at on public.invitaciones;
create trigger invitaciones_updated_at
  before update on public.invitaciones
  for each row execute function public.tocar_updated_at();

-- ---------------------------------------------------------------------
--  Seguridad (Row Level Security)
--  Los invitados NO pueden leer la tabla directamente: solo pueden
--  consultar y responder SU invitación a través de las funciones de abajo.
-- ---------------------------------------------------------------------
alter table public.invitaciones enable row level security;
alter table public.admins       enable row level security;

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "admins gestionan invitaciones" on public.invitaciones;
create policy "admins gestionan invitaciones" on public.invitaciones
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "admin ve su registro" on public.admins;
create policy "admin ve su registro" on public.admins
  for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ---------------------------------------------------------------------
--  Tiempo real para el panel
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'invitaciones'
  ) then
    alter publication supabase_realtime add table public.invitaciones;
  end if;
end $$;

-- =====================================================================
--  MESAS (control interno: los invitados no ven nada de esto)
--  Si ya habías ejecutado este archivo antes, copia y ejecuta solo desde
--  aquí hasta "FIN DE MESAS". Se puede ejecutar más de una vez.
-- =====================================================================
create table if not exists public.mesas (
  id         uuid primary key default gen_random_uuid(),
  numero     int  not null unique check (numero between 1 and 500),
  nombre     text check (nombre is null or char_length(nombre) <= 60),
  capacidad  int  not null default 10 check (capacidad between 1 and 50),
  created_at timestamptz not null default now()
);

-- Cuántos lugares ocupa cada familia en cada mesa (puede repartirse en varias)
create table if not exists public.asientos (
  mesa_id       uuid not null references public.mesas(id) on delete cascade,
  invitacion_id uuid not null references public.invitaciones(id) on delete cascade,
  lugares       int  not null check (lugares between 1 and 30),
  primary key (mesa_id, invitacion_id)
);
create index if not exists asientos_invitacion on public.asientos (invitacion_id);

alter table public.mesas    enable row level security;
alter table public.asientos enable row level security;
revoke all on public.mesas, public.asientos from anon;
grant select, insert, update, delete on public.mesas, public.asientos to authenticated;

drop policy if exists "admins gestionan mesas" on public.mesas;
create policy "admins gestionan mesas" on public.mesas
  for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

drop policy if exists "admins gestionan asientos" on public.asientos;
create policy "admins gestionan asientos" on public.asientos
  for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Nunca más personas que lugares, aunque dos personas editen a la vez
create or replace function public.validar_asiento()
returns trigger language plpgsql set search_path = public as $$
declare
  v_capacidad int;
  v_ocupados  int;
begin
  select m.capacidad into v_capacidad from public.mesas m where m.id = new.mesa_id for update;
  select coalesce(sum(a.lugares), 0) into v_ocupados from public.asientos a
    where a.mesa_id = new.mesa_id and a.invitacion_id <> new.invitacion_id;
  if v_ocupados + new.lugares > v_capacidad then
    raise exception 'mesa sin cupo' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists asientos_cupo on public.asientos;
create trigger asientos_cupo before insert or update on public.asientos
  for each row execute function public.validar_asiento();

create or replace function public.validar_capacidad()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.capacidad < (select coalesce(sum(a.lugares), 0) from public.asientos a where a.mesa_id = new.id) then
    raise exception 'mesa sin cupo' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists mesas_capacidad on public.mesas;
create trigger mesas_capacidad before update of capacidad on public.mesas
  for each row execute function public.validar_capacidad();

-- Las 27 mesas iniciales, de 10 personas (solo si aún no hay ninguna)
insert into public.mesas (numero)
select n from generate_series(1, 27) as n
where not exists (select 1 from public.mesas);

do $$
declare t text;
begin
  foreach t in array array['mesas', 'asientos'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
-- ========================== FIN DE MESAS =============================

-- =====================================================================
--  FECHA LÍMITE, BOLETOS DE NIÑO Y FUNCIONES PARA LOS INVITADOS
--  Si ya habías ejecutado este archivo antes, copia y ejecuta solo desde
--  aquí hasta "FIN DE BOLETOS DE NIÑO". Se puede ejecutar más de una vez.
-- =====================================================================
alter table public.invitaciones add column if not exists fecha_limite date;

-- "boletos" es el total de la familia; "ninos" dice cuántos de ellos son de niño
alter table public.invitaciones add column if not exists ninos int not null default 0;
alter table public.invitaciones add column if not exists ninos_confirmados int not null default 0;

-- Un adulto no puede usar un boleto de niño, ni un niño uno de adulto
alter table public.invitaciones drop constraint if exists ninos_validos;
alter table public.invitaciones add constraint ninos_validos check (
  ninos between 0 and boletos
  and ninos_confirmados between 0 and ninos
  and boletos_confirmados - ninos_confirmados between 0 and boletos - ninos
);

-- Cuántos de los lugares de una familia en una mesa son de niño
alter table public.asientos add column if not exists ninos int not null default 0;
alter table public.asientos drop constraint if exists asientos_ninos_validos;
alter table public.asientos add constraint asientos_ninos_validos check (ninos between 0 and lugares);

drop function if exists public.obtener_invitacion(text);
create function public.obtener_invitacion(p_slug text)
returns table (nombre text, boletos int, estado text, boletos_confirmados int, mensaje text, respondido_at timestamptz, fecha_limite date, ninos int, ninos_confirmados int)
language sql stable security definer
set search_path = public
as $$
  select i.nombre, i.boletos, i.estado, i.boletos_confirmados, i.mensaje, i.respondido_at, i.fecha_limite, i.ninos, i.ninos_confirmados
  from public.invitaciones i
  where i.slug = lower(trim(p_slug));
$$;

-- p_boletos es el total que asistirá y p_ninos cuántos de ellos son niños
drop function if exists public.responder_invitacion(text, boolean, int, text);
drop function if exists public.responder_invitacion(text, boolean, int, text, int);
create function public.responder_invitacion(
  p_slug text, p_asiste boolean, p_boletos int, p_mensaje text, p_ninos int default null
)
returns table (nombre text, boletos int, estado text, boletos_confirmados int, mensaje text, respondido_at timestamptz, ninos int, ninos_confirmados int)
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_inv   public.invitaciones%rowtype;
  v_ninos int;
begin
  select * into v_inv from public.invitaciones i where i.slug = lower(trim(p_slug)) for update;
  if not found then
    raise exception 'invitacion no encontrada' using errcode = 'P0002';
  end if;

  -- Sin p_ninos (una página abierta antes del cambio), los niños cuentan como asistentes
  v_ninos := coalesce(p_ninos, least(v_inv.ninos, p_boletos));
  if p_asiste and (
    p_boletos is null or p_boletos < 1 or p_boletos > v_inv.boletos
    or v_ninos < 0 or v_ninos > v_inv.ninos
    or p_boletos - v_ninos not between 0 and v_inv.boletos - v_inv.ninos
  ) then
    raise exception 'numero de boletos invalido' using errcode = '22023';
  end if;

  update public.invitaciones i set
    estado              = case when p_asiste then 'asiste' else 'no_asiste' end,
    boletos_confirmados = case when p_asiste then p_boletos else 0 end,
    ninos_confirmados   = case when p_asiste then v_ninos else 0 end,
    mensaje             = nullif(left(trim(coalesce(p_mensaje, '')), 1000), ''),
    respondido_at       = now()
  where i.id = v_inv.id;

  return query
    select i.nombre, i.boletos, i.estado, i.boletos_confirmados, i.mensaje, i.respondido_at, i.ninos, i.ninos_confirmados
    from public.invitaciones i where i.id = v_inv.id;
end $$;

revoke all on function public.obtener_invitacion(text) from public;
revoke all on function public.responder_invitacion(text, boolean, int, text, int) from public;
grant execute on function public.obtener_invitacion(text) to anon, authenticated;
grant execute on function public.responder_invitacion(text, boolean, int, text, int) to anon, authenticated;
notify pgrst, 'reload schema';
-- ===================== FIN DE BOLETOS DE NIÑO ========================

-- =====================================================================
--  LIBERAR BOLETOS DE QUIENES NO ASISTIRÁN
--  Si ya habías ejecutado este archivo antes, copia y ejecuta solo desde
--  aquí hasta "FIN DE LIBERAR BOLETOS". Se puede ejecutar más de una vez.
--  Solo quien avisó que no asistirá puede quedarse con 0 boletos.
-- =====================================================================
alter table public.invitaciones drop constraint if exists invitaciones_boletos_check;
alter table public.invitaciones add constraint invitaciones_boletos_check check (
  boletos between 1 and 30 or (boletos = 0 and estado = 'no_asiste')
);
-- ===================== FIN DE LIBERAR BOLETOS ========================

-- ---------------------------------------------------------------------
--  ¡IMPORTANTE! Cambia este correo por el que usarás para entrar al panel.
--  Puedes agregar más de uno (por ejemplo, el de Pamela y el de Luis).
-- ---------------------------------------------------------------------
insert into public.admins (email) values ('TU_CORREO@ejemplo.com')
on conflict do nothing;
