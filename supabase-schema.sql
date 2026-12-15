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
  customer_name text not null default '',
  phone text not null default '',
  piece_type text not null default '',
  measures text not null default '',
  material text not null default '',
  description text not null default '',
  budget numeric(12,2),
  status text not null default 'pending',
  base_amount numeric(12,2) not null default 0,
  shipping numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  admin_notes text not null default '',
  reject_reason text not null default '',
  reference_files jsonb not null default '[]'::jsonb check (jsonb_typeof(reference_files) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  order_id text not null references public.orders(id) on delete cascade,
  type text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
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

alter table public.orders
  add column if not exists customer_name text,
  add column if not exists phone text,
  add column if not exists piece_type text,
  add column if not exists measures text,
  add column if not exists material text,
  add column if not exists description text,
  add column if not exists budget numeric(12,2),
  add column if not exists status text,
  add column if not exists base_amount numeric(12,2),
  add column if not exists shipping numeric(12,2),
  add column if not exists discount numeric(12,2),
  add column if not exists total numeric(12,2),
  add column if not exists admin_notes text,
  add column if not exists reject_reason text,
  add column if not exists reference_files jsonb;

update public.orders
set
  customer_name = coalesce(nullif(customer_name, ''), data->>'customer_name', data->>'userEmail', ''),
  phone = coalesce(nullif(phone, ''), data->>'phone', ''),
  piece_type = coalesce(nullif(piece_type, ''), data->>'piece_type', 'Pedido de productos'),
  measures = coalesce(nullif(measures, ''), data->>'measures', ''),
  material = coalesce(nullif(material, ''), data->>'material', ''),
  description = coalesce(nullif(description, ''), data->>'description', ''),
  budget = coalesce(budget, nullif(data->>'budget', '')::numeric),
  status = case lower(coalesce(nullif(status, ''), data->>'status', 'pending'))
    when 'approved' then 'approved'
    when 'confirmado' then 'approved'
    when 'en_proceso' then 'approved'
    when 'enviado' then 'approved'
    when 'completed' then 'completed'
    when 'entregado' then 'completed'
    when 'completado' then 'completed'
    when 'rejected' then 'rejected'
    when 'rechazado' then 'rejected'
    when 'cancelado' then 'rejected'
    else 'pending'
  end,
  base_amount = coalesce(base_amount, nullif(data->>'base_amount', '')::numeric, 0),
  shipping = coalesce(shipping, nullif(data->>'shipping', '')::numeric, 0),
  discount = coalesce(discount, nullif(data->>'discount', '')::numeric, 0),
  total = coalesce(total, nullif(data->>'total', '')::numeric, 0),
  admin_notes = coalesce(nullif(admin_notes, ''), data->>'admin_notes', ''),
  reject_reason = coalesce(nullif(reject_reason, ''), data->>'reject_reason', ''),
  reference_files = coalesce(reference_files, data->'reference_files', '[]'::jsonb);

alter table public.orders
  alter column customer_name set default '',
  alter column phone set default '',
  alter column piece_type set default '',
  alter column measures set default '',
  alter column material set default '',
  alter column description set default '',
  alter column status set default 'pending',
  alter column base_amount set default 0,
  alter column shipping set default 0,
  alter column discount set default 0,
  alter column total set default 0,
  alter column admin_notes set default '',
  alter column reject_reason set default '',
  alter column reference_files set default '[]'::jsonb;

alter table public.orders
  alter column customer_name set not null,
  alter column phone set not null,
  alter column piece_type set not null,
  alter column measures set not null,
  alter column material set not null,
  alter column description set not null,
  alter column status set not null,
  alter column base_amount set not null,
  alter column shipping set not null,
  alter column discount set not null,
  alter column total set not null,
  alter column admin_notes set not null,
  alter column reject_reason set not null,
  alter column reference_files set not null;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check check (status in ('pending', 'approved', 'rejected', 'completed'));

alter table public.orders drop constraint if exists orders_amounts_check;
alter table public.orders
  add constraint orders_amounts_check check (
    base_amount >= 0 and shipping >= 0 and discount >= 0 and total >= 0
  );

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

create or replace function public.calculate_order_total()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.total = greatest(0, coalesce(new.base_amount, 0) + coalesce(new.shipping, 0) - coalesce(new.discount, 0));
  return new;
end;
$$;

drop trigger if exists orders_calculate_total on public.orders;
create trigger orders_calculate_total
  before insert or update on public.orders
  for each row execute function public.calculate_order_total();

create or replace function public.notify_order_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_notifications (recipient_id, order_id, type, message)
    select p.id, new.id, 'new_order', 'Nuevo pedido de carpintería'
    from public.profiles p
    where p.role = 'root';
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status
    and new.status in ('approved', 'rejected', 'completed') then
    insert into public.order_notifications (recipient_id, order_id, type, message)
    values (
      new.user_id,
      new.id,
      'order_' || new.status,
      case new.status
        when 'approved' then 'Tu pedido fue aprobado'
        when 'rejected' then 'Tu pedido fue rechazado'
        else 'Tu pedido fue completado'
      end
    );
  end;
  return new;
end;
$$;

drop trigger if exists orders_notify_changes on public.orders;
create trigger orders_notify_changes
  after insert or update on public.orders
  for each row execute function public.notify_order_changes();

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
revoke all on function public.calculate_order_total() from public;
revoke all on function public.notify_order_changes() from public;

-- 6. SEGURIDAD RLS
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.site_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_notifications enable row level security;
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

drop policy if exists "Users can read own notifications" on public.order_notifications;
create policy "Users can read own notifications"
  on public.order_notifications for select
  to authenticated
  using (recipient_id = auth.uid());

drop policy if exists "Users can update own notifications" on public.order_notifications;
create policy "Users can update own notifications"
  on public.order_notifications for update
  to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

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
grant select, update on public.order_notifications to authenticated;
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

create index if not exists idx_orders_status_created_at
  on public.orders (status, created_at desc);

create index if not exists idx_order_notifications_recipient
  on public.order_notifications (recipient_id, read, created_at desc);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'order-references',
  'order-references',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read order references" on storage.objects;
create policy "Public read order references"
  on storage.objects for select
  to public
  using (bucket_id = 'order-references');

drop policy if exists "Users upload own order references" on storage.objects;
create policy "Users upload own order references"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'order-references'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update own order references" on storage.objects;
create policy "Users update own order references"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'order-references'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'order-references'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own order references" on storage.objects;
create policy "Users delete own order references"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'order-references'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'order_notifications'
  ) then
    alter publication supabase_realtime add table public.order_notifications;
  end if;
end $$;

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