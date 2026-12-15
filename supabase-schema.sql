-- ============================================================
-- ARTE EN MADERA - ESQUEMA COMPLETO DE SUPABASE
-- Ejecutar este archivo completo en Supabase SQL Editor.
-- Es seguro ejecutarlo varias veces.
-- ============================================================

-- 1. TABLAS
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'client',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.laser_media (
  id uuid primary key default gen_random_uuid(),
  url text not null check (btrim(url) <> ''),
  type text not null default 'image',
  duration integer not null default 5,
  position integer not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.laser_media
  add column if not exists url text,
  add column if not exists type text,
  add column if not exists duration integer,
  add column if not exists position integer,
  add column if not exists active boolean,
  add column if not exists created_at timestamptz,
  add column if not exists updated_at timestamptz;

alter table public.laser_media
  alter column type set default 'image',
  alter column duration set default 5,
  alter column position set default 1,
  alter column active set default true,
  alter column created_at set default now(),
  alter column updated_at set default now();

update public.laser_media
set type = 'image'
where type is null;

update public.laser_media
set duration = 5
where duration is null;

update public.laser_media
set position = 1
where position is null;

update public.laser_media
set active = true
where active is null;

alter table public.laser_media
  alter column url set not null,
  alter column type set not null,
  alter column duration set not null,
  alter column position set not null,
  alter column active set not null,
  alter column updated_at set not null;

alter table public.laser_media drop constraint if exists laser_media_type_check;
alter table public.laser_media
  add constraint laser_media_type_check check (type in ('image', 'video'));

alter table public.laser_media drop constraint if exists laser_media_duration_check;
alter table public.laser_media
  add constraint laser_media_duration_check check (duration between 2 and 60);

alter table public.laser_media drop constraint if exists laser_media_position_check;
alter table public.laser_media
  add constraint laser_media_position_check check (position >= 1);

alter table public.profiles
  add column if not exists display_name text,
  add column if not exists role text,
  add column if not exists created_at timestamptz;

alter table public.profiles
  alter column display_name set default '',
  alter column role set default 'client',
  alter column created_at set default now();

update public.profiles
set display_name = ''
where display_name is null;

update public.profiles
set role = 'client'
where role is null or role not in ('client', 'root');

alter table public.profiles
  alter column display_name set not null,
  alter column role set not null;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('client', 'root'));

alter table public.products
  add column if not exists id text,
  add column if not exists data jsonb,
  add column if not exists created_at timestamptz,
  add column if not exists updated_at timestamptz;

alter table public.products
  alter column created_at set default now(),
  alter column updated_at set default now();

update public.products
set updated_at = created_at
where updated_at is null;

alter table public.products
  alter column data set not null,
  alter column updated_at set not null;

alter table public.products drop constraint if exists products_data_object_check;
alter table public.products
  add constraint products_data_object_check check (jsonb_typeof(data) = 'object');

-- 2. FECHA DE ACTUALIZACION
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before insert or update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists laser_media_set_updated_at on public.laser_media;
create trigger laser_media_set_updated_at
  before insert or update on public.laser_media
  for each row execute function public.set_updated_at();

-- Impide que un usuario cambie su propio rol desde la API
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role is distinct from new.role and auth.uid() = old.id then
    raise exception 'No puedes cambiar tu propio rol';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_change on public.profiles;
create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

-- 3. PERFIL AUTOMATICO AL CREAR USUARIOS
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', ''),
    'client'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. CREAR PERFILES FALTANTES PARA USUARIOS EXISTENTES
insert into public.profiles (id, display_name, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1), ''),
  'client'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- 5. VERIFICAR QUE EL USUARIO AUTENTICADO ES ROOT
create or replace function public.is_root()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'root'
  );
$$;

revoke all on function public.is_root() from public;
grant execute on function public.is_root() to authenticated;

-- 6. SEGURIDAD RLS
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.laser_media enable row level security;

drop policy if exists "Profiles are readable by owner" on public.profiles;
create policy "Profiles are readable by owner"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Products are publicly readable" on public.products;
create policy "Products are publicly readable"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Only root can insert products" on public.products;
create policy "Only root can insert products"
  on public.products for insert
  to authenticated
  with check (public.is_root());

drop policy if exists "Only root can update products" on public.products;
create policy "Only root can update products"
  on public.products for update
  to authenticated
  using (public.is_root())
  with check (public.is_root());

drop policy if exists "Only root can delete products" on public.products;
create policy "Only root can delete products"
  on public.products for delete
  to authenticated
  using (public.is_root());

drop policy if exists "Laser media is publicly readable" on public.laser_media;
create policy "Laser media is publicly readable"
  on public.laser_media for select
  to anon, authenticated
  using (true);

drop policy if exists "Only root can insert laser media" on public.laser_media;
create policy "Only root can insert laser media"
  on public.laser_media for insert
  to authenticated
  with check (public.is_root());

drop policy if exists "Only root can update laser media" on public.laser_media;
create policy "Only root can update laser media"
  on public.laser_media for update
  to authenticated
  using (public.is_root())
  with check (public.is_root());

drop policy if exists "Only root can delete laser media" on public.laser_media;
create policy "Only root can delete laser media"
  on public.laser_media for delete
  to authenticated
  using (public.is_root());

-- 7. PERMISOS DE TABLAS
grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.laser_media to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert, update, delete on public.laser_media to authenticated;

-- 8. ASIGNAR ADMINS POR CORREO
-- Agrega o elimina correos aqui. Se asignan en auth.users al ejecutar.
insert into public.profiles (id, display_name, role)
select
  u.id,
  coalesce(nullif(p.display_name, ''), split_part(u.email, '@', 1), ''),
  'root'
from auth.users u
left join public.profiles p on p.id = u.id
where lower(u.email) in (
  'admin@holamundo.com',
  'chevistarmarcano31@gmail.com',
  'enrique@holamundo.com'
)
on conflict (id) do update
  set role = 'root',
      display_name = coalesce(nullif(public.profiles.display_name, ''), excluded.display_name);

-- 9. PRODUCTOS DEMO (SOLO SI NO EXISTEN)
insert into public.products (id, data)
values
  (
    'demo-2',
    '{"id":"demo-2","title":"Juego de 4 Sillas Rústicas","category":"silla","price":180,"oldPrice":null,"images":["https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80"],"image":"https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80","tags":["nuevo"],"available":true,"material":"Pino tratado","measures":"45 × 45 × 90 cm (c/u)","shipping":"Envío local","description":"Set de 4 sillas individuales con asiento de madera pulida y respaldo alto."}'::jsonb
  ),
  (
    'demo-4',
    '{"id":"demo-4","title":"Espejo con Marco de Madera","category":"decoracion","price":95,"oldPrice":null,"images":["https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80"],"image":"https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80","tags":["nuevo"],"available":true,"material":"Samán","measures":"60 × 90 cm","shipping":"Envío gratis","description":"Espejo decorativo con marco tallado a mano, ideal para recibidores."}'::jsonb
  )
on conflict (id) do nothing;

-- 10. VERIFICACION FINAL
select
  u.email,
  u.id as user_uuid,
  (u.email_confirmed_at is not null) as confirmado,
  p.role,
  p.display_name
from auth.users u
left join public.profiles p on p.id = u.id
order by
  case when p.role = 'root' then 0 else 1 end,
  u.created_at desc;
