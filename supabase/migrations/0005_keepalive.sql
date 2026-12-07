-- Lauda — tarefa que impede o Supabase gratuito de pausar
-- Rode este script UMA vez no Supabase: SQL Editor → New query → colar → Run.
--
-- O Worker da Cloudflare grava aqui a hora, 2x por dia. A escrita conta como
-- atividade do projeto, e a hora gravada aparece em /api/saude para conferir.

create table if not exists public.keepalive (
  id int primary key,
  pinged_at timestamptz not null default now(),
  source text
);

insert into public.keepalive (id, source) values (1, 'sql') on conflict (id) do nothing;

alter table public.keepalive enable row level security;
-- Sem políticas: só o Worker (service_role) lê e escreve.
grant select, insert, update on public.keepalive to service_role;
