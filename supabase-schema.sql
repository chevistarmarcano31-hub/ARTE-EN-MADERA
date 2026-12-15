-- ============================================================
-- ARTE EN MADERA - ESQUEMA COMPLETO DE SUPABASE (V2 ROBUSTO)
-- Ejecutar este archivo completo en Supabase SQL Editor.
-- Es seguro ejecutarlo varias veces.
-- ============================================================

-- 1. TABLAS
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists display_name text,
  add column if not exists role text,
  add column if not exists email text,
  add column if not exists created_at timestamptz,
  add column if not exists updated_at timestamptz;

alter table public.profiles
  alter column display_name set default '',
  alter column role set default 'client',
  alter column created_at set default now(),
  alter column updated_at set default now();

update public.profiles
set display_name = ''
where display_name is null;

update public.profiles
set role = 'client'
where role is null or role not in ('client', 'root');

update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id
  and p.email is null;

update public.profiles
set updated_at = created_at
where updated_at is null;

alter table public.profiles
  alter column display_name set not null,
  alter column role set not null,
  alter column updated_at set not null;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('client', 'root'));

alter table public.profiles drop constraint if exists profiles_display_name_length;
alter table public.profiles
  add constraint profiles_display_name_length check (char_length(display_name) <= 80);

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

alter table public.products drop constraint if exists products_id_not_empty;
alter table public.products
  add constraint products_id_not_empty check (length(trim(id)) > 0);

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

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before insert or update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before insert or update on public.site_settings
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before insert or update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
  before insert or update on public.reviews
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
  insert into public.profiles (id, display_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', ''),
    new.email,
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
insert into public.profiles (id, display_name, email, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1), ''),
  u.email,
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

-- Revocar ejecucion publica de funciones internas (solo triggers)
revoke all on function public.set_updated_at() from public;
revoke all on function public.prevent_profile_role_change() from public;
revoke all on function public.handle_new_user() from public;

-- 6. SEGURIDAD RLS
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.site_settings enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "Profiles are readable by owner" on public.profiles;
create policy "Profiles are readable by owner"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Root can read all profiles" on public.profiles;
create policy "Root can read all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_root());

drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Root can update profiles" on public.profiles;
create policy "Root can update profiles"
  on public.profiles for update
  to authenticated
  using (public.is_root())
  with check (public.is_root());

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

drop policy if exists "Site settings are publicly readable" on public.site_settings;
create policy "Site settings are publicly readable"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Only root can manage site settings" on public.site_settings;
create policy "Only root can manage site settings"
  on public.site_settings for all
  to authenticated
  using (public.is_root())
  with check (public.is_root());

drop policy if exists "Users can read their orders" on public.orders;
create policy "Users can read their orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid() or public.is_root());

drop policy if exists "Users can create their orders" on public.orders;
create policy "Users can create their orders"
  on public.orders for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Root can manage orders" on public.orders;
create policy "Root can manage orders"
  on public.orders for update
  to authenticated
  using (public.is_root())
  with check (public.is_root());

drop policy if exists "Reviews are publicly readable" on public.reviews;
create policy "Reviews are publicly readable"
  on public.reviews for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can create reviews" on public.reviews;
create policy "Users can create reviews"
  on public.reviews for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Root can delete reviews" on public.reviews;
create policy "Root can delete reviews"
  on public.reviews for delete
  to authenticated
  using (public.is_root());

-- 7. PERMISOS DE TABLAS
grant usage on schema public to anon, authenticated;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
grant select, insert on public.orders to authenticated;
grant update on public.orders to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

-- En profiles: solo select y update de display_name (no de role)
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, role) on public.profiles to authenticated;

-- 8. INDICES PARA RENDIMIENTO
create index if not exists idx_products_category
  on public.products ((data->>'category'));

create index if not exists idx_products_available
  on public.products ((data->>'available'));

create index if not exists idx_products_created_at
  on public.products (created_at desc);

create index if not exists idx_products_data_gin
  on public.products using gin (data);

-- 9. ASIGNAR ADMINS POR CORREO
insert into public.profiles (id, display_name, email, role)
select
  u.id,
  coalesce(nullif(p.display_name, ''), split_part(u.email, '@', 1), ''),
  u.email,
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

-- 10. PRODUCTOS DEMO (SOLO SI NO EXISTEN)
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

-- 11. OPCIONAL: BUCKET DE STORAGE PARA IMAGENES DE PRODUCTOS
-- Descomenta si vas a subir imagenes a Supabase Storage en lugar de usar URLs externas.
/*
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

drop policy if exists "Public read products bucket" on storage.objects;
create policy "Public read products bucket"
  on storage.objects for select
  using (bucket_id = 'products');

drop policy if exists "Root can upload products" on storage.objects;
create policy "Root can upload products"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and public.is_root());

drop policy if exists "Root can update products" on storage.objects;
create policy "Root can update products"
  on storage.objects for update to authenticated
  using (bucket_id = 'products' and public.is_root());

drop policy if exists "Root can delete products" on storage.objects;
create policy "Root can delete products"
  on storage.objects for delete to authenticated
  using (bucket_id = 'products' and public.is_root());
*/

-- 12. VERIFICACION FINAL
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