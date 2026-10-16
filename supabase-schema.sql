-- ═══════════════════════════════════════════════════════════
-- ARTE EN MADERA · Script completo de configuración Supabase
-- Ejecutar UNA sola vez en el SQL Editor de Supabase
-- ROOT users:
--   admin@holamundo.com              → ec45f3f9-7a32-42a8-9d08-e71255d77db5
--   chevistarmarcano31@gmail.com     → f560fcc5-9d64-44e3-9e7d-451b72d64992
--   enrique@holamundo.com            → ac0a3bea-425f-4918-ac64-47f84ef8fd24
-- ═══════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────
-- 1. TABLA DE PERFILES
-- ─────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'client' check (role in ('client', 'root')),
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- 2. TABLA DE PRODUCTOS
-- ─────────────────────────────────────────────
create table if not exists public.products (
  id text primary key,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- 3. PRODUCTOS DEMO (opcional, se pueden borrar)
-- ─────────────────────────────────────────────
insert into public.products (id, data)
values
  ('demo-2', '{"id":"demo-2","title":"Juego de 4 Sillas Rústicas","category":"silla","price":180,"oldPrice":null,"images":["https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80"],"image":"https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80","tags":["nuevo"],"available":true,"material":"Pino tratado","measures":"45 × 45 × 90 cm (c/u)","shipping":"Envío local","description":"Set de 4 sillas individuales con asiento de madera pulida y respaldo alto."}'),
  ('demo-4', '{"id":"demo-4","title":"Espejo con Marco de Madera","category":"decoracion","price":95,"images":["https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80"],"image":"https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80","tags":["nuevo"],"available":true,"material":"Samán","measures":"60 × 90 cm","shipping":"Envío gratis","description":"Espejo decorativo con marco tallado a mano, ideal para recibidores."}')
on conflict (id) do nothing;

-- ─────────────────────────────────────────────
-- 4. SEGURIDAD A NIVEL DE FILA (RLS)
-- ─────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.products enable row level security;

-- ─────────────────────────────────────────────
-- 5. FUNCIÓN: verificar si el usuario es root
-- ─────────────────────────────────────────────
create or replace function public.is_root()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'root'
  );
$$;

-- ─────────────────────────────────────────────
-- 6. TRIGGER: crear perfil al registrar usuario
-- ─────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────────
-- 7. POLÍTICAS DE SEGURIDAD
-- ─────────────────────────────────────────────

-- Perfiles: solo el dueño puede leer y actualizar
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

-- Productos: lectura pública
drop policy if exists "Products are publicly readable" on public.products;
create policy "Products are publicly readable"
  on public.products for select
  to anon, authenticated
  using (true);

-- Productos: solo root puede insertar, actualizar, eliminar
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

-- ═══════════════════════════════════════════════════════════
-- 8. ASIGNAR ROL ROOT A LOS TRES ADMINISTRADORES
-- ═══════════════════════════════════════════════════════════
-- Este bloque NO elimina a nadie. Solo hace UPSERT (insert o update).
-- Si un perfil ya existía con otro rol, lo convierte en root.
-- Si no existía, lo crea.

insert into public.profiles (id, display_name, role)
values
  (
    'ec45f3f9-7a32-42a8-9d08-e71255d77db5',
    'Admin',
    'root'
  ),
  (
    'f560fcc5-9d64-44e3-9e7d-451b72d64992',
    'Chevistar Marcano',
    'root'
  ),
  (
    'ac0a3bea-425f-4918-ac64-47f84ef8fd24',
    'Enrique',
    'root'
  )
on conflict (id) do update
  set role = 'root',
      display_name = coalesce(nullif(public.profiles.display_name, ''), excluded.display_name);

-- ─────────────────────────────────────────────
-- 9. VERIFICACIÓN FINAL
-- ─────────────────────────────────────────────
-- Muestra TODOS los usuarios con su rol y estado de confirmación.
-- Los 3 root deben aparecer con role = 'root' y confirmado = true.
select
  u.email,
  u.id as user_uuid,
  u.email_confirmed_at is not null as confirmado,
  p.role,
  p.display_name
from auth.users u
left join public.profiles p on p.id = u.id
order by
  case when p.role = 'root' then 0 else 1 end,
  u.created_at desc;