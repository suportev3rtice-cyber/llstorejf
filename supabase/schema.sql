-- ============================================================================
-- LLSTORE JF — Schema Supabase (Postgres + RLS + Storage Bucket)
-- Cole este arquivo inteiro no SQL Editor do seu projeto Supabase e clique em Run.
-- ============================================================================

-- 1. Extensão para UUIDs
create extension if not exists "pgcrypto";

-- 2. Tabela de Produtos
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  category text not null,
  brand text,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  old_price numeric(10, 2) check (old_price is null or old_price >= 0),
  sizes text[] not null default '{}',
  images text[] not null default '{}',
  featured boolean not null default false,
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

-- Índices para filtros, busca e ordenação rápidos
create index if not exists idx_products_slug on public.products (slug);
create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_featured on public.products (featured) where featured = true;
create index if not exists idx_products_created_at on public.products (created_at desc);

-- 3. Segurança (RLS) na tabela products
alter table public.products enable row level security;

-- Remover policies antigas se re-executar o script
drop policy if exists "Leitura pública de produtos" on public.products;
drop policy if exists "Admin autenticado pode inserir produtos" on public.products;
drop policy if exists "Admin autenticado pode editar produtos" on public.products;
drop policy if exists "Admin autenticado pode apagar produtos" on public.products;

-- Qualquer visitante pode ler produtos
create policy "Leitura pública de produtos"
  on public.products
  for select
  to anon, authenticated
  using (true);

-- Apenas usuário autenticado (admin) pode inserir
create policy "Admin autenticado pode inserir produtos"
  on public.products
  for insert
  to authenticated
  with check (true);

-- Apenas usuário autenticado (admin) pode atualizar
create policy "Admin autenticado pode editar produtos"
  on public.products
  for update
  to authenticated
  using (true)
  with check (true);

-- Apenas usuário autenticado (admin) pode apagar
create policy "Admin autenticado pode apagar produtos"
  on public.products
  for delete
  to authenticated
  using (true);

-- 4. Bucket de Storage público chamado "products"
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do update set public = true;

-- Remover policies antigas do storage se re-executar o script
drop policy if exists "Leitura pública das imagens de produtos" on storage.objects;
drop policy if exists "Admin autenticado pode enviar imagens" on storage.objects;
drop policy if exists "Admin autenticado pode atualizar imagens" on storage.objects;
drop policy if exists "Admin autenticado pode remover imagens" on storage.objects;

-- Qualquer visitante pode visualizar as imagens do bucket products
create policy "Leitura pública das imagens de produtos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'products');

-- Apenas admin logado pode fazer upload no bucket products
create policy "Admin autenticado pode enviar imagens"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'products');

-- Apenas admin logado pode atualizar imagens no bucket products
create policy "Admin autenticado pode atualizar imagens"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'products')
  with check (bucket_id = 'products');

-- Apenas admin logado pode apagar imagens no bucket products
create policy "Admin autenticado pode remover imagens"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'products');
